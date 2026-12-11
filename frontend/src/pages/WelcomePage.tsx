import { useNavigate } from 'react-router-dom';
import { MobileShell } from '../components/MobileShell';

export function WelcomePage() {
  const navigate = useNavigate();

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="w-full py-4 rounded-[12px] bg-[#FFFFFF] border border-[#EEE8E1] text-[#5A3526] font-bold text-[14px] hover:bg-[#F8F4EC] transition cursor-pointer"
        >
          Daftar akun baru
        </button>
      }
    >
      <div className="relative flex flex-col">
        <div className="h-[390px] w-full overflow-hidden">
          <img
            src="/assets/momen-wangsa.png"
            alt="Momen Kopi Wangsa"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative -mt-7 rounded-t-[24px] bg-[#FAF8F5] px-6 pt-8 pb-6">
          <div className="absolute -top-8 left-6 w-[62px] h-[62px] rounded-full bg-[#F8F4EC] border border-[#EEE8E1] overflow-hidden shadow-md">
            <img
              src="/assets/logo-wangsa.png"
              alt="Logo Wangsa"
              className="w-full h-full object-contain p-1"
            />
          </div>

          <h1 className="mt-4 text-[28px] font-semibold leading-[1.35] tracking-[-0.014em] text-[#292521]">
            Coffee tastes better
            <br />
            when it’s yours.
          </h1>
          <p className="mt-3 text-[14px] leading-[1.45] text-[#77716B]">
            Nikmati pengalaman ngopi yang lebih personal bersama Wangsa.
          </p>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-6 w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
          >
            Masuk
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
