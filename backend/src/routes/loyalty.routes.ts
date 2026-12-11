import { Router } from 'express';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import {
  redeemRewardVoucher,
  TIER_BENEFITS,
} from '../services/loyalty.service';
import { getTierProgress } from '../services/rfm.service';

const router = Router();

router.use(requireAuth);

router.get('/summary', async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.auth!.userId },
    });

    const recentTransactions = await prisma.pointTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const tierProgress = getTierProgress(user.lifetimePoints);

    res.json({
      success: true,
      data: {
        memberCode: user.memberCode,
        memberSinceYear: user.createdAt.getFullYear(),
        pointsBalance: user.pointsBalance,
        lifetimePoints: user.lifetimePoints,
        memberTier: user.memberTier,
        tierProgress,
        currentTierBenefits: TIER_BENEFITS[user.memberTier],
        allTiers: Object.entries(TIER_BENEFITS).map(([key, val]) => ({
          tier: key,
          ...val,
        })),
        recentTransactions,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/rewards', async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.auth!.userId },
      select: { pointsBalance: true },
    });

    const rewards = await prisma.voucher.findMany({
      where: { isActive: true, isRedeemable: true },
      orderBy: { pointsRequired: 'asc' },
    });

    res.json({
      success: true,
      data: {
        pointsBalance: user.pointsBalance,
        rewards: rewards.map((r) => ({
          ...r,
          canRedeem: user.pointsBalance >= r.pointsRequired,
          shortfall: Math.max(0, r.pointsRequired - user.pointsBalance),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/rewards/:voucherId/redeem', async (req, res, next) => {
  try {
    const result = await redeemRewardVoucher(
      req.auth!.userId,
      req.params.voucherId
    );
    res.status(201).json({
      success: true,
      message: 'Hadiahmu siap dinikmati.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/vouchers', async (req, res, next) => {
  try {
    const status =
      typeof req.query.status === 'string'
        ? req.query.status.toUpperCase()
        : undefined;

    const now = new Date();
    // Auto-mark expired active vouchers
    await prisma.userVoucher.updateMany({
      where: {
        userId: req.auth!.userId,
        status: 'ACTIVE',
        expiredAt: { lte: now },
      },
      data: { status: 'EXPIRED' },
    });

    const vouchers = await prisma.userVoucher.findMany({
      where: {
        userId: req.auth!.userId,
        ...(status === 'ACTIVE' || status === 'USED' || status === 'EXPIRED'
          ? { status }
          : {}),
      },
      include: { voucher: true },
      orderBy: { redeemedAt: 'desc' },
    });

    res.json({ success: true, data: vouchers });
  } catch (err) {
    next(err);
  }
});

router.get('/points-history', async (req, res, next) => {
  try {
    const transactions = await prisma.pointTransaction.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: transactions });
  } catch (err) {
    next(err);
  }
});

export default router;
