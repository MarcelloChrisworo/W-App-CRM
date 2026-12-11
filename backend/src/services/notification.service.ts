import { NotificationCategory } from '@prisma/client';
import { prisma } from '../config/prisma';

interface CreateNotificationInput {
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  actionUrl?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: {
      notifyOrderStatus: true,
      notifyPromoRecommendation: true,
      notifyCommunityNews: true,
    },
  });

  if (!user) return null;

  if (input.category === 'ORDER_STATUS' && !user.notifyOrderStatus) {
    return null;
  }
  if (
    input.category === 'PROMO_RECOMMENDATION' &&
    !user.notifyPromoRecommendation
  ) {
    return null;
  }
  if (input.category === 'COMMUNITY_NEWS' && !user.notifyCommunityNews) {
    return null;
  }

  return prisma.notification.create({
    data: {
      userId: input.userId,
      category: input.category,
      title: input.title,
      body: input.body,
      actionUrl: input.actionUrl,
    },
  });
}
