import { motion } from 'framer-motion';

interface SectionHeaderProps {
  label?: string;
  title: string;
  subtitle?: string;
  /** kept for backwards compatibility; the editorial layout is always left-aligned */
  align?: 'left' | 'center';
}

export function SectionHeader({ label, title, subtitle }: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="mb-8 md:mb-10 border-t border-ink pt-4 grid md:grid-cols-12 gap-y-4 gap-x-8"
    >
      {label && <p className="eyebrow md:col-span-3 pt-1">{label}</p>}
      <div className="md:col-span-9">
        <h2 className="text-3xl md:text-4xl leading-[1.05] text-ink">{title}</h2>
        {subtitle && <p className="mt-3 max-w-xl text-muted">{subtitle}</p>}
      </div>
    </motion.div>
  );
}
