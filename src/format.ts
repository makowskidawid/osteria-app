export const zl = (n: any) => `${Number(n || 0).toLocaleString('pl-PL', { maximumFractionDigits: 0 })} zł`;
export const num = (n: any) => Number(n || 0).toLocaleString('pl-PL', { maximumFractionDigits: 0 });

export function when(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  const now = new Date();
  const t = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return t;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `wczoraj ${t}`;
  return d.toLocaleString('pl-PL', { day: 'numeric', month: 'short' }) + ` ${t}`;
}

export function ago(iso?: string): string {
  if (!iso) return '';
  const m = Math.round((Date.now() - +new Date(iso)) / 60000);
  if (isNaN(m)) return '';
  if (m < 1) return 'przed chwilą';
  if (m < 60) return `${m} min temu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} godz. temu`;
  return when(iso);
}

export const glue = (s?: string) =>
  String(s || '').replace(/(\d) (?=\d{3}\b)/g, '$1 ').replace(/(\d) (zł|%|os\.)/g, '$1 $2');
