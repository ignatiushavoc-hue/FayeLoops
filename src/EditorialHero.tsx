import { Icon } from './Icons';

export function EditorialHero() {
  return <section className="photo-hero" aria-labelledby="hero-title">
    <div className="photo-hero-copy">
      <p className="hero-kicker">Faye Loops / Crochet studio</p>
      <h1 id="hero-title">Made by hand.<br /><i>Made to keep.</i></h1>
      <p className="photo-hero-description">Crochet bags, accessories and pieces made to your measurements.</p>
      <a className="primary" href="#collection"><span>Shop ready-made <Icon name="arrow-up-right" inline /></span></a>
      <a className="hero-studio-link" href="#studio">Explore custom orders <Icon name="arrow-up-right" inline /></a>
    </div>
    <figure className="photo-hero-image">
      <img src="/mesh-tote.webp" width="1400" height="1750" alt="Dusty rose crochet mesh tote laid out on a concrete surface" fetchPriority="high" />
      <figcaption>01 / Mesh tote · reference photograph</figcaption>
    </figure>
  </section>;
}
