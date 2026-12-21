import { useEffect, useState } from 'react';

const phrases = ['Ready-made.', 'Made to order.'];
const typingDelay = 90;
const holdDelay = 2200;
const deleteDelay = 70;

export function TypewriterLine() {
  const [line, setLine] = useState(phrases[0]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    let phrase = 0;
    let length = phrases[0].length;
    let deleting = true;
    let deleted = 0;

    function tick() {
      if (motion.matches) return;
      if (deleting) {
        length = Math.max(0, length - 1);
        deleted += 1;
        setLine(phrases[phrase].slice(0, length));
        if (length === 0) {
          phrase = (phrase + 1) % phrases.length;
          deleting = false;
          timer = window.setTimeout(tick, typingDelay);
        } else {
          timer = window.setTimeout(tick, Math.max(16, deleteDelay - deleted * 4));
        }
      } else {
        length += 1;
        setLine(phrases[phrase].slice(0, length));
        if (length >= phrases[phrase].length) {
          deleting = true;
          deleted = 0;
          timer = window.setTimeout(tick, holdDelay);
        } else {
          timer = window.setTimeout(tick, typingDelay);
        }
      }
    }
    function reset() {
      window.clearTimeout(timer);
      phrase = 0;
      length = phrases[0].length;
      deleting = true;
      deleted = 0;
      setLine(phrases[0]);
      if (!motion.matches) timer = window.setTimeout(tick, holdDelay);
    }
    reset();
    motion.addEventListener('change', reset);
    return () => {
      window.clearTimeout(timer);
      motion.removeEventListener('change', reset);
    };
  }, []);

  return <span className="typewriter-line" aria-hidden="true">{line}<span className="typewriter-cursor" /></span>;
}
