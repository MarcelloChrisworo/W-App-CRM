import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name,
        email,
        phone,
        password,
        ...(referralCode.trim() ? { referralCode: referralCode.trim() } : {}),
      });
      navigate('/onboarding');
    } catch (err: any) {
      setError(err.message ?? 'Pendaftaran gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] disabled:opacity-60 transition cursor-pointer"
        >
          {submitting ? 'Membuat akun...' : 'Daftar sekarang'}
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="px-6 pb-8">
        <TopBackHeader title="Buat akun Wangsa" onBack={() => navigate('/welcome')} />

        <h2 className="mt-2 text-[26px] font-semibold text-[#5A3526] leading-tight">
          Kenalan dulu, yuk.
        </h2>
        <p className="mt-1 text-[13px] text-[#77716B]">
          Satu akun untuk semua momen ngopimu.
        </p>

        {error && (
          <div className="mt-4 rounded-[12px] bg-[#FCECE7] border border-[#E7B6A8] px-3.5 py-2.5 text-[12px] text-[#8E3219]">
            {error}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <Field
            label="Nama lengkap"
            placeholder="Ilham Doe"
            value={name}
            onChange={setName}
            required
          />
          <Field
            label="Email"
            type="email"
            placeholder="ilham.doe@gmail.com"
            value={email}
            onChange={setEmail}
            required
          />
          <Field
            label="Nomor telepon"
            type="tel"
            placeholder="0812 3456 7890"
            value={phone}
            onChange={setPhone}
            required
          />
          <Field
            label="Kata sandi"
            type="password"
            placeholder="Minimal 6 karakter"
            value={password}
            onChange={setPassword}
            required
          />
          <Field
            label="Konfirmasi kata sandi"
            type="password"
            placeholder="Ulangi kata sandi"
            value={confirmPassword}
            onChange={setConfirmPassword}
            required
          />
          <Field
            label="Kode referral (opsional)"
            placeholder="Masukkan kode temanmu"
            value={referralCode}
            onChange={setReferralCode}
          />
        </div>

        <p className="mt-5 text-[11px] leading-[1.45] text-[#77716B]">
          Dengan mendaftar, kamu menyetujui Syarat & Ketentuan serta Kebijakan Privasi Wangsa.
        </p>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[12px] font-bold text-[#5A3526] cursor-pointer"
          >
            Sudah punya akun? Masuk
          </button>
        </div>
      </form>
    </MobileShell>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-[12px] font-semibold text-[#292521] mb-1.5">
        {label}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[14px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 text-[14px] text-[#292521] placeholder:text-[#79736C]/70 focus:outline-none focus:border-[#5A3526]"
      />
    </label>
  );
}
