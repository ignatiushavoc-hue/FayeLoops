import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CrochetArt } from './CrochetArt';
import { DeferredArt } from './DeferredArt';
import { EditorialHero } from './EditorialHero';
import { ProductPreview } from './ProductPreview';
import { StudioSelect } from './StudioSelect';
import { Icon } from './Icons';
import type { PieceShape } from './CrochetArt';

type Piece = {
  id: PieceShape; name: string; kind: 'Ready-made' | 'Custom';
  shade: string; color: string; price?: number; note: string;
};
// Sample catalogue. Replace names, prices and notes with confirmed studio details.
const pieces: Piece[] = [
  { id: 'tote', name: 'Crochet Tote', kind: 'Ready-made', shade: 'Lavender', color: '#a78abd', price: 18500, note: 'A tote with a close-stitched body and two loop handles.' },
  { id: 'cardigan', name: 'Button-front Cardigan', kind: 'Custom', shade: 'Periwinkle', color: '#9291c4', note: 'A button-front cardigan made to your measurements.' },
  { id: 'hat', name: 'Bucket Hat', kind: 'Ready-made', shade: 'Rose', color: '#cb96ac', price: 12500, note: 'A bucket hat with a scalloped brim.' },
  { id: 'flower-tote', name: 'Daisy Tote', kind: 'Ready-made', shade: 'Lavender', color: '#a78abd', price: 22000, note: 'A crochet tote with a panel of cream daisies.' },
  { id: 'pouch', name: 'Granny Square Pouch', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 9500, note: 'A zip pouch pieced together from little granny squares.' },
  { id: 'frog', name: 'Crochet Frog', kind: 'Custom', shade: 'Lilac cream', color: '#c5a9d5', note: 'A crocheted frog with stitched features and dangling feet.' },
  { id: 'slouch-tote', name: 'Slouch Tote', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 17500, note: 'A soft shoulder bag with a deep, curved opening.' },
  { id: 'scarf', name: 'Fringed Scarf', kind: 'Custom', shade: 'Lavender', color: '#a78abd', note: 'A long crochet scarf with a fringe, made in your chosen colours.' },
];
const shades = [
  { name: 'Lavender', color: '#a78abd' }, { name: 'Rose', color: '#cb96ac' },
  { name: 'Periwinkle', color: '#9291c4' }, { name: 'Plum', color: '#79558f' },
  { name: 'Lilac cream', color: '#c5a9d5' },
];
const pieceOptions = ['Cardigan', 'Bucket hat', 'Tote bag', 'Plushie', 'Scarf', 'Pouch'].map(label => ({ label }));
const weightOptions = ['DK', 'Worsted', 'Bulky', 'Fingering'].map(label => ({ label }));
const previewShapes: Record<string, PieceShape> = { Cardigan: 'cardigan', 'Bucket hat': 'hat', 'Tote bag': 'tote',
  Plushie: 'frog', Scarf: 'scarf', Pouch: 'pouch' };
const yarnWeights: Record<string, number> = { DK: .85, Worsted: 1, Bulky: 1.4, Fingering: .7 };
const naira = (amount: number) => '₦' + amount.toLocaleString('en-NG');
type BagItem = { id: PieceShape; shade: string; qty: number };

function Wordmark() {
  return <span className="wordmark">Faye <i>Loops</i></span>;
}
function Arrow() { return <Icon name="arrow-up-right" inline />; }

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('faye-theme', next); } catch {}
    setTheme(next);
  }
  const [drawer, setDrawer] = useState<'product' | 'bag' | null>(null);
  const [product, setProduct] = useState<Piece>(pieces[0]);
  const [shade, setShade] = useState(pieces[0].shade);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [notice, setNotice] = useState('');
  const [customType, setCustomType] = useState('Cardigan');
  const [weight, setWeight] = useState('DK');
  const [primary, setPrimary] = useState('Lavender');
  const [accent, setAccent] = useState('Rose');
  const [draft, setDraft] = useState('');
  const [formError, setFormError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const count = bag.reduce((n, row) => n + row.qty, 0);
  const subtotal = bag.reduce((n, row) => n + (pieces.find(p => p.id === row.id)?.price || 0) * row.qty, 0);
  const shadeColor = (name: string) => shades.find(s => s.name === name)?.color || shades[0].color;
  function updateField(setter: (value: string) => void, value: string) {
    setter(value); setDraft(''); setFormError('');
  }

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
  function startCustom(p: Piece) {
    setCustomType(p.id === 'bunny' || p.id === 'frog' ? 'Plushie' : p.id === 'scarf' ? 'Scarf' : 'Cardigan');
    setPrimary(shade); setDrawer(null);
    window.setTimeout(() => {
      document.getElementById('studio-title')?.focus({ preventScroll: true });
      document.getElementById('studio')?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }, 0);
  }
  function prepareDraft(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const data = new FormData(e.currentTarget);
      setDraft(['Faye Loops custom request', 'Piece: ' + customType, 'Yarn: ' + data.get('weight'),
        'Primary: ' + primary, 'Accent: ' + accent, 'Notes: ' + (data.get('notes') || 'None')].join('\n'));
      setFormError('');
    } catch {
      setFormError('The draft could not be created. Your choices are still here. Try again.');
    }
  }
  function downloadDraft() {
    try {
      const url = URL.createObjectURL(new Blob([draft], { type: 'text/plain' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'faye-loops-custom-request.txt'; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFormError('');
    } catch {
      setFormError('Download was unavailable. Copy the draft below instead.');
    }
  }
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#main" aria-label="Faye Loops home"><Wordmark /></a>
        <nav aria-label="Main navigation">
          <a href="#collection">Collection</a><a href="#studio">Custom studio</a><a href="#about">About</a>
        </nav>
        <div className="header-actions">
        <button className="theme-toggle" onClick={toggleTheme} aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' theme'}>
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
        <button className="bag-button" onClick={openBag} aria-label={'Open shopping bag, ' + count + ' items'}>
          <Icon name="bag" /><span>Bag</span><b>{count}</b>
        </button>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      <EditorialHero />
      <section className="collection section" id="collection" aria-labelledby="collection-title">
        <div className="section-heading"><p className="section-index">01 / The collection</p><h2 id="collection-title">Ready-made collection</h2></div>
        <div className="product-grid">
          {pieces.filter(p => p.kind === 'Ready-made').map(p => <article className="product-card" key={p.id}>
            <button className={'product-art art-' + p.id} onClick={() => openProduct(p)} aria-label={'View ' + p.name}>
              <DeferredArt shape={p.id} color={p.color} />
            </button>
            <div className="product-info"><div><p className="micro">{p.shade}</p><h3>{p.name}</h3></div>
              <span>{naira(p.price!)}</span></div>
            <button className="text-link" onClick={() => { addToBag(p); }}>Add to bag</button>
          </article>)}
        </div>
        <p className="sample-note">Collection and prices shown are studio samples.</p>
      </section>
      <section className="studio-section section" id="studio" aria-labelledby="studio-title">
        <div className="studio-copy"><p className="section-index">02 / Made to order</p><h2 id="studio-title" tabIndex={-1}>Custom orders</h2>
          <p>Choose your piece and yarn colours. Turn the preview to see it from every side.</p>
          <ProductPreview shape={previewShapes[customType] || 'cardigan'} color={shadeColor(primary)}
            accent={shadeColor(accent)} weight={yarnWeights[weight] || 1} interactive label="Custom piece preview" />
        </div>
        <form className="custom-form" onSubmit={prepareDraft} onChange={() => { setDraft(''); setFormError(''); }}>
          <div className="form-grid">
            <StudioSelect label="Piece" value={customType} options={pieceOptions} onChange={value => updateField(setCustomType, value)} />
            <StudioSelect label="Yarn weight" name="weight" value={weight} options={weightOptions} onChange={value => updateField(setWeight, value)} />
            <StudioSelect label="Primary shade" value={primary} options={shades.map(s => ({ label: s.name, color: s.color }))}
              onChange={value => updateField(setPrimary, value)} />
            <StudioSelect label="Accent shade" value={accent} options={shades.map(s => ({ label: s.name, color: s.color }))}
              onChange={value => updateField(setAccent, value)} />
            <label className="full">Reference notes<textarea name="notes" rows={4} maxLength={2000} placeholder="Size, finish or an idea you have in mind" /></label>
          </div>
          <p className="form-note">Confirm making time with the studio before ordering.</p>
          <button className="primary" type="submit"><span>Create request draft <Arrow /></span></button>
          {draft && <div className="draft-result" role="status"><p>Your request draft is ready to download.</p>
            <button type="button" className="text-link" onClick={downloadDraft}><Icon name="download" inline /> Download draft</button></div>}
          {formError && <div className="draft-result" role="alert"><p>{formError}</p>
            {draft && <textarea aria-label="Copy your draft" readOnly value={draft} rows={6} />}
          </div>}
        </form>
      </section>
      <section className="about-section section" id="about" aria-labelledby="about-title">
        <p className="section-index">03 / The studio</p><h2 id="about-title">About Faye Loops</h2>
        <p>Faye Loops is a crochet studio offering ready-made pieces and custom orders.</p>
      </section>
    </main>
    <footer>
      <div className="footer-main"><div><a className="brand" href="#main"><Wordmark /></a>
        <p>Making beautiful things, one loop at a time.</p></div>
        <div className="footer-links"><a className="text-link" href="#collection">Collection</a>
          <a className="text-link" href="#studio">Custom studio <Arrow /></a><a className="text-link" href="#about">About</a></div>
      </div>
    </footer>
    <dialog ref={dialog} className="drawer" onCancel={e => { e.preventDefault(); setDrawer(null); }}
      onClick={e => { if (e.target === e.currentTarget) setDrawer(null); }} aria-labelledby="drawer-title">
      <div className="drawer-inner">
        <button className="close" onClick={() => setDrawer(null)} aria-label="Close panel"><Icon name="close" /></button>
        {drawer === 'product' && <>
          <div className="drawer-art"><ProductPreview shape={product.id} color={shadeColor(shade)} interactive label={product.name + ' preview'} /></div>
          <p className="eyebrow">{product.kind}</p><h2 id="drawer-title">{product.name}</h2><p>{product.note}</p>
          <p className="micro">Shade / {shade}</p>
          <div className="swatches">{shades.map(s => <button key={s.name} aria-label={s.name} aria-pressed={shade === s.name}
            onClick={() => setShade(s.name)}><span style={{ background: s.color }} /></button>)}</div>
          {product.kind === 'Ready-made' ? <>
            <p className="price">{naira(product.price!)}</p>
            <button className="primary" onClick={() => { addToBag(product, shade); openBag(); }}><span>Add to bag <Arrow /></span></button>
            <p className="form-note">Sample piece and price.</p>
          </> : <button className="primary" onClick={() => startCustom(product)}><span>Start custom request <Arrow /></span></button>}
        </>}
        {drawer === 'bag' && <>
          <p className="eyebrow">Faye Loops</p><h2 id="drawer-title">Your bag</h2>
          {bag.length ? <>
            {bag.map((row, i) => { const p = pieces.find(x => x.id === row.id)!; return <div className="bag-row" key={row.id + row.shade}>
              <div className="bag-art"><CrochetArt shape={p.id} color={shades.find(s => s.name === row.shade)?.color || p.color} /></div>
              <div><h3>{p.name}</h3><p>{row.shade} · {naira(p.price!)}</p>
                <div className="quantity"><button onClick={() => changeQty(i, -1)} aria-label={'Remove one ' + p.name}><Icon name="minus" /></button>
                  <span>{row.qty}</span><button onClick={() => changeQty(i, 1)} aria-label={'Add one ' + p.name}><Icon name="plus" /></button></div></div>
            </div>; })}
            <div className="subtotal"><span>Subtotal</span><strong>{naira(subtotal)}</strong></div>
            <p className="form-note">Checkout is not connected yet. Your bag stays open during this visit.</p>
          </> : <><p>Your bag is empty.</p>
            <a className="primary" href="#collection" onClick={() => setDrawer(null)}><span>Browse pieces <Arrow /></span></a></>}
        </>}
      </div>
    </dialog>
    <div className={'toast ' + (notice ? 'visible' : '')} role="status">{notice}</div>
  </>;
}

