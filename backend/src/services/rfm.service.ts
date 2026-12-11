import { MemberTier, RfmSegment } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';

export interface TierProgress {
  currentTier: MemberTier;
  nextTier: MemberTier | null;
  lifetimePoints: number;
  pointsToNextTier: number;
  progressPercent: number;
}

const TIER_THRESHOLDS: Array<{ tier: MemberTier; minPoints: number }> = [
  { tier: 'BRONZE', minPoints: 0 },
  { tier: 'SILVER', minPoints: 100 },
  { tier: 'GOLD', minPoints: 500 },
  { tier: 'PLATINUM', minPoints: 1000 },
];

export function computeMemberTier(lifetimePoints: number): MemberTier {
  if (lifetimePoints >= 1000) return 'PLATINUM';
  if (lifetimePoints >= 500) return 'GOLD';
  if (lifetimePoints >= 100) return 'SILVER';
  return 'BRONZE';
}

export function getTierProgress(lifetimePoints: number): TierProgress {
  const currentTier = computeMemberTier(lifetimePoints);
  const currentIdx = TIER_THRESHOLDS.findIndex((t) => t.tier === currentTier);
  const currentFloor = TIER_THRESHOLDS[currentIdx]?.minPoints ?? 0;
  const nextEntry = TIER_THRESHOLDS[currentIdx + 1] ?? null;

  if (!nextEntry) {
    return {
      currentTier,
      nextTier: null,
      lifetimePoints,
      pointsToNextTier: 0,
      progressPercent: 100,
    };
  }

  const span = nextEntry.minPoints - currentFloor;
  const gained = Math.max(0, lifetimePoints - currentFloor);
  const pointsToNextTier = Math.max(0, nextEntry.minPoints - lifetimePoints);
  const progressPercent = Math.min(100, Math.round((gained / span) * 100));

  return {
    currentTier,
    nextTier: nextEntry.tier,
    lifetimePoints,
    pointsToNextTier,
    progressPercent,
  };
}

export function classifyRfmSegment(
  frequency: number,
  recencyDays: number | null
): RfmSegment {
  if (frequency === 0 || recencyDays === null) {
    return 'NEW';
  }
  if (recencyDays >= env.rfmThresholds.dormantMinRecencyDays) {
    return 'DORMANT';
  }
  if (recencyDays >= env.rfmThresholds.atRiskMinRecencyDays) {
    return 'AT_RISK';
  }
  if (
    frequency >= env.rfmThresholds.loyalMinFrequency &&
    recencyDays <= env.rfmThresholds.loyalMaxRecencyDays
  ) {
    return 'LOYAL';
  }
  return 'NEW';
}

export async function recalculateCustomerRfm(userId: string) {
  const paidOrders = await prisma.order.findMany({
    where: {
      userId,
      paymentStatus: 'PAID',
      orderStatus: { not: 'CANCELLED' },
    },
    select: {
      totalAmount: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const frequency = paidOrders.length;
  const monetary = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const lastOrderAt = paidOrders[0]?.createdAt ?? null;
  const recencyDays = lastOrderAt
    ? Math.max(
        0,
        Math.floor((Date.now() - lastOrderAt.getTime()) / (1000 * 60 * 60 * 24))
      )
    : null;

  const rfmSegment = classifyRfmSegment(frequency, recencyDays);

  return prisma.user.update({
    where: { id: userId },
    data: {
      rfmFrequency: frequency,
      rfmMonetary: monetary,
      rfmRecencyDays: recencyDays,
      lastOrderAt,
      rfmSegment,
    },
    select: {
      id: true,
      rfmSegment: true,
      rfmRecencyDays: true,
      rfmFrequency: true,
      rfmMonetary: true,
      lastOrderAt: true,
    },
  });
}

export async function recalculateAllRfmSegments() {
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    select: { id: true },
  });

  const results = [];
  for (const customer of customers) {
    results.push(await recalculateCustomerRfm(customer.id));
  }
  return results;
}
