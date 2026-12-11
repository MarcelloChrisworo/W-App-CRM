import { MenuItem, Voucher } from '../types';

export function getMenuImage(item?: Partial<MenuItem> | null): string {
  const name = (item?.name ?? '').toLowerCase();
  const sku = (item?.sku ?? '').toLowerCase();
  const sub = (item?.subCategory ?? '').toLowerCase();

  if (name.includes('americano') || sku.includes('amr')) return '/assets/americano.png';
  if (name.includes('matcha') || sku.includes('mtc')) return '/assets/matcha.png';
  if (name.includes('cokelat') || sku.includes('ckl')) return '/assets/cokelat.png';
  if (name.includes('croissant') || sku.includes('crs') || sub === 'bakery') {
    return '/assets/croissant.png';
  }
  if (name.includes('v60')) return '/assets/americano.png';
  if (name.includes('teh')) return '/assets/matcha.png';
  return '/assets/kopi-susu.png';
}

export function getRewardImage(voucher?: Partial<Voucher> | null): string {
  const code = (voucher?.promoCode ?? '').toLowerCase();
  const title = (voucher?.title ?? '').toLowerCase();
  if (code.includes('americano') || title.includes('americano')) return '/assets/americano.png';
  if (code.includes('diskon20') || title.includes('diskon 20')) return '/assets/momen-wangsa.png';
  return '/assets/kopi-susu.png';
}

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatTimeHHMM(iso?: string | null): string {
  if (!iso) return 'Menunggu';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Menunggu';
  return d
    .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })
    .replace(':', '.');
}

export function formatDateID(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDateID(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const PREFERENCE_LABELS = {
  drinkType: {
    KOPI: 'Kopi',
    NONKOPI: 'Nonkopi',
    KEDUANYA: 'Keduanya',
  },
  sweetnessLevel: {
    TANPA_GULA: 'Tanpa gula',
    SEDIKIT_MANIS: 'Sedikit manis',
    NORMAL: 'Normal',
    EKSTRA_MANIS: 'Ekstra manis',
  },
  favoriteCategory: {
    KOPI_SUSU: 'Kopi susu',
    ESPRESSO: 'Espresso',
    SEDUH_MANUAL: 'Seduh manual',
    TEH: 'Teh',
    COKELAT: 'Cokelat',
  },
  cafeActivity: {
    KERJA_DARI_KAFE: 'Kerja dari kafe',
    BELAJAR: 'Belajar',
    KUMPUL_TEMAN: 'Kumpul teman',
    BAWA_PULANG: 'Bawa pulang',
  },
  favoriteTime: {
    PAGI: 'Pagi',
    SIANG: 'Siang',
    MALAM: 'Malam',
  },
} as const;
