export const PLATFORM_FEE_BPS = 1500; // 15%

export function platformFeeCents(priceCents: number): number {
  if (priceCents <= 0) return 0;
  return Math.floor((priceCents * PLATFORM_FEE_BPS) / 10_000);
}

export function sellerNetCents(priceCents: number): number {
  return priceCents - platformFeeCents(priceCents);
}

export function orderTotalCents(items: { priceCents: number }[]): number {
  return items.reduce((sum, item) => sum + item.priceCents, 0);
}
