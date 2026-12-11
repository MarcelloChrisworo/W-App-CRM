import { Router } from 'express';
import { OrderStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { generateOrderNumber, generateQrDataUrl } from '../utils/generators';
import { awardPointsForPaidOrder } from '../services/loyalty.service';
import { createNotification } from '../services/notification.service';
import { sseHub } from '../services/sse.service';

const router = Router();

const cartItemSchema = z.object({
  menuId: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
  temperature: z.enum(['PANAS', 'DINGIN']).optional(),
  size: z.enum(['REGULER', 'BESAR']).optional(),
  sweetness: z.enum(['TANPA_GULA', 'SEDIKIT', 'NORMAL', 'EKSTRA']).optional(),
  customNotes: z.string().max(250).optional(),
});

const quoteSchema = z.object({
  branchId: z.string().uuid(),
  items: z.array(cartItemSchema).min(1),
  userVoucherId: z.string().uuid().optional(),
  pointsToRedeem: z.number().int().min(0).optional(),
});

const createOrderSchema = quoteSchema.extend({
  orderChannel: z.enum(['APP', 'QR_TABLE']).default('APP'),
  tableNumber: z.string().max(20).optional(),
  paymentMethod: z
    .enum(['QRIS', 'EWALLET', 'BANK_TRANSFER', 'CASH_AT_OUTLET'])
    .default('QRIS'),
  paymentProvider: z.string().max(40).optional(),
});

const updateStatusSchema = z.object({
  orderStatus: z.enum(['RECEIVED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']),
});

async function computeOrderPricing(
  userId: string,
  input: z.infer<typeof quoteSchema>
) {
  const branch = await prisma.branch.findUnique({
    where: { id: input.branchId },
  });
  if (!branch || !branch.isOpen) {
    throw new AppError('Selected branch is unavailable or closed', 400, 'BRANCH_UNAVAILABLE');
  }

  const menuIds = [...new Set(input.items.map((i) => i.menuId))];
  const menus = await prisma.menuItem.findMany({
    where: { id: { in: menuIds }, isAvailable: true },
  });
  const menuMap = new Map(menus.map((m) => [m.id, m]));

  let subtotalAmount = 0;
  const pricedItems = input.items.map((item) => {
    const menu = menuMap.get(item.menuId);
    if (!menu) {
      throw new AppError(`Menu item ${item.menuId} not available`, 400, 'MENU_UNAVAILABLE');
    }
    const sizeUpcharge = item.size === 'BESAR' ? menu.largeSizeUpcharge : 0;
    const unitPrice = menu.basePrice + sizeUpcharge;
    const subtotal = unitPrice * item.quantity;
    subtotalAmount += subtotal;

    return {
      menu,
      quantity: item.quantity,
      temperature: item.temperature ?? null,
      size: item.size ?? 'REGULER',
      sweetness: item.sweetness ?? null,
      customNotes: item.customNotes ?? null,
      unitPrice,
      subtotal,
    };
  });

  let voucherDiscountAmount = 0;
  let appliedUserVoucher = null;
  if (input.userVoucherId) {
    const uv = await prisma.userVoucher.findFirst({
      where: {
        id: input.userVoucherId,
        userId,
        status: 'ACTIVE',
      },
      include: { voucher: true },
    });

    if (!uv || uv.expiredAt <= new Date()) {
      throw new AppError('Voucher is invalid or expired', 400, 'VOUCHER_INVALID');
    }

    if (subtotalAmount < uv.voucher.minOrderAmount) {
      throw new AppError(
        `Minimum order Rp${uv.voucher.minOrderAmount.toLocaleString('id-ID')} required for this voucher`,
        400,
        'VOUCHER_MIN_ORDER_NOT_MET'
      );
    }

    const v = uv.voucher;
    if (v.discountPercent) {
      const raw = Math.floor((subtotalAmount * v.discountPercent) / 100);
      voucherDiscountAmount = v.maxDiscountAmount
        ? Math.min(raw, v.maxDiscountAmount)
        : raw;
    } else if (v.fixedDiscountAmount) {
      voucherDiscountAmount = Math.min(subtotalAmount, v.fixedDiscountAmount);
    }
    appliedUserVoucher = uv;
  }

  let pointsRedeemed = input.pointsToRedeem ?? 0;
  let pointsDiscountAmount = 0;
  if (pointsRedeemed > 0) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { pointsBalance: true },
    });

    if (user.pointsBalance < pointsRedeemed) {
      throw new AppError('Insufficient points balance', 400, 'INSUFFICIENT_POINTS');
    }

    const remainingAfterVoucher = Math.max(0, subtotalAmount - voucherDiscountAmount);
    const maxUsablePoints = Math.floor(
      remainingAfterVoucher / env.loyalty.pointsToIdrValue
    );
    pointsRedeemed = Math.min(pointsRedeemed, maxUsablePoints);
    pointsDiscountAmount = pointsRedeemed * env.loyalty.pointsToIdrValue;
  }

  const totalAmount = Math.max(
    0,
    subtotalAmount - voucherDiscountAmount - pointsDiscountAmount
  );

  return {
    branch,
    pricedItems,
    subtotalAmount,
    voucherDiscountAmount,
    appliedUserVoucher,
    pointsRedeemed,
    pointsDiscountAmount,
    totalAmount,
    estimatedPointsEarned: Math.floor(totalAmount / env.loyalty.pointsPerIdr),
  };
}

router.post(
  '/quote',
  requireAuth,
  validate({ body: quoteSchema }),
  async (req, res, next) => {
    try {
      const pricing = await computeOrderPricing(
        req.auth!.userId,
        req.body as z.infer<typeof quoteSchema>
      );

      res.json({
        success: true,
        data: {
          branch: pricing.branch,
          items: pricing.pricedItems.map((i) => ({
            menuId: i.menu.id,
            name: i.menu.name,
            quantity: i.quantity,
            temperature: i.temperature,
            size: i.size,
            sweetness: i.sweetness,
            customNotes: i.customNotes,
            unitPrice: i.unitPrice,
            subtotal: i.subtotal,
          })),
          subtotalAmount: pricing.subtotalAmount,
          voucherDiscountAmount: pricing.voucherDiscountAmount,
          pointsRedeemed: pricing.pointsRedeemed,
          pointsDiscountAmount: pricing.pointsDiscountAmount,
          totalAmount: pricing.totalAmount,
          estimatedPointsEarned: pricing.estimatedPointsEarned,
          taxIncluded: true,
          serviceFee: 0,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  requireAuth,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createOrderSchema>;
      const userId = req.auth!.userId;
      const pricing = await computeOrderPricing(userId, body);
      const orderNumber = generateOrderNumber();

      const estimatedReadyAt = new Date(
        Date.now() + pricing.branch.estimatedPrepMinutes * 60 * 1000
      );

      const createdOrder = await prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          if (pricing.appliedUserVoucher) {
            await tx.userVoucher.update({
              where: { id: pricing.appliedUserVoucher.id },
              data: { status: 'USED', usedAt: new Date() },
            });
          }

          if (pricing.pointsRedeemed > 0) {
            const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
            const newBalance = user.pointsBalance - pricing.pointsRedeemed;
            await tx.user.update({
              where: { id: userId },
              data: { pointsBalance: newBalance },
            });
            await tx.pointTransaction.create({
              data: {
                userId,
                type: 'REDEEM_CHECKOUT',
                pointsDelta: -pricing.pointsRedeemed,
                balanceAfter: newBalance,
                description: `Penukaran poin saat checkout #${orderNumber}`,
              },
            });
          }

          for (const item of pricing.pricedItems) {
            await tx.menuItem.update({
              where: { id: item.menu.id },
              data: { orderCount: { increment: item.quantity } },
            });
          }

          return tx.order.create({
            data: {
              orderNumber,
              userId,
              branchId: pricing.branch.id,
              orderChannel: body.orderChannel,
              tableNumber: body.tableNumber ?? null,
              orderStatus: 'RECEIVED',
              paymentMethod: body.paymentMethod,
              paymentProvider: body.paymentProvider ?? body.paymentMethod,
              paymentStatus: 'PENDING',
              subtotalAmount: pricing.subtotalAmount,
              voucherDiscountAmount: pricing.voucherDiscountAmount,
              pointsRedeemed: pricing.pointsRedeemed,
              pointsDiscountAmount: pricing.pointsDiscountAmount,
              totalAmount: pricing.totalAmount,
              userVoucherId: pricing.appliedUserVoucher?.id ?? null,
              estimatedReadyAt,
              items: {
                create: pricing.pricedItems.map((i) => ({
                  menuId: i.menu.id,
                  quantity: i.quantity,
                  temperature: i.temperature,
                  size: i.size,
                  sweetness: i.sweetness,
                  customNotes: i.customNotes,
                  unitPrice: i.unitPrice,
                  subtotal: i.subtotal,
                })),
              },
            },
            include: {
              branch: true,
              items: { include: { menu: true } },
            },
          });
        }
      );

      const qrisPayload =
        body.paymentMethod === 'QRIS'
          ? await generateQrDataUrl(
              `QRIS:WANGSA:${createdOrder.orderNumber}:${createdOrder.totalAmount}`
            )
          : null;

      res.status(201).json({
        success: true,
        data: {
          order: createdOrder,
          paymentInstructions: {
            method: createdOrder.paymentMethod,
            provider: createdOrder.paymentProvider,
            amount: createdOrder.totalAmount,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
            qrisDataUrl: qrisPayload,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/:id/pay', requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { branch: true },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    if (
      order.userId !== req.auth!.userId &&
      req.auth!.role !== 'ADMIN' &&
      req.auth!.role !== 'STAFF'
    ) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    if (order.paymentStatus === 'PAID') {
      res.json({ success: true, data: { order, alreadyPaid: true } });
      return;
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        paidAt: new Date(),
      },
      include: {
        branch: true,
        items: { include: { menu: true } },
      },
    });

    const pointsResult = await awardPointsForPaidOrder(updated.id);

    const finalOrder = await prisma.order.findUniqueOrThrow({
      where: { id: updated.id },
      include: {
        branch: true,
        items: { include: { menu: true } },
      },
    });

    if (finalOrder.userId) {
      await createNotification({
        userId: finalOrder.userId,
        category: 'ORDER_STATUS',
        title: 'Pesananmu masuk!',
        body: `Pembayaran #${finalOrder.orderNumber} berhasil. Barista ${finalOrder.branch.shortName} siap meracik kopimu.`,
        actionUrl: `/orders/${finalOrder.id}`,
      });
    }

    sseHub.publish(`order:${finalOrder.id}`, 'status', {
      orderId: finalOrder.id,
      orderNumber: finalOrder.orderNumber,
      orderStatus: finalOrder.orderStatus,
      paymentStatus: finalOrder.paymentStatus,
      estimatedReadyAt: finalOrder.estimatedReadyAt,
    });

    res.json({
      success: true,
      data: {
        order: finalOrder,
        pointsEarned: pointsResult?.pointsEarned ?? 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter =
      typeof req.query.status === 'string' ? req.query.status.toLowerCase() : 'all';

    const statusWhere: Prisma.OrderWhereInput =
      filter === 'active'
        ? { orderStatus: { in: ['RECEIVED', 'PREPARING', 'READY'] } }
        : filter === 'completed'
        ? { orderStatus: { in: ['COMPLETED', 'CANCELLED'] } }
        : {};

    const orders = await prisma.order.findMany({
      where: {
        userId: req.auth!.userId,
        ...statusWhere,
      },
      include: {
        branch: true,
        items: { include: { menu: true } },
        review: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        branch: true,
        items: { include: { menu: true } },
        review: true,
        complaints: {
          orderBy: { createdAt: 'desc' },
        },
        userVoucher: { include: { voucher: true } },
      },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    if (
      order.userId !== req.auth!.userId &&
      req.auth!.role === 'CUSTOMER'
    ) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    res.json({
      success: true,
      data: {
        ...order,
        timeline: [
          {
            step: 1,
            key: 'RECEIVED',
            label: 'Pesanan diterima',
            timestamp: order.receivedAt,
            completed: true,
          },
          {
            step: 2,
            key: 'PREPARING',
            label: 'Sedang disiapkan',
            timestamp: order.preparingAt,
            completed: ['PREPARING', 'READY', 'COMPLETED'].includes(
              order.orderStatus
            ),
          },
          {
            step: 3,
            key: 'READY',
            label: 'Siap diambil',
            timestamp: order.readyAt,
            completed: ['READY', 'COMPLETED'].includes(order.orderStatus),
          },
          {
            step: 4,
            key: 'COMPLETED',
            label: 'Selesai',
            timestamp: order.completedAt,
            completed: order.orderStatus === 'COMPLETED',
          },
        ],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/stream', requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { branch: true },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }
    if (order.userId !== req.auth!.userId && req.auth!.role === 'CUSTOMER') {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(
      `event: status\ndata: ${JSON.stringify({
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        estimatedReadyAt: order.estimatedReadyAt,
        receivedAt: order.receivedAt,
        preparingAt: order.preparingAt,
        readyAt: order.readyAt,
        completedAt: order.completedAt,
      })}\n\n`
    );

    const unsubscribe = sseHub.subscribe(`order:${order.id}`, res);
    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('STAFF', 'ADMIN'),
  validate({ body: updateStatusSchema }),
  async (req, res, next) => {
    try {
      const { orderStatus } = req.body as z.infer<typeof updateStatusSchema>;
      const existing = await prisma.order.findUnique({
        where: { id: req.params.id },
        include: { branch: true },
      });

      if (!existing) {
        throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
      }

      const now = new Date();
      const statusTimestamps: Record<string, Date> = {};
      if (orderStatus === 'PREPARING' && !existing.preparingAt) {
        statusTimestamps.preparingAt = now;
      } else if (orderStatus === 'READY') {
        if (!existing.preparingAt) statusTimestamps.preparingAt = now;
        if (!existing.readyAt) statusTimestamps.readyAt = now;
      } else if (orderStatus === 'COMPLETED') {
        if (!existing.preparingAt) statusTimestamps.preparingAt = now;
        if (!existing.readyAt) statusTimestamps.readyAt = now;
        if (!existing.completedAt) statusTimestamps.completedAt = now;
      }

      const updated = await prisma.order.update({
        where: { id: existing.id },
        data: {
          orderStatus: orderStatus as OrderStatus,
          ...statusTimestamps,
        },
        include: { branch: true },
      });

      const statusMessages: Record<OrderStatus, { title: string; body: string }> = {
        RECEIVED: {
          title: 'Pesanan diterima',
          body: `Pesanan #${updated.orderNumber} sudah masuk antrean ${updated.branch.shortName}.`,
        },
        PREPARING: {
          title: 'Pesanan sedang disiapkan',
          body: `Barista ${updated.branch.shortName} sedang meracik kopimu.`,
        },
        READY: {
          title: 'Pesanan siap diambil!',
          body: `Kopimu #${updated.orderNumber} sudah siap di meja pickup ${updated.branch.shortName}.`,
        },
        COMPLETED: {
          title: 'Selamat menikmati!',
          body: `Pesanan #${updated.orderNumber} selesai. Jangan lupa beri ulasan ya!`,
        },
        CANCELLED: {
          title: 'Pesanan dibatalkan',
          body: `Pesanan #${updated.orderNumber} telah dibatalkan.`,
        },
      };

      if (updated.userId) {
        await createNotification({
          userId: updated.userId,
          category: 'ORDER_STATUS',
          title: statusMessages[updated.orderStatus].title,
          body: statusMessages[updated.orderStatus].body,
          actionUrl: `/orders/${updated.id}`,
        });
      }

      sseHub.publish(`order:${updated.id}`, 'status', {
        orderId: updated.id,
        orderNumber: updated.orderNumber,
        orderStatus: updated.orderStatus,
        receivedAt: updated.receivedAt,
        preparingAt: updated.preparingAt,
        readyAt: updated.readyAt,
        completedAt: updated.completedAt,
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
