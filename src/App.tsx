import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CrochetArt } from './CrochetArt';
import { DeferredArt } from './DeferredArt';
import { EditorialHero } from './EditorialHero';
import { ProductPreview } from './ProductPreview';
import { StudioTiles } from './StudioTiles';
import { Icon } from './Icons';
import type { PieceShape } from './CrochetArt';

type Piece = {
  id: PieceShape; name: string; kind: 'Ready-made' | 'Custom';
  shade: string; color: string; price?: number; note: string;
};
// Sample catalogue. Replace names, prices and notes with confirmed studio details.
const pieces: Piece[] = [
  { id: 'tote', name: 'Mesh Tote', kind: 'Ready-made', shade: 'Rose', color: '#a78abd', price: 18500, note: 'A tote with a close-stitched body and two loop handles.' },
  { id: 'cardigan', name: 'Button-front Cardigan', kind: 'Custom', shade: 'Periwinkle', color: '#9291c4', note: 'A button-front cardigan made to your measurements.' },
  { id: 'hat', name: 'Bucket Hat', kind: 'Ready-made', shade: 'Rose', color: '#cb96ac', price: 12500, note: 'A bucket hat with a scalloped brim.' },
  { id: 'flower-tote', name: 'Round Crochet Bag', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 22000, note: 'A round crochet bag with a loop handle.' },
  { id: 'pouch', name: 'Textured Pouch', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 9500, note: 'A textured crochet pouch for small essentials.' },
  { id: 'frog', name: 'Crochet Frog', kind: 'Custom', shade: 'Lilac cream', color: '#c5a9d5', note: 'A crocheted frog with stitched features and dangling feet.' },
  { id: 'slouch-tote', name: 'Slouch Tote', kind: 'Ready-made', shade: 'Plum', color: '#79558f', price: 17500, note: 'A soft shoulder bag with a deep, curved opening.' },
  { id: 'scarf', name: 'Fringed Scarf', kind: 'Custom', shade: 'Lavender', color: '#a78abd', note: 'A long crochet scarf with a fringe, made in your chosen colours.' },
];
const photos: Partial<Record<PieceShape, string>> = { tote: 'mesh-tote', 'flower-tote': 'round-bag', pouch: 'textured-pouch', 'slouch-tote': 'slouch-tote' };
const shades = [
  { name: 'Lavender', color: '#a78abd' }, { name: 'Rose', color: '#cb96ac' },
  { name: 'Periwinkle', color: '#9291c4' }, { name: 'Plum', color: '#79558f' },
  { name: 'Lilac cream', color: '#c5a9d5' },
];
const studioPieces = [
  { value: 'Cardigan', label: 'Cardigan', image: '/studio/cardigan.webp' },
  { value: 'Crochet hat', label: 'Crochet hat', image: '/studio/hat.webp' },
  { value: 'Tote bag', label: 'Tote bag', image: '/studio/tote.webp' },
  { value: 'Plushie', label: 'Plushie', image: '/studio/plushie.webp' },
  { value: 'Scarf', label: 'Scarf', image: '/studio/scarf.webp' },
  { value: 'Pouch', label: 'Pouch', image: '/studio/pouch.webp' },
];
const weights = ['Fingering', 'DK', 'Worsted', 'Bulky'];
const texture = (weight: string, shade: string) => '/studio/' + weight.toLowerCase() + '-' + shade.toLowerCase().replaceAll(' ', '-') + '.webp';
const naira = (amount: number) => '₦' + amount.toLocaleString('en-NG');
type BagItem = { id: PieceShape; shade: string; qty: number };

function Wordmark() {
  return <span className="wordmark">Faye Loops</span>;
}
function Arrow() { return <Icon name="arrow-up-right" inline />; }

export function App() {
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
        <button className="bag-button" onClick={openBag} aria-label={'Open shopping bag, ' + count + ' items'}>
          <Icon name="bag" /><span>Bag</span><b>{count}</b>
        </button>
        </div>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      <EditorialHero />
      <section className="collection section" id="collection" aria-labelledby="collection-title">
        <div className="section-heading"><h2 id="collection-title">Ready-made collection</h2></div>
        <div className="product-grid">
          {pieces.filter(p => p.kind === 'Ready-made' && photos[p.id]).map(p => <article className="product-card" key={p.id}>
            <button className={'product-art art-' + p.id} onClick={() => openProduct(p)} aria-label={'View ' + p.name}>
              {photos[p.id] ? <img src={`/${photos[p.id]}.webp`} alt="" width="800" height="1000" loading="lazy" decoding="async" /> : <DeferredArt shape={p.id} color={p.color} />}
            </button>
            <div className="product-info"><p className="micro">{p.shade}</p><span>{naira(p.price!)}</span><h3>{p.name}</h3></div>
            <button className="card-action" onClick={() => { addToBag(p); }}><span>Add to bag <Icon name="plus" inline /></span></button>
          </article>)}
        </div>
        <p className="sample-note">Sample collection and prices. Photographs are visual references, not Faye Loops products.</p>
      </section>
      <section className="studio-feature" aria-labelledby="feature-title">
        <div className="feature-art"><img src="/studio-hands.webp" width="1000" height="1250" loading="lazy" decoding="async" alt="Hands working a crochet stitch with a hook" /></div>
        <div className="feature-copy">
          <h2 id="feature-title">From yarn to your piece.</h2>
          <p>Choose a piece, pick your yarn shades and include your measurements in a custom request.</p>
          <a className="editorial-link outline-action" href="#studio"><span>Visit the custom studio <Arrow /></span></a>
        </div>
      </section>
      <section className="studio-section section" id="studio" aria-labelledby="studio-title">
        <div className="studio-copy"><h2 id="studio-title" tabIndex={-1}>Custom orders</h2>
          <p>Choose a piece and yarn colours to see your combination.</p>
          <figure className="studio-preview" key={customType}>
            <img src={studioPieces.find(p => p.value === customType)?.image} alt={customType + ' reference photograph'} width="720" height="900" />
            <figcaption>{customType} reference</figcaption>
          </figure>
          <div className="palette-study" aria-label="Selected yarn palette">
            {[primary, accent].map((shade, index) => <div key={index}>
              <img src={texture(weight, shade)} alt="" width="240" height="240" />
              <span>{index === 0 ? 'Primary' : 'Accent'} · {shade}</span>
            </div>)}
          </div>
        </div>
        <form className="custom-form" onSubmit={prepareDraft} onChange={() => { setDraft(''); setFormError(''); }}>
          <StudioTiles label="Piece" name="piece" value={customType} options={studioPieces} variant="pieces"
            onChange={value => updateField(setCustomType, value)} />
          <StudioTiles label="Yarn weight" name="weight" value={weight} variant="weights"
            options={weights.map(value => ({ value, label: value, image: texture(value, 'Lavender') }))}
            onChange={value => updateField(setWeight, value)} />
          <StudioTiles label="Primary shade" name="primary" value={primary} variant="shades"
            options={shades.map(s => ({ value: s.name, label: s.name, image: texture(weight, s.name) }))}
            onChange={value => updateField(setPrimary, value)} />
          <StudioTiles label="Accent shade" name="accent" value={accent} variant="shades"
            options={shades.map(s => ({ value: s.name, label: s.name, image: texture(weight, s.name) }))}
            onChange={value => updateField(setAccent, value)} />
          <label>Reference notes<textarea name="notes" rows={4} maxLength={2000} placeholder="Size, finish or an idea you have in mind" /></label>
          <p className="form-note">Yarn textures are colour studies. Confirm making time with the studio before ordering.</p>
          <button className="primary" type="submit"><span>Create request draft <Arrow /></span></button>
          {draft && <div className="draft-result" role="status"><p>Your request draft is ready to download.</p>
            <button type="button" className="outline-action" onClick={downloadDraft}><span><Icon name="download" inline /> Download draft</span></button></div>}
          {formError && <div className="draft-result" role="alert"><p>{formError}</p>
            {draft && <textarea aria-label="Copy your draft" readOnly value={draft} rows={6} />}
          </div>}
        </form>
      </section>
      <section className="about-section section" id="about" aria-labelledby="about-title">
        <h2 id="about-title">About Faye Loops</h2>
        <p>Faye Loops is a crochet studio offering ready-made pieces and custom orders.</p>
      </section>
    </main>
    <footer>
      <div className="footer-main"><div><a className="brand" href="#main"><Wordmark /></a>
        </div>
        <div className="footer-links"><a className="text-link" href="/photo-credits.txt">Photo credits</a></div>
      </div>
    </footer>
    <dialog ref={dialog} className="drawer" onCancel={e => { e.preventDefault(); setDrawer(null); }}
      onClick={e => { if (e.target === e.currentTarget) setDrawer(null); }} aria-labelledby="drawer-title">
      <div className="drawer-inner">
        <button className="close" onClick={() => setDrawer(null)} aria-label="Close panel"><Icon name="close" /></button>
        {drawer === 'product' && <>
          <div className="drawer-art"><ProductPreview shape={product.id} color={shadeColor(shade)} interactive label={product.name + ' preview'} /></div>
          <h2 id="drawer-title">{product.name}</h2><p>{product.note}</p>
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
          <h2 id="drawer-title">Your bag</h2>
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

