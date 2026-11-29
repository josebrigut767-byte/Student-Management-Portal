const SAFE_NUMERIC = /^\+?[\d\s()-]+$/;

function cell(value) {
  let s = value == null ? '' : String(value);
  // Stop spreadsheet formula injection (=, +, -, @ at the start of a cell)
  if (/^[=+\-@\t\r]/.test(s) && !SAFE_NUMERIC.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers, rows) {
  const lines = [headers, ...rows].map((r) => r.map(cell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`; // BOM so Excel reads UTF-8 correctly
}
