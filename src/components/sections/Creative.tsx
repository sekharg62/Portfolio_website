import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeader } from '../ui/SectionHeader';
import { CREATIVE_DEMOS } from '../../data/portfolioData';

const COUNT = CREATIVE_DEMOS.length;

type Demo = (typeof CREATIVE_DEMOS)[number];

function StackCard({ demo, i, progress }: { demo: Demo; i: number; progress: MotionValue<number> }) {
  const reduce = useReducedMotion();
  // Cards further down the pile end up a little smaller, so the pile has depth.
  const scale = useTransform(progress, [i / (COUNT - 1), 1], [1, 1 - (COUNT - 1 - i) * 0.014]);

  /** A keyboard user can tab to a card that is covered: scroll to where it is on top. */
  const reveal = (e: React.FocusEvent<HTMLAnchorElement>) => {
    const item = e.currentTarget.parentElement;
    const list = item?.parentElement;
    if (!item || !list || !e.currentTarget.matches(':focus-visible')) return;
    const step = item.offsetHeight + parseFloat(getComputedStyle(list).rowGap || '0');
    const top = list.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + i * step - 84, behavior: 'instant' });
  };

  return (
    <li className="stack-item" style={{ '--i': i, '--left': COUNT - 1 - i } as React.CSSProperties}>
      <motion.a
        href={demo.href}
        onFocus={reveal}
        style={{ scale: reduce || i === COUNT - 1 ? 1 : scale }}
        className="glass stack-card group"
      >
        <img
          src={demo.image}
          alt={`${demo.name} home page`}
          width={1280}
          height={800}
          loading="lazy"
          className="stack-image"
        />
        <div className="p-5 md:p-6 lg:p-7 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-accent">{demo.kind}</p>
            <p className="text-[12px] text-muted tabular-nums">
              {i + 1} / {COUNT}
            </p>
          </div>
          <h3 className="mt-2 md:mt-auto text-2xl md:text-3xl text-ink">{demo.name}</h3>
          <p className="mt-2 md:mt-3 text-[14px] md:text-[15px] text-muted leading-relaxed">{demo.description}</p>
          <p className="mt-auto md:mt-6 pt-3 text-[13px] text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1">
            Open the demo
            <ArrowUpRight size={14} />
          </p>
        </div>
      </motion.a>
    </li>
  );
}

/** Links to the standalone design demos (see vite.config.ts), piled up one by one as you scroll. */
export function Creative() {
  const list = useRef<HTMLUListElement>(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 84px', 'end end'] });

  return (
    <section id="creative" className="section-wrap">
      <div className="container-xl">
        <SectionHeader
          label="01 — Creativity"
          title="My creativity"
          subtitle="Demo websites I designed for made-up businesses. Open one and play with it."
        />

        <ul ref={list} className="stack">
          {CREATIVE_DEMOS.map((demo, i) => (
            <StackCard key={demo.href} demo={demo} i={i} progress={scrollYProgress} />
          ))}
        </ul>
      </div>
    </section>
  );
}
