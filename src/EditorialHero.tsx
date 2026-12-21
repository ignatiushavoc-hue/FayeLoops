import { CrochetArt } from './CrochetArt';
import { Icon } from './Icons';

export function EditorialHero() {
  return <section className="editorial-hero" aria-labelledby="hero-title">
    <div className="hero-copy">
      <p className="hero-kicker">Faye Loops / Crochet studio</p>
      <h1 id="hero-title">Made by hand.<br /><i>Made to keep.</i></h1>
      <p className="hero-description">Crochet pieces for everyday wear, with custom orders made in your colours.</p>
      <div className="editorial-actions">
        <a className="primary" href="#collection"><span>Shop ready-made <Icon name="arrow-up-right" inline /></span></a>
        <a className="editorial-link" href="#studio">Custom orders <Icon name="arrow-up-right" inline /></a>
      </div>
    </div>
    <div className="hero-still" role="img" aria-label="Illustrated lavender crochet tote and daisy tote">
      <div className="still-panel" aria-hidden="true">
        <div className="still-arch" />
        <div className="still-piece still-back"><CrochetArt shape="tote" color="#80619f" /></div>
        <div className="still-piece still-front"><CrochetArt shape="flower-tote" color="#b794ce" /></div>
      </div>
      <span className="still-caption">01 / Crochet studies</span>
    </div>
  </section>;
}
