import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeader } from '../ui/SectionHeader';
import { CLIENT_PROJECTS } from '../../data/portfolioData';

export function ClientProjects() {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });
  const [active, setActive] = useState(0);

  // Scale + fade every card by how far it is from the centre of the track.
  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      const centre = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(centre - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
      const t = Math.min(dist / card.offsetWidth, 1);
      card.style.transform = `scale(${1 - t * 0.08})`;
      card.style.opacity = String(1 - t * 0.55);
    });
    setActive(best);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update]);

  const goTo = (i: number) => {
    const track = trackRef.current;
    const card = cardRefs.current[i];
    if (!track || !card) return;
    track.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2,
      behavior: 'smooth',
    });
  };

  // Drag to scroll with a mouse (touch already scrolls natively).
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !trackRef.current) return;
    drag.current = { active: true, startX: e.clientX, startScroll: trackRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const track = trackRef.current;
    if (!d.active || !track) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 4) {
      d.moved = true;
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = d.startScroll - dx;
    }
  };
  const endDrag = () => {
    const track = trackRef.current;
    if (!drag.current.active || !track) return;
    drag.current.active = false;
    track.style.scrollSnapType = '';
    track.style.scrollBehavior = '';
    if (drag.current.moved) goTo(active);
  };

  return (
    <section id="client-work" className="section-wrap">
      <div className="container-xl">
        <SectionHeader
          label="03 — Client work"
          title="Things I've built for clients"
          subtitle="Online stores, subscriptions and education platforms, live and used by real customers."
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative"
      >
        <div
          ref={trackRef}
          onScroll={update}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth py-4 [--cw:84vw] sm:[--cw:460px] lg:[--cw:580px] px-[calc(50%-var(--cw)/2)] cursor-grab active:cursor-grabbing select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CLIENT_PROJECTS.map((project, idx) => (
            <article
              key={project.client}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => active !== idx && goTo(idx)}
              className="snap-center shrink-0 w-[var(--cw)] will-change-transform transition-[transform,opacity] duration-300 ease-out glass flex flex-col"
            >
              <div className="relative h-40 lg:h-48 overflow-hidden border-b border-rule bg-surface">
                {project.image ? (
                  <img
                    src={project.image}
                    alt={`${project.client} website`}
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-display text-5xl lg:text-6xl text-ink/80 px-6 font-medium tracking-[-0.045em] text-center">{project.client}</span>
                  </div>
                )}
              </div>

              <div className="p-5 lg:p-6 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-4 eyebrow">
                  <span className="text-accent">{project.category}</span>
                  <span>{project.year}</span>
                </div>

                <h3 className="mt-2 text-xl text-ink leading-tight">{project.title}</h3>
                <p className="mt-0.5 text-[13px] text-muted">{project.client}</p>

                <p className="mt-3 text-[14px] text-muted leading-relaxed">{project.description}</p>

                {project.highlight && (
                  <p className="mt-4 text-sm text-ink border-l-2 border-accent pl-3">{project.highlight}</p>
                )}

                <div className="mt-auto pt-4">
                  <p className="eyebrow mb-2">Tech stack</p>
                  <p className="text-xs text-ink leading-relaxed">
                    {project.techStack.join(' · ')}
                  </p>

                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-line text-[13px] text-ink mt-4 inline-flex items-center gap-1"
                  >
                    Visit website
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </motion.div>

      <div className="container-xl">
        <div className="flex items-center gap-3 mt-4" role="tablist" aria-label="Choose project">
          <span className="eyebrow">
            {String(active + 1).padStart(2, '0')} / {String(CLIENT_PROJECTS.length).padStart(2, '0')}
          </span>
          <div className="flex gap-2">
            {CLIENT_PROJECTS.map((project, i) => (
              <button
                key={project.client}
                type="button"
                role="tab"
                aria-selected={active === i}
                aria-label={`Show ${project.client}`}
                onClick={() => goTo(i)}
                className={`h-[3px] rounded-full transition-all duration-300 ${
                  active === i ? 'w-10 bg-ink' : 'w-5 bg-rule hover:bg-muted'
                }`}
              />
            ))}
          </div>
          <span className="eyebrow ml-auto hidden sm:block">Swipe or drag →</span>
        </div>
      </div>
    </section>
  );
}
