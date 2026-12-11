import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('ilham.doe@gmail.com');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'STAFF') navigate('/staff');
      else navigate('/');
    } catch (err: any) {
      setError(err.message ?? 'Email atau kata sandi salah.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell bgClassName="bg-[#FAF8F5]">
      <form onSubmit={handleSubmit} className="min-h-full flex flex-col justify-between px-6 pb-8">
        <div>
          <TopBackHeader title="Masuk ke Wangsa" onBack={() => navigate('/welcome')} />

          <h2 className="mt-3 text-[26px] font-semibold text-[#5A3526] leading-tight">
            Senang kamu kembali.
          </h2>
          <p className="mt-1.5 text-[14px] text-[#77716B]">
            Kopi favoritmu sudah menunggu.
          </p>

          {error && (
            <div className="mt-4 rounded-[12px] bg-[#FCECE7] border border-[#E7B6A8] px-3.5 py-2.5 text-[12px] text-[#8E3219]">
              {error}
            </div>
          )}

          <div className="mt-10 space-y-4">
            <label className="block">
              <span className="block text-[12px] font-semibold text-[#292521] mb-1.5">
                Email atau nomor telepon
              </span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ilham.doe@gmail.com"
                className="w-full rounded-[14px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 text-[14px] text-[#292521] focus:outline-none focus:border-[#5A3526]"
              />
            </label>

            <label className="block">
              <span className="block text-[12px] font-semibold text-[#292521] mb-1.5">
                Kata sandi
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[14px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 text-[14px] text-[#292521] focus:outline-none focus:border-[#5A3526]"
              />
            </label>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setError('Gunakan akun demo di bawah untuk masuk cepat.')}
                className="text-[12px] font-bold text-[#5A3526] cursor-pointer"
              >
                Lupa kata sandi?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? 'Memproses...' : 'Masuk'}
          </button>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="text-[12px] font-medium text-[#5A3526] cursor-pointer"
            >
              Belum punya akun? <span className="font-bold">Daftar sekarang</span>
            </button>
          </div>

          <div className="mt-7 rounded-[16px] bg-[#F8F4EC] border border-[#EEE8E1] p-3.5">
            <p className="text-[11px] font-bold text-[#5A3526] mb-2">
              AKSES CEPAT DEMO (PROTOTIPE)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setIdentifier('ilham.doe@gmail.com');
                  setPassword('Password123!');
                }}
                className="px-2.5 py-1 rounded-[8px] bg-[#FFFFFF] border border-[#EEE8E1] text-[11px] font-semibold text-[#5A3526] cursor-pointer"
              >
                Pelanggan (Ilham)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('kasir.kemang@kopiwangsa.id');
                  setPassword('Staff123!');
                }}
                className="px-2.5 py-1 rounded-[8px] bg-[#FFFFFF] border border-[#EEE8E1] text-[11px] font-semibold text-[#5A3526] cursor-pointer"
              >
                Kasir / Barista
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('admin@kopiwangsa.id');
                  setPassword('Admin123!');
                }}
                className="px-2.5 py-1 rounded-[8px] bg-[#FFFFFF] border border-[#EEE8E1] text-[11px] font-semibold text-[#5A3526] cursor-pointer"
              >
                Manajemen / Admin
              </button>
            </div>
          </div>
        </div>

        <p className="mt-10 text-center text-[12px] text-[#77716B]">
          Your Coffee, Your Way.
        </p>
      </form>
    </MobileShell>
  );
}
