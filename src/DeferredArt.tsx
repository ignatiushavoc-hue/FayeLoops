import { useEffect, useRef, useState } from 'react';
import { CrochetArt } from './CrochetArt';
import type { PieceShape } from './CrochetArt';

// Keep the product frame stable while offscreen illustrations are deferred.
export function DeferredArt({ shape, color }: { shape: PieceShape; color: string }) {
  const frame = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '300px' });
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  return <span className="deferred-art" ref={frame} aria-hidden="true">
    {visible ? <CrochetArt shape={shape} color={color} /> : <span className="art-placeholder" />}
  </span>;
}
