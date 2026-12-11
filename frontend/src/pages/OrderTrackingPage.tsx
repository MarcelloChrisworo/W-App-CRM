import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { getStoredToken, apiFetch } from '../lib/api';
import { formatRupiah, formatTimeHHMM, getMenuImage } from '../lib/assets';
import { Order } from '../types';

export function OrderTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setRefreshing(true);
    try {
      const data = await apiFetch<Order>(`/orders/${id}`);
      setOrder(data);
    } finally {
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  // Real-time SSE listener
  useEffect(() => {
    if (!id) return;
    const token = getStoredToken();
    if (!token) return;
    const es = new EventSource(
      `/api/v1/orders/${id}/stream?token=${encodeURIComponent(token)}`
    );
    es.addEventListener('status', () => {
      void loadOrder();
    });
    return () => es.close();
  }, [id, loadOrder]);

  if (!order) {
    return (
      <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
        <div className="p-6 text-[14px] text-[#77716B]">Memuat status pesanan...</div>
      </MobileShell>
    );
  }

  const isCompleted = order.orderStatus === 'COMPLETED';
  const primaryItem = order.items[0];
  const timeline = order.timeline ?? [];

  const statusHeadline = (() => {
    if (isCompleted) {
      return {
        eyebrow: 'SAMPAI JUMPA DI CANGKIR BERIKUTNYA',
        title: 'Selamat menikmati!',
        sub: `Diambil pukul ${formatTimeHHMM(order.completedAt)}`,
      };
    }
    if (order.orderStatus === 'READY') {
      return {
        eyebrow: 'PESANAN SIAP DIAMBIL',
        title: 'Kopimu sudah siap!',
        sub: `Silakan ambil di kasir ${order.branch.shortName}`,
      };
    }
    if (order.orderStatus === 'PREPARING') {
      return {
        eyebrow: 'KOPIMU SEDANG DIRACIK',
        title: `Siap sekitar ${formatTimeHHMM(order.estimatedReadyAt)}`,
        sub: `Estimasi persiapan ${order.branch.estimatedPrepRange}`,
      };
    }
    return {
      eyebrow: 'PESANAN DITERIMA',
      title: `Siap sekitar ${formatTimeHHMM(order.estimatedReadyAt)}`,
      sub: `Estimasi persiapan ${order.branch.estimatedPrepRange}`,
    };
  })();

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      <div className="px-6 pb-8">
        <TopBackHeader
          title={isCompleted ? 'Pesanan selesai' : 'Lacak pesanan'}
        />

        {/* Dark Brown Hero Status Card */}
        <div className="mt-2 rounded-[22px] bg-[#5A3526] p-5 text-white wangsa-card-shadow">
          <p className="text-[10px] font-bold tracking-[0.06em] text-[#F8F4EC]">
            {statusHeadline.eyebrow}
          </p>
          <h2 className="mt-2 text-[24px] font-bold leading-tight">
            {statusHeadline.title}
          </h2>
          <p className="mt-1.5 text-[12px] text-[#F8F4EC]">{statusHeadline.sub}</p>
          <p className="mt-3 text-[11px] font-semibold text-[#E9C5AA]">
            #{order.orderNumber} · {order.branch.shortName}
          </p>
        </div>

        {/* Timeline */}
        <h3 className="mt-6 text-[17px] font-bold text-[#292521]">
          Perjalanan pesananmu
        </h3>

        <div className="mt-4 relative pl-1">
          {timeline.map((step, index) => {
            const isLast = index === timeline.length - 1;
            const nextCompleted = timeline[index + 1]?.completed ?? false;
            return (
              <div key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
                {!isLast && (
                  <div
                    className={`absolute left-[15px] top-8 w-[2px] h-[calc(100%-24px)] ${
                      nextCompleted ? 'bg-[#66866B]' : 'bg-[#EEE8E1]'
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
                <div className="pt-0.5">
                  <p
                    className={`text-[14px] font-bold ${
                      step.completed ? 'text-[#292521]' : 'text-[#77716B]'
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="text-[11px] text-[#77716B] mt-0.5">
                    {step.timestamp ? formatTimeHHMM(step.timestamp) : 'Menunggu'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Item Card */}
        {primaryItem && (
          <div className="mt-6 rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] p-3.5 flex items-center gap-3.5 wangsa-shadow">
            <img
              src={getMenuImage(primaryItem.menu)}
              alt={primaryItem.menu.name}
              className="w-16 h-16 rounded-[12px] object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-[#292521] truncate">
                {primaryItem.quantity}× {primaryItem.menu.name}
                {order.items.length > 1
                  ? ` +${order.items.length - 1} lainnya`
                  : ''}
              </p>
              <p className="text-[11px] text-[#77716B] capitalize mt-0.5">
                {[primaryItem.temperature, primaryItem.size, primaryItem.sweetness]
                  .filter(Boolean)
                  .join(' · ')
                  .toLowerCase()}
              </p>
              <p className="text-[13px] font-bold text-[#5A3526] mt-1">
                {formatRupiah(order.totalAmount)}
              </p>
            </div>
          </div>
        )}

        {/* Primary Action */}
        <div className="mt-6 space-y-3">
          {isCompleted && !order.review ? (
            <button
              type="button"
              onClick={() => navigate(`/orders/${order.id}/review`)}
              className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer hover:bg-[#492A1E]"
            >
              Beri ulasan pesanan
            </button>
          ) : (
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadOrder()}
              className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer hover:bg-[#492A1E]"
            >
              {refreshing ? 'Memperbarui...' : 'Lihat status terbaru'}
            </button>
          )}

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => navigate(`/orders/${order.id}/complaint`)}
              className="text-[12px] font-semibold text-[#5A3526] cursor-pointer"
            >
              Ada kendala? Hubungi Wangsa
            </button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
