// Philippine VAT (12%) breakdown of VAT-inclusive centavo amounts.
export const VAT_RATE = 0.12;

export type VatBreakdown = { vatableSales: number; vat: number };

/** vatableSales = round(gross × 100 / 112), half up; vat = the rest. */
export function vatBreakdown(grossCentavos: number): VatBreakdown {
  if (!Number.isInteger(grossCentavos) || grossCentavos < 0) {
    throw new Error("Gross amount must be a non-negative integer of centavos");
  }
  // Integer math avoids float drift: floor((gross·100·2 + 112) / 224) is round-half-up of gross·100/112.
  const vatableSales = Math.floor((grossCentavos * 200 + 112) / 224);
  return { vatableSales, vat: grossCentavos - vatableSales };
}
