import { CLIENT_PROJECTS } from '../../data/portfolioData';

/** Slow, looping strip of real project screenshots shown right under the hero. */
export function WorkStrip() {
  const items = CLIENT_PROJECTS.filter((p) => p.image);
  // Repeat the list so the loop is seamless and always wider than the screen.
  const loop = [...items, ...items, ...items, ...items];

  return (
    <section aria-label="Selected work" className="py-8 md:py-10 overflow-hidden">
      <div className="container-xl mb-4 flex items-baseline justify-between">
        <p className="eyebrow">Selected work</p>
        <a href="#client-work" className="eyebrow hover:text-accent transition-colors">
          View all →
        </a>
      </div>

      <div
        className="group relative"
        style={{
          WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 8%, #000 92%, transparent 100%)',
          maskImage: 'linear-gradient(to right, transparent 0, #000 8%, #000 92%, transparent 100%)',
        }}
      >
        <div className="marquee flex w-max gap-5 group-hover:[animation-play-state:paused]">
          {loop.map((p, i) => (
            <a
              key={`${p.client}-${i}`}
              href="#client-work"
              aria-hidden={i >= items.length}
              tabIndex={i >= items.length ? -1 : 0}
              className="block shrink-0 w-[260px] md:w-[320px]"
            >
              <div className="aspect-[16/10] overflow-hidden rounded-xl border border-rule bg-surface">
                <img
                  src={p.image}
                  alt={i < items.length ? `${p.client} website` : ''}
                  loading="lazy"
                  draggable={false}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-3">
                <span className="text-[13px] text-ink">{p.client}</span>
                <span className="eyebrow">{p.category}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
