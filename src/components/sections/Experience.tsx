import { motion } from 'framer-motion';
import { Calendar, MapPin } from 'lucide-react';
import { SectionHeader } from '../ui/SectionHeader';
import { EXPERIENCE } from '../../data/portfolioData';

export function Experience() {
  return (
    <section id="experience" className="section-wrap">
      <div className="container-xl">
        <SectionHeader label="01 — Experience" title="Where I've worked" />

        <ol>
          {EXPERIENCE.map((exp, idx) => (
            <motion.li
              key={`${exp.company}-${exp.position}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="grid md:grid-cols-12 gap-x-8 gap-y-4 py-6 border-t border-rule first:border-t-0"
            >
              <div className="md:col-span-3">
                <p className="eyebrow text-ink flex items-center gap-2">
                  <Calendar size={13} strokeWidth={1.5} className="shrink-0" />
                  {exp.duration}
                </p>
                <p className="eyebrow mt-1.5 flex items-center gap-2">
                  <MapPin size={13} strokeWidth={1.5} className="shrink-0" />
                  {exp.location}
                </p>
              </div>

              <div className="md:col-span-9">
                <h3 className="text-2xl text-ink leading-tight">{exp.position}</h3>
                <p className="mt-1 text-accent">{exp.company}</p>

                <ul className="mt-4 space-y-2 max-w-2xl">
                  {exp.responsibilities.map((r, i) => (
                    <li key={i} className="flex gap-3 text-muted text-[14px] leading-relaxed">
                      <span aria-hidden className="text-ink">–</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {idx === EXPERIENCE.length - 1 && <span className="hidden" />}
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
