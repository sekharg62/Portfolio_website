import { useEffect, useRef, useState } from 'react';
import { HERO_DATA } from '../../data/portfolioData';
import { generateResume } from '../../utils/generateResume';
import { Hero } from '../sections/Hero';
import type { GlassHeroContent } from './glassEngine';
import './glassHero.css';

const CONTENT: GlassHeroContent = {
  brand: HERO_DATA.name,
  navLinks: [
    { label: 'Work', href: '#client-work' },
    { label: 'Experience', href: '#experience' },
    { label: 'Skills', href: '#skills' },
    { label: 'Creative', href: '#creative' },
    { label: 'Contact', href: '#contact' },
  ],
  navAction: { label: 'Résumé', onClick: generateResume },
  eyebrow: 'SR. SOFTWARE ENGINEER',
  headline: ['Plan. Build.', 'Grow.'],
  sub: ['Websites, online stores and mobile apps', 'for your business.'],
  cta: { label: 'Get in touch', href: '#contact' },
  link: 'See what I do →',
  footerLeft: `© ${HERO_DATA.name}`,
  footerRight: '20K+ app users',
  defsTitle: 'What I build, in five parts.',
  defs: [
    { term: 'Websites', text: 'Fast, clean sites that load quickly and work on every screen. I build them with React and Next.js.' },
    { term: 'Online stores', text: 'Product pages, cart, orders and an admin dashboard. TechFlix BD, Shreeni Collection and DigitalAccess DA are three I built.' },
    { term: 'Mobile apps', text: 'Built from scratch in React Native and published on Google Play and the App Store. PlayerNation has 20K+ active users.' },
    { term: 'Cloud and hosting', text: 'Servers, storage and domains on AWS and Vercel, so your site stays online.' },
    { term: 'Getting found', text: 'SEO, app store optimization and analytics, so the right people can find you.' },
  ],
  backLabel: '← Back',
};

/** WebGL works and the visitor hasn't asked for less motion. */
function canShowGlass() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function GlassHero() {
  const [glass, setGlass] = useState(canShowGlass);
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  // three.js is a separate download, loaded only when the glass is shown
  useEffect(() => {
    const host = hostRef.current;
    if (!glass || !host) return;
    let cancelled = false;
    let engine: { dispose: () => void } | undefined;
    import('./glassEngine')
      .then(({ createGlassHero }) => {
        if (!cancelled) engine = createGlassHero(host, CONTENT);
      })
      .catch(() => setGlass(false));
    return () => {
      cancelled = true;
      engine?.dispose();
    };
  }, [glass]);

  // the hero has its own nav, so hide the site header until the visitor scrolls past it
  useEffect(() => {
    const root = document.documentElement;
    if (!glass) return;
    const onScroll = () => {
      const height = sectionRef.current?.offsetHeight ?? 0;
      root.classList.toggle('gh-nav-on', window.scrollY < height * 0.7);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      root.classList.remove('gh-nav-on');
    };
  }, [glass]);

  if (!glass) return <Hero />;

  return (
    <section id="home" ref={sectionRef} className="relative h-[100svh] min-h-[600px] bg-[#050507]">
      <div ref={hostRef} className="gh-host" />
    </section>
  );
}
