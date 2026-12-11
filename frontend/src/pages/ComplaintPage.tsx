import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { apiFetch } from '../lib/api';
import { formatShortDateID, formatTimeHHMM } from '../lib/assets';
import { ComplaintTicket, Order } from '../types';

const CATEGORIES = [
  { key: 'ORDER_ISSUE', label: 'Masalah pesanan' },
  { key: 'PRODUCT_QUALITY', label: 'Kualitas produk' },
  { key: 'PAYMENT', label: 'Pembayaran' },
  { key: 'STAFF_SERVICE', label: 'Pelayanan staf' },
  { key: 'OTHER', label: 'Lainnya' },
] as const;

export function CreateComplaintPage() {
  const { id: orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [category, setCategory] = useState<string>('PRODUCT_QUALITY');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    apiFetch<Order>(`/orders/${orderId}`).then(setOrder).catch(() => {});
  }, [orderId]);

  const handleSubmit = async () => {
    if (!orderId) return;
    setError('');
    setSubmitting(true);
    try {
      const ticket = await apiFetch<ComplaintTicket>('/feedback/complaints', {
        method: 'POST',
        body: { orderId, category, description },
      });
      navigate(`/complaints/${ticket.id}`);
    } catch (err: any) {
      setError(err.message ?? 'Gagal mengirim keluhan.');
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
          disabled={submitting || description.trim().length < 5}
          onClick={() => void handleSubmit()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] disabled:opacity-50 cursor-pointer"
        >
          {submitting ? 'Mengirim...' : 'Kirim keluhan'}
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Kami siap membantu" />

        <h2 className="mt-2 text-[22px] font-bold text-[#5A3526]">
          Ada yang kurang pas?
        </h2>
        <p className="mt-1 text-[13px] text-[#77716B]">
          Ceritakan kendalamu. Kami akan mendengarkan.
        </p>

        {order && (
          <div className="mt-4 rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4">
            <p className="text-[10px] font-bold tracking-[0.06em] text-[#77716B]">
              PESANAN TERKAIT
            </p>
            <p className="mt-1 text-[13px] font-bold text-[#5A3526]">
              #{order.orderNumber} · {order.branch.shortName}
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-[12px] bg-[#FCECE7] border border-[#E7B6A8] px-3.5 py-2.5 text-[12px] text-[#8E3219]">
            {error}
          </div>
        )}

        <h3 className="mt-5 text-[16px] font-bold text-[#292521]">
          Kategori keluhan
        </h3>
        <div className="mt-3 space-y-2.5">
          {CATEGORIES.map((c) => {
            const selected = category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`w-full rounded-[16px] px-4 py-3.5 flex items-center justify-between border text-left cursor-pointer ${
                  selected
                    ? 'bg-[#F8F4EC] border-[#5A3526]'
                    : 'bg-[#FFFFFF] border-[#EEE8E1]'
                }`}
              >
                <span className="text-[13px] font-semibold text-[#5A3526]">
                  {c.label}
                </span>
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    selected ? 'border-[#5A3526]' : 'border-[#D4CBC0]'
                  }`}
                >
                  {selected && (
                    <span className="w-2 h-2 rounded-full bg-[#5A3526]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <h3 className="mt-5 text-[16px] font-bold text-[#292521]">Detail kendala</h3>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Minuman terasa lebih manis dari pilihan saya. Mohon bantuannya, terima kasih."
          className="mt-2.5 w-full rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 text-[13px] text-[#292521] placeholder:text-[#77716B] focus:outline-none focus:border-[#5A3526]"
        />

        <p className="mt-4 text-[11px] leading-[1.45] text-[#77716B]">
          Tim Wangsa akan merespons maksimal 1×24 jam. Pembaruan dapat dilihat di Riwayat Keluhan.
        </p>
      </div>
    </MobileShell>
  );
}

export function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<ComplaintTicket | null>(null);

  useEffect(() => {
    if (!id) return;
    apiFetch<ComplaintTicket>(`/feedback/complaints/${id}`)
      .then(setTicket)
      .catch(() => {});
  }, [id]);

  if (!ticket) {
    return (
      <MobileShell bgClassName="bg-[#FAF8F5]">
        <div className="p-6 text-[14px] text-[#77716B]">Memuat tiket keluhan...</div>
      </MobileShell>
    );
  }

  const timeline = ticket.timeline ?? [];
  const adminMessages = ticket.messages.filter((m) => m.senderRole === 'ADMIN');
  const latestAdminMsg = adminMessages[adminMessages.length - 1];

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Kembali ke profil
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Perkembangan keluhan" />

        <div className="mt-2 rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-5">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#5A3526]">
            TIKET #{ticket.ticketNumber}
          </p>
          <h2 className="mt-1.5 text-[20px] font-bold text-[#5A3526]">
            {ticket.status === 'RESOLVED'
              ? 'Keluhan telah diselesaikan.'
              : ticket.status === 'IN_PROGRESS'
              ? 'Kami sedang menanganinya.'
              : 'Keluhan berhasil diterima.'}
          </h2>
          <p className="mt-1 text-[12px] text-[#77716B]">
            #{ticket.order?.orderNumber} · {ticket.branch?.shortName}
          </p>
        </div>

        {/* 3-step timeline matching Figma 17 */}
        <div className="mt-6">
          {timeline.map((step, index) => {
            const isLast = index === timeline.length - 1;
            const nextDone = timeline[index + 1]?.completed ?? false;
            return (
              <div key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
                {!isLast && (
                  <div
                    className={`absolute left-[15px] top-8 w-[2px] h-[calc(100%-24px)] ${
                      nextDone ? 'bg-[#66866B]' : 'bg-[#EEE8E1]'
                    }`}
                  />
                )}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold ${
                    step.completed
                      ? 'bg-[#66866B] text-white'
                      : 'bg-[#FFFFFF] border border-[#EEE8E1] text-[#77716B]'
                  }`}
                >
                  {step.completed ? <Check size={14} strokeWidth={3} /> : step.step}
                </div>
                <div>
                  <p className="text-[14px] font-bold text-[#292521]">{step.label}</p>
                  <p className="text-[11px] text-[#77716B] mt-0.5">
                    {step.timestamp
                      ? `${formatShortDateID(step.timestamp)}, ${formatTimeHHMM(step.timestamp)}`
                      : 'Kami kabari setelah ada penyelesaian.'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {latestAdminMsg && (
          <div className="mt-7 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 wangsa-shadow">
            <p className="text-[11px] font-bold tracking-[0.05em] text-[#66866B]">
              {latestAdminMsg.senderName} · {formatTimeHHMM(latestAdminMsg.createdAt)}
            </p>
            <p className="mt-2.5 text-[13px] leading-[1.55] text-[#292521]">
              {latestAdminMsg.message}
            </p>
          </div>
        )}

        <p className="mt-6 text-center text-[12px] text-[#77716B]">
          Bantuan yang personal, sampai tuntas.
        </p>
      </div>
    </MobileShell>
  );
}
