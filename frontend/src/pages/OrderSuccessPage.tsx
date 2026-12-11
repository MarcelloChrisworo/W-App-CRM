import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { formatRupiah, formatTimeHHMM } from '../lib/assets';
import { Order } from '../types';

export function OrderSuccessPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!id) return;
    apiFetch<Order>(`/orders/${id}`).then(setOrder).catch(() => {});
  }, [id]);

  const firstName = user?.name.split(' ')[0] ?? 'Sahabat';

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() => navigate(`/orders/${id}`)}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
        >
          Lacak pesanan
        </button>
      }
    >
      <div className="px-6 pt-14 pb-8 flex flex-col items-center text-center">
        <div className="w-[76px] h-[76px] rounded-full bg-[#EDF3EE] flex items-center justify-center text-[#66866B]">
          <Check size={34} strokeWidth={2.5} />
        </div>

        <h1 className="mt-6 text-[28px] font-semibold text-[#5A3526]">
          Pesananmu masuk!
        </h1>
        <p className="mt-2.5 text-[14px] leading-[1.5] text-[#77716B]">
          Terima kasih, {firstName}. Barista kami siap
          <br />
          meracik kopi sesuai seleramu.
        </p>

        <div className="mt-7 w-full rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 text-left wangsa-shadow">
          <p className="text-[10px] font-bold tracking-[0.06em] text-[#77716B]">
            NOMOR PESANAN
          </p>
          <p className="mt-1.5 text-[22px] font-bold text-[#5A3526]">
            {order?.orderNumber ?? 'WGS-...'}
          </p>

          <div className="mt-5 space-y-3 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#77716B]">Gerai</span>
              <span className="font-semibold text-[#292521]">
                {order?.branch.shortName ?? 'Wangsa Kemang'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#77716B]">Pembayaran</span>
              <span className="font-semibold text-[#66866B]">
                {order?.paymentMethod ?? 'QRIS'} ·{' '}
                {order?.paymentStatus === 'PAID' ? 'Lunas' : 'Menunggu'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#77716B]">Total dibayar</span>
              <span className="font-semibold text-[#292521]">
                {formatRupiah(order?.totalAmount ?? 0)}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-[12px] text-[#77716B]">Perkiraan siap diambil</p>
        <p className="mt-1 text-[32px] font-bold text-[#5A3526]">
          {formatTimeHHMM(order?.estimatedReadyAt)}
        </p>
      </div>
    </MobileShell>
  );
}
