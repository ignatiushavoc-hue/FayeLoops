import { ProductPreview } from './ProductPreview';
import type { PieceShape } from './CrochetArt';

export function DeferredArt({ shape, color }: { shape: PieceShape; color: string }) {
  return <span className="deferred-art" aria-hidden="true">
    <ProductPreview shape={shape} color={color} />
  </span>;
}
