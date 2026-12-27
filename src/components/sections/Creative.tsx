import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeader } from '../ui/SectionHeader';
import { CREATIVE_DEMOS } from '../../data/portfolioData';

/** Links to the standalone design demos, which are separate pages (see vite.config.ts). */
export function Creative() {
  return (
    <section id="creative" className="section-wrap">
      <div className="container-xl">
        <SectionHeader
          label="04 — Creativity"
          title="My creativity"
          subtitle="Demo websites I designed for made-up businesses. Open one and play with it."
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-1.5">
          {CREATIVE_DEMOS.map((demo, i) => (
            <motion.a
              key={demo.href}
              href={demo.href}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="glass group block"
            >
              <img
                src={demo.image}
                alt={`${demo.name} home page`}
                width={1280}
                height={800}
                loading="lazy"
                className="w-full h-auto aspect-[16/10] object-cover object-top border-b border-rule"
              />
              <div className="p-5 md:p-6">
                <p className="eyebrow text-accent">{demo.kind}</p>
                <h3 className="mt-2 text-xl text-ink">{demo.name}</h3>
                <p className="mt-2 text-[14px] text-muted leading-relaxed">{demo.description}</p>
                <p className="mt-4 text-[13px] text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1">
                  Open the demo
                  <ArrowUpRight size={14} />
                </p>
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
