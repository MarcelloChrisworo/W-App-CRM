import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { validate } from '../middleware/validate';
import { requireAuth, signToken } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import {
  generateMemberCode,
  generateMemberQrPayload,
  generateQrDataUrl,
  generateReferralCode,
} from '../utils/generators';
import { grantWelcomeVoucher } from '../services/loyalty.service';
import { getTierProgress } from '../services/rfm.service';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  password: z.string().min(6).max(100),
  referralCode: z.string().trim().optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
});

router.post('/register', validate({ body: registerSchema }), async (req, res, next) => {
  try {
    const { name, email, phone, password, referralCode } = req.body as z.infer<
      typeof registerSchema
    >;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: email.toLowerCase() }, { phone }],
      },
    });

    if (existing) {
      throw new AppError(
        'Email or phone number is already registered',
        409,
        'ACCOUNT_EXISTS'
      );
    }

    let referrer: { id: string } | null = null;
    if (referralCode) {
      referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.toUpperCase() },
        select: { id: true },
      });
      if (!referrer) {
        throw new AppError('Referral code is invalid', 400, 'INVALID_REFERRAL_CODE');
      }
    }

    const totalUsers = await prisma.user.count();
    const memberCode = generateMemberCode(252 + totalUsers);
    const memberQrCode = generateMemberQrPayload(memberCode);
    const passwordHash = await bcrypt.hash(password, 10);

    const defaultBranch = await prisma.branch.findFirst({
      where: { isOpen: true },
      orderBy: { createdAt: 'asc' },
    });

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        phone,
        passwordHash,
        memberCode,
        memberQrCode,
        referralCode: generateReferralCode(name),
        referredByUserId: referrer?.id ?? null,
        preferredBranchId: defaultBranch?.id ?? null,
        role: 'CUSTOMER',
        memberTier: 'BRONZE',
        rfmSegment: 'NEW',
        preference: {
          create: {
            drinkType: 'KEDUANYA',
            sweetnessLevel: 'SEDIKIT_MANIS',
            favoriteCategory: 'KOPI_SUSU',
            cafeActivity: 'KERJA_DARI_KAFE',
            favoriteTime: 'SIANG',
          },
        },
      },
      include: {
        preference: true,
        preferredBranch: true,
      },
    });

    if (referrer) {
      await prisma.referral.create({
        data: {
          referrerId: referrer.id,
          refereeId: user.id,
          status: 'REGISTERED',
        },
      });
    }

    const welcomeVoucher = await grantWelcomeVoucher(user.id);
    const qrDataUrl = await generateQrDataUrl(user.memberQrCode);
    const token = signToken({
      userId: user.id,
      role: user.role,
      memberCode: user.memberCode,
    });

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          memberCode: user.memberCode,
          memberQrCode: user.memberQrCode,
          qrDataUrl,
          referralCode: user.referralCode,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          pointsBalance: user.pointsBalance,
          lifetimePoints: user.lifetimePoints,
          memberTier: user.memberTier,
          rfmSegment: user.rfmSegment,
          tierProgress: getTierProgress(user.lifetimePoints),
          preference: user.preference,
          preferredBranch: user.preferredBranch,
        },
        welcomeVoucher,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const { identifier, password } = req.body as z.infer<typeof loginSchema>;
    const normalized = identifier.trim();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalized.toLowerCase() }, { phone: normalized }],
      },
      include: {
        preference: true,
        preferredBranch: true,
        staffBranch: true,
      },
    });

    if (!user) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      memberCode: user.memberCode,
    });

    const qrDataUrl = await generateQrDataUrl(user.memberQrCode);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          memberCode: user.memberCode,
          memberQrCode: user.memberQrCode,
          qrDataUrl,
          referralCode: user.referralCode,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          pointsBalance: user.pointsBalance,
          lifetimePoints: user.lifetimePoints,
          memberTier: user.memberTier,
          rfmSegment: user.rfmSegment,
          tierProgress: getTierProgress(user.lifetimePoints),
          preference: user.preference,
          preferredBranch: user.preferredBranch,
          staffBranch: user.staffBranch,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.auth!.userId },
      include: {
        preference: true,
        preferredBranch: true,
        staffBranch: true,
      },
    });

    const [activeVouchersCount, unreadNotificationsCount, qrDataUrl] =
      await Promise.all([
        prisma.userVoucher.count({
          where: {
            userId: user.id,
            status: 'ACTIVE',
            expiredAt: { gt: new Date() },
          },
        }),
        prisma.notification.count({
          where: { userId: user.id, isRead: false },
        }),
        generateQrDataUrl(user.memberQrCode),
      ]);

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
        notifyOrderStatus: user.notifyOrderStatus,
        notifyPromoRecommendation: user.notifyPromoRecommendation,
        notifyCommunityNews: user.notifyCommunityNews,
        preference: user.preference,
        preferredBranch: user.preferredBranch,
        staffBranch: user.staffBranch,
        activeVouchersCount,
        unreadNotificationsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
