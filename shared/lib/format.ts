/**
 * Utilitas pemformatan data finansial Orca Wealthtech
 * Sesuai aturan Brand Guidelines:
 * - Format standar Indonesia: "Rp 1.500.000" (spasi setelah Rp, titik pemisah ribuan, tanpa desimal jika bulat).
 */

export function formatRupiah(amount: number, showDecimals: boolean = false): string {
  if (isNaN(amount)) return 'Rp 0';

  const parts = new Intl.NumberFormat('id-ID', {
    style: 'decimal',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);

  return `Rp ${parts}`;
}

/**
 * Format persentase pertumbuhan portofolio atau alokasi gaji
 */
export function formatPercentage(value: number, includeSign: boolean = true): string {
  if (isNaN(value)) return '0%';
  const prefix = includeSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}
