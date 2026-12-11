import { Router } from 'express';
import { ComplaintStatus, MemberTier, RfmSegment } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { recalculateAllRfmSegments } from '../services/rfm.service';
import { createNotification } from '../services/notification.service';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

const campaignSchema = z.object({
  title: z.string().min(3).max(120),
  message: z.string().min(5).max(500),
  targetSegment: z.enum(['ALL', 'NEW', 'LOYAL', 'AT_RISK', 'DORMANT']),
  voucherId: z.string().uuid().optional(),
});

const updateComplaintSchema = z.object({
  status: z.enum(['SUBMITTED', 'IN_PROGRESS', 'RESOLVED']),
  replyMessage: z.string().min(2).max(1000).optional(),
});

const replyReviewSchema = z.object({
  adminReply: z.string().min(2).max(1000),
});

const createMenuSchema = z.object({
  sku: z.string().min(3).max(40),
  name: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
  category: z.enum(['KOPI', 'NONKOPI', 'SIGNATURE', 'TEH', 'CAMILAN']),
  subCategory: z.enum([
    'KOPI_SUSU',
    'ESPRESSO',
    'SEDUH_MANUAL',
    'TEH',
    'COKELAT',
    'BAKERY',
  ]),
  badge: z.enum(['TERLARIS', 'FAVORIT', 'BARU']).nullable().optional(),
  basePrice: z.number().int().positive(),
  largeSizeUpcharge: z.number().int().min(0).default(5000),
  supportsHot: z.boolean().default(true),
  supportsIced: z.boolean().default(true),
  supportsSweetness: z.boolean().default(true),
  flavorTags: z.string().default('kopi'),
  imageUrl: z.string().url().optional(),
});

const createVoucherSchema = z.object({
  promoCode: z.string().min(3).max(40),
  title: z.string().min(3).max(120),
  label: z.string().min(2).max(60),
  description: z.string().min(5).max(500),
  terms: z.string().min(5).max(500),
  rewardType: z.enum([
    'PERCENT_DISCOUNT',
    'FIXED_DISCOUNT',
    'FREE_ITEM',
    'FREE_UPSIZE',
    'WELCOME',
  ]),
  discountPercent: z.number().int().min(1).max(100).optional(),
  maxDiscountAmount: z.number().int().positive().optional(),
  fixedDiscountAmount: z.number().int().positive().optional(),
  minOrderAmount: z.number().int().min(0).default(0),
  pointsRequired: z.number().int().min(0).default(0),
  targetSegment: z.enum(['ALL', 'NEW', 'LOYAL', 'AT_RISK', 'DORMANT']).default('ALL'),
  validDaysAfterClaim: z.number().int().min(1).max(365).default(7),
  isRedeemable: z.boolean().default(true),
});

router.get('/analytics/overview', async (_req, res, next) => {
  try {
    const [orders, customers, reviews, complaints, branches] = await Promise.all([
      prisma.order.findMany({
        where: { paymentStatus: 'PAID', orderStatus: { not: 'CANCELLED' } },
        select: {
          id: true,
          userId: true,
          branchId: true,
          orderChannel: true,
          totalAmount: true,
          receivedAt: true,
          readyAt: true,
        },
      }),
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        select: {
          id: true,
          rfmSegment: true,
          memberTier: true,
          rfmFrequency: true,
        },
      }),
      prisma.review.findMany({
        select: { csatScore: true, cesScore: true, overallRating: true },
      }),
      prisma.complaintTicket.findMany({
        select: { status: true, category: true },
      }),
      prisma.branch.findMany({
        select: { id: true, shortName: true, branchName: true },
      }),
    ]);

    const totalRevenue = orders.reduce((s, o) => s + o.totalAmount, 0);
    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    const repeatCustomers = customers.filter((c) => c.rfmFrequency >= 2).length;
    const repeatPurchaseRate =
      customers.length > 0
        ? Math.round((repeatCustomers / customers.length) * 1000) / 10
        : 0;

    const avgCsat =
      reviews.length > 0
        ? Math.round(
            (reviews.reduce((s, r) => s + r.csatScore, 0) / reviews.length) * 100
          ) / 100
        : 0;
    const avgCes =
      reviews.length > 0
        ? Math.round(
            (reviews.reduce((s, r) => s + r.cesScore, 0) / reviews.length) * 100
          ) / 100
        : 0;

    const waitSamples = orders.filter((o) => o.readyAt);
    const avgWaitMinutes =
      waitSamples.length > 0
        ? Math.round(
            (waitSamples.reduce(
              (s, o) => s + (o.readyAt!.getTime() - o.receivedAt.getTime()) / 60000,
              0
            ) /
              waitSamples.length) *
              10
          ) / 10
        : 0;

    const byChannel = orders.reduce<Record<string, { count: number; revenue: number }>>(
      (acc, o) => {
        if (!acc[o.orderChannel]) acc[o.orderChannel] = { count: 0, revenue: 0 };
        acc[o.orderChannel].count += 1;
        acc[o.orderChannel].revenue += o.totalAmount;
        return acc;
      },
      {}
    );

    const branchMap = new Map(branches.map((b) => [b.id, b.shortName]));
    const byBranch = orders.reduce<Record<string, { branchName: string; count: number; revenue: number }>>(
      (acc, o) => {
        if (!acc[o.branchId]) {
          acc[o.branchId] = {
            branchName: branchMap.get(o.branchId) ?? o.branchId,
            count: 0,
            revenue: 0,
          };
        }
        acc[o.branchId].count += 1;
        acc[o.branchId].revenue += o.totalAmount;
        return acc;
      },
      {}
    );

    const rfmDistribution = customers.reduce<Record<string, number>>((acc, c) => {
      acc[c.rfmSegment] = (acc[c.rfmSegment] ?? 0) + 1;
      return acc;
    }, {});

    const tierDistribution = customers.reduce<Record<string, number>>((acc, c) => {
      acc[c.memberTier] = (acc[c.memberTier] ?? 0) + 1;
      return acc;
    }, {});

    const openComplaints = complaints.filter((c) => c.status !== 'RESOLVED').length;

    res.json({
      success: true,
      data: {
        kpis: {
          totalRevenue,
          totalOrders,
          avgOrderValue,
          totalCustomers: customers.length,
          repeatPurchaseRatePercent: repeatPurchaseRate,
          avgCsat,
          avgCes,
          avgWaitMinutes,
          openComplaints,
        },
        byChannel,
        byBranch: Object.values(byBranch),
        rfmDistribution,
        tierDistribution,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Automated Daily Finance Reconciliation Report (replaces manual WA / daily report book)
router.get('/reports/daily-finance', async (req, res, next) => {
  try {
    const dateStr =
      typeof req.query.date === 'string'
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const format =
      typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';

    const start = new Date(`${dateStr}T00:00:00.000Z`);
    const end = new Date(`${dateStr}T23:59:59.999Z`);

    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: 'PAID',
        paidAt: { gte: start, lte: end },
      },
      include: {
        branch: { select: { code: true, shortName: true } },
      },
      orderBy: { paidAt: 'asc' },
    });

    const summaryByBranchAndMethod: Record<
      string,
      {
        branchCode: string;
        branchName: string;
        paymentMethod: string;
        orderCount: number;
        grossSales: number;
        discounts: number;
        netSales: number;
      }
    > = {};

    for (const o of orders) {
      const key = `${o.branch.code}:${o.paymentMethod}`;
      if (!summaryByBranchAndMethod[key]) {
        summaryByBranchAndMethod[key] = {
          branchCode: o.branch.code,
          branchName: o.branch.shortName,
          paymentMethod: o.paymentMethod,
          orderCount: 0,
          grossSales: 0,
          discounts: 0,
          netSales: 0,
        };
      }
      const row = summaryByBranchAndMethod[key];
      row.orderCount += 1;
      row.grossSales += o.subtotalAmount;
      row.discounts += o.voucherDiscountAmount + o.pointsDiscountAmount;
      row.netSales += o.totalAmount;
    }

    const rows = Object.values(summaryByBranchAndMethod);

    if (format === 'csv') {
      const header =
        'date,branchCode,branchName,paymentMethod,orderCount,grossSales,discounts,netSales\n';
      const csvBody = rows
        .map(
          (r) =>
            `${dateStr},${r.branchCode},"${r.branchName}",${r.paymentMethod},${r.orderCount},${r.grossSales},${r.discounts},${r.netSales}`
        )
        .join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="wangsa-daily-finance-${dateStr}.csv"`
      );
      res.send(header + csvBody);
      return;
    }

    res.json({
      success: true,
      data: {
        date: dateStr,
        totalOrders: orders.length,
        totalNetSales: rows.reduce((s, r) => s + r.netSales, 0),
        breakdown: rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/segments', async (req, res, next) => {
  try {
    const segment =
      typeof req.query.segment === 'string'
        ? (req.query.segment.toUpperCase() as RfmSegment)
        : undefined;
    const tier =
      typeof req.query.tier === 'string'
        ? (req.query.tier.toUpperCase() as MemberTier)
        : undefined;

    const customers = await prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
        ...(segment ? { rfmSegment: segment } : {}),
        ...(tier ? { memberTier: tier } : {}),
      },
      select: {
        id: true,
        memberCode: true,
        name: true,
        email: true,
        phone: true,
        pointsBalance: true,
        lifetimePoints: true,
        memberTier: true,
        rfmSegment: true,
        rfmRecencyDays: true,
        rfmFrequency: true,
        rfmMonetary: true,
        lastOrderAt: true,
      },
      orderBy: { rfmMonetary: 'desc' },
    });

    res.json({ success: true, data: customers });
  } catch (err) {
    next(err);
  }
});

router.post('/customers/recalculate-rfm', async (_req, res, next) => {
  try {
    const updated = await recalculateAllRfmSegments();
    res.json({
      success: true,
      data: { recalculatedCount: updated.length, customers: updated },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/campaigns',
  validate({ body: campaignSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof campaignSchema>;

      const targetCustomers = await prisma.user.findMany({
        where: {
          role: 'CUSTOMER',
          ...(body.targetSegment !== 'ALL'
            ? { rfmSegment: body.targetSegment as RfmSegment }
            : {}),
        },
        select: { id: true },
      });

      let delivered = 0;
      for (const c of targetCustomers) {
        const notif = await createNotification({
          userId: c.id,
          category: 'PROMO_RECOMMENDATION',
          title: body.title,
          body: body.message,
          actionUrl: body.voucherId ? '/vouchers' : '/menu',
        });
        if (notif) delivered += 1;
      }

      const campaign = await prisma.campaign.create({
        data: {
          title: body.title,
          message: body.message,
          targetSegment: body.targetSegment,
          voucherId: body.voucherId ?? null,
          sentCount: delivered,
          createdById: req.auth!.userId,
        },
      });

      res.status(201).json({ success: true, data: campaign });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/complaints', async (req, res, next) => {
  try {
    const status =
      typeof req.query.status === 'string'
        ? (req.query.status.toUpperCase() as ComplaintStatus)
        : undefined;

    const tickets = await prisma.complaintTicket.findMany({
      where: status ? { status } : {},
      include: {
        user: { select: { id: true, name: true, memberCode: true, phone: true } },
        order: { select: { id: true, orderNumber: true } },
        branch: { select: { id: true, shortName: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/complaints/:id',
  validate({ body: updateComplaintSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof updateComplaintSchema>;
      const ticket = await prisma.complaintTicket.findUnique({
        where: { id: req.params.id },
      });
      if (!ticket) {
        throw new AppError('Complaint ticket not found', 404, 'TICKET_NOT_FOUND');
      }

      const now = new Date();
      const updated = await prisma.complaintTicket.update({
        where: { id: ticket.id },
        data: {
          status: body.status,
          ...(body.status === 'IN_PROGRESS' && !ticket.inProgressAt
            ? { inProgressAt: now }
            : {}),
          ...(body.status === 'RESOLVED'
            ? {
                inProgressAt: ticket.inProgressAt ?? now,
                resolvedAt: now,
              }
            : {}),
        },
      });

      if (body.replyMessage) {
        await prisma.complaintMessage.create({
          data: {
            ticketId: ticket.id,
            senderRole: 'ADMIN',
            senderName: 'TIM WANGSA',
            message: body.replyMessage,
          },
        });
      }

      await createNotification({
        userId: ticket.userId,
        category: 'ORDER_STATUS',
        title: `Pembaruan keluhan #${ticket.ticketNumber}`,
        body:
          body.replyMessage ??
          `Status keluhan kamu kini: ${body.status === 'RESOLVED' ? 'Selesai' : 'Sedang ditangani'}.`,
        actionUrl: `/complaints/${ticket.id}`,
      });

      const full = await prisma.complaintTicket.findUniqueOrThrow({
        where: { id: updated.id },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });

      res.json({ success: true, data: full });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/reviews/:id/reply',
  validate({ body: replyReviewSchema }),
  async (req, res, next) => {
    try {
      const { adminReply } = req.body as z.infer<typeof replyReviewSchema>;
      const updated = await prisma.review.update({
        where: { id: req.params.id },
        data: {
          adminReply,
          repliedAt: new Date(),
        },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/menu', validate({ body: createMenuSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createMenuSchema>;
    const created = await prisma.menuItem.create({ data: body });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/menu/:id', async (req, res, next) => {
  try {
    const updated = await prisma.menuItem.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/vouchers',
  validate({ body: createVoucherSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createVoucherSchema>;
      const created = await prisma.voucher.create({ data: body });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
