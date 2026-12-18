type IconName = 'bag' | 'arrow-up-right' | 'close' | 'plus' | 'minus' | 'download' | 'chevron-down';

export function Icon({ name, inline = false }: { name: IconName; inline?: boolean }) {
  const paths: Record<IconName, React.ReactNode> = {
    bag: <path d="M4.5 8h15l1.5 13h-18L4.5 8ZM8.5 9V6a3.5 3.5 0 0 1 7 0v3" />,
    'arrow-up-right': <path d="M6 18 18 6M8 6h10v10" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    download: <path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4" />,
    'chevron-down': <path d="m6 9 6 6 6-6" />,
  };
  return <svg className={'icon' + (inline ? ' icon-inline' : '')} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
