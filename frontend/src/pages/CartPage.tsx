import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah, getMenuImage } from '../lib/assets';
import { UserVoucher } from '../types';

export function CartPage() {
  const navigate = useNavigate();
  const { user, selectedBranch } = useAuth();
  const {
    items,
    selectedVoucher,
    setSelectedVoucher,
    usePoints,
    setUsePoints,
    updateQuantity,
    removeItem,
    subtotal,
  } = useCart();

  const [vouchers, setVouchers] = useState<UserVoucher[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [quote, setQuote] = useState<{
    voucherDiscountAmount: number;
    pointsDiscountAmount: number;
    pointsRedeemed: number;
    totalAmount: number;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<UserVoucher[]>('/loyalty/vouchers?status=ACTIVE')
      .then(setVouchers)
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user || !selectedBranch || items.length === 0) {
      setQuote(null);
      return;
    }
    const pointsToRedeem = usePoints ? Math.min(user.pointsBalance, 100) : 0;
    apiFetch<{
      voucherDiscountAmount: number;
      pointsDiscountAmount: number;
      pointsRedeemed: number;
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

  const finalTotal = quote?.totalAmount ?? subtotal;

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        items.length > 0 ? (
          <button
            type="button"
            onClick={() => navigate(user ? '/checkout' : '/login')}
            className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
          >
            Lanjut checkout · {formatRupiah(finalTotal)}
          </button>
        ) : undefined
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Keranjangmu" />

        {items.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="text-[18px] font-bold text-[#5A3526]">
              Keranjangmu masih kosong
            </p>
            <p className="mt-2 text-[13px] text-[#77716B]">
              Yuk pilih kopi atau camilan hangat dulu.
            </p>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="mt-6 px-6 py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[13px] cursor-pointer"
            >
              Jelajahi menu
            </button>
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            {/* Pickup Branch */}
            <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 flex items-center justify-between wangsa-shadow">
              <div>
                <p className="text-[10px] font-bold tracking-[0.06em] text-[#77716B]">
                  AMBIL DI GERAI
                </p>
                <p className="mt-1 text-[15px] font-bold text-[#292521]">
                  {selectedBranch?.shortName ?? 'Wangsa Kemang'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/branches')}
                className="text-[12px] font-bold text-[#5A3526] cursor-pointer"
              >
                Ganti ›
              </button>
            </div>

            {/* Cart Items */}
            {items.map((item) => {
              const unitPrice =
                item.menu.basePrice +
                (item.size === 'BESAR' ? item.menu.largeSizeUpcharge : 0);
              return (
                <div
                  key={item.cartItemId}
                  className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 wangsa-shadow"
                >
                  <div className="flex gap-3.5">
                    <img
                      src={getMenuImage(item.menu)}
                      alt={item.menu.name}
                      className="w-[82px] h-[82px] rounded-[10px] object-cover shrink-0"
                    />
                    <div className="flex-1">
                      <p className="text-[15px] font-bold text-[#292521]">
                        {item.menu.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#77716B] capitalize">
                        {[item.temperature, item.size]
                          .filter(Boolean)
                          .join(' · ')
                          .toLowerCase()}
                      </p>
                      {item.sweetness && (
                        <p className="text-[11px] text-[#77716B] capitalize">
                          {item.sweetness.replace('_', ' ').toLowerCase()}
                        </p>
                      )}
                      <p className="mt-2 text-[14px] font-bold text-[#5A3526]">
                        {formatRupiah(unitPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EEE8E1] flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/menu/${item.menu.id}`)}
                        className="text-[12px] font-bold text-[#5A3526] cursor-pointer"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartItemId)}
                        className="text-[12px] font-medium text-[#77716B] cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>

                    <div className="flex items-center rounded-[10px] border border-[#EEE8E1] h-[38px]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, -1)}
                        className="w-9 h-full text-[#77716B] cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-9 text-center text-[14px] font-bold text-[#5A3526] border-x border-[#EEE8E1]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, 1)}
                        className="w-9 h-full text-[#5A3526] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="text-[13px] font-bold text-[#5A3526] cursor-pointer"
            >
              + Tambah menu lainnya
            </button>

            {/* Voucher Card */}
            {user && (
              <button
                type="button"
                onClick={() => setVoucherModalOpen(true)}
                className="w-full rounded-[16px] bg-[#F8F4EC] border border-[#E8E2D9] p-4 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <p className="text-[14px] font-bold text-[#5A3526]">
                    {selectedVoucher
                      ? selectedVoucher.voucher.title
                      : vouchers.length > 0
                      ? 'Pilih voucher tersedia'
                      : 'Belum ada voucher aktif'}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#77716B]">
                    {quote?.voucherDiscountAmount
                      ? `Kamu hemat ${formatRupiah(quote.voucherDiscountAmount)}`
                      : `${vouchers.length} voucher siap dipakai`}
                  </p>
                </div>
                <span className="text-[20px] text-[#5A3526]">›</span>
              </button>
            )}

            {/* Use Wangsa Points Toggle */}
            {user && user.pointsBalance >= 10 && (
              <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 flex items-center justify-between wangsa-shadow">
                <div>
                  <p className="text-[14px] font-bold text-[#292521]">
                    Gunakan {Math.min(user.pointsBalance, 100)} poin
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#77716B]">
                    Saldo {user.pointsBalance} poin · Hemat{' '}
                    {formatRupiah(Math.min(user.pointsBalance, 100) * 10)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUsePoints(!usePoints)}
                  className={`w-[46px] h-[26px] rounded-full p-0.5 transition cursor-pointer ${
                    usePoints ? 'bg-[#5A3526]' : 'bg-[#EEE8E1]'
                  }`}
                >
                  <div
                    className={`w-[22px] h-[22px] rounded-full bg-white shadow transition-transform ${
                      usePoints ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Payment Breakdown */}
            <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 space-y-2.5 wangsa-shadow">
              <div className="flex justify-between text-[13px] text-[#77716B]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#292521]">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              {(quote?.voucherDiscountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-[13px] text-[#66866B]">
                  <span>Diskon voucher</span>
                  <span className="font-semibold">
                    −{formatRupiah(quote!.voucherDiscountAmount)}
                  </span>
                </div>
              )}
              {(quote?.pointsDiscountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-[13px] text-[#66866B]">
                  <span>Tukar Wangsa Points</span>
                  <span className="font-semibold">
                    −{formatRupiah(quote!.pointsDiscountAmount)}
                  </span>
                </div>
              )}
              <div className="pt-2.5 border-t border-[#EEE8E1] flex justify-between text-[15px] font-bold text-[#5A3526]">
                <span>Total pembayaran</span>
                <span>{formatRupiah(finalTotal)}</span>
              </div>
            </div>

            <p className="text-[11px] text-[#77716B] text-center">
              Harga sudah termasuk pajak. Tanpa biaya layanan.
            </p>
          </div>
        )}
      </div>

      {/* Overlay · Pilih voucher */}
      <OverlayModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        title="Voucher untukmu"
      >
        <div className="space-y-3 max-h-[340px] overflow-y-auto">
          {vouchers.map((uv) => {
            const active = selectedVoucher?.id === uv.id;
            return (
              <button
                key={uv.id}
                type="button"
                onClick={() => {
                  setSelectedVoucher(active ? null : uv);
                  setVoucherModalOpen(false);
                }}
                className={`w-full rounded-[20px] p-4 text-left border transition cursor-pointer ${
                  active
                    ? 'bg-[#F8F4EC] border-[#5A3526]'
                    : 'bg-[#FFFFFF] border-[#EEE8E1]'
                }`}
              >
                <p className="text-[10px] font-bold tracking-[0.06em] text-[#5A3526]">
                  {uv.voucher.label}
                </p>
                <p className="mt-1.5 text-[24px] font-bold text-[#5A3526]">
                  {uv.voucher.title}
                </p>
                <p className="mt-1 text-[12px] text-[#77716B]">{uv.voucher.terms}</p>
                <p className="mt-3 text-[12px] font-bold text-[#5A3526]">
                  {active ? '● Terpilih' : 'Pilih voucher'}
                </p>
              </button>
            );
          })}
          {vouchers.length === 0 && (
            <p className="text-[13px] text-[#77716B]">
              Belum ada voucher aktif. Tukar poin di Wangsa Rewards!
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setVoucherModalOpen(false)}
          className="mt-4 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Gunakan voucher
        </button>
      </OverlayModal>
    </MobileShell>
  );
}
