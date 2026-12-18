import { StrictMode, useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { CrochetArt } from './CrochetArt';
import type { PieceShape } from './CrochetArt';
import './styles.css';

type Piece = {
  id: PieceShape; name: string; kind: 'Ready-made' | 'Custom';
  shade: string; color: string; price?: number; note: string;
};
const pieces: Piece[] = [
  { id: 'tote', name: 'Market Tote', kind: 'Ready-made', shade: 'Lavender', color: '#a78abd', price: 18500, note: 'A roomy cotton tote with a close-stitched body and two loop handles.' },
  { id: 'hat', name: 'Petal Bucket Hat', kind: 'Ready-made', shade: 'Rose', color: '#cb96ac', price: 12500, note: 'A soft bucket hat finished with a gently scalloped brim.' },
  { id: 'cardigan', name: 'Iris Cardigan', kind: 'Custom', shade: 'Periwinkle', color: '#9291c4', note: 'A relaxed, button-front cardigan made to your measurements.' },
  { id: 'bunny', name: 'Mochi Bunny', kind: 'Custom', shade: 'Lilac cream', color: '#c5a9d5', note: 'A small crocheted bunny with embroidered features.' },
  { id: 'pouch', name: 'Granny Square Pouch', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 9500, note: 'A zip pouch pieced together from little granny squares.' },
  { id: 'scarf', name: 'Cloudline Scarf', kind: 'Custom', shade: 'Lavender', color: '#a78abd', note: 'A long, textured scarf with a soft fringe, made in your palette.' },
];
const shades = [
  { name: 'Lavender', color: '#a78abd' }, { name: 'Rose', color: '#cb96ac' },
  { name: 'Periwinkle', color: '#9291c4' }, { name: 'Plum', color: '#79558f' },
  { name: 'Lilac cream', color: '#c5a9d5' },
];
const naira = (amount: number) => '₦' + amount.toLocaleString('en-NG');
type BagItem = { id: PieceShape; shade: string; qty: number };
type Filter = 'All pieces' | 'Ready-made' | 'Custom';

function Wordmark() {
  return <span className="wordmark">Faye <i>Loops</i><span className="wordmark-dot" aria-hidden="true">.</span></span>;
}
function BagIcon() {
  return <svg width="22" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4.5 8h15l1.5 13h-18L4.5 8Z M8.5 9V6a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>;
}
function Arrow() { return <span aria-hidden="true">↗</span>; }

function App() {
  const [filter, setFilter] = useState<Filter>('All pieces');
  const [active, setActive] = useState<PieceShape | null>(null);
  const [drawer, setDrawer] = useState<'product' | 'bag' | null>(null);
  const [product, setProduct] = useState<Piece>(pieces[0]);
  const [shade, setShade] = useState(pieces[0].shade);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [notice, setNotice] = useState('');
  const [customType, setCustomType] = useState('Cardigan');
  const [primary, setPrimary] = useState('Lavender');
  const [accent, setAccent] = useState('Rose');
  const [draft, setDraft] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const visible = pieces.filter(p => filter === 'All pieces' || p.kind === filter);
  const current = pieces.find(p => p.id === active);
  const count = bag.reduce((n, row) => n + row.qty, 0);
  const subtotal = bag.reduce((n, row) => n + (pieces.find(p => p.id === row.id)?.price || 0) * row.qty, 0);

  useEffect(() => {
    const modal = dialog.current;
    if (drawer && modal && !modal.open) modal.showModal();
    if (drawer && modal?.open) modal.querySelector<HTMLButtonElement>('.close')?.focus();
    if (!drawer && modal?.open) {
      modal.close();
      lastFocus.current?.focus();
    }
  }, [drawer]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2400);
    return () => window.clearTimeout(timer);
  }, [notice]);
  function openProduct(p: Piece) {
    lastFocus.current = document.activeElement as HTMLElement;
    setProduct(p); setShade(p.shade); setDrawer('product');
  }
  function openBag() {
    if (!drawer) lastFocus.current = document.activeElement as HTMLElement;
    setDrawer('bag');
  }
  function addToBag(p: Piece, selected = p.shade) {
    setBag(old => {
      const row = old.find(x => x.id === p.id && x.shade === selected);
      return row ? old.map(x => x === row ? { ...x, qty: x.qty + 1 } : x)
        : [...old, { id: p.id, shade: selected, qty: 1 }];
    });
    setNotice(p.name + ' added to your bag');
  }
  function changeQty(index: number, amount: number) {
    setBag(old => old.map((x, i) => i === index ? { ...x, qty: x.qty + amount } : x).filter(x => x.qty > 0));
  }
  function rackKeys(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + visible.length) % visible.length;
    document.getElementById('hanger-' + visible[next].id)?.focus();
  }
  function startCustom(p: Piece) {
    setCustomType(p.id === 'bunny' ? 'Plushie' : p.id === 'scarf' ? 'Scarf' : 'Cardigan');
    setPrimary(shade); setDrawer(null);
    window.setTimeout(() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' }), 0);
  }
  function prepareDraft(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setDraft(['Faye Loops custom request', 'Piece: ' + customType, 'Yarn: ' + data.get('weight'),
      'Primary: ' + primary, 'Accent: ' + accent, 'Notes: ' + (data.get('notes') || 'None')].join('\n'));
  }
  function downloadDraft() {
    const url = URL.createObjectURL(new Blob([draft], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'faye-loops-custom-request.txt'; link.click();
    URL.revokeObjectURL(url);
  }
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#main" aria-label="Faye Loops home"><Wordmark /></a>
        <nav aria-label="Main navigation">
          <a href="#collection">Collection</a><a href="#studio">Custom studio</a><a href="#about">About</a>
        </nav>
        <button className="bag-button" onClick={openBag} aria-label={'Open shopping bag, ' + count + ' items'}>
          <BagIcon /><span>Bag</span><b>{count}</b>
        </button>
      </div>
    </header>
    <main id="main">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-intro">
          <div><p className="eyebrow">Independent crochet studio</p><h1 id="hero-title">In the <i>Loop.</i></h1></div>
          <div className="intro-copy"><p className="tagline">Making beautiful things, one loop at a time.</p>
            <p>Explore the hanging collection. Each piece has a stitch, a shade and a story of its own.</p></div>
        </div>
        <div className="rack-stage">
          <div className="stage-top">
            <div className="stage-title"><span className="index">01 / 06</span><span>Hanging collection</span></div>
            <div className="filters" aria-label="Filter hanging collection">
              {(['All pieces', 'Ready-made', 'Custom'] as Filter[]).map(f =>
                <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setActive(null); }}>{f}</button>)}
            </div>
          </div>
          <div className="rail" aria-hidden="true"><span /><span /></div>
          <div className={'rack ' + (visible.length < 6 ? 'rack-filtered' : '')}>
            {visible.map((p, i) => <button key={p.id} id={'hanger-' + p.id}
              className={'hanger ' + (active === p.id ? 'active' : '')}
              onMouseEnter={() => setActive(p.id)} onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(p.id)} onBlur={() => setActive(null)}
              onKeyDown={e => rackKeys(e, i)} onClick={() => openProduct(p)}
              aria-label={'View ' + p.name + ', ' + p.kind}>
              <span className="hook" aria-hidden="true"><i /></span>
              <span className="hanging-art"><CrochetArt shape={p.id} color={p.color} /></span>
            </button>)}
          </div>
          <div className="stage-bottom" aria-live="polite">
            <div><span className="micro">{current ? current.kind : 'On the hook'}</span>
              <strong>{current ? current.name : 'Choose a piece to explore'}</strong></div>
            <span className="rack-hint">Hover or tap to inspect <span aria-hidden="true">↗</span></span>
          </div>
        </div>
        <div className="hero-actions">
          <a className="primary" href="#collection">See availability <Arrow /></a>
          <a className="text-link" href="#studio">Explore custom orders <Arrow /></a>
        </div>
      </section>
      <section className="collection section" id="collection" aria-labelledby="collection-title">
        <div className="section-heading"><div><p className="eyebrow">01 / The collection</p><h2 id="collection-title">Ready to <i>go.</i></h2></div>
          <p>Ready-made pieces, finished by hand and ready for their next home.</p></div>
        <div className="product-grid">
          {pieces.filter(p => p.kind === 'Ready-made').map(p => <article className="product-card" key={p.id}>
            <button className={'product-art art-' + p.id} onClick={() => openProduct(p)} aria-label={'View ' + p.name}>
              <CrochetArt shape={p.id} color={p.color} />
            </button>
            <div className="product-info"><div><p className="micro">{p.shade} / Cotton</p><h3>{p.name}</h3></div>
              <span>{naira(p.price!)}</span></div>
            <button className="text-link" onClick={() => { addToBag(p); }}>Quick add <span aria-hidden="true">+</span></button>
          </article>)}
        </div>
        <p className="sample-note">Collection and prices shown are studio samples.</p>
      </section>
      <section className="studio-section section" id="studio" aria-labelledby="studio-title">
        <div className="studio-copy"><p className="eyebrow">02 / Custom studio</p><h2 id="studio-title">Your idea,<br /><i>in yarn.</i></h2>
          <p>Choose a piece and a palette. Add your size or inspiration to prepare a request for the studio.</p>
          <div className="yarn-samples" aria-hidden="true">{shades.map(s => <span key={s.name} style={{ backgroundColor: s.color }} />)}</div>
        </div>
        <form className="custom-form" onSubmit={prepareDraft}>
          <div className="form-grid">
            <label>Piece<select value={customType} onChange={e => setCustomType(e.target.value)}>
              {['Cardigan', 'Bucket hat', 'Tote bag', 'Plushie', 'Scarf', 'Pouch'].map(t => <option key={t}>{t}</option>)}
            </select></label>
            <label>Yarn weight<select name="weight">{['DK', 'Worsted', 'Bulky', 'Fingering'].map(t => <option key={t}>{t}</option>)}</select></label>
            <label>Primary shade<select value={primary} onChange={e => setPrimary(e.target.value)}>
              {shades.map(s => <option key={s.name}>{s.name}</option>)}</select></label>
            <label>Accent shade<select value={accent} onChange={e => setAccent(e.target.value)}>
              {shades.map(s => <option key={s.name}>{s.name}</option>)}</select></label>
            <label className="full">Reference notes<textarea name="notes" rows={4} placeholder="Size, finish or an idea you have in mind" /></label>
          </div>
          <p className="form-note">Estimated making time: 2–6 weeks after confirmation. The studio will confirm your timeline.</p>
          <button className="primary" type="submit">Prepare request <Arrow /></button>
          {draft && <div className="draft-result" role="status"><p>Your request draft is ready to download.</p>
            <button type="button" className="text-link" onClick={downloadDraft}>Download draft ↓</button></div>}
        </form>
      </section>
      <section className="about-section section" id="about" aria-labelledby="about-title">
        <p className="eyebrow">03 / Behind the stitches</p><h2 id="about-title">About Faye Loops.</h2>
        <p>Faye Loops is an independent crochet studio drawn to soft colour, tactile stitches and the pace of making by hand. Every piece begins with yarn and takes shape one loop at a time.</p>
      </section>
    </main>
    <footer>
      <div className="footer-main"><div><a className="brand" href="#main"><Wordmark /></a>
        <p>Making beautiful things, one loop at a time.</p></div>
        <div className="footer-links"><a className="text-link" href="#collection">Collection</a>
          <a className="text-link" href="#studio">Custom studio <Arrow /></a><a className="text-link" href="#about">About</a></div>
      </div>
      <form className="newsletter" onSubmit={e => { e.preventDefault(); setSubscribed(true); e.currentTarget.reset(); }}>
        <div><h2>Letters from the Loop.</h2><p>Studio notes and new pieces.</p></div>
        <div className="newsletter-fields"><label htmlFor="newsletter-email">Email address</label>
          <div><input id="newsletter-email" type="email" required placeholder="you@example.com" />
            <button className="primary" type="submit">Preview signup <Arrow /></button></div>
          {subscribed && <p role="status">Signup preview complete. The mailing list is not connected yet.</p>}
        </div>
      </form>
    </footer>
    <dialog ref={dialog} className="drawer" onCancel={() => setDrawer(null)}
      onClick={e => { if (e.target === e.currentTarget) setDrawer(null); }} aria-labelledby="drawer-title">
      <div className="drawer-inner">
        <button className="close" onClick={() => setDrawer(null)} aria-label="Close panel">×</button>
        {drawer === 'product' && <>
          <div className="drawer-art"><CrochetArt shape={product.id} color={shades.find(s => s.name === shade)?.color || product.color} /></div>
          <p className="eyebrow">{product.kind}</p><h2 id="drawer-title">{product.name}</h2><p>{product.note}</p>
          <p className="micro">Shade / {shade}</p>
          <div className="swatches">{shades.map(s => <button key={s.name} aria-label={s.name} aria-pressed={shade === s.name}
            onClick={() => setShade(s.name)}><span style={{ background: s.color }} /></button>)}</div>
          {product.kind === 'Ready-made' ? <>
            <p className="price">{naira(product.price!)}</p>
            <button className="primary" onClick={() => { addToBag(product, shade); openBag(); }}>Add to bag <Arrow /></button>
            <p className="form-note">Sample piece and price.</p>
          </> : <button className="primary" onClick={() => startCustom(product)}>Start custom request <Arrow /></button>}
        </>}
        {drawer === 'bag' && <>
          <p className="eyebrow">Faye Loops</p><h2 id="drawer-title">Your bag</h2>
          {bag.length ? <>
            {bag.map((row, i) => { const p = pieces.find(x => x.id === row.id)!; return <div className="bag-row" key={row.id + row.shade}>
              <div className="bag-art"><CrochetArt shape={p.id} color={shades.find(s => s.name === row.shade)?.color || p.color} /></div>
              <div><h3>{p.name}</h3><p>{row.shade} · {naira(p.price!)}</p>
                <div className="quantity"><button onClick={() => changeQty(i, -1)} aria-label={'Remove one ' + p.name}>−</button>
                  <span>{row.qty}</span><button onClick={() => changeQty(i, 1)} aria-label={'Add one ' + p.name}>+</button></div></div>
            </div>; })}
            <div className="subtotal"><span>Subtotal</span><strong>{naira(subtotal)}</strong></div>
            <p className="form-note">Checkout is not connected yet. Your bag stays open during this visit.</p>
          </> : <><p>Your bag is empty. Explore the ready-made collection to find a piece.</p>
            <a className="primary" href="#collection" onClick={() => setDrawer(null)}>Browse collection <Arrow /></a></>}
        </>}
      </div>
    </dialog>
    <div className={'toast ' + (notice ? 'visible' : '')} role="status">{notice}</div>
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
