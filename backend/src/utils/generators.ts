import crypto from 'node:crypto';
import QRCode from 'qrcode';

export function generateMemberCode(sequenceHint?: number): string {
  const num = sequenceHint ?? crypto.randomInt(1000, 999999);
  return `WGS-${String(num).padStart(6, '0')}`;
}

export function generateMemberQrPayload(memberCode: string): string {
  return `WANGSA:MEMBER:${memberCode}`;
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 280,
    margin: 2,
    color: {
      dark: '#5A3526',
      light: '#FFFFFF',
    },
  });
}

export function generateReferralCode(name: string): string {
  const firstWord = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8) || 'TEMAN';
  const suffix = crypto.randomInt(10, 99);
  return `WANGSA${firstWord}${suffix}`;
}

export function generateOrderNumber(date = new Date()): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const seq = String(crypto.randomInt(100, 999));
  return `WGS-${mm}${dd}-${seq}`;
}

export function generateRewardCode(): string {
  const num = String(crypto.randomInt(1000, 9999));
  return `WGS-HADIAH-${num}`;
}

export function generateTicketNumber(): string {
  const num = String(crypto.randomInt(1000, 9999));
  return `CS-${num}`;
}
