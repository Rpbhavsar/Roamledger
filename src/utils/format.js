import { CURRENCY_MAP } from './constants';

export function formatMoney(amount, currencyCode = 'INR', options = {}) {
  const num = Number(amount) || 0;
  const currency = CURRENCY_MAP[currencyCode] || CURRENCY_MAP.INR;
  const { compact = false, showSign = false, decimals } = options;

  const absNum = Math.abs(num);
  let formatted;

  if (compact && absNum >= 100000) {
    formatted = `${currency.symbol}${(absNum / 1000).toFixed(absNum >= 1000000 ? 0 : 1)}k`;
  } else {
    const maxFrac =
      typeof decimals === 'number'
        ? decimals
        : currencyCode === 'JPY'
          ? 0
          : absNum % 1 === 0
            ? 0
            : 2;
    try {
      formatted = new Intl.NumberFormat(currency.locale, {
        style: 'currency',
        currency: currency.code,
        minimumFractionDigits: typeof decimals === 'number' ? decimals : maxFrac,
        maximumFractionDigits: maxFrac,
      }).format(absNum);
    } catch {
      formatted = `${currency.symbol}${absNum.toFixed(maxFrac)}`;
    }
  }

  if (num < 0) return `-${formatted}`;
  if (showSign && num > 0) return `+${formatted}`;
  return formatted;
}

export function formatDate(dateStr, style = 'short') {
  if (!dateStr) return '';
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  if (style === 'short') {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  if (style === 'full') {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (style === 'month') {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  if (style === 'monthShort') {
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  }
  return dateStr;
}

export function formatDateRange(start, end) {
  if (!start && !end) return 'Dates TBD';
  if (start && !end) return `From ${formatDate(start, 'full')}`;
  if (!start && end) return `Until ${formatDate(end, 'full')}`;
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${e.getDate()}, ${e.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${formatDate(start, 'short')} – ${formatDate(end, 'short')}, ${e.getFullYear()}`;
  }
  return `${formatDate(start, 'full')} – ${formatDate(end, 'full')}`;
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthKey() {
  return todayISO().slice(0, 7);
}

export function getMonthKey(dateStr) {
  if (!dateStr) return '';
  return dateStr.slice(0, 7);
}

export function getMonthLabel(monthKey) {
  if (!monthKey || monthKey === 'all') return 'All Months';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers, rows) {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}
