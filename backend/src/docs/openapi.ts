import { Router } from 'express';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Wangsa App CRM API (Kopi Wangsa)',
    version: '1.0.0',
    description:
      'Centralized CRM backend implementing IDIC (Identify, Differentiate, Interact, Customize), Single View of Customer, Multichannel Ordering (App / QR Table / POS), Wangsa Rewards & Referrals, RFM Segmentation, CSAT/CES Feedback, Complaint Ticketing, and Automated Daily Finance Analytics.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['MOD-01 Identity'],
        summary: 'Register customer (creates Unified Member ID, QR, and Welcome Voucher)',
      },
    },
    '/auth/login': {
      post: {
        tags: ['MOD-01 Identity'],
        summary: 'Login via email or phone number',
      },
    },
    '/auth/me': {
      get: {
        tags: ['MOD-01 Identity'],
        security: [{ bearerAuth: [] }],
        summary: 'Get unified single-view customer profile & QR',
      },
    },
    '/profile': {
      get: { tags: ['MOD-01 Identity'], security: [{ bearerAuth: [] }], summary: 'Get profile' },
      patch: { tags: ['MOD-01 Identity'], security: [{ bearerAuth: [] }], summary: 'Update profile or preferred branch' },
    },
    '/profile/preferences': {
      get: { tags: ['MOD-01 Identity'], security: [{ bearerAuth: [] }], summary: 'Get 5-step beverage & cafe preferences' },
      put: { tags: ['MOD-01 Identity'], security: [{ bearerAuth: [] }], summary: 'Save 5-step beverage & cafe preferences' },
    },
    '/profile/notifications': {
      patch: { tags: ['MOD-05 Personalization'], security: [{ bearerAuth: [] }], summary: 'Update notification preferences' },
    },
    '/profile/referrals': {
      get: { tags: ['MOD-04 Loyalty'], security: [{ bearerAuth: [] }], summary: 'Get referral code, share URL & friend progress' },
    },
    '/branches': {
      get: { tags: ['MOD-03 Ordering'], summary: 'List branches with open hours, prep estimate & distance' },
    },
    '/menu': {
      get: { tags: ['MOD-03 Ordering'], summary: 'Browse & search menu catalog by category' },
    },
    '/menu/{id}': {
      get: { tags: ['MOD-03 Ordering'], summary: 'Get menu item details & customization options' },
    },
    '/home': {
      get: { tags: ['MOD-05 Personalization'], summary: 'Get personalized home feed (Buat Kamu, Paling Disukai, Pesan Lagi)' },
    },
    '/orders/quote': {
      post: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'Preview cart pricing with voucher & points' },
    },
    '/orders': {
      get: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'List customer orders (all | active | completed)' },
      post: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'Create multichannel order (APP | QR_TABLE)' },
    },
    '/orders/{id}/pay': {
      post: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'Confirm payment, award points, qualify referral, update RFM' },
    },
    '/orders/{id}': {
      get: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'Get order details & 4-stage timeline' },
    },
    '/orders/{id}/stream': {
      get: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: 'SSE real-time order status stream' },
    },
    '/orders/{id}/status': {
      patch: { tags: ['MOD-03 Ordering'], security: [{ bearerAuth: [] }], summary: '[STAFF/ADMIN] Update order prep status' },
    },
    '/pos/member-lookup': {
      get: { tags: ['MOD-03 POS Sync'], security: [{ bearerAuth: [] }], summary: '[STAFF/ADMIN] Scan customer QR Member ID at cashier' },
    },
    '/pos/queue': {
      get: { tags: ['MOD-03 POS Sync'], security: [{ bearerAuth: [] }], summary: '[STAFF/ADMIN] Live outlet prep queue' },
    },
    '/pos/transactions': {
      post: { tags: ['MOD-03 POS Sync'], security: [{ bearerAuth: [] }], summary: '[STAFF/ADMIN] Sync cashier POS transaction to customer profile' },
    },
    '/loyalty/summary': {
      get: { tags: ['MOD-04 Loyalty'], security: [{ bearerAuth: [] }], summary: 'Get Wangsa Circle tier, progress & point ledger' },
    },
    '/loyalty/rewards': {
      get: { tags: ['MOD-04 Loyalty'], security: [{ bearerAuth: [] }], summary: 'List redeemable rewards catalog' },
    },
    '/loyalty/rewards/{voucherId}/redeem': {
      post: { tags: ['MOD-04 Loyalty'], security: [{ bearerAuth: [] }], summary: 'Redeem points for reward voucher' },
    },
    '/loyalty/vouchers': {
      get: { tags: ['MOD-04 Loyalty'], security: [{ bearerAuth: [] }], summary: 'List customer vouchers (ACTIVE | USED | EXPIRED)' },
    },
    '/feedback/reviews': {
      get: { tags: ['MOD-06 Feedback'], security: [{ bearerAuth: [] }], summary: 'Get review history' },
      post: { tags: ['MOD-06 Feedback'], security: [{ bearerAuth: [] }], summary: 'Submit post-order CSAT/CES review' },
    },
    '/feedback/complaints': {
      get: { tags: ['MOD-06 Feedback'], security: [{ bearerAuth: [] }], summary: 'List complaint tickets' },
      post: { tags: ['MOD-06 Feedback'], security: [{ bearerAuth: [] }], summary: 'Submit complaint ticket (#CS-XXXX)' },
    },
    '/feedback/complaints/{id}': {
      get: { tags: ['MOD-06 Feedback'], security: [{ bearerAuth: [] }], summary: 'Get complaint timeline & messages' },
    },
    '/notifications': {
      get: { tags: ['MOD-05 Personalization'], security: [{ bearerAuth: [] }], summary: 'Get user notifications inbox' },
    },
    '/admin/analytics/overview': {
      get: { tags: ['MOD-06 Admin Analytics'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Real-time sales, CSAT/CES, wait time & RFM KPIs' },
    },
    '/admin/reports/daily-finance': {
      get: { tags: ['MOD-06 Admin Analytics'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Automated daily finance reconciliation report (JSON/CSV)' },
    },
    '/admin/customers/segments': {
      get: { tags: ['MOD-02 RFM Segmentation'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Filter customers by RFM segment & tier' },
    },
    '/admin/customers/recalculate-rfm': {
      post: { tags: ['MOD-02 RFM Segmentation'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Recalculate RFM segments across all customers' },
    },
    '/admin/campaigns': {
      post: { tags: ['MOD-05 Personalization'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Dispatch targeted promo campaign to RFM segment' },
    },
    '/admin/complaints': {
      get: { tags: ['MOD-06 Admin Analytics'], security: [{ bearerAuth: [] }], summary: '[ADMIN] View all complaint tickets' },
    },
    '/admin/complaints/{id}': {
      patch: { tags: ['MOD-06 Admin Analytics'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Update complaint status & send reply' },
    },
    '/admin/reviews/{id}/reply': {
      post: { tags: ['MOD-06 Admin Analytics'], security: [{ bearerAuth: [] }], summary: '[ADMIN] Reply to customer review' },
    },
  },
};

export const docsRouter = Router();

docsRouter.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

docsRouter.get('/docs', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Wangsa App CRM — API Reference</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F8F4EC; color: #292521; max-width: 960px; margin: 40px auto; padding: 0 24px; }
    h1 { color: #5A3526; margin-bottom: 4px; }
    p.sub { color: #79736C; margin-top: 0; }
    .endpoint { background: #FFFFFF; border: 1px solid #EEE8E1; border-radius: 12px; padding: 14px 18px; margin-bottom: 10px; display: flex; align-items: center; gap: 14px; }
    .method { font-weight: 700; font-size: 12px; padding: 4px 10px; border-radius: 6px; min-width: 58px; text-align: center; background: #5A3526; color: #FFF; text-transform: uppercase; }
    .path { font-family: monospace; font-weight: 600; font-size: 14px; color: #292521; }
    .summary { color: #79736C; font-size: 13px; margin-left: auto; text-align: right; }
  </style>
</head>
<body>
  <h1>WANGSA · CRM API v1</h1>
  <p class="sub">Your Coffee, Your Way. · <a href="/api/openapi.json">OpenAPI 3.0 JSON</a></p>
  <div id="list"></div>
  <script>
    fetch('/api/openapi.json').then(r => r.json()).then(spec => {
      const container = document.getElementById('list');
      for (const [path, methods] of Object.entries(spec.paths)) {
        for (const [method, info] of Object.entries(methods)) {
          const el = document.createElement('div');
          el.className = 'endpoint';
          el.innerHTML = '<span class="method">' + method + '</span><span class="path">/api/v1' + path + '</span><span class="summary">' + (info.summary || '') + '</span>';
          container.appendChild(el);
        }
      }
    });
  </script>
</body>
</html>`);
});
