import { MemberTier, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { generateRewardCode } from '../utils/generators';
import { computeMemberTier, recalculateCustomerRfm } from './rfm.service';
import { createNotification } from './notification.service';

export const TIER_BENEFITS: Record<
  MemberTier,
  { name: string; minPoints: number; benefits: string[] }
> = {
  BRONZE: {
    name: 'Bronze',
    minPoints: 0,
    benefits: [
      '1 poin setiap belanja Rp1.000',
      'Voucher sambutan 50% untuk pesanan pertama',
    ],
  },
  SILVER: {
    name: 'Silver',
    minPoints: 100,
    benefits: [
      '1 poin setiap belanja Rp1.000',
      'Hadiah ulang tahun spesial',
      'Akses awal menu & promo baru',
    ],
  },
  GOLD: {
    name: 'Gold',
    minPoints: 500,
    benefits: [
      '1 poin setiap belanja Rp1.000',
      'Hadiah ulang tahun spesial',
      'Akses awal menu & promo baru',
      'Gratis naik ukuran 1× setiap bulan',
    ],
  },
  PLATINUM: {
    name: 'Platinum',
    minPoints: 1000,
    benefits: [
      '1 poin setiap belanja Rp1.000',
      'Hadiah ulang tahun spesial & minuman gratis',
      'Prioritas antrean & akses event komunitas Wangsa',
    ],
  },
};

export async function grantWelcomeVoucher(userId: string) {
  const welcomeVoucher = await prisma.voucher.findFirst({
    where: {
      rewardType: 'WELCOME',
      isActive: true,
    },
  });

  if (!welcomeVoucher) return null;

  const expiredAt = new Date();
  expiredAt.setDate(expiredAt.getDate() + welcomeVoucher.validDaysAfterClaim);

  const userVoucher = await prisma.userVoucher.create({
    data: {
      userId,
      voucherId: welcomeVoucher.id,
      rewardCode: generateRewardCode(),
      status: 'ACTIVE',
      expiredAt,
    },
    include: { voucher: true },
  });

  await createNotification({
    userId,
    category: 'PROMO_RECOMMENDATION',
    title: 'Voucher sambutan menunggumu',
    body: `${welcomeVoucher.title} untuk pesanan pertamamu. Berlaku ${welcomeVoucher.validDaysAfterClaim} hari.`,
    actionUrl: '/vouchers',
  });

  return userVoucher;
}

export async function awardPointsForPaidOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: true,
      branch: true,
    },
  });

  if (!order || !order.userId || !order.user) {
    return null;
  }

  // Idempotency guard: if points already awarded for this order, do not duplicate
  if (order.pointsEarned > 0) {
    return { pointsEarned: order.pointsEarned, alreadyAwarded: true };
  }

  const pointsEarned = Math.floor(order.totalAmount / env.loyalty.pointsPerIdr);
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + env.loyalty.pointsExpiryMonths);

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const freshUser = await tx.user.findUniqueOrThrow({
      where: { id: order.userId! },
    });

    const newBalance = freshUser.pointsBalance + pointsEarned;
    const newLifetime = freshUser.lifetimePoints + pointsEarned;
    const newTier = computeMemberTier(newLifetime);

    await tx.order.update({
      where: { id: order.id },
      data: { pointsEarned },
    });

    if (pointsEarned > 0) {
      await tx.user.update({
        where: { id: freshUser.id },
        data: {
          pointsBalance: newBalance,
          lifetimePoints: newLifetime,
          memberTier: newTier,
        },
      });

      await tx.pointTransaction.create({
        data: {
          userId: freshUser.id,
          type: 'EARN_ORDER',
          pointsDelta: pointsEarned,
          balanceAfter: newBalance,
          description: `Poin pesanan #${order.orderNumber} (${order.branch.shortName})`,
          referenceId: order.id,
          expiresAt,
        },
      });
    }

    // Check referral qualification on first paid order
    const pendingReferral = await tx.referral.findUnique({
      where: { refereeId: freshUser.id },
      include: { referrer: true },
    });

    if (pendingReferral && pendingReferral.status === 'REGISTERED') {
      const bonus = env.loyalty.referralBonusPoints;

      await tx.referral.update({
        where: { id: pendingReferral.id },
        data: {
          status: 'QUALIFIED',
          pointsAwarded: bonus,
          qualifiedAt: new Date(),
        },
      });

      // Award referee
      const latestReferee = await tx.user.findUniqueOrThrow({
        where: { id: freshUser.id },
      });
      const refereeNewBal = latestReferee.pointsBalance + bonus;
      const refereeNewLife = latestReferee.lifetimePoints + bonus;
      await tx.user.update({
        where: { id: freshUser.id },
        data: {
          pointsBalance: refereeNewBal,
          lifetimePoints: refereeNewLife,
          memberTier: computeMemberTier(refereeNewLife),
        },
      });
      await tx.pointTransaction.create({
        data: {
          userId: freshUser.id,
          type: 'REFERRAL_BONUS',
          pointsDelta: bonus,
          balanceAfter: refereeNewBal,
          description: `Bonus referral transaksi pertama (kode ${pendingReferral.referrer.referralCode})`,
          referenceId: pendingReferral.id,
          expiresAt,
        },
      });

      // Award referrer
      const referrerNewBal = pendingReferral.referrer.pointsBalance + bonus;
      const referrerNewLife = pendingReferral.referrer.lifetimePoints + bonus;
      await tx.user.update({
        where: { id: pendingReferral.referrerId },
        data: {
          pointsBalance: referrerNewBal,
          lifetimePoints: referrerNewLife,
          memberTier: computeMemberTier(referrerNewLife),
        },
      });
      await tx.pointTransaction.create({
        data: {
          userId: pendingReferral.referrerId,
          type: 'REFERRAL_BONUS',
          pointsDelta: bonus,
          balanceAfter: referrerNewBal,
          description: `${freshUser.name} melakukan transaksi pertama`,
          referenceId: pendingReferral.id,
          expiresAt,
        },
      });

      // Check milestone bonus (e.g., 5 qualified friends -> +100 pts)
      const qualifiedCount = await tx.referral.count({
        where: {
          referrerId: pendingReferral.referrerId,
          status: 'QUALIFIED',
        },
      });

      if (qualifiedCount === env.loyalty.referralMilestoneTarget) {
        const milestoneBonus = env.loyalty.referralMilestoneBonus;
        const referrerAfter = await tx.user.findUniqueOrThrow({
          where: { id: pendingReferral.referrerId },
        });
        const mBal = referrerAfter.pointsBalance + milestoneBonus;
        const mLife = referrerAfter.lifetimePoints + milestoneBonus;
        await tx.user.update({
          where: { id: pendingReferral.referrerId },
          data: {
            pointsBalance: mBal,
            lifetimePoints: mLife,
            memberTier: computeMemberTier(mLife),
          },
        });
        await tx.pointTransaction.create({
          data: {
            userId: pendingReferral.referrerId,
            type: 'REFERRAL_MILESTONE',
            pointsDelta: milestoneBonus,
            balanceAfter: mBal,
            description: `Bonus milestone ${env.loyalty.referralMilestoneTarget} teman berhasil transaksi`,
            referenceId: pendingReferral.id,
            expiresAt,
          },
        });
      }
    }
  });

  // Notify referrer outside transaction if referral qualified
  const qualifiedReferral = await prisma.referral.findUnique({
    where: { refereeId: order.userId },
  });
  if (
    qualifiedReferral &&
    qualifiedReferral.status === 'QUALIFIED' &&
    qualifiedReferral.qualifiedAt &&
    Date.now() - qualifiedReferral.qualifiedAt.getTime() < 15000
  ) {
    await createNotification({
      userId: qualifiedReferral.referrerId,
      category: 'COMMUNITY_NEWS',
      title: 'Temanmu berhasil bergabung',
      body: `${order.user.name} sudah melakukan transaksi pertama. ${env.loyalty.referralBonusPoints} poin referral sudah masuk.`,
      actionUrl: '/referrals',
    });
  }

  await recalculateCustomerRfm(order.userId);
  return { pointsEarned, alreadyAwarded: false };
}

export async function redeemRewardVoucher(userId: string, voucherId: string) {
  const voucher = await prisma.voucher.findUnique({
    where: { id: voucherId },
  });

  if (!voucher || !voucher.isActive || !voucher.isRedeemable) {
    throw new AppError('Reward voucher is not available', 404, 'REWARD_NOT_FOUND');
  }

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
    });

    if (user.pointsBalance < voucher.pointsRequired) {
      throw new AppError(
        'Poinmu belum cukup untuk hadiah ini.',
        400,
        'INSUFFICIENT_POINTS',
        {
          currentBalance: user.pointsBalance,
          requiredPoints: voucher.pointsRequired,
          shortfall: voucher.pointsRequired - user.pointsBalance,
        }
      );
    }

    const newBalance = user.pointsBalance - voucher.pointsRequired;

    await tx.user.update({
      where: { id: userId },
      data: { pointsBalance: newBalance },
    });

    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + voucher.validDaysAfterClaim);

    const userVoucher = await tx.userVoucher.create({
      data: {
        userId,
        voucherId: voucher.id,
        rewardCode: generateRewardCode(),
        status: 'ACTIVE',
        expiredAt,
      },
      include: { voucher: true },
    });

    await tx.pointTransaction.create({
      data: {
        userId,
        type: 'REDEEM_REWARD',
        pointsDelta: -voucher.pointsRequired,
        balanceAfter: newBalance,
        description: `Penukaran hadiah: ${voucher.title}`,
        referenceId: userVoucher.id,
      },
    });

    return {
      userVoucher,
      pointsDeducted: voucher.pointsRequired,
      remainingPoints: newBalance,
    };
  });

  return result;
}
