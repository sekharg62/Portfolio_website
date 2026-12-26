import { motion } from 'framer-motion';
import { SectionHeader } from '../ui/SectionHeader';
import { SKILLS } from '../../data/portfolioData';
import { getSkillIcon } from '../../data/skillIcons';

export function Skills() {
  return (
    <section id="skills" className="section-wrap bg-surface">
      <div className="container-xl">
        <SectionHeader
          label="02 — Skills"
          title="What I work with"
          subtitle="The tools I use to design, build, publish and track production apps."
        />

        <dl>
          {SKILLS.map((category, i) => (
            <motion.div
              key={category.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: 0.03 * (i % 3) }}
              className="grid md:grid-cols-12 gap-x-8 gap-y-2 py-4 border-t border-rule"
            >
              <dt className="md:col-span-4 flex items-start gap-3">
                <category.icon size={18} strokeWidth={1.5} className="mt-1 shrink-0 text-accent" />
                <span>
                  <span className="font-display text-xl text-ink">{category.title}</span>
                  <span className="block text-[13px] text-muted mt-0.5">{category.description}</span>
                </span>
              </dt>
              <dd className="md:col-span-8 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-ink">
                {category.skills.map((skill) => {
                  const SkillIcon = getSkillIcon(skill);
                  return (
                    <span key={skill} className="inline-flex items-center gap-1.5">
                      <SkillIcon size={14} className="shrink-0 text-muted" aria-hidden />
                      {skill}
                    </span>
                  );
                })}
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}
