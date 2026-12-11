import { Router } from 'express';
import { prisma } from '../config/prisma';
import { optionalAuth } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { getPersonalizedHomeFeed } from '../services/recommendation.service';
import { getTierProgress } from '../services/rfm.service';

const router = Router();

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

router.get('/branches', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lng = req.query.lng ? Number(req.query.lng) : undefined;

    const branches = await prisma.branch.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const filtered = branches
      .filter((b) =>
        q
          ? b.branchName.toLowerCase().includes(q) ||
            b.address.toLowerCase().includes(q) ||
            b.city.toLowerCase().includes(q)
          : true
      )
      .map((b) => ({
        ...b,
        distanceKm:
          lat !== undefined &&
          lng !== undefined &&
          !Number.isNaN(lat) &&
          !Number.isNaN(lng) &&
          b.latitude !== null &&
          b.longitude !== null
            ? haversineKm(lat, lng, b.latitude, b.longitude)
            : null,
      }));

    if (lat !== undefined && lng !== undefined) {
      filtered.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }

    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
});

router.get('/menu', async (req, res, next) => {
  try {
    const category =
      typeof req.query.category === 'string'
        ? req.query.category.trim().toUpperCase()
        : 'SEMUA';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const availableOnly = req.query.availableOnly !== 'false';

    const items = await prisma.menuItem.findMany({
      where: {
        ...(availableOnly ? { isAvailable: true } : {}),
        ...(category !== 'SEMUA' && category !== 'ALL' ? { category } : {}),
      },
      orderBy: [{ orderCount: 'desc' }, { name: 'asc' }],
    });

    const filtered = q
      ? items.filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q) ||
            i.category.toLowerCase().includes(q)
        )
      : items;

    res.json({
      success: true,
      data: {
        categories: ['SEMUA', 'KOPI', 'NONKOPI', 'SIGNATURE', 'TEH', 'CAMILAN'],
        total: filtered.length,
        items: filtered,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/menu/:id', async (req, res, next) => {
  try {
    const item = await prisma.menuItem.findUnique({
      where: { id: req.params.id },
    });
    if (!item) {
      throw new AppError('Menu item not found', 404, 'MENU_NOT_FOUND');
    }

    res.json({
      success: true,
      data: {
        ...item,
        options: {
          temperatures: [
            ...(item.supportsHot ? ['PANAS'] : []),
            ...(item.supportsIced ? ['DINGIN'] : []),
          ],
          sizes: [
            { code: 'REGULER', label: 'Reguler', priceDelta: 0 },
            ...(item.largeSizeUpcharge > 0
              ? [
                  {
                    code: 'BESAR',
                    label: `Besar +Rp${item.largeSizeUpcharge.toLocaleString('id-ID')}`,
                    priceDelta: item.largeSizeUpcharge,
                  },
                ]
              : []),
          ],
          sweetnessLevels: item.supportsSweetness
            ? ['TANPA_GULA', 'SEDIKIT', 'NORMAL', 'EKSTRA']
            : [],
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/home', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    const feed = await getPersonalizedHomeFeed(userId);

    if (!userId) {
      const defaultBranch = await prisma.branch.findFirst({
        where: { isOpen: true },
        orderBy: { createdAt: 'asc' },
      });
      res.json({
        success: true,
        data: {
          user: null,
          selectedBranch: defaultBranch,
          ...feed,
        },
      });
      return;
    }

    const [user, activePromoVouchers] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: { preferredBranch: true },
      }),
      prisma.userVoucher.findMany({
        where: {
          userId,
          status: 'ACTIVE',
          expiredAt: { gt: new Date() },
        },
        include: { voucher: true },
        orderBy: { redeemedAt: 'desc' },
        take: 3,
      }),
    ]);

    const fallbackBranch =
      user?.preferredBranch ??
      (await prisma.branch.findFirst({
        where: { isOpen: true },
        orderBy: { createdAt: 'asc' },
      }));

    res.json({
      success: true,
      data: {
        user: user
          ? {
              id: user.id,
              name: user.name,
              memberCode: user.memberCode,
              memberTier: user.memberTier,
              pointsBalance: user.pointsBalance,
              rfmSegment: user.rfmSegment,
              tierProgress: getTierProgress(user.lifetimePoints),
            }
          : null,
        selectedBranch: fallbackBranch,
        activeVouchers: activePromoVouchers,
        ...feed,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
