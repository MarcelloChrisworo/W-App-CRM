import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { OverlayModal } from '../components/OverlayModal';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { PREFERENCE_LABELS } from '../lib/assets';
import { UserPreference } from '../types';

type PrefState = Pick<
  UserPreference,
  'drinkType' | 'sweetnessLevel' | 'favoriteCategory' | 'cafeActivity' | 'favoriteTime'
>;

export function PreferencesPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [prefs, setPrefs] = useState<PrefState>({
    drinkType: 'KEDUANYA',
    sweetnessLevel: 'SEDIKIT_MANIS',
    favoriteCategory: 'KOPI_SUSU',
    cafeActivity: 'KERJA_DARI_KAFE',
    favoriteTime: 'SIANG',
  });
  const [editingField, setEditingField] = useState<keyof PrefState | null>(null);
  const [savedModal, setSavedModal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.preference) {
      setPrefs({
        drinkType: user.preference.drinkType,
        sweetnessLevel: user.preference.sweetnessLevel,
        favoriteCategory: user.preference.favoriteCategory,
        cafeActivity: user.preference.cafeActivity,
        favoriteTime: user.preference.favoriteTime,
      });
    }
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch('/profile/preferences', {
        method: 'PUT',
        body: prefs,
      });
      await refreshUser();
      setSavedModal(true);
    } finally {
      setSaving(false);
    }
  };

  const rows: Array<{
    key: keyof PrefState;
    title: string;
    valueLabel: string;
    options: Array<{ key: string; label: string }>;
  }> = [
    {
      key: 'drinkType',
      title: 'Pilihan minuman',
      valueLabel: PREFERENCE_LABELS.drinkType[prefs.drinkType],
      options: Object.entries(PREFERENCE_LABELS.drinkType).map(([key, label]) => ({
        key,
        label,
      })),
    },
    {
      key: 'sweetnessLevel',
      title: 'Tingkat kemanisan',
      valueLabel: PREFERENCE_LABELS.sweetnessLevel[prefs.sweetnessLevel],
      options: Object.entries(PREFERENCE_LABELS.sweetnessLevel).map(([key, label]) => ({
        key,
        label,
      })),
    },
    {
      key: 'favoriteCategory',
      title: 'Kategori favorit',
      valueLabel: PREFERENCE_LABELS.favoriteCategory[prefs.favoriteCategory],
      options: Object.entries(PREFERENCE_LABELS.favoriteCategory).map(([key, label]) => ({
        key,
        label,
      })),
    },
    {
      key: 'cafeActivity',
      title: 'Aktivitas di kafe',
      valueLabel: PREFERENCE_LABELS.cafeActivity[prefs.cafeActivity],
      options: Object.entries(PREFERENCE_LABELS.cafeActivity).map(([key, label]) => ({
        key,
        label,
      })),
    },
    {
      key: 'favoriteTime',
      title: 'Waktu kunjungan',
      valueLabel: PREFERENCE_LABELS.favoriteTime[prefs.favoriteTime],
      options: Object.entries(PREFERENCE_LABELS.favoriteTime).map(([key, label]) => ({
        key,
        label,
      })),
    },
  ];

  const activeRow = rows.find((r) => r.key === editingField) ?? null;

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          {saving ? 'Menyimpan...' : 'Simpan preferensi'}
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Preferensi kopimu" />

        <h2 className="mt-2 text-[24px] font-semibold text-[#5A3526] leading-snug">
          Selera berubah.
          <br />
          Kami ikut mengenalmu.
        </h2>
        <p className="mt-1.5 text-[13px] text-[#77716B]">
          Rekomendasi di beranda mengikuti pilihan ini.
        </p>

        <div className="mt-6 space-y-3">
          {rows.map((row) => (
            <div
              key={row.key}
              className="rounded-[18px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 flex items-center justify-between wangsa-shadow"
            >
              <div>
                <p className="text-[11px] text-[#77716B]">{row.title}</p>
                <p className="mt-0.5 text-[15px] font-bold text-[#5A3526]">
                  {row.valueLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingField(row.key)}
                className="text-[12px] font-bold text-[#5A3526] cursor-pointer"
              >
                Ubah ›
              </button>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-[12px] text-[#77716B]">
          Semakin kami mengenalmu, semakin personal pengalaman ngopimu.
        </p>
      </div>

      {/* Picker Overlay */}
      <OverlayModal
        open={Boolean(activeRow)}
        onClose={() => setEditingField(null)}
        title={activeRow?.title}
      >
        {activeRow && (
          <div className="space-y-2.5">
            {activeRow.options.map((opt) => {
              const selected = prefs[activeRow.key] === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setPrefs({ ...prefs, [activeRow.key]: opt.key });
                    setEditingField(null);
                  }}
                  className={`w-full rounded-[14px] px-4 py-3.5 text-left text-[14px] font-semibold border cursor-pointer ${
                    selected
                      ? 'bg-[#F8F4EC] border-[#5A3526] text-[#5A3526]'
                      : 'bg-white border-[#EEE8E1] text-[#292521]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </OverlayModal>

      {/* Overlay · Preferensi tersimpan */}
      <OverlayModal
        open={savedModal}
        onClose={() => {
          setSavedModal(false);
          navigate('/profile');
        }}
        title="Selera barumu tersimpan."
      >
        <p className="text-[13px] leading-[1.5] text-[#77716B]">
          Kami akan menyesuaikan pilihan kopi dan penawaran untukmu.
        </p>
        <button
          type="button"
          onClick={() => {
            setSavedModal(false);
            navigate('/profile');
          }}
          className="mt-5 w-full py-3.5 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] cursor-pointer"
        >
          Kembali ke profil
        </button>
      </OverlayModal>
    </MobileShell>
  );
}
