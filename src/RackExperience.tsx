import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType, CSSProperties, KeyboardEvent, MutableRefObject, ReactNode } from 'react';
import type { PieceShape } from './CrochetArt';
import { PHOTO_SCALE, rackPositions, RAIL_WIDTH } from './rackTypes';
import { photoBox } from './photoLayout';
import type { RackItem } from './rackTypes';

type SceneProps = {
  items: RackItem[]; active: PieceShape | null; paused: boolean; gust: MutableRefObject<number>;
  onReady: () => void; onUnavailable: () => void;
};
type Props = {
  items: RackItem[]; active: PieceShape | null; paused: boolean; children: ReactNode;
  onInspect: (id: PieceShape | null) => void; onOpen: (id: PieceShape) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
};

export function RackExperience({ items, active, paused, children, onInspect, onOpen, onKeyDown }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const gust = useRef(0);
  const lastPointer = useRef<number | null>(null);
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const onReady = useCallback(() => {
    const focused = document.activeElement?.id;
    setReady(true);
    if (focused?.startsWith('hanger-')) requestAnimationFrame(() => document.getElementById(focused)?.focus());
  }, []);
  const onUnavailable = useCallback(() => { setReady(false); setUnavailable(true); }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      import('./RackScene').then(module => {
        if (!cancelled) setScene(() => module.default);
      }).catch(() => { if (!cancelled) onUnavailable(); });
    };
    if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) {
      onUnavailable(); return () => { cancelled = true; };
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer.disconnect(); load(); }
    }, { rootMargin: '300px' });
    if (host.current) observer.observe(host.current);
    return () => { cancelled = true; observer.disconnect(); };
  }, [onUnavailable]);

  const positions = rackPositions(items.length);
  return <>
    <div className="rack-viewport" ref={host} tabIndex={0} role="region" aria-label="Interactive crochet rail">
      <div className="rack-track">
        {!ready && <div className="rack-fallback">{children}</div>}
        {Scene && !unavailable && <div className={'rack-canvas-layer' + (ready ? ' is-ready' : '')}
          onPointerMove={event => {
            if (event.pointerType !== 'mouse') return;
            const previous = lastPointer.current;
            if (previous !== null) gust.current = Math.max(-12, Math.min(12, (event.clientX - previous) * .2));
            lastPointer.current = event.clientX;
          }}
          onPointerLeave={() => { lastPointer.current = null; onInspect(null); }}>
          <Scene items={items} active={active} paused={paused} gust={gust} onReady={onReady} onUnavailable={onUnavailable} />
          {ready && <div className="rack-hit-layer">
            {items.map((item, i) => {
              const box = photoBox(item.id);
              const offset = box ? (box.x + box.w / 2 - box.pivot) * PHOTO_SCALE : 0;
              const width = box ? box.w * PHOTO_SCALE / RAIL_WIDTH * 100 : 12;
              return <button key={item.id} id={'hanger-' + item.id} className="rack-hit"
              style={{ '--hit-left': (( (positions[i] + offset) / RAIL_WIDTH + .5) * 100) + '%', '--hit-width': width + '%' } as CSSProperties}
              aria-label={'View ' + item.name + ', ' + item.kind}
              onPointerEnter={event => { if (event.pointerType === 'mouse') onInspect(item.id); }}
              onPointerLeave={() => onInspect(document.activeElement?.id === 'hanger-' + item.id ? item.id : null)}
              onFocus={() => onInspect(item.id)} onBlur={() => onInspect(null)}
              onKeyDown={event => onKeyDown(event, i)} onClick={() => onOpen(item.id)} />;
            })}
          </div>}
        </div>}
      </div>
    </div>
    <p className="rack-scroll-hint">Swipe sideways to explore the rail.</p>
  </>;
}
