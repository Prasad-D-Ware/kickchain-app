import { Card } from "@/components/Card";
import {
  DOCS_URL,
  GITHUB_URL,
  LOOP,
  PILLARS,
  PROVENANCE,
  RARITY_ACCENT,
  RARITY_LEGEND,
  SHOWCASE,
} from "@/lib/data";

export default function Home() {
  return (
    <main className="page">
      <div className="glow" aria-hidden />

      {/* Top bar */}
      <header className="topbar wrap">
        <div className="brand">
          <span className="wordmark">KICKCHAIN</span>
          <span className="brand__tag">Solana · World Cup</span>
        </div>
        <nav className="nav">
          <a className="navlink" href={DOCS_URL} target="_blank" rel="noreferrer noopener">
            Docs
          </a>
          <a className="navlink" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section className="hero wrap">
        <div className="hero__copy">
          <h1 className="headline rise" style={{ animationDelay: "40ms" }}>
            World Cup calls,
            <br />
            minted as collectible proof.
          </h1>
          <p className="deck rise" style={{ animationDelay: "120ms" }}>
            Pick live TxLINE odds, mint the prediction on Solana, and reveal a rarity-tiered
            card. Correct long-shots score the most — the binder becomes the scoreboard.
          </p>

          <div className="actions rise" style={{ animationDelay: "200ms" }}>
            <a className="btn btn--primary" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
              View codebase <span aria-hidden>→</span>
            </a>
            <a className="btn btn--ghost" href={DOCS_URL} target="_blank" rel="noreferrer noopener">
              Read the docs
            </a>
          </div>

          <ul className="provenance rise" style={{ animationDelay: "280ms" }}>
            {PROVENANCE.map((item) => (
              <li key={item} className="provenance__item">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero__cards">
          <div className="float">
            <Card {...SHOWCASE[0]} featured priority />
          </div>
          <div className="float float--delayed hero__card-back">
            <Card {...SHOWCASE[2]} priority />
          </div>
        </div>
      </section>

      {/* The loop */}
      <section className="loop wrap">
        <ol className="loop__row">
          {LOOP.map(([num, title, body]) => (
            <li key={title} className="loop__item">
              <span className="loop__num">{num}</span>
              <h2 className="loop__title">{title}</h2>
              <p className="loop__body">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Card is state */}
      <section className="system wrap">
        <h2 className="section-title" style={{ maxWidth: "18ch" }}>
          The card is not a skin. It is state.
        </h2>
        <p className="section-copy">
          One prediction, three jobs done cleanly. The result is a card that is provable, not
          decorative — you own the asset, and it carries the exact call you made.
        </p>

        <div className="pillars">
          {PILLARS.map(([tag, title, body]) => (
            <div key={tag} className="pillar">
              <span className="pillar__tag">{tag}</span>
              <h3 className="pillar__title">{title}</h3>
              <p className="pillar__body">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Rarity floor */}
      <section className="floor wrap">
        <div className="floor__head">
          <h2 className="section-title">Rarity is earned by odds.</h2>
          <p className="section-copy">
            Longer odds mint rarer cards — and rarer cards weigh more when they settle. The
            binder rewards conviction, not volume.
          </p>
        </div>

        <ul className="legend">
          {RARITY_LEGEND.map((r) => (
            <li key={r.rarity} className="legend__item">
              <span className="legend__dot" style={{ backgroundColor: RARITY_ACCENT[r.rarity] }} />
              <span className="legend__label">{r.label}</span>
              <span className="legend__band">{r.band}</span>
              <span className="legend__points" style={{ color: RARITY_ACCENT[r.rarity] }}>
                {r.points}
              </span>
            </li>
          ))}
        </ul>

        <div className="grid">
          {SHOWCASE.map((item) => (
            <Card key={`${item.subject}-${item.serial}`} {...item} />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer wrap">
        <div className="footer__brand">
          <span className="wordmark">KICKCHAIN</span>
          <span className="footer__note">Predict · Mint · Collect · Win</span>
        </div>
        <div className="footer__links">
          <a className="navlink" href={DOCS_URL} target="_blank" rel="noreferrer noopener">
            Docs
          </a>
          <a className="navlink" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
          <span className="footer__year">Built on Solana · 2026</span>
        </div>
      </footer>
    </main>
  );
}
