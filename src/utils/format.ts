import { Order } from '../types/erp';

export function formatCurrency(value: number, showDecimals = false): string {
  const num = Number.isFinite(value) ? value : 0;
  return (
    num.toLocaleString('en-US', {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    }) + ' ج.م'
  );
}

export function formatNumber(value: number, decimals = 0): string {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getProfitMarginPct(cost: number, sell: number): number {
  if (!cost || cost <= 0) return 0;
  return Number((((sell - cost) / cost) * 100).toFixed(1));
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOrderPaidAmount(ord: Order): number {
  if (ord.status === 'ملغي' || ord.status === 'مرتجع شحن') return ord.total;
  if (ord.paidAmount !== undefined) {
    return Math.min(ord.total, Math.max(0, ord.paidAmount));
  }
  const deposit = ord.depositAmount ?? 0;
  if (
    ord.paymentMethod === 'آجل' ||
    ord.status === 'آجل' ||
    ord.status === 'قيد الشحن' ||
    ord.status === 'قيد الانتظار' ||
    (deposit > 0 && deposit < ord.total && ord.status !== 'مكتمل' && ord.status !== 'مستلم')
  ) {
    return Math.min(ord.total, Math.max(0, deposit));
  }
  return ord.total;
}

export function getOrderRemainingDebt(ord: Order): number {
  if (ord.status === 'ملغي' || ord.status === 'مرتجع شحن') return 0;
  return Math.max(0, ord.total - getOrderPaidAmount(ord));
}

export function getCurrentTimeAr(): string {
  return new Date().toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
