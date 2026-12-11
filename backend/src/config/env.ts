import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
  jwtSecret: process.env.JWT_SECRET ?? 'wangsa-crm-dev-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  loyalty: {
    pointsPerIdr: Number(process.env.POINTS_PER_IDR ?? 1000),
    pointsToIdrValue: Number(process.env.POINTS_TO_IDR_VALUE ?? 10), // 100 pts = Rp1.000
    referralBonusPoints: Number(process.env.REFERRAL_BONUS_POINTS ?? 50),
    referralMilestoneTarget: Number(process.env.REFERRAL_MILESTONE_TARGET ?? 5),
    referralMilestoneBonus: Number(process.env.REFERRAL_MILESTONE_BONUS ?? 100),
    pointsExpiryMonths: 12,
  },
  rfmThresholds: {
    loyalMinFrequency: 3,
    loyalMaxRecencyDays: 30,
    atRiskMinRecencyDays: 31,
    dormantMinRecencyDays: 60,
  },
};
