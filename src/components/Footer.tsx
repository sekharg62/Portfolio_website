import { Mail, ArrowUp } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { HERO_DATA } from '../data/portfolioData';

const FOOTER_LINKS = [
  { name: 'Work', href: '#client-work' },
  { name: 'Experience', href: '#experience' },
  { name: 'Skills', href: '#skills' },
  { name: 'Creative', href: '#creative' },
  { name: 'Contact', href: '#contact' },
];

export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className="container-xl py-10 md:py-12">
        <div className="grid md:grid-cols-12 gap-10">
          <div className="md:col-span-8">
            <p className="font-medium tracking-[-0.045em] text-3xl md:text-5xl leading-[1.02] text-ink">
              Let's build something <span className="text-accent">together.</span>
            </p>
            <a href={`mailto:${HERO_DATA.socials.email}`} className="link-line text-base text-ink mt-5 inline-flex items-center gap-2 break-all">
              <Mail size={16} />
              {HERO_DATA.socials.email}
            </a>
            <div className="mt-5 flex items-center gap-4 text-ink">
              <a href={HERO_DATA.socials.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="hover:text-accent transition-colors"><FaGithub size={18} /></a>
              <a href={HERO_DATA.socials.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-accent transition-colors"><FaLinkedin size={18} /></a>
            </div>
          </div>

          <div className="md:col-span-4 flex md:justify-end">
            <div className="flex items-center gap-4">
              <img
                src="https://github.com/sekharg62.png"
                alt="Sekhar Ghosh"
                className="w-14 h-14 object-cover rounded-lg border border-rule"
              />
              <div>
                <p className="text-ink">{HERO_DATA.name}</p>
                <p className="text-sm text-muted">Sr. Software Engineer</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((l) => (
              <li key={l.name}>
                <a href={l.href} className="eyebrow hover:text-accent transition-colors">{l.name}</a>
              </li>
            ))}
            <li><a href={HERO_DATA.socials.github} target="_blank" rel="noreferrer" className="eyebrow hover:text-accent transition-colors">GitHub</a></li>
            <li><a href={HERO_DATA.socials.linkedin} target="_blank" rel="noreferrer" className="eyebrow hover:text-accent transition-colors">LinkedIn</a></li>
          </ul>
          <div className="flex items-center gap-5">
            <p className="eyebrow">&copy; {new Date().getFullYear()} {HERO_DATA.name}</p>
            <a href="#home" className="eyebrow inline-flex items-center gap-1 hover:text-accent transition-colors">
              Top <ArrowUp size={12} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
