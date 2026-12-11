import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Coffee, ReceiptText, Gift, User as UserIcon, ChevronLeft } from 'lucide-react';

interface MobileShellProps {
  children: React.ReactNode;
  showBottomNav?: boolean;
  bgClassName?: string;
  stickyFooter?: React.ReactNode;
}

export function MobileShell({
  children,
  showBottomNav = false,
  bgClassName = 'bg-[#FAF8F5]',
  stickyFooter,
}: MobileShellProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Beranda', path: '/', icon: Home },
    { label: 'Menu', path: '/menu', icon: Coffee },
    { label: 'Pesanan', path: '/orders', icon: ReceiptText },
    { label: 'Rewards', path: '/rewards', icon: Gift },
    { label: 'Profil', path: '/profile', icon: UserIcon },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen w-full bg-[#EFE9DF] flex justify-center sm:py-6">
      <div
        className={`relative w-full max-w-[390px] min-h-screen sm:min-h-[844px] sm:max-h-[844px] sm:rounded-[32px] sm:border sm:border-[#E8E2D9] sm:shadow-[0_24px_60px_rgba(64,41,26,0.16)] flex flex-col overflow-hidden ${bgClassName}`}
      >
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {children}
        </div>

        {stickyFooter && (
          <div className="shrink-0 bg-[#FFFFFF] border-t border-[#EEE8E1] px-6 py-4">
            {stickyFooter}
          </div>
        )}

        {showBottomNav && (
          <nav className="shrink-0 bg-[#FFFFFF] border-t border-[#EEE8E1] rounded-t-[24px] wangsa-nav-shadow px-2 pt-2.5 pb-3">
            <div className="grid grid-cols-5 items-center">
              {navItems.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="flex flex-col items-center justify-center gap-1 py-1 cursor-pointer group"
                  >
                    <Icon
                      size={20}
                      strokeWidth={active ? 2.2 : 1.7}
                      className={active ? 'text-[#5A3526]' : 'text-[#77716B]'}
                    />
                    <span
                      className={`text-[11px] leading-tight ${
                        active
                          ? 'font-bold text-[#5A3526]'
                          : 'font-medium text-[#77716B]'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span
                      className={`h-[3px] w-5 rounded-full transition-opacity ${
                        active ? 'bg-[#5A3526] opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

export function TopBackHeader({
  title,
  onBack,
  rightSlot,
}: {
  title: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between pt-5 pb-3">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : navigate(-1))}
          className="w-8 h-8 -ml-1 flex items-center justify-center rounded-full hover:bg-[#EEE8E1] text-[#292521] cursor-pointer"
          aria-label="Kembali"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-[16px] font-semibold text-[#292521]">{title}</h1>
      </div>
      {rightSlot}
    </div>
  );
}
