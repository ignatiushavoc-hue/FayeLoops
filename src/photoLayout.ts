import layout from './assets/rail-layout.json';
import type { PieceShape } from './CrochetArt';

export const photoLayout = layout;
export function photoBox(shape: PieceShape) {
  return (layout.pieces as Partial<Record<PieceShape, (typeof layout.pieces)[keyof typeof layout.pieces]>>)[shape];
}
