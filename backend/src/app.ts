import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import profileRoutes from './routes/profile.routes';
import catalogRoutes from './routes/catalog.routes';
import orderRoutes from './routes/order.routes';
import posRoutes from './routes/pos.routes';
import loyaltyRoutes from './routes/loyalty.routes';
import feedbackRoutes from './routes/feedback.routes';
import notificationRoutes from './routes/notification.routes';
import adminRoutes from './routes/admin.routes';
import { docsRouter } from './docs/openapi';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: 'wangsa-crm-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', docsRouter);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/profile', profileRoutes);
  app.use('/api/v1', catalogRoutes);
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/pos', posRoutes);
  app.use('/api/v1/loyalty', loyaltyRoutes);
  app.use('/api/v1/feedback', feedbackRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
