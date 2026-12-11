import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

let server: http.Server;
let baseUrl = '';

async function api<T = any>(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
): Promise<{ status: number; json: T; text: string }> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
}

describe('Wangsa App CRM Backend E2E', () => {
  let customerToken = '';
  let newUserToken = '';
  let staffToken = '';
  let adminToken = '';
  let kemangBranchId = '';
  let kopiSusuId = '';
  let newOrderId = '';
  let newTicketId = '';
  let newReviewId = '';

  before(async () => {
    const app = createApp();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
    await prisma.$disconnect();
  });

  it('GET /health and /api/openapi.json return OK', async () => {
    const health = await api('/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.success, true);

    const spec = await api('/api/openapi.json');
    assert.equal(spec.status, 200);
    assert.equal(spec.json.openapi, '3.0.3');
  });

  it('POST /api/v1/auth/login authenticates seeded customer, staff, and admin', async () => {
    const cust = await api('/api/v1/auth/login', {
      method: 'POST',
      body: { identifier: 'ilham.doe@gmail.com', password: 'Password123!' },
    });
    assert.equal(cust.status, 200);
    assert.equal(cust.json.data.user.memberCode, 'WGS-000248');
    assert.equal(cust.json.data.user.memberTier, 'SILVER');
    customerToken = cust.json.data.token;

    const staff = await api('/api/v1/auth/login', {
      method: 'POST',
      body: { identifier: 'kasir.kemang@kopiwangsa.id', password: 'Staff123!' },
    });
    assert.equal(staff.status, 200);
    assert.equal(staff.json.data.user.role, 'STAFF');
    staffToken = staff.json.data.token;

    const admin = await api('/api/v1/auth/login', {
      method: 'POST',
      body: { identifier: 'admin@kopiwangsa.id', password: 'Admin123!' },
    });
    assert.equal(admin.status, 200);
    assert.equal(admin.json.data.user.role, 'ADMIN');
    adminToken = admin.json.data.token;
  });

  it('POST /api/v1/auth/register creates Unified ID, QR, Welcome Voucher, and links referral', async () => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const reg = await api('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Customer',
        email: `test.${uniqueSuffix}@example.com`,
        phone: `08199${uniqueSuffix}`,
        password: 'Password123!',
        referralCode: 'WANGSAILHAM',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.data.user.memberCode.startsWith('WGS-'));
    assert.ok(reg.json.data.user.qrDataUrl.startsWith('data:image/png;base64,'));
    assert.equal(reg.json.data.welcomeVoucher.status, 'ACTIVE');
    newUserToken = reg.json.data.token;
  });

  it('PUT /api/v1/profile/preferences saves 5-step Figma onboarding & feeds /home recommendations', async () => {
    const pref = await api('/api/v1/profile/preferences', {
      method: 'PUT',
      token: newUserToken,
      body: {
        drinkType: 'KOPI',
        sweetnessLevel: 'SEDIKIT_MANIS',
        favoriteCategory: 'KOPI_SUSU',
        cafeActivity: 'KERJA_DARI_KAFE',
        favoriteTime: 'PAGI',
      },
    });
    assert.equal(pref.status, 200);
    assert.equal(pref.json.data.favoriteCategory, 'KOPI_SUSU');

    const home = await api('/api/v1/home', { token: newUserToken });
    assert.equal(home.status, 200);
    assert.ok(home.json.data.recommendedMenus.length > 0);
    assert.equal(home.json.data.recommendedMenus[0].name, 'Kopi Susu Wangsa');
  });

  it('GET /api/v1/branches and /api/v1/menu return seeded outlets and products', async () => {
    const branches = await api('/api/v1/branches?lat=-6.26&lng=106.81');
    assert.equal(branches.status, 200);
    assert.ok(branches.json.data.length >= 3);
    kemangBranchId = branches.json.data[0].id;
    assert.ok(branches.json.data[0].distanceKm !== null);

    const menu = await api('/api/v1/menu?category=KOPI');
    assert.equal(menu.status, 200);
    const ks = menu.json.data.items.find((i: any) => i.name === 'Kopi Susu Wangsa');
    assert.ok(ks);
    kopiSusuId = ks.id;
  });

  it('Order flow: quote -> create -> pay -> earns points & qualifies referral (+50 pts)', async () => {
    const vouchers = await api('/api/v1/loyalty/vouchers', { token: newUserToken });
    const welcomeUv = vouchers.json.data[0];
    assert.ok(welcomeUv);

    const quote = await api('/api/v1/orders/quote', {
      method: 'POST',
      token: newUserToken,
      body: {
        branchId: kemangBranchId,
        items: [
          {
            menuId: kopiSusuId,
            quantity: 1,
            temperature: 'DINGIN',
            size: 'REGULER',
            sweetness: 'SEDIKIT',
          },
        ],
        userVoucherId: welcomeUv.id,
      },
    });
    assert.equal(quote.status, 200);
    assert.equal(quote.json.data.subtotalAmount, 28000);
    assert.equal(quote.json.data.voucherDiscountAmount, 14000);
    assert.equal(quote.json.data.totalAmount, 14000);

    const created = await api('/api/v1/orders', {
      method: 'POST',
      token: newUserToken,
      body: {
        branchId: kemangBranchId,
        orderChannel: 'APP',
        paymentMethod: 'QRIS',
        items: [
          {
            menuId: kopiSusuId,
            quantity: 1,
            temperature: 'DINGIN',
            size: 'REGULER',
            sweetness: 'SEDIKIT',
          },
        ],
        userVoucherId: welcomeUv.id,
      },
    });
    assert.equal(created.status, 201);
    assert.ok(created.json.data.paymentInstructions.qrisDataUrl);
    newOrderId = created.json.data.order.id;

    const paid = await api(`/api/v1/orders/${newOrderId}/pay`, {
      method: 'POST',
      token: newUserToken,
    });
    assert.equal(paid.status, 200);
    assert.equal(paid.json.data.order.paymentStatus, 'PAID');
    assert.equal(paid.json.data.pointsEarned, 14);

    // New user should now have 14 (order) + 50 (referral bonus) = 64 points
    const me = await api('/api/v1/auth/me', { token: newUserToken });
    assert.equal(me.json.data.pointsBalance, 64);
  });

  it('Loyalty rewards: returns INSUFFICIENT_POINTS when below cost, succeeds when affordable', async () => {
    const rewards = await api('/api/v1/loyalty/rewards', { token: customerToken });
    assert.equal(rewards.status, 200);
    const upsize = rewards.json.data.rewards.find(
      (r: any) => r.promoCode === 'REWARD-UPSIZE'
    );
    assert.ok(upsize);

    // New user has 64 pts, upsize requires 100 pts -> 400 INSUFFICIENT_POINTS
    const failRedeem = await api(`/api/v1/loyalty/rewards/${upsize.id}/redeem`, {
      method: 'POST',
      token: newUserToken,
    });
    assert.equal(failRedeem.status, 400);
    assert.equal(failRedeem.json.error.code, 'INSUFFICIENT_POINTS');
    assert.equal(failRedeem.json.error.details.shortfall, 36);

    // Ilham has >= 320 pts -> succeeds
    const okRedeem = await api(`/api/v1/loyalty/rewards/${upsize.id}/redeem`, {
      method: 'POST',
      token: customerToken,
    });
    assert.equal(okRedeem.status, 201);
    assert.ok(okRedeem.json.data.userVoucher.rewardCode.startsWith('WGS-HADIAH-'));
  });

  it('POS & Staff queue: member lookup, POS sync, and order status progression', async () => {
    const lookup = await api('/api/v1/pos/member-lookup?qr=WANGSA:MEMBER:WGS-000248', {
      token: staffToken,
    });
    assert.equal(lookup.status, 200);
    assert.equal(lookup.json.data.name, 'Ilham Doe');

    const posTx = await api('/api/v1/pos/transactions', {
      method: 'POST',
      token: staffToken,
      body: {
        branchId: kemangBranchId,
        memberQrOrCode: 'WGS-000248',
        paymentMethod: 'CASH_AT_OUTLET',
        items: [{ menuId: kopiSusuId, quantity: 1 }],
      },
    });
    assert.equal(posTx.status, 201);
    assert.equal(posTx.json.data.order.orderChannel, 'POS');
    assert.equal(posTx.json.data.pointsEarned, 28);

    const advance = await api(`/api/v1/orders/${newOrderId}/status`, {
      method: 'PATCH',
      token: staffToken,
      body: { orderStatus: 'COMPLETED' },
    });
    assert.equal(advance.status, 200);
    assert.equal(advance.json.data.orderStatus, 'COMPLETED');
  });

  it('Feedback & Admin analytics: review, complaint ticket, RBAC, and daily finance CSV', async () => {
    const review = await api('/api/v1/feedback/reviews', {
      method: 'POST',
      token: newUserToken,
      body: {
        orderId: newOrderId,
        overallRating: 5,
        productQualityScore: 5,
        serviceQualityScore: 5,
        waitTimeScore: 4,
        csatScore: 5,
        cesScore: 5,
        comment: 'Mantap dan cepat!',
      },
    });
    assert.equal(review.status, 201);
    newReviewId = review.json.data.id;

    const complaint = await api('/api/v1/feedback/complaints', {
      method: 'POST',
      token: newUserToken,
      body: {
        orderId: newOrderId,
        category: 'PRODUCT_QUALITY',
        description: 'Es terlalu banyak untuk pesanan sedikit es.',
      },
    });
    assert.equal(complaint.status, 201);
    newTicketId = complaint.json.data.id;

    // Customer blocked from admin endpoints (NFR-01)
    const forbidden = await api('/api/v1/admin/analytics/overview', {
      token: newUserToken,
    });
    assert.equal(forbidden.status, 403);

    // Admin resolves complaint and replies to review
    const resolveTicket = await api(`/api/v1/admin/complaints/${newTicketId}`, {
      method: 'PATCH',
      token: adminToken,
      body: {
        status: 'RESOLVED',
        replyMessage: 'Sudah kami ganti minumannya ya, terima kasih!',
      },
    });
    assert.equal(resolveTicket.status, 200);
    assert.equal(resolveTicket.json.data.status, 'RESOLVED');

    const replyReview = await api(`/api/v1/admin/reviews/${newReviewId}/reply`, {
      method: 'POST',
      token: adminToken,
      body: { adminReply: 'Terima kasih banyak kak!' },
    });
    assert.equal(replyReview.status, 200);

    const overview = await api('/api/v1/admin/analytics/overview', {
      token: adminToken,
    });
    assert.equal(overview.status, 200);
    assert.ok(overview.json.data.kpis.totalRevenue > 0);
    assert.ok(overview.json.data.rfmDistribution);

    const today = new Date().toISOString().slice(0, 10);
    const csv = await api(`/api/v1/admin/reports/daily-finance?date=${today}&format=csv`, {
      token: adminToken,
    });
    assert.equal(csv.status, 200);
    assert.ok(csv.text.includes('branchCode,branchName,paymentMethod'));
  });
});
