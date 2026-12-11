import { useNavigate } from 'react-router-dom';
import { MobileShell } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';

export function WelcomeVoucherPage() {
  const navigate = useNavigate();
  const { user, clearWelcomeVoucher } = useAuth();
  const firstName = user?.name.split(' ')[0] ?? 'Teman';

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() => {
            clearWelcomeVoucher();
            navigate('/');
          }}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
        >
          Pakai voucher & mulai pesan
        </button>
      }
    >
      <div className="px-6 pt-10 pb-8 flex flex-col items-center text-center">
        <div className="w-[62px] h-[62px] rounded-full overflow-hidden bg-[#F8F4EC] border border-[#EEE8E1]">
          <img
            src="/assets/logo-wangsa.png"
            alt="Logo Wangsa"
            className="w-full h-full object-contain p-1"
          />
        </div>

        <div className="mt-6 w-[214px] h-[214px] rounded-full overflow-hidden shadow-md">
          <img
            src="/assets/kopi-susu.png"
            alt="Kopi Susu Wangsa"
            className="w-full h-full object-cover"
          />
        </div>

        <h1 className="mt-7 text-[28px] font-semibold leading-[1.3] tracking-[-0.014em] text-[#5A3526]">
          Kopi pertamamu,
          <br />
          lebih istimewa.
        </h1>

        <p className="mt-3 text-[13px] leading-[1.5] text-[#77716B]">
          Selamat datang, {firstName}. Ini hadiah kecil
          <br />
          untuk cerita baru kita.
        </p>

        <div className="mt-6 w-full rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-5 text-left">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#5A3526]">
            KHUSUS UNTUKMU
          </p>
          <p className="mt-2 text-[28px] font-semibold text-[#5A3526] leading-tight">
            Diskon 50%
          </p>
          <p className="mt-1.5 text-[12px] text-[#77716B]">
            Maks. Rp14.000 · Berlaku 7 hari
          </p>
        </div>

        <p className="mt-4 text-[11px] text-[#77716B]">
          Tanpa minimum belanja · 1× pemakaian
        </p>
      </div>
    </MobileShell>
  );
}
