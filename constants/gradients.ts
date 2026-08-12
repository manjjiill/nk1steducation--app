type GradientPoint = {
  x: number;
  y: number;
};

export type CourseGradient = {
  colors: readonly [string, string];
  start: GradientPoint;
  end: GradientPoint;
  textColor: "#FFFFFF" | "#111111";
  isDark: boolean;
};

/**
 * Convert any string into a stable numeric hash.
 *
 * Same course ID/slug => same gradient.
 */
function hashString(value: string) {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);

    hash |= 0;
  }

  return Math.abs(hash);
}

/**
 * HSL -> RGB
 *
 * Used only for calculating brightness.
 */
function hslToRgb(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;

  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));

  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

/**
 * Approximate visual brightness.
 */
function getBrightness(h: number, s: number, l: number) {
  const { r, g, b } = hslToRgb(h, s, l);

  return r * 0.299 + g * 0.587 + b * 0.114;
}

/**
 * Creates a unique stable gradient for a course.
 */
export function getCourseGradient(seed: string): CourseGradient {
  const hash = hashString(seed);

  /**
   * Main hue.
   */
  const hue1 = hash % 360;

  /**
   * Second hue is related, but far enough away
   * to produce a visible gradient.
   */
  const hue2 = (hue1 + 25 + ((hash >> 3) % 70)) % 360;

  /**
   * Slightly vary saturation and lightness
   * between courses.
   */
  const saturation1 = 55 + (hash % 30);

  const saturation2 = 50 + ((hash >> 4) % 35);

  const lightness1 = 55 + ((hash >> 5) % 20);

  const lightness2 = 62 + ((hash >> 7) % 18);

  const color1 = `hsl(${hue1}, ${saturation1}%, ${lightness1}%)`;

  const color2 = `hsl(${hue2}, ${saturation2}%, ${lightness2}%)`;

  /**
   * Calculate average brightness of gradient.
   */
  const brightness1 = getBrightness(hue1, saturation1, lightness1);

  const brightness2 = getBrightness(hue2, saturation2, lightness2);

  const averageBrightness = (brightness1 + brightness2) / 2;

  /**
   * Dark / visually strong gradients
   * get white text.
   */
  const isDark = averageBrightness < 155;

  /**
   * Random-looking gradient direction,
   * but stable for each course.
   */
  const directions = [
    {
      start: { x: 0, y: 0 },
      end: { x: 1, y: 1 },
    },
    {
      start: { x: 0, y: 1 },
      end: { x: 1, y: 0 },
    },
    {
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    {
      start: { x: 0.5, y: 0 },
      end: { x: 0.5, y: 1 },
    },
  ];

  const direction = directions[hash % directions.length];

  return {
    colors: [color1, color2],

    start: direction.start,
    end: direction.end,

    isDark,

    textColor: isDark ? "#FFFFFF" : "#111111",
  };
}
