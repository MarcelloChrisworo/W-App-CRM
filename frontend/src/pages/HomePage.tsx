import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, MapPin, Plus } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah, formatShortDateID, getMenuImage, PREFERENCE_LABELS } from '../lib/assets';
import { Branch, MenuItem, UserPreference } from '../types';

interface HomeFeed {
  selectedBranch: Branch | null;
  recommendedMenus: MenuItem[];
  popularMenus: MenuItem[];
  recentFavoriteOrder: {
    orderId: string;
    orderNumber: string;
    branchId: string;
    branchName: string;
    lastOrderedAt: string;
    totalAmount: number;
    primaryItem: {
      menuId: string;
      name: string;
      temperature: string | null;
      size: string | null;
      sweetness: string | null;
      unitPrice: number;
    } | null;
  } | null;
  preferenceSummary: UserPreference | null;
}

export function HomePage() {
  const navigate = useNavigate();
  const { user, selectedBranch } = useAuth();
  const { quickAdd } = useCart();
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    apiFetch<HomeFeed>('/home')
      .then(setFeed)
      .catch(() => {});
  }, [user?.id]);

  const activeBranch = selectedBranch ?? feed?.selectedBranch;
  const firstName = user?.name.split(' ')[0] ?? 'Sahabat';
  const pref = user?.preference ?? feed?.preferenceSummary;

  const prefSubtitle = pref
    ? `${PREFERENCE_LABELS.favoriteCategory[pref.favoriteCategory]} · ${PREFERENCE_LABELS.sweetnessLevel[pref.sweetnessLevel].toLowerCase()} · ${PREFERENCE_LABELS.cafeActivity[pref.cafeActivity].toLowerCase()}`
    : 'Kopi susu · sedikit manis · kerja dari kafe';

  const popularItem = feed?.popularMenus?.[0];
  const tierProgress = user?.tierProgress;
  const recentOrder = feed?.recentFavoriteOrder;

  const handleQuickAdd = (item: MenuItem) => {
    quickAdd(item);
    setToast(`${item.name} ditambahkan ke keranjang`);
    setTimeout(() => setToast(''), 2200);
  };

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#5A3526] text-white text-[12px] font-semibold px-4 py-2 shadow-lg">
          {toast}
        </div>
      )}

      <div className="px-6 pt-5 pb-8 space-y-6">
        {/* Top Brand Row matching Figma 07 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo-wangsa.png"
              alt="Wangsa"
              className="w-[46px] h-[46px] rounded-full object-contain bg-[#F8F4EC]"
            />
            <span className="text-[20px] font-bold tracking-tight text-[#5A3526]">
              WANGSA
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user && (user.role === 'ADMIN' || user.role === 'STAFF') && (
              <button
                type="button"
                onClick={() => navigate(user.role === 'ADMIN' ? '/admin' : '/staff')}
                className="px-2.5 py-1 rounded-[8px] bg-[#5A3526] text-white text-[11px] font-bold cursor-pointer"
              >
                {user.role === 'ADMIN' ? 'Admin' : 'Kasir'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(user ? '/notifications' : '/login')}
              className="relative w-10 h-10 rounded-full bg-[#FFFFFF] border border-[#EEE8E1] flex items-center justify-center text-[#5A3526] cursor-pointer"
              aria-label="Notifikasi"
            >
              <Bell size={18} />
              {(user?.unreadNotificationsCount ?? 0) > 0 && (
                <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#D97842]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? '/profile' : '/login')}
              className="w-10 h-10 rounded-full overflow-hidden border border-[#EEE8E1] cursor-pointer"
            >
              <img
                src="/assets/ilham.png"
                alt="Profil"
                className="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>

        {/* Greeting + Branch Selector */}
        <div>
          <h1 className="text-[22px] font-bold text-[#292521]">
            Selamat siang, {firstName}!
          </h1>

          <button
            type="button"
            onClick={() => navigate('/branches')}
            className="mt-3 w-full flex items-center justify-between rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] px-3.5 py-3 text-left cursor-pointer hover:border-[#5A3526]/40 transition"
          >
            <div className="flex items-center gap-3">
              <MapPin size={20} className="text-[#5A3526] shrink-0" />
              <div>
                <p className="text-[13px] font-bold text-[#292521]">
                  {activeBranch?.shortName ?? 'Wangsa Kemang'}
                </p>
                <p className="text-[11px] font-medium text-[#66866B]">
                  Siap dalam {activeBranch?.estimatedPrepRange ?? '10–15 menit'}
                </p>
              </div>
            </div>
            <span className="text-[12px] font-bold text-[#5A3526]">Ganti ›</span>
          </button>
        </div>

        {/* Hero Promo Banner */}
        <div>
          <div className="relative rounded-[18px] bg-[#5A3526] overflow-hidden min-h-[208px] flex">
            <div className="relative z-10 w-[62%] p-5 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-bold tracking-[0.06em] text-[#E9C5AA]">
                  KHUSUS PESANAN PERTAMA
                </p>
                <h2 className="mt-2 text-[22px] font-bold leading-tight text-white">
                  Your First Cup,
                  <br />
                  On Us!
                </h2>
                <p className="mt-2 text-[12px] text-[#F8F4EC]">
                  Diskon 50% hingga Rp14.000
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(user ? '/vouchers' : '/welcome')}
                className="mt-4 w-fit px-3.5 py-2 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] text-[12px] font-bold cursor-pointer hover:bg-white transition"
              >
                Pakai voucher ↗
              </button>
            </div>
            <img
              src="/assets/kopi-susu.png"
              alt="Kopi Susu"
              className="w-[44%] h-full object-cover absolute right-0 top-0 bottom-0"
            />
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-3">
            <span className="w-4 h-1.5 rounded-full bg-[#5A3526]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8E2D9]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8E2D9]" />
          </div>
        </div>

        {/* Personalized Recommendations: Dibuat Khusus untuk Kamu */}
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="text-[18px] font-bold text-[#292521]">
              Dibuat Khusus untuk Kamu
            </h2>
            <button
              type="button"
              onClick={() => navigate(user ? '/profile/preferences' : '/login')}
              className="text-[11px] font-bold text-[#5A3526] cursor-pointer"
            >
              Pilihanmu ↗
            </button>
          </div>
          <p className="mt-0.5 text-[11px] text-[#77716B] capitalize">
            {prefSubtitle}
          </p>

          <div className="mt-3.5 grid grid-cols-2 gap-3">
            {(feed?.recommendedMenus ?? []).slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="relative rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-2.5 flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/menu/${item.id}`)}
                  className="text-left cursor-pointer"
                >
                  <div className="relative h-[132px] w-full rounded-[11px] overflow-hidden bg-[#F8F4EC]">
                    <img
                      src={getMenuImage(item)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {item.matchBadge && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[6px] bg-[#F8F4EC] text-[#5A3526] text-[9px] font-bold tracking-wide">
                        {item.matchBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[13px] font-bold text-[#292521] line-clamp-1">
                    {item.name}
                  </p>
                </button>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#5A3526]">
                    {formatRupiah(item.basePrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(item)}
                    className="w-7 h-7 rounded-[8px] bg-[#5A3526] text-white flex items-center justify-center cursor-pointer hover:bg-[#492A1E]"
                    aria-label={`Tambah ${item.name}`}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Paling disukai */}
        {popularItem && (
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#292521]">Paling disukai</h2>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="text-[11px] font-bold text-[#5A3526] cursor-pointer"
              >
                Lihat semua
              </button>
            </div>
            <div className="mt-3 rounded-[20px] bg-[#FFFFFF] border border-[#EEE8E1] p-2.5 flex items-center gap-3.5 wangsa-shadow">
              <img
                src={getMenuImage(popularItem)}
                alt={popularItem.name}
                onClick={() => navigate(`/menu/${popularItem.id}`)}
                className="w-[88px] h-[88px] rounded-[16px] object-cover shrink-0 cursor-pointer"
              />
              <div
                onClick={() => navigate(`/menu/${popularItem.id}`)}
                className="flex-1 cursor-pointer"
              >
                <p className="text-[10px] font-bold tracking-[0.05em] text-[#66866B]">
                  PILIHAN BANYAK ORANG
                </p>
                <p className="mt-0.5 text-[14px] font-bold text-[#292521]">
                  {popularItem.name}
                </p>
                <p className="mt-2 text-[14px] font-bold text-[#5A3526]">
                  {formatRupiah(popularItem.basePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleQuickAdd(popularItem)}
                className="w-9 h-9 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] font-bold text-[20px] flex items-center justify-center cursor-pointer hover:bg-[#EEE8E1]"
              >
                +
              </button>
            </div>
          </section>
        )}

        {/* Pesan Favoritmu Lagi */}
        {recentOrder?.primaryItem && (
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#292521]">
                Pesan Favoritmu Lagi
              </h2>
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="text-[11px] font-bold text-[#5A3526] cursor-pointer"
              >
                Riwayat ›
              </button>
            </div>

            <div className="mt-3 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-3.5 flex items-center gap-3.5 wangsa-shadow">
              <img
                src={getMenuImage({ name: recentOrder.primaryItem.name })}
                alt={recentOrder.primaryItem.name}
                className="w-[84px] h-[84px] rounded-[16px] object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-[#292521] truncate">
                  {recentOrder.primaryItem.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#77716B]">
                  {[
                    recentOrder.primaryItem.temperature,
                    recentOrder.primaryItem.size,
                    recentOrder.primaryItem.sweetness,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                    .toLowerCase()}
                </p>
                <p className="mt-0.5 text-[11px] text-[#77716B]">
                  Terakhir dipesan {formatShortDateID(recentOrder.lastOrderedAt)}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/menu/${recentOrder.primaryItem!.menuId}`)}
                  className="mt-2 px-3 py-1.5 rounded-[8px] bg-[#F8F4EC] text-[#5A3526] text-[11px] font-bold cursor-pointer hover:bg-[#EEE8E1]"
                >
                  Pesan lagi · {formatRupiah(recentOrder.primaryItem.unitPrice)}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* WANGSA CIRCLE Membership Card */}
        <section>
          <div className="rounded-[22px] bg-[#5A3526] p-5 text-white wangsa-card-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold tracking-[0.08em] text-[#F8F4EC]">
                  WANGSA CIRCLE
                </p>
                <p className="mt-1 text-[24px] font-bold leading-tight capitalize">
                  {user?.memberTier.toLowerCase() ?? 'Silver'}
                </p>
              </div>
              <p className="text-[16px] font-bold text-white">
                {user?.pointsBalance ?? 0} poin
              </p>
            </div>

            <div className="mt-4 h-[6px] w-full rounded-full bg-[#886351] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D97842] transition-all"
                style={{ width: `${tierProgress?.progressPercent ?? 64}%` }}
              />
            </div>

            <p className="mt-2.5 text-[11px] text-[#F8F4EC]">
              {tierProgress?.nextTier
                ? `${tierProgress.pointsToNextTier} poin lagi menuju ${tierProgress.nextTier.charAt(0) + tierProgress.nextTier.slice(1).toLowerCase()}`
                : 'Kamu berada di tingkatan tertinggi Platinum!'}
            </p>

            <button
              type="button"
              onClick={() => navigate('/rewards')}
              className="mt-4 text-[12px] font-bold text-white cursor-pointer"
            >
              Lihat Rewards →
            </button>
          </div>
        </section>

        {/* Gerai yang dekat denganmu */}
        {activeBranch && (
          <section>
            <h2 className="text-[18px] font-bold text-[#292521]">
              Gerai yang dekat denganmu
            </h2>
            <div
              onClick={() => navigate('/branches')}
              className="mt-3 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 wangsa-shadow cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <MapPin size={20} className="text-[#5A3526]" />
                <p className="text-[15px] font-bold text-[#292521]">
                  {activeBranch.branchName}
                </p>
              </div>
              <p className="mt-2 text-[12px] text-[#77716B]">{activeBranch.address}</p>
              <p className="mt-1 text-[12px] font-medium text-[#292521]">
                Buka {activeBranch.openHours}
              </p>
              <div className="mt-3 inline-flex items-center px-3 py-1 rounded-[8px] bg-[#EDF3EE] text-[#66866B] text-[11px] font-bold">
                ● Estimasi {activeBranch.estimatedPrepRange}
              </div>
            </div>
          </section>
        )}

        {/* Ajak teman ke Wangsa */}
        <section>
          <div
            onClick={() => navigate(user ? '/referrals' : '/login')}
            className="relative rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-5 overflow-hidden cursor-pointer"
          >
            <p className="text-[10px] font-bold tracking-[0.05em] text-[#5A3526]">
              KOPI ENAK, MAKIN SERU BERDUA
            </p>
            <h3 className="mt-2 text-[22px] font-bold leading-tight text-[#5A3526] max-w-[190px]">
              Ajak teman.
              <br />
              Tambah cerita.
            </h3>
            <p className="mt-3 text-[12px] text-[#5A3526]">
              Kalian berdua dapat 50 poin.
            </p>
            <p className="mt-3 text-[12px] font-bold text-[#5A3526]">
              Bagikan undangan →
            </p>

            <img
              src="/assets/croissant.png"
              alt="Croissant"
              className="w-[96px] h-[96px] rounded-full object-cover absolute right-4 top-8 border-2 border-white shadow-sm"
            />
          </div>
        </section>
      </div>
    </MobileShell>
  );
}
