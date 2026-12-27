import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';

const NAV_LINKS = [
  { name: 'Work',       href: '#client-work' },
  { name: 'Experience', href: '#experience' },
  { name: 'Skills',     href: '#skills' },
  { name: 'Creative',   href: '#creative' },
  { name: 'Contact',    href: '#contact' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`site-nav fixed top-0 inset-x-0 z-50 bg-paper/95 backdrop-blur-sm transition-[border-color] duration-200 border-b ${
        scrolled || menuOpen ? 'border-rule' : 'border-transparent'
      }`}
    >
      <nav className="container-xl h-14 flex items-center justify-between">
        <a href="#home" className="font-semibold text-[15px] text-ink leading-none">
          Sekhar Ghosh
        </a>

        <div className="hidden md:flex items-center gap-9">
          {NAV_LINKS.map((l) => (
            <a key={l.name} href={l.href} className="text-[13px] text-ink hover:text-accent transition-colors">
              {l.name}
            </a>
          ))}
          <ThemeToggle />
        </div>

        <div className="flex md:hidden items-center gap-5">
          <ThemeToggle />
          <button
            className="text-[13px] text-ink"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-rule bg-paper">
          <div className="container-xl py-4 flex flex-col">
            {NAV_LINKS.map((l) => (
              <a
                key={l.name}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-lg text-ink border-b border-rule last:border-0"
              >
                {l.name}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
