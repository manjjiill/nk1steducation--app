/*
 * Kathmandu Valley (Kathmandu, Lalitpur and Bhaktapur, inside the valley
 * rim) as an approximate outline, used to decide whether a book delivery is
 * free (inside) or charged (outside).
 *
 * The outline follows the hills around the valley, so towns over the rim
 * such as Banepa, Dhulikhel and southern Lalitpur count as outside. It is
 * deliberately simple; reception sees the pinned location on every order.
 *
 * Points are [latitude, longitude], going round the rim clockwise from the
 * north-west. Keep in step with backend/src/utils/kathmanduValley.ts
 * (which decides the actual charge) and frontend/src/lib/kathmanduValley.ts;
 * this copy only previews the charge.
 */
export const KATHMANDU_VALLEY_OUTLINE: ReadonlyArray<
  readonly [number, number]
> = [
  [27.7, 85.2], // Nagarjun, west
  [27.745, 85.235],
  [27.79, 85.27], // Tokha
  [27.815, 85.33], // Budhanilkantha
  [27.81, 85.4], // Sundarijal
  [27.78, 85.45], // Sankhu
  [27.74, 85.5],
  [27.69, 85.505], // below Nagarkot
  [27.65, 85.49],
  [27.61, 85.45], // Lamatar
  [27.58, 85.38], // Godawari
  [27.585, 85.3],
  [27.6, 85.25], // Pharping
  [27.66, 85.21], // Matatirtha
];

/** Ray casting: whether a point lies inside the valley outline. */
export function isInsideKathmanduValley(lat: number, lng: number): boolean {
  let inside = false;
  const outline = KATHMANDU_VALLEY_OUTLINE;

  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [latI, lngI] = outline[i];
    const [latJ, lngJ] = outline[j];

    const crosses =
      latI > lat !== latJ > lat &&
      lng < ((lngJ - lngI) * (lat - latI)) / (latJ - latI) + lngI;

    if (crosses) inside = !inside;
  }

  return inside;
}
