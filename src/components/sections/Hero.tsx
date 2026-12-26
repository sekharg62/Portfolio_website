import { motion } from 'framer-motion';
import { Download, Mail } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { generateResume } from '../../utils/generateResume';
import { HERO_DATA } from '../../data/portfolioData';

export function Hero() {
  return (
    <section id="home" className="pt-24 md:pt-28 pb-10 md:pb-14">
      <div className="container-xl">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-end">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="lg:col-span-8"
          >
            <p className="eyebrow mb-5">Sr. Software Engineer — Bangalore, India</p>

            <h1 className="text-[clamp(2.4rem,5vw,3.75rem)] leading-[1] text-ink">
              Plan. Build.
              <br />
              <span className="text-accent italic">Grow.</span>
            </h1>
            <p className="mt-4 text-xl md:text-2xl font-display text-ink">
              Websites, online stores and mobile apps for your business.
            </p>

            <p className="mt-5 max-w-lg text-base text-muted leading-relaxed">
              Hi, I'm <span className="text-ink">{HERO_DATA.name}</span>. I build things that are fast and easy to use. My football app PlayerNation has{' '}
              <span className="text-ink">20K+ active users</span> on Google Play and the App Store.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
              <button type="button" onClick={generateResume} className="btn btn-primary">
                <Download size={15} />
                Download résumé
              </button>
              <a href="#contact" className="link-line text-ink inline-flex items-center gap-1.5">
                <Mail size={15} />
                Get in touch
              </a>
              <a href="#client-work" className="link-line text-ink">
                See my work
              </a>
            </div>

            <div className="mt-8 flex items-center gap-4 text-ink">
              <span className="eyebrow">Find me</span>
              <a href={HERO_DATA.socials.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="hover:text-accent transition-colors"><FaGithub size={18} /></a>
              <a href={HERO_DATA.socials.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-accent transition-colors"><FaLinkedin size={18} /></a>
              <a href={`mailto:${HERO_DATA.socials.email}`} aria-label="Email" className="hover:text-accent transition-colors"><Mail size={18} /></a>
            </div>
          </motion.div>

          <motion.figure
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
            className="lg:col-span-4 max-w-[220px] lg:max-w-[240px] lg:ml-auto"
          >
            <img
              src="https://github.com/sekharg62.png"
              alt="Sekhar Ghosh"
              className="w-full aspect-square object-cover border border-rule grayscale-[20%]"
            />
            <figcaption className="eyebrow mt-3 flex justify-between">
              <span>{HERO_DATA.name}</span>
              <span>Sr. Software Engineer</span>
            </figcaption>
          </motion.figure>
        </div>
      </div>
    </section>
  );
}
