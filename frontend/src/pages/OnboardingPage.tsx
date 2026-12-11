import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface StepState {
  drinkType: 'KOPI' | 'NONKOPI' | 'KEDUANYA';
  sweetnessLevel: 'TANPA_GULA' | 'SEDIKIT_MANIS' | 'NORMAL' | 'EKSTRA_MANIS';
  favoriteCategory: 'KOPI_SUSU' | 'ESPRESSO' | 'SEDUH_MANUAL' | 'TEH' | 'COKELAT';
  cafeActivity: 'KERJA_DARI_KAFE' | 'BELAJAR' | 'KUMPUL_TEMAN' | 'BAWA_PULANG';
  favoriteTime: 'PAGI' | 'SIANG' | 'MALAM';
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<StepState>({
    drinkType: 'KEDUANYA',
    sweetnessLevel: 'SEDIKIT_MANIS',
    favoriteCategory: 'KOPI_SUSU',
    cafeActivity: 'KERJA_DARI_KAFE',
    favoriteTime: 'SIANG',
  });

  const handleNext = async () => {
    if (step < 5) {
      setStep(step + 1);
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/profile/preferences', {
        method: 'PUT',
        body: prefs,
      });
      await refreshUser();
      navigate('/welcome-voucher');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleNext()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] disabled:opacity-60 transition cursor-pointer"
        >
          {step === 5 ? (saving ? 'Menyimpan...' : 'Temukan kopiku') : 'Lanjutkan'}
        </button>
      }
    >
      <div className="min-h-full flex flex-col justify-between px-6 pb-8">
        <div>
          <TopBackHeader
            title="Selera kopimu"
            onBack={() => (step > 1 ? setStep(step - 1) : navigate('/'))}
          />

          {/* 5-segment Progress Bar matching Figma 05a-05e */}
          <div className="grid grid-cols-5 gap-2 mt-2">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`h-[5px] rounded-full transition-colors ${
                  idx <= step ? 'bg-[#5A3526]' : 'bg-[#EEE8E1]'
                }`}
              />
            ))}
          </div>

          <p className="mt-5 text-[11px] font-bold tracking-[0.06em] text-[#5A3526]">
            LANGKAH {step} DARI 5
          </p>

          {step === 1 && (
            <>
              <h2 className="mt-1.5 text-[24px] font-semibold text-[#292521]">
                Kamu tim yang mana?
              </h2>
              <p className="mt-1 text-[14px] text-[#77716B]">
                Biar rekomendasi kami pas dengan seleramu.
              </p>

              <div className="mt-6 space-y-3.5">
                {[
                  {
                    value: 'KOPI' as const,
                    title: 'Kopi',
                    subtitle: 'Espresso, susu, dan cerita',
                    img: '/assets/americano.png',
                  },
                  {
                    value: 'NONKOPI' as const,
                    title: 'Nonkopi',
                    subtitle: 'Segar tanpa espresso',
                    img: '/assets/matcha.png',
                  },
                  {
                    value: 'KEDUANYA' as const,
                    title: 'Keduanya',
                    subtitle: 'Selalu terbuka untuk semua rasa',
                    img: '/assets/kopi-susu.png',
                  },
                ].map((opt) => {
                  const selected = prefs.drinkType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrefs({ ...prefs, drinkType: opt.value })}
                      className={`w-full flex items-center gap-4 p-3 rounded-[18px] border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[#F8F4EC] border-[#5A3526]'
                          : 'bg-[#FFFFFF] border-[#EEE8E1]'
                      }`}
                    >
                      <img
                        src={opt.img}
                        alt={opt.title}
                        className="w-16 h-16 rounded-[12px] object-cover shrink-0"
                      />
                      <div className="flex-1">
                        <p className="text-[15px] font-bold text-[#292521]">{opt.title}</p>
                        <p className="text-[12px] text-[#77716B] mt-0.5">{opt.subtitle}</p>
                      </div>
                      <RadioDot selected={selected} />
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="mt-1.5 text-[24px] font-semibold text-[#292521]">
                Manisnya seberapa?
              </h2>
              <p className="mt-1 text-[14px] text-[#77716B]">
                Rasa yang pas dimulai dari pilihan kecil.
              </p>
              <div className="mt-6 space-y-3">
                {[
                  { value: 'SEDIKIT_MANIS' as const, label: 'Sedikit manis' },
                  { value: 'NORMAL' as const, label: 'Normal' },
                  { value: 'EKSTRA_MANIS' as const, label: 'Ekstra manis' },
                  { value: 'TANPA_GULA' as const, label: 'Tanpa gula' },
                ].map((opt) => (
                  <OptionRow
                    key={opt.value}
                    label={opt.label}
                    selected={prefs.sweetnessLevel === opt.value}
                    onClick={() => setPrefs({ ...prefs, sweetnessLevel: opt.value })}
                  />
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="mt-1.5 text-[24px] font-semibold text-[#292521]">
                Apa favoritmu?
              </h2>
              <p className="mt-1 text-[14px] text-[#77716B]">
                Pilih kategori yang paling bikin kamu penasaran.
              </p>
              <div className="mt-6 space-y-3">
                {[
                  { value: 'KOPI_SUSU' as const, label: 'Kopi susu' },
                  { value: 'ESPRESSO' as const, label: 'Espresso' },
                  { value: 'SEDUH_MANUAL' as const, label: 'Seduh manual' },
                  { value: 'TEH' as const, label: 'Teh' },
                  { value: 'COKELAT' as const, label: 'Cokelat' },
                ].map((opt) => (
                  <OptionRow
                    key={opt.value}
                    label={opt.label}
                    selected={prefs.favoriteCategory === opt.value}
                    onClick={() => setPrefs({ ...prefs, favoriteCategory: opt.value })}
                  />
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h2 className="mt-1.5 text-[24px] font-semibold text-[#292521]">
                Ngopi sambil apa?
              </h2>
              <p className="mt-1 text-[14px] text-[#77716B]">
                Kami siapkan pengalaman yang cocok untukmu.
              </p>
              <div className="mt-6 space-y-3">
                {[
                  { value: 'KERJA_DARI_KAFE' as const, label: 'Kerja dari kafe' },
                  { value: 'BELAJAR' as const, label: 'Belajar' },
                  { value: 'KUMPUL_TEMAN' as const, label: 'Kumpul teman' },
                  { value: 'BAWA_PULANG' as const, label: 'Bawa pulang' },
                ].map((opt) => (
                  <OptionRow
                    key={opt.value}
                    label={opt.label}
                    selected={prefs.cafeActivity === opt.value}
                    onClick={() => setPrefs({ ...prefs, cafeActivity: opt.value })}
                  />
                ))}
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h2 className="mt-1.5 text-[24px] font-semibold text-[#292521]">
                Kapan waktunya ngopi?
              </h2>
              <p className="mt-1 text-[14px] text-[#77716B]">
                Kami hadir di waktu terbaikmu.
              </p>
              <div className="mt-6 space-y-3">
                {[
                  { value: 'PAGI' as const, label: 'Pagi' },
                  { value: 'SIANG' as const, label: 'Siang' },
                  { value: 'MALAM' as const, label: 'Malam' },
                ].map((opt) => (
                  <OptionRow
                    key={opt.value}
                    label={opt.label}
                    selected={prefs.favoriteTime === opt.value}
                    onClick={() => setPrefs({ ...prefs, favoriteTime: opt.value })}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <p className="mt-10 text-center text-[11px] text-[#77716B]">
          Pilihanmu bisa diubah kapan saja di Profil.
        </p>
      </div>
    </MobileShell>
  );
}

function OptionRow({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-4 rounded-[16px] border text-left transition cursor-pointer ${
        selected
          ? 'bg-[#F8F4EC] border-[#5A3526]'
          : 'bg-[#FFFFFF] border-[#EEE8E1]'
      }`}
    >
      <span className="text-[14px] font-semibold text-[#292521]">{label}</span>
      <RadioDot selected={selected} />
    </button>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
        selected
          ? 'bg-[#5A3526] border-[#5A3526] text-white'
          : 'border-[#D4CBC0] bg-white'
      }`}
    >
      {selected && <Check size={12} strokeWidth={3} />}
    </span>
  );
}
