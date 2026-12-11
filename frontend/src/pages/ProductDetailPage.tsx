import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah, getMenuImage } from '../lib/assets';
import { MenuItem } from '../types';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [temperature, setTemperature] = useState<'PANAS' | 'DINGIN'>('DINGIN');
  const [size, setSize] = useState<'REGULER' | 'BESAR'>('REGULER');
  const [sweetness, setSweetness] = useState<'TANPA_GULA' | 'SEDIKIT' | 'NORMAL' | 'EKSTRA'>('SEDIKIT');
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!id) return;
    apiFetch<MenuItem>(`/menu/${id}`)
      .then((res) => {
        setItem(res);
        if (!res.supportsIced && res.supportsHot) setTemperature('PANAS');
      })
      .catch(() => navigate('/menu'));
  }, [id, navigate]);

  if (!item) {
    return (
      <MobileShell bgClassName="bg-[#FAF8F5]">
        <div className="p-6 text-[14px] text-[#77716B]">Memuat detail minuman...</div>
      </MobileShell>
    );
  }

  const unitPrice =
    item.basePrice + (size === 'BESAR' ? item.largeSizeUpcharge : 0);
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = () => {
    addItem({
      menu: item,
      quantity,
      temperature: item.supportsHot || item.supportsIced ? temperature : undefined,
      size,
      sweetness: item.supportsSweetness ? sweetness : undefined,
      customNotes: notes.trim() || undefined,
    });
    navigate('/cart');
  };

  return (
    <MobileShell
      bgClassName="bg-[#FAF8F5]"
      stickyFooter={
        <button
          type="button"
          onClick={handleAddToCart}
          className="w-full py-4 rounded-[12px] bg-[#5A3526] text-white font-bold text-[14px] hover:bg-[#492A1E] transition cursor-pointer"
        >
          Tambah ke keranjang · {formatRupiah(totalPrice)}
        </button>
      }
    >
      <div className="px-6 pb-8">
        <TopBackHeader title="Detail minuman" />

        <div className="relative h-[268px] w-full rounded-[16px] overflow-hidden bg-[#F8F4EC]">
          <img
            src={getMenuImage(item)}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          {item.badge && (
            <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-[8px] bg-[#F8F4EC] text-[#5A3526] text-[10px] font-bold tracking-wider">
              {item.badge}
            </span>
          )}
        </div>

        <h1 className="mt-5 text-[24px] font-bold text-[#5A3526] leading-tight">
          {item.name}
        </h1>
        <p className="mt-1 text-[20px] font-bold text-[#5A3526]">
          {formatRupiah(item.basePrice)}
        </p>
        <p className="mt-2.5 text-[13px] leading-[1.5] text-[#77716B]">
          {item.description}
        </p>

        {/* Suhu */}
        {(item.supportsHot || item.supportsIced) && (
          <div className="mt-6">
            <p className="text-[14px] font-bold text-[#292521]">Suhu</p>
            <div className="mt-2.5 flex gap-2.5">
              {item.supportsHot && (
                <Chip
                  label="Panas"
                  selected={temperature === 'PANAS'}
                  onClick={() => setTemperature('PANAS')}
                />
              )}
              {item.supportsIced && (
                <Chip
                  label="Dingin"
                  selected={temperature === 'DINGIN'}
                  onClick={() => setTemperature('DINGIN')}
                />
              )}
            </div>
          </div>
        )}

        {/* Ukuran */}
        {item.largeSizeUpcharge > 0 && (
          <div className="mt-5">
            <p className="text-[14px] font-bold text-[#292521]">Ukuran</p>
            <div className="mt-2.5 flex gap-2.5">
              <Chip
                label="Reguler"
                selected={size === 'REGULER'}
                onClick={() => setSize('REGULER')}
              />
              <Chip
                label={`Besar +${formatRupiah(item.largeSizeUpcharge)}`}
                selected={size === 'BESAR'}
                onClick={() => setSize('BESAR')}
              />
            </div>
          </div>
        )}

        {/* Tingkat kemanisan */}
        {item.supportsSweetness && (
          <div className="mt-5">
            <p className="text-[14px] font-bold text-[#292521]">
              Tingkat kemanisan
            </p>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {[
                { key: 'TANPA_GULA' as const, label: 'Tanpa gula' },
                { key: 'SEDIKIT' as const, label: 'Sedikit' },
                { key: 'NORMAL' as const, label: 'Normal' },
                { key: 'EKSTRA' as const, label: 'Ekstra' },
              ].map((s) => (
                <Chip
                  key={s.key}
                  label={s.label}
                  selected={sweetness === s.key}
                  onClick={() => setSweetness(s.key)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Catatan khusus */}
        <div className="mt-5">
          <p className="text-[14px] font-bold text-[#292521]">
            Catatan khusus (opsional)
          </p>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: es batu sedikit, ya."
            className="mt-2.5 w-full rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] px-4 py-3.5 text-[13px] text-[#292521] placeholder:text-[#77716B] focus:outline-none focus:border-[#5A3526]"
          />
        </div>

        {/* Jumlah */}
        <div className="mt-6 flex items-center justify-between">
          <p className="text-[14px] font-bold text-[#292521]">Jumlah</p>
          <div className="flex items-center rounded-[10px] bg-[#FFFFFF] border border-[#EEE8E1] h-[44px]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-11 h-full text-[18px] text-[#77716B] cursor-pointer"
            >
              −
            </button>
            <span className="w-10 text-center text-[15px] font-bold text-[#5A3526] border-x border-[#EEE8E1]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-11 h-full text-[18px] text-[#5A3526] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}

function Chip({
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
      className={`px-3.5 py-2.5 rounded-[12px] text-[12px] font-semibold border transition cursor-pointer ${
        selected
          ? 'bg-[#5A3526] border-[#5A3526] text-white'
          : 'bg-[#FFFFFF] border-[#EEE8E1] text-[#5A3526]'
      }`}
    >
      {label}
    </button>
  );
}
