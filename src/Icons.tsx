import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Download, Minus, Plus, RotateCcw, ShoppingBag, X } from 'lucide-react';

const icons = {
  bag: ShoppingBag,
  'arrow-up-right': ArrowUpRight,
  close: X,
  plus: Plus,
  minus: Minus,
  download: Download,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  reset: RotateCcw,
};

export function Icon({ name, inline = false }: { name: keyof typeof icons; inline?: boolean }) {
  const Glyph = icons[name];
  return <Glyph className={'icon' + (inline ? ' icon-inline' : '')}
    size={inline ? 16 : 24} strokeWidth={1.5} aria-hidden="true" />;
}
