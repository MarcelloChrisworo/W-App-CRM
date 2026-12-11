import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { generateTicketNumber } from '../utils/generators';

const router = Router();

router.use(requireAuth);

const createReviewSchema = z.object({
  orderId: z.string().uuid(),
  overallRating: z.number().int().min(1).max(5),
  productQualityScore: z.number().int().min(1).max(5),
  serviceQualityScore: z.number().int().min(1).max(5),
  waitTimeScore: z.number().int().min(1).max(5),
  csatScore: z.number().int().min(1).max(5),
  cesScore: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

const createComplaintSchema = z.object({
  orderId: z.string().uuid(),
  category: z.enum([
    'ORDER_ISSUE',
    'PRODUCT_QUALITY',
    'PAYMENT',
    'STAFF_SERVICE',
    'OTHER',
  ]),
  description: z.string().min(5).max(2000),
  attachmentUrl: z.string().url().optional(),
});

const complaintMessageSchema = z.object({
  message: z.string().min(1).max(1000),
});

router.post(
  '/reviews',
  validate({ body: createReviewSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createReviewSchema>;

      const order = await prisma.order.findUnique({
        where: { id: body.orderId },
      });
      if (!order || order.userId !== req.auth!.userId) {
        throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
      }

      const existing = await prisma.review.findUnique({
        where: { orderId: order.id },
      });
      if (existing) {
        throw new AppError(
          'Review already submitted for this order',
          409,
          'REVIEW_EXISTS'
        );
      }

      const review = await prisma.review.create({
        data: {
          orderId: order.id,
          userId: req.auth!.userId,
          branchId: order.branchId,
          overallRating: body.overallRating,
          productQualityScore: body.productQualityScore,
          serviceQualityScore: body.serviceQualityScore,
          waitTimeScore: body.waitTimeScore,
          csatScore: body.csatScore,
          cesScore: body.cesScore,
          comment: body.comment ?? null,
        },
        include: {
          order: { select: { orderNumber: true } },
          branch: { select: { shortName: true } },
        },
      });

      res.status(201).json({
        success: true,
        message: 'Terima kasih atas ulasanmu!',
        data: review,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/reviews', async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.auth!.userId },
      include: {
        order: { select: { id: true, orderNumber: true, createdAt: true } },
        branch: { select: { id: true, shortName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/complaints',
  validate({ body: createComplaintSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createComplaintSchema>;

      const order = await prisma.order.findUnique({
        where: { id: body.orderId },
      });
      if (!order || order.userId !== req.auth!.userId) {
        throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
      }

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: req.auth!.userId },
        select: { name: true },
      });

      const ticket = await prisma.complaintTicket.create({
        data: {
          ticketNumber: generateTicketNumber(),
          orderId: order.id,
          userId: req.auth!.userId,
          branchId: order.branchId,
          category: body.category,
          description: body.description,
          attachmentUrl: body.attachmentUrl ?? null,
          status: 'SUBMITTED',
          messages: {
            create: {
              senderRole: 'CUSTOMER',
              senderName: user.name,
              message: body.description,
            },
          },
        },
        include: {
          order: { select: { id: true, orderNumber: true } },
          branch: { select: { id: true, shortName: true } },
          messages: { orderBy: { createdAt: 'asc' } },
        },
      });

      res.status(201).json({
        success: true,
        message: 'Keluhan berhasil diterima. Tim Wangsa akan merespons maksimal 1×24 jam.',
        data: ticket,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/complaints', async (req, res, next) => {
  try {
    const tickets = await prisma.complaintTicket.findMany({
      where: { userId: req.auth!.userId },
      include: {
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

router.get('/complaints/:id', async (req, res, next) => {
  try {
    const ticket = await prisma.complaintTicket.findUnique({
      where: { id: req.params.id },
      include: {
        order: { select: { id: true, orderNumber: true } },
        branch: { select: { id: true, shortName: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!ticket) {
      throw new AppError('Complaint ticket not found', 404, 'TICKET_NOT_FOUND');
    }
    if (ticket.userId !== req.auth!.userId && req.auth!.role === 'CUSTOMER') {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    res.json({
      success: true,
      data: {
        ...ticket,
        timeline: [
          {
            step: 1,
            key: 'SUBMITTED',
            label: 'Terkirim',
            timestamp: ticket.submittedAt,
            completed: true,
          },
          {
            step: 2,
            key: 'IN_PROGRESS',
            label: 'Sedang ditangani',
            timestamp: ticket.inProgressAt,
            completed: ['IN_PROGRESS', 'RESOLVED'].includes(ticket.status),
          },
          {
            step: 3,
            key: 'RESOLVED',
            label: 'Selesai',
            timestamp: ticket.resolvedAt,
            completed: ticket.status === 'RESOLVED',
          },
        ],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/complaints/:id/messages',
  validate({ body: complaintMessageSchema }),
  async (req, res, next) => {
    try {
      const { message } = req.body as z.infer<typeof complaintMessageSchema>;
      const ticket = await prisma.complaintTicket.findUnique({
        where: { id: req.params.id },
      });
      if (!ticket || ticket.userId !== req.auth!.userId) {
        throw new AppError('Complaint ticket not found', 404, 'TICKET_NOT_FOUND');
      }

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: req.auth!.userId },
        select: { name: true },
      });

      const created = await prisma.complaintMessage.create({
        data: {
          ticketId: ticket.id,
          senderRole: 'CUSTOMER',
          senderName: user.name,
          message,
        },
      });

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
