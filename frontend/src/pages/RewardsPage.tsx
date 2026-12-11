import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { useAuth } from '../context/AuthContext';
import { apiFetch, ApiError } from '../lib/api';
import { formatDateID, getRewardImage } from '../lib/assets';
import { UserVoucher, Voucher } from '../types';

interface LoyaltySummary {
  memberCode: string;
  memberSinceYear: number;
  pointsBalance: number;
  memberTier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  tierProgress: {
    nextTier: string | null;
    pointsToNextTier: number;
    progressPercent: number;
  };
  allTiers: Array<{
    tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
    name: string;
    benefits: string[];
  }>;
}

export function RewardsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [summary, setSummary] = useState<LoyaltySummary | null>(null);
  const [rewards, setRewards] = useState<Voucher[]>([]);
  const [activeTierTab, setActiveTierTab] = useState<'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM'>('SILVER');

  useEffect(() => {
    if (!user) return;
    apiFetch<LoyaltySummary>('/loyalty/summary')
      .then((res) => {
        setSummary(res);
        setActiveTierTab(res.memberTier);
      })
      .catch(() => {});
    apiFetch<{ rewards: Voucher[] }>('/loyalty/rewards')
      .then((res) => setRewards(res.rewards))
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
        <div className="px-6 pt-20 text-center">
          <h1 className="text-[22px] font-bold text-[#5A3526]">Wangsa Rewards</h1>
          <p className="mt-2 text-[13px] text-[#77716B]">
            Masuk untuk mengumpulkan Wangsa Points dan menukar minuman gratis.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-6 px-6 py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[13px] cursor-pointer"
          >
            Masuk ke Wangsa
          </button>
        </div>
      </MobileShell>
    );
  }

  const selectedTierInfo = summary?.allTiers.find((t) => t.tier === activeTierTab);

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      <div className="px-6 pt-6 pb-8">
        <h1 className="text-[26px] font-semibold text-[#5A3526]">Wangsa Rewards</h1>
        <p className="mt-1 text-[13px] text-[#77716B]">
          Setiap cangkir membawa cerita baik.
        </p>

        {/* Dark Brown Member Card matching Figma 18 */}
        <div className="mt-5 relative rounded-[22px] bg-[#5A3526] p-5 text-white wangsa-card-shadow overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[14px] font-semibold tracking-[0.22em] text-[#F8F4EC]">
                WANGSA
              </p>
              <p className="text-[9px] tracking-[0.18em] text-[#F8F4EC]/80">
                CIRCLE
              </p>
            </div>
            <span className="px-3.5 py-1 rounded-full bg-[#DCD7CE] text-[#5A3526] text-[10px] font-bold tracking-wider">
              {user.memberTier}
            </span>
          </div>

          <p className="mt-6 text-[20px] font-semibold">{user.name}</p>
          <p className="mt-1 text-[12px] text-[#F8F4EC]">{user.memberCode}</p>
          <p className="mt-3 text-[9px] tracking-[0.08em] text-[#F8F4EC]/80">
            ANGGOTA SEJAK {summary?.memberSinceYear ?? 2026}
          </p>

          <span className="absolute right-5 bottom-3 text-[44px] font-medium text-[#B5957E]/80 leading-none select-none">
            W
          </span>
        </div>

        {/* Points Balance Card */}
        <div className="mt-4 rounded-[20px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 wangsa-shadow">
          <p className="text-[12px] font-medium text-[#77716B]">Wangsa Points</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[34px] font-bold text-[#5A3526] leading-none">
              {user.pointsBalance}
            </span>
            <span className="text-[12px] text-[#77716B]">poin tersedia</span>
          </div>

          <div className="mt-4 h-[6px] w-full rounded-full bg-[#EEE8E1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97842]"
              style={{ width: `${summary?.tierProgress.progressPercent ?? 64}%` }}
            />
          </div>
          <p className="mt-2.5 text-[12px] font-medium text-[#5A3526]">
            {summary?.tierProgress.nextTier
              ? `${summary.tierProgress.pointsToNextTier} poin lagi menuju ${summary.tierProgress.nextTier.charAt(0) + summary.tierProgress.nextTier.slice(1).toLowerCase()}`
              : 'Tingkatan tertinggi Platinum tercapai'}
          </p>
        </div>

        {/* Tier Tabs */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          {(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const).map((tier) => {
            const active = activeTierTab === tier;
            const label = tier.charAt(0) + tier.slice(1).toLowerCase();
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setActiveTierTab(tier)}
                className={`py-2 rounded-[16px] text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#5A3526] text-white'
                    : 'bg-[#FFFFFF] border border-[#EEE8E1] text-[#77716B]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Tier Benefits */}
        <h2 className="mt-5 text-[18px] font-bold text-[#292521]">
          Keuntungan {activeTierTab.charAt(0) + activeTierTab.slice(1).toLowerCase()}
        </h2>
        <div className="mt-3 rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-4 space-y-2.5">
          {(selectedTierInfo?.benefits ?? [
            '1 poin setiap belanja Rp1.000',
            'Hadiah ulang tahun spesial',
            'Akses awal menu & promo baru',
          ]).map((b) => (
            <p key={b} className="text-[12px] font-medium text-[#5A3526]">
              ✓ &nbsp;{b}
            </p>
          ))}
        </div>

        {/* Rewards Catalog */}
        <h2 className="mt-6 text-[20px] font-bold text-[#292521]">
          Tukar poin, tambah bahagia.
        </h2>

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          {rewards.map((reward) => (
            <div
              key={reward.id}
              onClick={() => navigate(`/rewards/${reward.id}`, { state: { reward } })}
              className="rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] p-2.5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <img
                  src={getRewardImage(reward)}
                  alt={reward.title}
                  className="h-[132px] w-full rounded-[14px] object-cover"
                />
                <p className="mt-2.5 text-[12px] font-bold text-[#5A3526] leading-snug">
                  {reward.title}
                </p>
                <p className="mt-1 text-[14px] font-bold text-[#5A3526]">
                  {reward.pointsRequired} poin
                </p>
              </div>
              <button
                type="button"
                className="mt-3 w-full py-2 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] text-[12px] font-bold hover:bg-[#EEE8E1] cursor-pointer"
              >
                Tukar
              </button>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-[11px] text-[#77716B]">
          Poin berlaku 12 bulan sejak diperoleh.
        </p>
      </div>
    </MobileShell>
  );
}

export function RewardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [reward, setReward] = useState<Voucher | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [insufficientOpen, setInsufficientOpen] = useState(false);
  const [redeemedVoucher, setRedeemedVoucher] = useState<UserVoucher | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<{ rewards: Voucher[] }>('/loyalty/rewards')
      .then((res) => {
        const found = res.rewards.find((r) => r.id === id);
        if (found) setReward(found);
      })
      .catch(() => {});
  }, [id]);

  if (!reward) {
    return (
      <MobileShell bgClassName="bg-[#FAF8F5]">
        <div className="p-6 text-[14px] text-[#77716B]">Memuat detail hadiah...</div>
      </MobileShell>
    );
  }

  const currentPoints = user?.pointsBalance ?? 0;
  const remaining = currentPoints - reward.pointsRequired;

  const handleConfirmRedeem = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ userVoucher: UserVoucher }>(
        `/loyalty/rewards/${reward.id}/redeem`,
        { method: 'POST' }
      );
      await refreshUser();
      setConfirmOpen(false);
      setRedeemedVoucher(res.userVoucher);
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_POINTS') {
        setInsufficientOpen(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() =>
            currentPoints < reward.pointsRequired
              ? setInsufficientOpen(true)
              : setConfirmOpen(true)
          }
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer hover:bg-[#492A1E]"
        >
          Tukar {reward.pointsRequired} poin
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Hadiah untukmu" />

        <div className="relative h-[230px] w-full rounded-[22px] overflow-hidden bg-[#F8F4EC]">
          <img
            src={getRewardImage(reward)}
            alt={reward.title}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-[8px] bg-[#F8F4EC] text-[#5A3526] text-[10px] font-bold tracking-wider">
            WANGSA REWARDS
          </span>
        </div>

        <h1 className="mt-5 text-[24px] font-bold text-[#5A3526]">{reward.title}</h1>
        <p className="mt-1 text-[18px] font-bold text-[#5A3526]">
          {reward.pointsRequired} poin
        </p>
        <p className="mt-2.5 text-[13px] leading-[1.5] text-[#77716B]">
          {reward.description}
        </p>

        <div className="mt-5 rounded-[16px] bg-[#F8F4EC] border border-[#E8E2D9] p-4 flex items-center justify-between">
          <span className="text-[12px] text-[#77716B]">Saldo poinmu</span>
          <span className="text-[14px] font-bold text-[#5A3526]">
            {currentPoints} poin
          </span>
        </div>

        <h3 className="mt-5 text-[14px] font-bold text-[#292521]">Ketentuan hadiah</h3>
        <ul className="mt-2 space-y-1.5 text-[12px] text-[#77716B]">
          {reward.terms.split('·').map((t) => (
            <li key={t.trim()}>• {t.trim()}.</li>
          ))}
        </ul>
      </div>

      {/* Overlay · Konfirmasi hadiah */}
      <OverlayModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Tukar kebahagiaan?"
      >
        <p className="text-[16px] font-semibold text-[#292521]">{reward.title}</p>
        <p className="mt-2 text-[13px] leading-[1.5] text-[#77716B]">
          {reward.pointsRequired} poin akan dipotong dari saldomu.
          <br />
          Sisa poin setelah penukaran: {remaining} poin.
        </p>
        <p className="mt-2 text-[11px] text-[#77716B]">
          Hadiah berlaku {reward.validDaysAfterClaim} hari setelah ditukar.
        </p>
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirmRedeem()}
            className="w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
          >
            {submitting ? 'Menukar...' : 'Ya, tukar hadiah'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="w-full py-3.5 rounded-[12px] bg-[#FFFFFF] border border-[#EEE8E1] text-[#5A3526] font-bold text-[14px] cursor-pointer"
          >
            Nanti saja
          </button>
        </div>
      </OverlayModal>

      {/* Overlay · Hadiah ditukar */}
      <OverlayModal
        open={Boolean(redeemedVoucher)}
        onClose={() => {
          setRedeemedVoucher(null);
          navigate('/vouchers');
        }}
        title="Hadiahmu siap dinikmati."
      >
        {redeemedVoucher && (
          <div>
            <p className="text-[14px] font-medium text-[#292521]">
              {redeemedVoucher.voucher.title}
            </p>
            <p className="mt-1 text-[14px] font-bold text-[#5A3526]">
              Kode hadiah: {redeemedVoucher.rewardCode}
            </p>
            <p className="mt-3 text-[12px] leading-[1.5] text-[#77716B]">
              Tunjukkan kode ini saat memesan di gerai atau pakai langsung saat checkout.
              <br />
              Berlaku sampai {formatDateID(redeemedVoucher.expiredAt)}.
            </p>
            <button
              type="button"
              onClick={() => {
                setRedeemedVoucher(null);
                navigate('/vouchers');
              }}
              className="mt-5 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
            >
              Selesai
            </button>
          </div>
        )}
      </OverlayModal>

      {/* Overlay · Poin belum cukup */}
      <OverlayModal
        open={insufficientOpen}
        onClose={() => setInsufficientOpen(false)}
        title={`Sedikit lagi, ${user?.name.split(' ')[0] ?? 'Sahabat'}.`}
      >
        <p className="text-[14px] leading-[1.5] text-[#5A3526]">
          Poinmu belum cukup untuk hadiah ini.
          <br />
          Yuk, kumpulkan lagi lewat pesanan dan undangan teman.
        </p>
        <button
          type="button"
          onClick={() => setInsufficientOpen(false)}
          className="mt-5 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Mengerti
        </button>
      </OverlayModal>
    </MobileShell>
  );
}
