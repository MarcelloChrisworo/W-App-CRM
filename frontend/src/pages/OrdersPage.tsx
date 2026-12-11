import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell, TopBackHeader } from '../components/MobileShell';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatDateID, formatRupiah, formatTimeHHMM, getMenuImage } from '../lib/assets';
import { Order } from '../types';

const STATUS_BADGE: Record<string, string> = {
  RECEIVED: 'Pesanan diterima',
  PREPARING: 'Sedang disiapkan',
  READY: 'Siap diambil',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

export function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch<Order[]>(`/orders?status=${filter}`)
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, filter]);

  if (!user) {
    return (
      <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
        <div className="px-6 pt-20 text-center">
          <h1 className="text-[20px] font-bold text-[#5A3526]">Riwayat transaksi</h1>
          <p className="mt-2 text-[13px] text-[#77716B]">
            Masuk dulu untuk melihat pesanan dan status racikan kopimu.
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

  return (
    <MobileShell showBottomNav bgClassName="bg-[#FAF8F5]">
      <div className="px-6 pb-8">
        <TopBackHeader title="Riwayat transaksi" />

        {/* Filter Chips matching Figma 21 */}
        <div className="mt-2 flex items-center gap-2">
          {[
            { key: 'all' as const, label: 'Semua' },
            { key: 'active' as const, label: 'Berlangsung' },
            { key: 'completed' as const, label: 'Selesai' },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-4 py-2 rounded-[18px] text-[12px] font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#5A3526] text-white'
                    : 'bg-[#FFFFFF] border border-[#EEE8E1] text-[#5A3526]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-[180px] rounded-[20px] bg-[#EEE8E1]/60 animate-pulse"
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="text-[16px] font-bold text-[#5A3526]">
              Belum ada transaksi
            </p>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="mt-4 px-5 py-3 rounded-[12px] bg-[#5A3526] text-white text-[13px] font-bold cursor-pointer"
            >
              Pesan kopi pertamamu
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {orders.map((order) => {
              const firstItem = order.items[0];
              const isActive = ['RECEIVED', 'PREPARING', 'READY'].includes(
                order.orderStatus
              );
              return (
                <div key={order.id}>
                  <p className="text-[12px] font-bold text-[#77716B] mb-2">
                    {formatDateID(order.createdAt)}
                  </p>
                  <div className="rounded-[20px] bg-[#FFFFFF] border border-[#EEE8E1] p-4 wangsa-shadow">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold text-[#5A3526]">
                        #{order.orderNumber}
                      </span>
                      <span
                        className={`font-bold ${
                          isActive ? 'text-[#D97842]' : 'text-[#66866B]'
                        }`}
                      >
                        {STATUS_BADGE[order.orderStatus] ?? order.orderStatus}
                      </span>
                    </div>

                    {firstItem && (
                      <div className="mt-3 flex items-center gap-3">
                        <img
                          src={getMenuImage(firstItem.menu)}
                          alt={firstItem.menu.name}
                          className="w-16 h-16 rounded-[12px] object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-[#292521] truncate">
                            {firstItem.quantity}× {firstItem.menu.name}
                            {order.items.length > 1
                              ? ` +${order.items.length - 1} lainnya`
                              : ''}
                          </p>
                          <p className="mt-1 text-[11px] text-[#77716B]">
                            {order.branch.shortName} ·{' '}
                            {formatTimeHHMM(order.createdAt)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-[18px] font-bold text-[#5A3526]">
                        {formatRupiah(order.totalAmount)}
                      </span>

                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/orders/${order.id}`)}
                          className="px-4 py-2 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] text-[12px] font-bold cursor-pointer hover:bg-[#EEE8E1]"
                        >
                          Lacak pesanan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            order.items.forEach((it) =>
                              addItem({
                                menu: it.menu,
                                quantity: it.quantity,
                                temperature: (it.temperature as any) ?? undefined,
                                size: (it.size as any) ?? 'REGULER',
                                sweetness: (it.sweetness as any) ?? undefined,
                              })
                            );
                            navigate('/cart');
                          }}
                          className="px-4 py-2 rounded-[10px] bg-[#F8F4EC] text-[#5A3526] text-[12px] font-bold cursor-pointer hover:bg-[#EEE8E1]"
                        >
                          Pesan ulang
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="mt-3 text-[11px] text-[#77716B] cursor-pointer"
                    >
                      Lihat detail ›
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
