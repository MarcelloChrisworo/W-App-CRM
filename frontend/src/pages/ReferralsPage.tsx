import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { apiFetch } from '../lib/api';
import { formatShortDateID } from '../lib/assets';

interface ReferralData {
  referralCode: string;
  shareUrl: string;
  bonusPerReferral: number;
  milestoneTarget: number;
  milestoneBonusPoints: number;
  qualifiedCount: number;
  remainingForMilestone: number;
  friends: Array<{
    id: string;
    name: string;
    status: 'REGISTERED' | 'QUALIFIED';
    pointsAwarded: number;
    qualifiedAt: string | null;
    joinedAt: string;
  }>;
}

export function ReferralsPage() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [copiedOpen, setCopiedOpen] = useState(false);
  const [shareView, setShareView] = useState(false);

  useEffect(() => {
    apiFetch<ReferralData>('/profile/referrals').then(setData).catch(() => {});
  }, []);

  if (shareView && data) {
    return (
      <MobileShell
        bgClassName="bg-[#FAF8F5]"
        stickyFooter={
          <button
            type="button"
            onClick={() => setShareView(false)}
            className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
          >
            Kembali ke ajak teman
          </button>
        }
      >
        <div className="px-6 pb-8 flex flex-col items-center text-center">
          <div className="w-full">
            <TopBackHeader
              title="Bagikan cerita baik"
              onBack={() => setShareView(false)}
            />
          </div>

          <div className="mt-10 w-[76px] h-[76px] rounded-full bg-[#EDF3EE] text-[#66866B] flex items-center justify-center">
            <ArrowUpRight size={34} />
          </div>

          <h1 className="mt-6 text-[28px] font-semibold text-[#5A3526]">
            Undanganmu siap!
          </h1>
          <p className="mt-2 text-[14px] text-[#77716B]">
            Kirim ke teman dan nikmati momen ngopi bersama.
          </p>

          <div className="mt-7 w-full rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-5 text-left">
            <p className="text-[16px] font-bold text-[#5A3526]">
              Yuk, ngopi bareng di Wangsa!
            </p>
            <p className="mt-3 text-[13px] leading-[1.55] text-[#5A3526]">
              Pakai kode <strong>{data.referralCode}</strong> saat daftar. Setelah pesanan
              pertamamu, kita berdua dapat {data.bonusPerReferral} Wangsa Points.
            </p>
            <p className="mt-4 text-[12px] font-semibold text-[#5A3526]">
              {data.shareUrl.replace('https://', '')}
            </p>
          </div>
        </div>
      </MobileShell>
    );
  }

  const progressPct = data
    ? Math.min(100, Math.round((data.qualifiedCount / data.milestoneTarget) * 100))
    : 0;

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() => setShareView(true)}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Bagikan undangan
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Ajak teman ngopi" />

        {/* Referral Hero Card matching Figma 23 */}
        <div className="mt-2 relative rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-5 overflow-hidden">
          <p className="text-[10px] font-bold tracking-[0.06em] text-[#5A3526]">
            CERITA BAIK LAYAK DIBAGIKAN
          </p>
          <h2 className="mt-2 text-[26px] font-semibold leading-[1.18] text-[#5A3526] max-w-[190px]">
            Good Coffee is Better Shared.
          </h2>
          <p className="mt-4 text-[13px] font-semibold text-[#5A3526] max-w-[240px]">
            Ajak teman dan kalian berdua dapat {data?.bonusPerReferral ?? 50} Wangsa Points!
          </p>
          <img
            src="/assets/kopi-susu.png"
            alt="Kopi Wangsa"
            className="w-[96px] h-[96px] rounded-full object-cover absolute right-4 top-10 border-2 border-white"
          />
        </div>

        {/* Code Card */}
        <div className="mt-4 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 flex items-center justify-between wangsa-shadow">
          <div>
            <p className="text-[10px] font-bold tracking-[0.06em] text-[#77716B]">
              KODE UNIKMU
            </p>
            <p className="mt-1 text-[20px] font-bold text-[#5A3526]">
              {data?.referralCode ?? '...'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (data?.referralCode) {
                navigator.clipboard?.writeText(data.referralCode).catch(() => {});
                setCopiedOpen(true);
              }
            }}
            className="px-5 py-2.5 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] text-[12px] font-bold cursor-pointer hover:bg-[#EEE8E1]"
          >
            Salin
          </button>
        </div>

        {/* Progress Card */}
        <div className="mt-4 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 wangsa-shadow">
          <p className="text-[16px] font-bold text-[#292521]">
            {data?.qualifiedCount ?? 0} teman sudah bergabung
          </p>
          <p className="mt-1 text-[12px] text-[#77716B]">
            {data && data.remainingForMilestone > 0
              ? `${data.remainingForMilestone} teman lagi untuk bonus ${data.milestoneBonusPoints} poin`
              : `Bonus ${data?.milestoneBonusPoints ?? 100} poin tercapai!`}
          </p>

          <div className="mt-4 h-[6px] w-full rounded-full bg-[#EEE8E1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97842]"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <p className="mt-3 text-[12px] font-bold text-[#5A3526]">
            {data?.qualifiedCount ?? 0} / {data?.milestoneTarget ?? 5} teman berhasil transaksi
          </p>
        </div>

        {/* Friends List */}
        <h3 className="mt-6 text-[17px] font-bold text-[#292521]">
          Teman yang kamu ajak
        </h3>
        <div className="mt-3 space-y-2.5">
          {(data?.friends ?? []).map((f) => (
            <div
              key={f.id}
              className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3 flex items-center justify-between"
            >
              <div>
                <p className="text-[14px] font-bold text-[#292521]">{f.name}</p>
                <p className="text-[11px] text-[#77716B]">
                  {f.status === 'QUALIFIED'
                    ? `Transaksi pertama · ${formatShortDateID(f.qualifiedAt)}`
                    : `Terdaftar · ${formatShortDateID(f.joinedAt)}`}
                </p>
              </div>
              <span
                className={`text-[12px] font-bold ${
                  f.status === 'QUALIFIED' ? 'text-[#66866B]' : 'text-[#77716B]'
                }`}
              >
                {f.status === 'QUALIFIED' ? `+${f.pointsAwarded} poin` : 'Menunggu'}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-5 text-[11px] text-[#77716B] text-center">
          Poin diberikan setelah transaksi pertama temanmu.
        </p>
      </div>

      {/* Overlay · Kode disalin */}
      <OverlayModal
        open={copiedOpen}
        onClose={() => setCopiedOpen(false)}
        title="Kode siap dibagikan"
      >
        <p className="text-[22px] font-bold text-[#5A3526] text-center my-3">
          {data?.referralCode}
        </p>
        <button
          type="button"
          onClick={() => setCopiedOpen(false)}
          className="mt-2 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Mengerti
        </button>
      </OverlayModal>
    </MobileShell>
  );
}
