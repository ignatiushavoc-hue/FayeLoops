import type { PieceShape } from './CrochetArt';

export const RAIL_WIDTH = 16.4;
export const RAIL_Y = 1.95;
export const PHOTO_SCALE = 14.8 / 1244;
export type RackItem = { id: PieceShape; name: string; kind: string; color: string };
export function rackPositions(count: number) {
  // The full rail follows the spacing in the studio reference.
  if (count === 7) return [145, 320, 485, 672, 875, 1034, 1195].map(x => (x - 672) * PHOTO_SCALE);
  const span = Math.min(12.5, Math.max(0, count - 1) * 2.08);
  return Array.from({ length: count }, (_, i) => count === 1 ? 0 : -span / 2 + span * i / (count - 1));
}
