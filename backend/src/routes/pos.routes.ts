import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { generateOrderNumber } from '../utils/generators';
import { awardPointsForPaidOrder } from '../services/loyalty.service';
import { createNotification } from '../services/notification.service';

const router = Router();

router.use(requireAuth, requireRole('STAFF', 'ADMIN'));

const posTransactionSchema = z.object({
  branchId: z.string().uuid(),
  memberQrOrCode: z.string().min(3).optional(),
  paymentMethod: z
    .enum(['QRIS', 'EWALLET', 'BANK_TRANSFER', 'CASH_AT_OUTLET'])
    .default('CASH_AT_OUTLET'),
  paymentProvider: z.string().max(40).optional(),
  items: z
    .array(
      z.object({
        menuId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        temperature: z.enum(['PANAS', 'DINGIN']).optional(),
        size: z.enum(['REGULER', 'BESAR']).optional(),
        sweetness: z.enum(['TANPA_GULA', 'SEDIKIT', 'NORMAL', 'EKSTRA']).optional(),
        customNotes: z.string().max(250).optional(),
      })
    )
    .min(1),
  userVoucherId: z.string().uuid().optional(),
});

router.get('/member-lookup', async (req, res, next) => {
  try {
    const raw = typeof req.query.qr === 'string' ? req.query.qr.trim() : '';
    if (!raw) {
      throw new AppError('Query parameter qr is required', 400, 'MISSING_QR');
    }

    const normalizedCode = raw.startsWith('WANGSA:MEMBER:')
      ? raw.replace('WANGSA:MEMBER:', '')
      : raw;

    const customer = await prisma.user.findFirst({
      where: {
        role: 'CUSTOMER',
        OR: [
          { memberQrCode: raw },
          { memberCode: normalizedCode },
          { phone: raw },
          { email: raw.toLowerCase() },
        ],
      },
      include: {
        preference: true,
        userVouchers: {
          where: { status: 'ACTIVE', expiredAt: { gt: new Date() } },
          include: { voucher: true },
        },
      },
    });

    if (!customer) {
      throw new AppError('Customer member QR not found', 404, 'MEMBER_NOT_FOUND');
    }

    res.json({
      success: true,
      data: {
        id: customer.id,
        memberCode: customer.memberCode,
        memberQrCode: customer.memberQrCode,
        name: customer.name,
        phone: customer.phone,
        memberTier: customer.memberTier,
        rfmSegment: customer.rfmSegment,
        pointsBalance: customer.pointsBalance,
        preference: customer.preference,
        activeVouchers: customer.userVouchers,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/queue', async (req, res, next) => {
  try {
    const branchId =
      typeof req.query.branchId === 'string' ? req.query.branchId : undefined;

    const queue = await prisma.order.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        orderStatus: { in: ['RECEIVED', 'PREPARING', 'READY'] },
      },
      include: {
        branch: true,
        user: {
          select: { id: true, name: true, memberCode: true, memberTier: true },
        },
        items: { include: { menu: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/transactions',
  validate({ body: posTransactionSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof posTransactionSchema>;

      const branch = await prisma.branch.findUnique({
        where: { id: body.branchId },
      });
      if (!branch) {
        throw new AppError('Branch not found', 404, 'BRANCH_NOT_FOUND');
      }

      let customer = null;
      if (body.memberQrOrCode) {
        const clean = body.memberQrOrCode.replace('WANGSA:MEMBER:', '').trim();
        customer = await prisma.user.findFirst({
          where: {
            OR: [{ memberQrCode: body.memberQrOrCode }, { memberCode: clean }],
          },
        });
        if (!customer) {
          throw new AppError('Member QR not found', 404, 'MEMBER_NOT_FOUND');
        }
      }

      const menuIds = [...new Set(body.items.map((i) => i.menuId))];
      const menus = await prisma.menuItem.findMany({
        where: { id: { in: menuIds } },
      });
      const menuMap = new Map(menus.map((m) => [m.id, m]));

      let subtotalAmount = 0;
      const orderItems = body.items.map((item) => {
        const menu = menuMap.get(item.menuId);
        if (!menu) {
          throw new AppError(`Menu ${item.menuId} not found`, 404, 'MENU_NOT_FOUND');
        }
        const unitPrice =
          menu.basePrice + (item.size === 'BESAR' ? menu.largeSizeUpcharge : 0);
        const subtotal = unitPrice * item.quantity;
        subtotalAmount += subtotal;
        return {
          menuId: menu.id,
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
      if (body.userVoucherId && customer) {
        const uv = await prisma.userVoucher.findFirst({
          where: {
            id: body.userVoucherId,
            userId: customer.id,
            status: 'ACTIVE',
            expiredAt: { gt: new Date() },
          },
          include: { voucher: true },
        });
        if (!uv) {
          throw new AppError('Voucher is invalid or expired', 400, 'VOUCHER_INVALID');
        }
        if (uv.voucher.discountPercent) {
          const raw = Math.floor((subtotalAmount * uv.voucher.discountPercent) / 100);
          voucherDiscountAmount = uv.voucher.maxDiscountAmount
            ? Math.min(raw, uv.voucher.maxDiscountAmount)
            : raw;
        } else if (uv.voucher.fixedDiscountAmount) {
          voucherDiscountAmount = Math.min(
            subtotalAmount,
            uv.voucher.fixedDiscountAmount
          );
        }
        await prisma.userVoucher.update({
          where: { id: uv.id },
          data: { status: 'USED', usedAt: new Date() },
        });
      }

      const totalAmount = Math.max(0, subtotalAmount - voucherDiscountAmount);
      const now = new Date();

      const order = await prisma.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: customer?.id ?? null,
          branchId: branch.id,
          orderChannel: 'POS',
          orderStatus: 'RECEIVED',
          paymentMethod: body.paymentMethod,
          paymentProvider: body.paymentProvider ?? body.paymentMethod,
          paymentStatus: 'PAID',
          paidAt: now,
          subtotalAmount,
          voucherDiscountAmount,
          totalAmount,
          userVoucherId: body.userVoucherId ?? null,
          estimatedReadyAt: new Date(
            now.getTime() + branch.estimatedPrepMinutes * 60 * 1000
          ),
          items: { create: orderItems },
        },
        include: {
          branch: true,
          items: { include: { menu: true } },
        },
      });

      let pointsEarned = 0;
      if (customer) {
        const pointsResult = await awardPointsForPaidOrder(order.id);
        pointsEarned = pointsResult?.pointsEarned ?? 0;

        await createNotification({
          userId: customer.id,
          category: 'ORDER_STATUS',
          title: 'Transaksi kasir tercatat',
          body: `Pesanan #${order.orderNumber} di ${branch.shortName} berhasil disinkronkan (+${pointsEarned} poin).`,
          actionUrl: `/orders/${order.id}`,
        });
      }

      res.status(201).json({
        success: true,
        data: {
          order,
          pointsEarned,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
