"use client";

import Image from "next/image";
import { useRef } from "react";
import { RARITY_ACCENT, RARITY_FRAME, type ShowcaseCard } from "@/lib/data";

type Props = ShowcaseCard & {
  featured?: boolean;
  priority?: boolean;
};

/** Max tilt in degrees at the card edges (cursor-driven, comet-style). */
const MAX_TILT = 15;

export function Card({ rarity, subject, market, odds, serial, featured, priority }: Props) {
  const accent = RARITY_ACCENT[rarity];
  const el = useRef<HTMLElement>(null);
  const raf = useRef<number | null>(null);

  const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function onMove(e: React.PointerEvent<HTMLElement>) {
    const node = el.current;
    if (!node || reducedMotion()) return;

    const r = node.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0 → 1 (left → right)
    const py = (e.clientY - r.top) / r.height; // 0 → 1 (top → bottom)

    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      node.style.setProperty("--ry", `${(px - 0.5) * 2 * MAX_TILT}deg`);
      node.style.setProperty("--rx", `${-(py - 0.5) * 2 * MAX_TILT}deg`);
      node.style.setProperty("--gx", `${px * 100}%`);
      node.style.setProperty("--gy", `${py * 100}%`);
      node.style.setProperty("--active", "1");
    });
  }

  function reset() {
    const node = el.current;
    if (!node) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    node.style.setProperty("--rx", "0deg");
    node.style.setProperty("--ry", "0deg");
    node.style.setProperty("--active", "0");
  }

  return (
    <div className="card-3d">
      <article
        ref={el}
        className={`card${featured ? " card--featured" : ""}`}
        style={{ ["--accent" as string]: accent, ["--frame" as string]: RARITY_FRAME[rarity] }}
        aria-label={`${rarity} Kickchain card — ${subject}, odds ${odds}`}
        onPointerMove={onMove}
        onPointerLeave={reset}
      >
        <div className="card__frame">
          <div className="card__face">
            <Image
              className="card__art"
              src={`/cardart/${rarity}.png`}
              alt={`${subject} — ${rarity} rarity artwork`}
              fill
              sizes="(max-width: 640px) 45vw, 270px"
              priority={priority}
            />
            <div className="card__scrim" aria-hidden />
            <span className="card__shine" aria-hidden />
            <span className="card__glare" aria-hidden />

            <div className="card__top">
              <span className="card__mark">KC</span>
              <span className="card__rarity">{rarity.toUpperCase()}</span>
            </div>

            <div className="card__bottom">
              <span className="card__market">{market.toUpperCase()}</span>
              <h3 className="card__subject">{subject.toUpperCase()}</h3>
              <div className="card__meta">
                <span className="card__odds">ODDS {odds}</span>
                <span className="card__serial">{serial}</span>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
