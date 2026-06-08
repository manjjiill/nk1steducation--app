export const CARD_GRADIENTS = [
  {
    colors: ["#ff9a9e", "#fad0c4"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
  {
    colors: ["#fdcbf1", "#e6dee9"],
    start: { x: 0, y: 1 },
    end: { x: 0, y: 0 },
  },
  {
    colors: ["#a1c4fd", "#c2e9fb"],
    start: { x: 0, y: 0 },
    end: { x: 1, y: 0 },
  },
  {
    colors: ["#ebc0fd", "#d9ded8"],
    start: { x: 0, y: 1 },
    end: { x: 0, y: 0 },
  },
  {
    colors: ["#cd9cf2", "#f6f3ff"],
    start: { x: 0, y: 1 },
    end: { x: 0, y: 0 },
  },
] as const;

export function getRandomGradient() {
  return CARD_GRADIENTS[Math.floor(Math.random() * CARD_GRADIENTS.length)];
}
