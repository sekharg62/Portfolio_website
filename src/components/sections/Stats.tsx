import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView } from 'framer-motion';
import { Users, FolderCheck, Smartphone, Clock } from 'lucide-react';
import { STATS } from '../../data/portfolioData';

const STAT_ICONS = [Users, FolderCheck, Smartphone, Clock];

function CountUp({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration: 1.4,
      ease: 'easeOut',
      // Count in whole numbers (1, 2, 3...) and land on the exact value at the end.
      onUpdate: (v) => setN(Math.floor(v)),
      onComplete: () => setN(to),
    });
    return () => controls.stop();
  }, [inView, to]);

  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

export function Stats() {
  return (
    <section aria-label="Highlights" className="pb-8">
      <div className="container-xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-ink">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className={`py-4 pr-5 border-b border-rule lg:border-b-0 ${i > 0 ? 'lg:pl-6 lg:border-l' : ''} ${
                i % 2 === 1 ? 'border-l pl-6 lg:pl-6' : ''
              } border-rule`}
            >
              {(() => {
                const Icon = STAT_ICONS[i];
                return Icon ? <Icon size={18} strokeWidth={1.5} className="mb-3 text-accent" /> : null;
              })()}
              <p className="font-display text-4xl md:text-5xl leading-none text-ink">
                <CountUp to={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-2 text-[13px] text-ink">{stat.label}</p>
              <p className="eyebrow mt-1 normal-case tracking-normal">{stat.note}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
