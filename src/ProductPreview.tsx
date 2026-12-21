import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { CrochetArt } from './CrochetArt';
import type { PieceShape } from './CrochetArt';
import type { PreviewHandle, PreviewSettings } from './productRenderer';
import { Icon } from './Icons';

type Props = {
  shape: PieceShape; color: string; accent?: string; weight?: number; interactive?: boolean; label?: string;
};
export function ProductPreview({ shape, color, accent = '#efddc3', weight = 1, interactive = false, label }: Props) {
  const frame = useRef<HTMLSpanElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<PreviewHandle | null>(null);
  const settings = useRef<PreviewSettings>({ shape, color, accent, weight, interactive });
  settings.current = { shape, color, accent, weight, interactive };
  const drag = useRef<{ x: number; id: number } | null>(null);
  const [visible, setVisible] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '200px' });
    observer.observe(element); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let cancelled = false, mounted: PreviewHandle | null = null;
    setReady(false); setFailed(false);
    if (!visible || !canvas.current) return;
    import('./productRenderer').then(({ mountPreview }) => {
      if (cancelled || !canvas.current) return;
      mounted = mountPreview(canvas.current, settings.current, () => { if (!cancelled) setReady(true); });
      handle.current = mounted;
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; mounted?.dispose(); handle.current = null; };
  }, [visible, shape, interactive]);
  useEffect(() => { handle.current?.update(color, accent, weight); }, [color, accent, weight]);

  function down(event: PointerEvent<HTMLSpanElement>) {
    if (!interactive || !ready) return;
    drag.current = { x: event.clientX, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLSpanElement>) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    handle.current?.turn((event.clientX - drag.current.x) * .012); drag.current.x = event.clientX;
  }
  function up(event: PointerEvent<HTMLSpanElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }
  function keys(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); handle.current?.turn(event.key === 'ArrowLeft' ? -.35 : .35);
    } else if (event.key === 'Home') { event.preventDefault(); handle.current?.reset(); }
  }
  return <span className={'product-preview' + (interactive ? ' is-interactive' : '')} ref={frame}
    onPointerEnter={() => handle.current?.hover(true)} onPointerLeave={() => handle.current?.hover(false)}>
    <span className="preview-viewport" role={interactive && ready ? 'group' : undefined}
      aria-label={interactive && ready ? (label || '3D product preview') + '. Use arrow keys to rotate.' : undefined}
      tabIndex={interactive && ready ? 0 : undefined} onKeyDown={keys}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {!ready && <CrochetArt shape={shape} color={color} />}
      <canvas ref={canvas} width={480} height={480} className={ready ? 'is-ready' : ''} aria-hidden="true" />
    </span>
    {interactive && ready && <span className="preview-controls">
      <span>Drag to turn</span>
      <button type="button" onClick={() => handle.current?.turn(-Math.PI / 4)} aria-label="Rotate left"><Icon name="chevron-left" /></button>
      <button type="button" onClick={() => handle.current?.turn(Math.PI / 4)} aria-label="Rotate right"><Icon name="chevron-right" /></button>
      <button type="button" onClick={() => handle.current?.reset()} aria-label="Reset rotation"><Icon name="reset" /></button>
    </span>}
    {interactive && failed && <span className="preview-note">3D preview is unavailable on this device.</span>}
  </span>;
}
