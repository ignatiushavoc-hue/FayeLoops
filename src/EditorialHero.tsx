import { Icon } from './Icons';
import { TypewriterLine } from './TypewriterLine';

export function EditorialHero() {
  return <section className="photo-hero" aria-labelledby="hero-title">
    <div className="photo-hero-copy">
      <h1 id="hero-title">Made by hand.<br />
        <span className="visually-hidden">Ready-made pieces and custom orders.</span>
        <TypewriterLine />
      </h1>
      <p className="photo-hero-description">Shop handmade crochet pieces or request a custom order.</p>
      <a className="primary" href="#collection"><span>Shop ready-made <Icon name="arrow-up-right" inline /></span></a>
      <a className="hero-studio-link outline-action" href="#studio"><span>Explore custom orders <Icon name="arrow-up-right" inline /></span></a>
    </div>
    <figure className="photo-hero-image">
      <img src="/mesh-tote.webp" width="1400" height="1750" alt="Dusty rose crochet mesh tote laid out on a concrete surface" fetchPriority="high" />
    </figure>
  </section>;
}
