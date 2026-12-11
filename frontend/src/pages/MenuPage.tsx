import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Plus } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah, getMenuImage } from '../lib/assets';
import { MenuItem } from '../types';

const CATEGORIES = [
  { key: 'SEMUA', label: 'Semua' },
  { key: 'KOPI', label: 'Kopi' },
  { key: 'NONKOPI', label: 'Nonkopi' },
  { key: 'SIGNATURE', label: 'Signature' },
  { key: 'TEH', label: 'Teh' },
  { key: 'CAMILAN', label: 'Camilan' },
];

export function MenuPage() {
  const navigate = useNavigate();
  const { totalCount, quickAdd } = useCart();
  const [category, setCategory] = useState('SEMUA');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'SEMUA') params.set('category', category);
    if (query.trim()) params.set('q', query.trim());

    apiFetch<{ items: MenuItem[] }>(`/menu?${params.toString()}`)
      .then((res) => setItems(res.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, query]);

  const handleQuickAdd = (item: MenuItem) => {
    quickAdd(item);
    setToast(`${item.name} masuk keranjang`);
    setTimeout(() => setToast(''), 1800);
  };

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#5A3526] text-white text-[12px] font-semibold px-4 py-2 shadow-lg">
          {toast}
        </div>
      )}

      <div className="px-6 pt-6 pb-8">
        {/* Header matching Figma 08 */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[26px] font-semibold text-[#5A3526] leading-tight">
              Temukan favoritmu.
            </h1>
            <p className="mt-1 text-[14px] text-[#77716B]">
              Dibuat segar, sesuai caramu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="relative w-11 h-11 rounded-[12px] bg-[#FFFFFF] border border-[#EEE8E1] flex items-center justify-center text-[#5A3526] cursor-pointer"
            aria-label="Keranjang"
          >
            <ShoppingBag size={20} />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#D97842] text-white text-[11px] font-bold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </button>
        </div>

        {/* Search Input */}
        <div className="mt-5 relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#77716B]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kopi, minuman, atau camilan"
            className="w-full rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] pl-11 pr-4 py-3 text-[13px] text-[#292521] placeholder:text-[#77716B] focus:outline-none focus:border-[#5A3526]"
          />
        </div>

        {/* 2x3 Category Grid matching Figma 08 */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={`h-[42px] rounded-[12px] text-[12px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#5A3526] text-white'
                    : 'bg-[#FFFFFF] border border-[#EEE8E1] text-[#5A3526]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Section Title */}
        <div className="mt-6 flex items-baseline justify-between">
          <h2 className="text-[18px] font-bold text-[#292521]">
            Kopi pilihan Wangsa
          </h2>
          <span className="text-[12px] font-medium text-[#77716B]">
            {items.length} menu
          </span>
        </div>

        {/* 2-Column Product Grid */}
        {loading ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-[224px] rounded-[16px] bg-[#EEE8E1]/60 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-[16px] bg-[#FFFFFF] border border-[#EEE8E1] p-2.5 flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/menu/${item.id}`)}
                  className="text-left cursor-pointer"
                >
                  <div className="relative h-[140px] w-full rounded-[11px] overflow-hidden bg-[#F8F4EC]">
                    <img
                      src={getMenuImage(item)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {item.badge && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[6px] bg-[#F8F4EC] text-[#5A3526] text-[9px] font-bold tracking-wider">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[13px] font-bold text-[#292521] leading-snug">
                    {item.name}
                  </p>
                </button>

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#5A3526]">
                    {formatRupiah(item.basePrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(item)}
                    className="w-7 h-7 rounded-[8px] bg-[#5A3526] text-white flex items-center justify-center cursor-pointer hover:bg-[#492A1E]"
                    aria-label={`Tambah ${item.name}`}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-6 text-center text-[11px] text-[#77716B]">
          Semua harga sudah termasuk pajak.
        </p>
      </div>
    </MobileShell>
  );
}
