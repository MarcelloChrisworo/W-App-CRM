import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { getMenuImage } from '../lib/assets';
import { Order } from '../types';

export function ReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [overallRating, setOverallRating] = useState(5);
  const [productQualityScore, setProductQualityScore] = useState(5);
  const [serviceQualityScore, setServiceQualityScore] = useState(5);
  const [waitTimeScore, setWaitTimeScore] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch<Order>(`/orders/${id}`).then(setOrder).catch(() => {});
  }, [id]);

  const handleSubmit = async () => {
    if (!id) return;
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/feedback/reviews', {
        method: 'POST',
        body: {
          orderId: id,
          overallRating,
          productQualityScore,
          serviceQualityScore,
          waitTimeScore,
          csatScore: overallRating,
          cesScore: waitTimeScore,
          comment: comment.trim() || undefined,
        },
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message ?? 'Gagal mengirim ulasan.');
    } finally {
      setSubmitting(false);
    }
  };

  // Screen 26 · Ulasan terkirim
  if (submitted) {
    const firstName = user?.name.split(' ')[0] ?? 'Sahabat';
    return (
      <MobileShell
        bgClassName="bg-[#FAF8F5]"
        stickyFooter={
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
          >
            Kembali ke beranda
          </button>
        }
      >
        <div className="px-6 pt-24 pb-8 flex flex-col items-center text-center">
          <div className="w-[76px] h-[76px] rounded-full bg-[#EDF3EE] text-[#66866B] flex items-center justify-center">
            <Check size={34} strokeWidth={2.5} />
          </div>

          <h1 className="mt-6 text-[26px] font-semibold text-[#5A3526]">
            Terima kasih, {firstName}.
          </h1>
          <p className="mt-2.5 text-[13px] leading-[1.5] text-[#77716B]">
            Masukanmu membantu kami menyajikan
            <br />
            pengalaman ngopi yang lebih baik.
          </p>

          <div className="mt-7 w-full rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-6">
            <p className="text-[28px] tracking-widest text-[#D97842]">
              {'★ '.repeat(overallRating).trim()}
            </p>
            <p className="mt-3 text-[14px] font-bold text-[#5A3526]">
              Ulasan untuk #{order?.orderNumber}
            </p>
            <p className="mt-1 text-[11px] text-[#77716B]">
              Tersimpan di Riwayat Ulasan
            </p>
          </div>
        </div>
      </MobileShell>
    );
  }

  const firstItem = order?.items[0];
  const moodLabel =
    overallRating === 5
      ? 'Menyenangkan!'
      : overallRating === 4
      ? 'Sudah bagus!'
      : overallRating === 3
      ? 'Cukup baik'
      : 'Perlu ditingkatkan';

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
        >
          {submitting ? 'Mengirim...' : 'Kirim ulasan'}
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Ceritakan pengalamanmu" />

        <h2 className="mt-2 text-[22px] font-bold text-[#5A3526] leading-snug">
          Bagaimana pengalamanmu
          <br />
          bersama Wangsa?
        </h2>

        {order && firstItem && (
          <div className="mt-4 rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-3 flex items-center gap-3">
            <img
              src={getMenuImage(firstItem.menu)}
              alt={firstItem.menu.name}
              className="w-14 h-14 rounded-[10px] object-cover"
            />
            <div>
              <p className="text-[14px] font-bold text-[#292521]">
                {firstItem.menu.name}
              </p>
              <p className="text-[11px] text-[#77716B]">
                #{order.orderNumber} · {order.branch.shortName}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-[12px] bg-[#FCECE7] border border-[#E7B6A8] px-3.5 py-2.5 text-[12px] text-[#8E3219]">
            {error}
          </div>
        )}

        {/* Star Selector */}
        <div className="mt-5 flex flex-col items-center">
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setOverallRating(star)}
                className={`text-[34px] leading-none cursor-pointer transition-transform active:scale-95 ${
                  star <= overallRating ? 'text-[#D97842]' : 'text-[#E8E2D9]'
                }`}
              >
                ★
              </button>
            ))}
          </div>
          <p className="mt-2 text-[14px] font-bold text-[#5A3526]">{moodLabel}</p>
        </div>

        {/* 3 Aspect Cards matching Figma 15 */}
        <div className="mt-5 space-y-3">
          <AspectRatingCard
            title="Kualitas produk"
            subtitle="Sesuai selera"
            value={productQualityScore}
            onChange={setProductQualityScore}
          />
          <AspectRatingCard
            title="Pelayanan"
            subtitle="Ramah & sigap"
            value={serviceQualityScore}
            onChange={setServiceQualityScore}
          />
          <AspectRatingCard
            title="Waktu tunggu"
            subtitle="Sesuai estimasi"
            value={waitTimeScore}
            onChange={setWaitTimeScore}
          />
        </div>

        <div className="mt-5">
          <p className="text-[14px] font-bold text-[#292521]">Ada cerita lain?</p>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Kopinya pas, tempatnya nyaman untuk kerja. Terima kasih, Wangsa!"
            className="mt-2 w-full rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 text-[13px] text-[#292521] placeholder:text-[#77716B] focus:outline-none focus:border-[#5A3526]"
          />
        </div>

        <div className="mt-5 text-center">
          <p className="text-[12px] text-[#77716B]">
            Butuh bantuan dengan pesanan ini?
          </p>
          <button
            type="button"
            onClick={() => navigate(`/orders/${id}/complaint`)}
            className="mt-1 text-[13px] font-bold text-[#5A3526] cursor-pointer"
          >
            Sampaikan keluhan →
          </button>
        </div>
      </div>
    </MobileShell>
  );
}

function AspectRatingCard({
  title,
  subtitle,
  value,
  onChange,
}: {
  title: string;
  subtitle: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3 flex items-center justify-between">
      <div>
        <p className="text-[14px] font-bold text-[#292521]">{title}</p>
        <p className="text-[11px] text-[#77716B]">{subtitle}</p>
      </div>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`text-[18px] cursor-pointer ${
              s <= value ? 'text-[#D97842]' : 'text-[#E8E2D9]'
            }`}
          >
            ★
          </button>
        ))}
      </div>
    </div>
  );
}
