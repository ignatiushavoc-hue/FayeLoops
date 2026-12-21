import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Icon } from './Icons';

type Option = { label: string; color?: string };
type Props = {
  label: string; value: string; options: Option[]; onChange: (value: string) => void; name?: string;
};

export function StudioSelect({ label, value, options, onChange, name }: Props) {
  const id = useId(), labelId = id + '-label', listId = id + '-list';
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [open, setOpen] = useState(false), [highlight, setHighlight] = useState(0);
  const [placement, setPlacement] = useState({ above: false, height: 256 });
  const selected = Math.max(0, options.findIndex(option => option.label === value));
  const current = options[selected];
  function show(index = selected) { setHighlight(index); setOpen(true); }
  function choose(index: number) {
    if (!options[index]) return;
    onChange(options[index].label); setOpen(false); trigger.current?.focus();
  }
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0, bottom = top + (viewport?.height || window.innerHeight);
      const below = bottom - rect.bottom - 16, above = rect.top - top - 16;
      const flip = below < Math.min(240, options.length * 48) && above > below;
      setPlacement({ above: flip, height: Math.max(80, Math.min(288, flip ? above : below)) });
    };
    place();
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
      window.visualViewport?.removeEventListener('resize', place);
    };
  }, [open, options.length]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    const menu = list.current, option = menu?.children[highlight] as HTMLElement | undefined;
    if (!menu || !option) return;
    if (option.offsetTop < menu.scrollTop) menu.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = option.offsetTop + option.offsetHeight - menu.clientHeight;
  }, [highlight, open]);
  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    if (event.key === 'Tab') { setOpen(false); return; }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!open) { show(event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : selected); return; }
      if (event.key === 'Home') setHighlight(0);
      else if (event.key === 'End') setHighlight(options.length - 1);
      else setHighlight(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); if (open) choose(highlight); else show(); return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now(), text = (now - search.current.time < 600 ? search.current.text : '') + event.key.toLowerCase();
      search.current = { text, time: now };
      const index = options.findIndex(option => option.label.toLowerCase().startsWith(text));
      if (index >= 0) { event.preventDefault(); show(index); }
    }
  }
  return <div className="studio-select" ref={root}>
    <span className="field-label" id={labelId}>{label}</span>
    <button ref={trigger} type="button" className="select-trigger" role="combobox"
      aria-labelledby={labelId} aria-expanded={open} aria-haspopup="listbox"
      aria-controls={open ? listId : undefined} aria-activedescendant={open ? id + '-option-' + highlight : undefined}
      onKeyDown={keys} onBlur={() => setOpen(false)} onClick={() => open ? setOpen(false) : show()}>
      <span className="select-value">{current?.color && <i className="color-dot" style={{ background: current.color }} />}{current?.label}</span>
      <Icon name="chevron-down" />
    </button>
    {name && <input type="hidden" name={name} value={value} />}
    {open && <ul ref={list} id={listId} role="listbox" aria-labelledby={labelId}
      className={'select-list' + (placement.above ? ' opens-above' : '')}
      style={{ '--list-height': placement.height + 'px' } as CSSProperties}>
      {options.map((option, index) => <li key={option.label} id={id + '-option-' + index}
        role="option" aria-selected={value === option.label} data-highlighted={highlight === index}
        onPointerMove={() => setHighlight(index)} onPointerDown={event => event.preventDefault()}
        onClick={() => choose(index)}>
        {option.color && <i className="color-dot" style={{ background: option.color }} />}
        <span>{option.label}</span>{value === option.label && <span className="option-check" aria-hidden="true">✓</span>}
      </li>)}
    </ul>}
  </div>;
}
