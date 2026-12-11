import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { generateQrDataUrl } from '../utils/generators';
import { getTierProgress } from '../services/rfm.service';

const router = Router();

router.use(requireAuth);

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(8).max(20).optional(),
  preferredBranchId: z.string().uuid().optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

const preferencesSchema = z.object({
  drinkType: z.enum(['KOPI', 'NONKOPI', 'KEDUANYA']),
  sweetnessLevel: z.enum(['TANPA_GULA', 'SEDIKIT_MANIS', 'NORMAL', 'EKSTRA_MANIS']),
  favoriteCategory: z.enum([
    'KOPI_SUSU',
    'ESPRESSO',
    'SEDUH_MANUAL',
    'TEH',
    'COKELAT',
  ]),
  cafeActivity: z.enum([
    'KERJA_DARI_KAFE',
    'BELAJAR',
    'KUMPUL_TEMAN',
    'BAWA_PULANG',
  ]),
  favoriteTime: z.enum(['PAGI', 'SIANG', 'MALAM']),
  iceLevel: z.enum(['NORMAL', 'LESS_ICE', 'NO_ICE', 'HOT']).optional(),
  milkType: z.enum(['FRESH_MILK', 'OAT_MILK', 'SOY_MILK']).optional(),
});

const notificationSettingsSchema = z.object({
  notifyOrderStatus: z.boolean().optional(),
  notifyPromoRecommendation: z.boolean().optional(),
  notifyCommunityNews: z.boolean().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.auth!.userId },
      include: {
        preference: true,
        preferredBranch: true,
      },
    });
    const qrDataUrl = await generateQrDataUrl(user.memberQrCode);

    res.json({
      success: true,
      data: {
        id: user.id,
        memberCode: user.memberCode,
        memberQrCode: user.memberQrCode,
        qrDataUrl,
        referralCode: user.referralCode,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role,
        pointsBalance: user.pointsBalance,
        lifetimePoints: user.lifetimePoints,
        memberTier: user.memberTier,
        rfmSegment: user.rfmSegment,
        tierProgress: getTierProgress(user.lifetimePoints),
        preferredBranch: user.preferredBranch,
        preference: user.preference,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/', validate({ body: updateProfileSchema }), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof updateProfileSchema>;

    if (body.preferredBranchId) {
      const branch = await prisma.branch.findUnique({
        where: { id: body.preferredBranchId },
      });
      if (!branch) {
        throw new AppError('Branch not found', 404, 'BRANCH_NOT_FOUND');
      }
    }

    const updated = await prisma.user.update({
      where: { id: req.auth!.userId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.email !== undefined ? { email: body.email.toLowerCase() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.preferredBranchId !== undefined
          ? { preferredBranchId: body.preferredBranchId }
          : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
      },
      include: {
        preferredBranch: true,
        preference: true,
      },
    });

    res.json({
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        avatarUrl: updated.avatarUrl,
        preferredBranch: updated.preferredBranch,
        preference: updated.preference,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/preferences', async (req, res, next) => {
  try {
    const preference = await prisma.userPreference.findUnique({
      where: { userId: req.auth!.userId },
    });
    res.json({ success: true, data: preference });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/preferences',
  validate({ body: preferencesSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof preferencesSchema>;
      const preference = await prisma.userPreference.upsert({
        where: { userId: req.auth!.userId },
        update: body,
        create: {
          userId: req.auth!.userId,
          ...body,
        },
      });

      res.json({
        success: true,
        message: 'Selera barumu tersimpan.',
        data: preference,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/notifications',
  validate({ body: notificationSettingsSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof notificationSettingsSchema>;
      const user = await prisma.user.update({
        where: { id: req.auth!.userId },
        data: body,
        select: {
          notifyOrderStatus: true,
          notifyPromoRecommendation: true,
          notifyCommunityNews: true,
        },
      });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/referrals', async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.auth!.userId },
      select: { referralCode: true },
    });

    const referrals = await prisma.referral.findMany({
      where: { referrerId: req.auth!.userId },
      include: {
        referee: {
          select: { name: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const qualifiedCount = referrals.filter((r) => r.status === 'QUALIFIED').length;
    const target = env.loyalty.referralMilestoneTarget;

    res.json({
      success: true,
      data: {
        referralCode: user.referralCode,
        shareUrl: `https://wangsa.id/ajak/${user.referralCode}`,
        bonusPerReferral: env.loyalty.referralBonusPoints,
        milestoneTarget: target,
        milestoneBonusPoints: env.loyalty.referralMilestoneBonus,
        qualifiedCount,
        remainingForMilestone: Math.max(0, target - qualifiedCount),
        friends: referrals.map((r) => ({
          id: r.id,
          name: r.referee.name,
          status: r.status,
          pointsAwarded: r.pointsAwarded,
          qualifiedAt: r.qualifiedAt,
          joinedAt: r.referee.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
