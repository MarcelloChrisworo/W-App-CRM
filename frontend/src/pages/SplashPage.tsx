import { useNavigate } from 'react-router-dom';
import { MobileShell } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';

export function SplashPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <MobileShell
      bgClassName="bg-[#F8F4EC]"
      stickyFooter={
        <button
          type="button"
          onClick={() => navigate(user ? '/' : '/welcome')}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
        >
          Mulai cerita kopimu
        </button>
      }
    >
      <div className="min-h-full flex flex-col items-center justify-between px-6 pt-20 pb-8 bg-[#F8F4EC]">
        <div className="flex flex-col items-center text-center">
          <div className="w-[208px] h-[208px] rounded-full overflow-hidden flex items-center justify-center">
            <img
              src="/assets/logo-wangsa.png"
              alt="Logo Kopi Wangsa"
              className="w-full h-full object-contain"
            />
          </div>
          <p className="mt-2 text-[14px] font-medium text-[#5A3526]">
            Your Coffee, Your Way.
          </p>
        </div>

        <div className="text-center mt-24">
          <p className="text-[11px] font-bold tracking-[0.08em] text-[#5A3526]">
            DIBUAT DENGAN HATI
          </p>
          <p className="text-[12px] text-[#77716B] mt-1">Sejak 2020 · Jakarta</p>
        </div>
      </div>
    </MobileShell>
  );
}
