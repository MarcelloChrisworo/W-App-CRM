import { prisma } from '../config/prisma';

export interface RecommendedMenuItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  subCategory: string;
  badge: string | null;
  basePrice: number;
  imageUrl: string | null;
  matchScore: number;
  matchBadge: string;
}

export async function getPersonalizedHomeFeed(userId?: string) {
  const menuItems = await prisma.menuItem.findMany({
    where: { isAvailable: true },
    orderBy: { orderCount: 'desc' },
  });

  const popularMenus = menuItems.slice(0, 4);

  if (!userId) {
    return {
      recommendedMenus: menuItems.slice(0, 4).map((m) => ({
        ...m,
        matchScore: 70,
        matchBadge: m.badge ?? 'PILIHAN WANGSA',
      })),
      popularMenus,
      recentFavoriteOrder: null,
      preferenceSummary: null,
    };
  }

  const [preference, pastOrders] = await Promise.all([
    prisma.userPreference.findUnique({ where: { userId } }),
    prisma.order.findMany({
      where: {
        userId,
        orderStatus: { not: 'CANCELLED' },
      },
      include: {
        branch: true,
        items: {
          include: { menu: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  // Count how often user ordered each menu item
  const itemFrequency = new Map<string, number>();
  for (const ord of pastOrders) {
    for (const item of ord.items) {
      itemFrequency.set(
        item.menuId,
        (itemFrequency.get(item.menuId) ?? 0) + item.quantity
      );
    }
  }

  const prefTags: string[] = [];
  if (preference) {
    prefTags.push(
      preference.drinkType.toLowerCase(),
      preference.sweetnessLevel.toLowerCase(),
      preference.favoriteCategory.toLowerCase(),
      preference.cafeActivity.toLowerCase(),
      preference.favoriteTime.toLowerCase()
    );
  }

  const scored: RecommendedMenuItem[] = menuItems.map((item) => {
    let score = 40;
    const tags = item.flavorTags
      .toLowerCase()
      .split(',')
      .map((t) => t.trim());

    if (preference) {
      if (
        preference.drinkType === 'KOPI' &&
        (item.category === 'KOPI' || item.category === 'SIGNATURE')
      ) {
        score += 20;
      } else if (
        preference.drinkType === 'NONKOPI' &&
        (item.category === 'NONKOPI' || item.category === 'TEH')
      ) {
        score += 20;
      } else if (preference.drinkType === 'KEDUANYA' && item.category !== 'CAMILAN') {
        score += 12;
      }

      if (item.subCategory === preference.favoriteCategory) {
        score += 25;
      }

      for (const tag of prefTags) {
        if (tags.includes(tag)) {
          score += 8;
        }
      }
    }

    const orderedQty = itemFrequency.get(item.id) ?? 0;
    score += Math.min(20, orderedQty * 5);

    if (item.badge === 'TERLARIS' || item.badge === 'FAVORIT') {
      score += 5;
    }

    return {
      id: item.id,
      sku: item.sku,
      name: item.name,
      description: item.description,
      category: item.category,
      subCategory: item.subCategory,
      badge: item.badge,
      basePrice: item.basePrice,
      imageUrl: item.imageUrl,
      matchScore: Math.min(100, score),
      matchBadge: score >= 75 ? 'COCOK UNTUKMU' : item.badge ?? 'REKOMENDASI',
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);

  const latestOrder = pastOrders[0] ?? null;
  const recentFavoriteOrder = latestOrder
    ? {
        orderId: latestOrder.id,
        orderNumber: latestOrder.orderNumber,
        branchId: latestOrder.branchId,
        branchName: latestOrder.branch.shortName,
        lastOrderedAt: latestOrder.createdAt,
        totalAmount: latestOrder.totalAmount,
        primaryItem: latestOrder.items[0]
          ? {
              menuId: latestOrder.items[0].menuId,
              name: latestOrder.items[0].menu.name,
              imageUrl: latestOrder.items[0].menu.imageUrl,
              temperature: latestOrder.items[0].temperature,
              size: latestOrder.items[0].size,
              sweetness: latestOrder.items[0].sweetness,
              unitPrice: latestOrder.items[0].unitPrice,
            }
          : null,
      }
    : null;

  return {
    recommendedMenus: scored.slice(0, 4),
    popularMenus,
    recentFavoriteOrder,
    preferenceSummary: preference,
  };
}
