import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, Wallet, Landmark, Banknote } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah } from '../lib/assets';
import { Order, PaymentMethod } from '../types';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, selectedBranch, refreshUser } = useAuth();
  const { items, selectedVoucher, usePoints, clearCart, subtotal } = useCart();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [quote, setQuote] = useState<{
    voucherDiscountAmount: number;
    pointsDiscountAmount: number;
    totalAmount: number;
  } | null>(null);

  const [pendingOrder, setPendingOrder] = useState<{
    order: Order;
    qrisDataUrl: string | null;
  } | null>(null);

  useEffect(() => {
    if (!user || !selectedBranch || items.length === 0) return;
    const pointsToRedeem = usePoints ? Math.min(user.pointsBalance, 100) : 0;
    apiFetch<{
      voucherDiscountAmount: number;
      pointsDiscountAmount: number;
      totalAmount: number;
    }>('/orders/quote', {
      method: 'POST',
      body: {
        branchId: selectedBranch.id,
        items: items.map((i) => ({
          menuId: i.menu.id,
          quantity: i.quantity,
          temperature: i.temperature,
          size: i.size,
          sweetness: i.sweetness,
          customNotes: i.customNotes,
        })),
        ...(selectedVoucher ? { userVoucherId: selectedVoucher.id } : {}),
        pointsToRedeem,
      },
    })
      .then(setQuote)
      .catch(() => {});
  }, [user, selectedBranch, items, selectedVoucher, usePoints]);

  const totalAmount = quote?.totalAmount ?? subtotal;

  const handleCheckout = async () => {
    if (!selectedBranch || items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const pointsToRedeem =
        usePoints && user ? Math.min(user.pointsBalance, 100) : 0;
      const res = await apiFetch<{
        order: Order;
        paymentInstructions: { qrisDataUrl: string | null };
      }>('/orders', {
        method: 'POST',
        body: {
          branchId: selectedBranch.id,
          orderChannel: 'APP',
          paymentMethod,
          items: items.map((i) => ({
            menuId: i.menu.id,
            quantity: i.quantity,
            temperature: i.temperature,
            size: i.size,
            sweetness: i.sweetness,
            customNotes: i.customNotes,
          })),
          ...(selectedVoucher ? { userVoucherId: selectedVoucher.id } : {}),
          pointsToRedeem,
        },
      });

      if (paymentMethod === 'QRIS') {
        setPendingOrder({
          order: res.order,
          qrisDataUrl: res.paymentInstructions.qrisDataUrl,
        });
      } else {
        await apiFetch(`/orders/${res.order.id}/pay`, { method: 'POST' });
        await refreshUser();
        clearCart();
        navigate(`/orders/${res.order.id}/success`);
      }
    } catch (err: any) {
      setError(err.message ?? 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmQris = async () => {
    if (!pendingOrder) return;
    setSubmitting(true);
    try {
      await apiFetch(`/orders/${pendingOrder.order.id}/pay`, { method: 'POST' });
      await refreshUser();
      const orderId = pendingOrder.order.id;
      clearCart();
      setPendingOrder(null);
      navigate(`/orders/${orderId}/success`);
    } catch (err: any) {
      setError(err.message ?? 'Konfirmasi pembayaran gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  const ctaLabel =
    paymentMethod === 'QRIS'
      ? `Bayar dengan QRIS · ${formatRupiah(totalAmount)}`
      : `Bayar sekarang · ${formatRupiah(totalAmount)}`;

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          disabled={submitting || items.length === 0}
          onClick={() => void handleCheckout()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] disabled:opacity-60 transition cursor-pointer"
        >
          {submitting ? 'Memproses...' : ctaLabel}
        </button>
      }
    >
      <div className="px-6 pb-8 space-y-5">
        <TopBackHeader title="Checkout" />

        {error && (
          <div className="rounded-[12px] bg-[#FCECE7] border border-[#E7B6A8] px-3.5 py-2.5 text-[12px] text-[#8E3219]">
            {error}
          </div>
        )}

        {/* Pickup Info Card matching Figma 12 */}
        <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 wangsa-shadow">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#5A3526]">
            AMBIL SENDIRI
          </p>
          <p className="mt-2 text-[17px] font-bold text-[#292521]">
            {selectedBranch?.branchName ?? 'Kopi Wangsa Kemang'}
          </p>
          <p className="mt-1 text-[12px] text-[#77716B]">
            {selectedBranch?.address ?? 'Jl. Kemang Raya No. 18, Jakarta Selatan'}
          </p>
          <div className="mt-4 rounded-[12px] bg-[#F8F4EC] px-3.5 py-2.5 text-[12px] font-bold text-[#5A3526]">
            Estimasi siap · {selectedBranch?.estimatedPrepRange ?? '10–15 menit'}
          </div>
        </div>

        {/* Metode Pembayaran */}
        <div>
          <h2 className="text-[18px] font-bold text-[#292521]">Metode pembayaran</h2>

          <div className="mt-3 space-y-3">
            <PaymentOptionCard
              selected={paymentMethod === 'QRIS'}
              onClick={() => setPaymentMethod('QRIS')}
              icon={<QrCode size={22} className="text-[#5A3526]" />}
              title="QRIS"
              subtitle={
                <p className="text-[12px] text-[#77716B]">
                  Pindai dengan aplikasi favoritmu
                </p>
              }
            />

            <PaymentOptionCard
              selected={paymentMethod === 'EWALLET'}
              onClick={() => setPaymentMethod('EWALLET')}
              icon={<Wallet size={22} className="text-[#5A3526]" />}
              title="E-Wallet"
              subtitle={
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <img src="/assets/logo-gopay.png" alt="GoPay" className="h-3.5 object-contain" />
                  <img src="/assets/logo-ovo.png" alt="OVO" className="h-3.5 object-contain" />
                  <img src="/assets/logo-dana.png" alt="DANA" className="h-3.5 object-contain" />
                  <img src="/assets/logo-shopeepay.png" alt="ShopeePay" className="h-4 object-contain" />
                </div>
              }
            />

            <PaymentOptionCard
              selected={paymentMethod === 'BANK_TRANSFER'}
              onClick={() => setPaymentMethod('BANK_TRANSFER')}
              icon={<Landmark size={22} className="text-[#5A3526]" />}
              title="Transfer bank"
              subtitle={
                <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                  <img src="/assets/logo-bca.png" alt="BCA" className="h-3.5 object-contain" />
                  <img src="/assets/logo-mandiri.png" alt="Mandiri" className="h-3.5 object-contain" />
                  <img src="/assets/logo-bni.png" alt="BNI" className="h-3.5 object-contain" />
                </div>
              }
            />

            <PaymentOptionCard
              selected={paymentMethod === 'CASH_AT_OUTLET'}
              onClick={() => setPaymentMethod('CASH_AT_OUTLET')}
              icon={<Banknote size={22} className="text-[#5A3526]" />}
              title="Tunai di gerai"
              subtitle={
                <p className="text-[12px] text-[#77716B]">
                  Bayar saat mengambil pesanan
                </p>
              }
            />
          </div>
        </div>

        {/* Selected Voucher Summary */}
        {selectedVoucher && (
          <div className="rounded-[16px] bg-[#F8F4EC] border border-[#E8E2D9] p-4 flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold text-[#5A3526]">
                {selectedVoucher.voucher.title} terpakai
              </p>
              <button
                type="button"
                onClick={() => navigate('/cart')}
                className="text-[11px] font-semibold text-[#5A3526] mt-0.5 cursor-pointer"
              >
                Ubah voucher ›
              </button>
            </div>
            <span className="text-[13px] font-bold text-[#66866B]">
              −{formatRupiah(quote?.voucherDiscountAmount ?? 0)}
            </span>
          </div>
        )}

        {/* Total Summary */}
        <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 space-y-2 wangsa-shadow">
          <div className="flex justify-between text-[13px] text-[#77716B]">
            <span>Subtotal</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          {(quote?.voucherDiscountAmount ?? 0) > 0 && (
            <div className="flex justify-between text-[13px] text-[#66866B]">
              <span>Voucher</span>
              <span>−{formatRupiah(quote!.voucherDiscountAmount)}</span>
            </div>
          )}
          {(quote?.pointsDiscountAmount ?? 0) > 0 && (
            <div className="flex justify-between text-[13px] text-[#66866B]">
              <span>Poin</span>
              <span>−{formatRupiah(quote!.pointsDiscountAmount)}</span>
            </div>
          )}
          <div className="pt-2 border-t border-[#EEE8E1] flex justify-between text-[15px] font-bold text-[#5A3526]">
            <span>Total</span>
            <span>{formatRupiah(totalAmount)}</span>
          </div>
        </div>

        <p className="text-[11px] text-center text-[#77716B]">
          Dengan memesan, kamu menyetujui ketentuan pemesanan Wangsa.
        </p>
      </div>

      {/* Overlay · Pembayaran QRIS */}
      <OverlayModal
        open={Boolean(pendingOrder)}
        onClose={() => setPendingOrder(null)}
        title="Bayar dengan QRIS"
      >
        {pendingOrder && (
          <div className="text-center">
            <p className="text-[12px] text-[#77716B]">
              {pendingOrder.order.branch.shortName} · #{pendingOrder.order.orderNumber}
            </p>
            <p className="mt-2 text-[26px] font-bold text-[#5A3526]">
              {formatRupiah(pendingOrder.order.totalAmount)}
            </p>

            <div className="mt-4 inline-block p-3 rounded-[16px] bg-white border border-[#EEE8E1]">
              {pendingOrder.qrisDataUrl ? (
                <img
                  src={pendingOrder.qrisDataUrl}
                  alt="Kode QRIS Pembayaran"
                  className="w-[190px] h-[190px]"
                />
              ) : (
                <QrCode size={180} className="text-[#5A3526]" />
              )}
            </div>

            <p className="mt-3 text-[11px] text-[#77716B]">
              Pindai dengan aplikasi pembayaran pilihanmu.
            </p>
            <p className="mt-1 text-[11px] font-bold text-[#5A3526]">
              Selesaikan dalam 10 menit
            </p>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmQris()}
              className="mt-5 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer hover:bg-[#492A1E]"
            >
              {submitting ? 'Memverifikasi...' : 'Saya sudah membayar'}
            </button>
            <p className="mt-2 text-[10px] text-[#77716B]">
              Pratinjau pembayaran untuk simulasi prototipe
            </p>
          </div>
        )}
      </OverlayModal>
    </MobileShell>
  );
}

function PaymentOptionCard({
  selected,
  onClick,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-[20px] bg-[#FFFFFF] p-4 flex items-center gap-3.5 border text-left transition cursor-pointer ${
        selected ? 'border-[#5A3526] bg-[#F8F4EC]/50' : 'border-[#EEE8E1]'
      }`}
    >
      <div className="w-10 h-10 rounded-[11px] bg-[#F8F4EC] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-bold text-[#5A3526]">{title}</p>
        {subtitle}
      </div>
      <span
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
          selected ? 'border-[#5A3526]' : 'border-[#D4CBC0]'
        }`}
      >
        {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#5A3526]" />}
      </span>
    </button>
  );
}
