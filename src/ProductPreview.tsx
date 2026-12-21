import { CrochetArt } from './CrochetArt';
import type { PieceShape } from './CrochetArt';

type Props = {
  shape: PieceShape; color: string; accent?: string; weight?: number; interactive?: boolean; label?: string;
};

// Flat, responsive artwork keeps the preview instant on every device.
export function ProductPreview({ shape, color, accent, weight = 1, label }: Props) {
  return <span className="product-preview flat-preview" role="img" aria-label={label || 'Crochet ' + shape + ' illustration'}
    style={{ '--preview-accent': accent || color, '--stitch-scale': weight } as React.CSSProperties}>
    <span className="preview-viewport" aria-hidden="true"><CrochetArt shape={shape} color={color} accent={accent} weight={weight} /></span>
  </span>;
}
