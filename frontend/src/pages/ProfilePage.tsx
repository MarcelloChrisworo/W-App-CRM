import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Ticket,
  History,
  Coffee,
  MapPin,
  MessageSquare,
  HelpCircle,
  Bell,
  QrCode,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
        <div className="px-6 pt-20 text-center">
          <h1 className="text-[22px] font-bold text-[#5A3526]">Profil saya</h1>
          <p className="mt-2 text-[13px] text-[#77716B]">
            Masuk untuk mengakses QR Member, voucher, dan preferensi kopimu.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-6 px-6 py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[13px] cursor-pointer"
          >
            Masuk ke Wangsa
          </button>
        </div>
      </MobileShell>
    );
  }

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await apiFetch('/profile', {
        method: 'PATCH',
        body: { name, email, phone },
      });
      await refreshUser();
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const tierLabel = user.memberTier.charAt(0) + user.memberTier.slice(1).toLowerCase();

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      <div className="px-6 pt-6 pb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-[26px] font-semibold text-[#5A3526]">Profil saya</h1>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="px-3 py-2 rounded-[12px] bg-[#F8F4EC] border border-[#E8E2D9] flex items-center gap-1.5 text-[12px] font-bold text-[#5A3526] cursor-pointer"
          >
            <QrCode size={16} />
            QR Member
          </button>
        </div>

        {/* Identity Card matching Figma 20 */}
        <div className="mt-5 rounded-[22px] bg-[#FFFFFF] border border-[#EEE8E1] p-5 wangsa-shadow">
          <div className="flex items-center gap-4">
            <img
              src="/assets/ilham.png"
              alt={user.name}
              className="w-16 h-16 rounded-full object-cover shrink-0"
            />
            <div>
              <p className="text-[18px] font-bold text-[#5A3526]">{user.name}</p>
              <p className="text-[12px] text-[#77716B]">Anggota {tierLabel}</p>
            </div>
          </div>

          <div className="mt-5 space-y-2 text-[12px] text-[#292521]">
            <p>{user.email}</p>
            <p>{user.phone}</p>
            <p className="pt-1 text-[#77716B]">ID Pelanggan · {user.memberCode}</p>
          </div>
        </div>

        {/* Membership Banner */}
        <button
          type="button"
          onClick={() => navigate('/rewards')}
          className="mt-4 w-full rounded-[22px] bg-[#5A3526] p-5 text-white flex items-center justify-between text-left cursor-pointer wangsa-card-shadow"
        >
          <div>
            <p className="text-[16px] font-bold">{tierLabel} Circle</p>
            <p className="mt-1 text-[11px] text-[#F8F4EC]">
              Lihat keanggotaan →
            </p>
          </div>
          <p className="text-[18px] font-bold">{user.pointsBalance} poin</p>
        </button>

        {/* Role Portal Shortcut for Staff / Admin */}
        {(user.role === 'STAFF' || user.role === 'ADMIN') && (
          <button
            type="button"
            onClick={() => navigate(user.role === 'ADMIN' ? '/admin' : '/staff')}
            className="mt-4 w-full rounded-[16px] bg-[#EDF3EE] border border-[#66866B]/30 px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard size={18} className="text-[#66866B]" />
              <span className="text-[13px] font-bold text-[#292521]">
                {user.role === 'ADMIN'
                  ? 'Buka Dashboard Manajemen & Analitik'
                  : 'Buka Portal Kasir / Barista (POS)'}
              </span>
            </div>
            <span className="text-[#66866B] font-bold">›</span>
          </button>
        )}

        {/* Menu List */}
        <div className="mt-5 space-y-2.5">
          <MenuRow
            icon={<UserIcon size={18} />}
            label="Edit profil"
            onClick={() => {
              setName(user.name);
              setEmail(user.email);
              setPhone(user.phone);
              setEditOpen(true);
            }}
          />
          <MenuRow
            icon={<Ticket size={18} />}
            label="Voucher saya"
            onClick={() => navigate('/vouchers')}
          />
          <MenuRow
            icon={<History size={18} />}
            label="Riwayat transaksi"
            onClick={() => navigate('/orders')}
          />
          <MenuRow
            icon={<Coffee size={18} />}
            label="Preferensi kopi"
            onClick={() => navigate('/profile/preferences')}
          />
          <MenuRow
            icon={<MapPin size={18} />}
            label="Gerai tersimpan"
            onClick={() => navigate('/branches')}
          />
          <MenuRow
            icon={<MessageSquare size={18} />}
            label="Riwayat ulasan"
            onClick={() => navigate('/reviews')}
          />
          <MenuRow
            icon={<HelpCircle size={18} />}
            label="Riwayat keluhan"
            onClick={() => navigate('/complaints')}
          />
          <MenuRow
            icon={<Bell size={18} />}
            label="Pengaturan notifikasi"
            onClick={() => navigate('/notifications')}
          />
        </div>

        {/* Referral Card */}
        <button
          type="button"
          onClick={() => navigate('/referrals')}
          className="mt-5 w-full rounded-[22px] bg-[#F8F4EC] border border-[#E8E2D9] p-4 text-left cursor-pointer"
        >
          <p className="text-[14px] font-bold text-[#5A3526]">
            Ngopi bareng, untung bareng.
          </p>
          <p className="mt-2 text-[12px] font-semibold text-[#5A3526]">
            Bagikan kode {user.referralCode} →
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/welcome');
          }}
          className="mt-5 w-full py-3 rounded-[12px] border border-[#EEE8E1] bg-[#FFFFFF] text-[13px] font-semibold text-[#77716B] flex items-center justify-center gap-2 cursor-pointer hover:text-[#292521]"
        >
          <LogOut size={16} />
          Keluar akun
        </button>

        <p className="mt-6 text-center text-[11px] text-[#77716B]">
          WANGSA · Your Coffee, Your Way.
        </p>
      </div>

      {/* Overlay · Edit profil */}
      <OverlayModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit profil"
      >
        <div className="space-y-3.5">
          <label className="block">
            <span className="block text-[12px] font-semibold mb-1">Nama lengkap</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[12px] bg-white border border-[#EEE8E1] px-3.5 py-2.5 text-[14px]"
            />
          </label>
          <label className="block">
            <span className="block text-[12px] font-semibold mb-1">Email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[12px] bg-white border border-[#EEE8E1] px-3.5 py-2.5 text-[14px]"
            />
          </label>
          <label className="block">
            <span className="block text-[12px] font-semibold mb-1">Nomor telepon</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-[12px] bg-white border border-[#EEE8E1] px-3.5 py-2.5 text-[14px]"
            />
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveProfile()}
            className="w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </button>
        </div>
      </OverlayModal>

      {/* QR Member Overlay for Kasir POS Scan (MOD-01 / UC-05) */}
      <OverlayModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="QR Member Wangsa"
      >
        <div className="text-center">
          <p className="text-[12px] text-[#77716B]">
            Tunjukkan QR ini kepada kasir saat memesan di gerai agar transaksi & poin otomatis masuk.
          </p>
          {user.qrDataUrl && (
            <div className="mt-4 inline-block p-3 rounded-[18px] bg-white border border-[#EEE8E1]">
              <img
                src={user.qrDataUrl}
                alt="QR Member"
                className="w-[200px] h-[200px]"
              />
            </div>
          )}
          <p className="mt-3 text-[16px] font-bold text-[#5A3526]">
            {user.memberCode}
          </p>
          <p className="text-[11px] text-[#77716B]">{user.memberQrCode}</p>
        </div>
      </OverlayModal>
    </MobileShell>
  );
}

function MenuRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 flex items-center justify-between text-left cursor-pointer hover:border-[#5A3526]/40 transition"
    >
      <div className="flex items-center gap-3 text-[#5A3526]">
        {icon}
        <span className="text-[13px] font-semibold text-[#292521]">{label}</span>
      </div>
      <span className="text-[#77716B]">›</span>
    </button>
  );
}
