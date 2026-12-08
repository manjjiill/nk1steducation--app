/** What a batch costs now: its offer price when that is a real discount. */
export function getBatchPrice(batch: {
  actualPrice?: number;
  offerPrice?: number;
}) {
  const actual = Number(batch.actualPrice ?? 0);
  const offer = Number(batch.offerPrice ?? 0);
  return offer > 0 && offer < actual ? offer : actual;
}

/** Paid batches first, highest price first; free batches last. */
export function sortBatchesByPrice<
  T extends { actualPrice?: number; offerPrice?: number },
>(batches: readonly T[]): T[] {
  return [...batches].sort((a, b) => getBatchPrice(b) - getBatchPrice(a));
}
