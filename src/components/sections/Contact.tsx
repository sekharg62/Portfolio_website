import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Send, ArrowUpRight } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { SectionHeader } from '../ui/SectionHeader';
import { HERO_DATA } from '../../data/portfolioData';
import { sendContactEmail } from '../../utils/sendContactEmail';
import { EMAILJS_CONFIG } from '../../config/emailjs';
import { Recaptcha } from '../ui/Recaptcha';

const CAPTCHA_ENABLED = EMAILJS_CONFIG.recaptchaSiteKey.length > 0;
const MIN_FILL_MS = 3000; // ignore forms submitted faster than a person could type
const COOLDOWN_MS = 60_000; // one message per minute per browser
const LAST_SENT_KEY = 'contact-last-sent';

const LINKS = [
  { label: 'Email', value: HERO_DATA.socials.email, href: `mailto:${HERO_DATA.socials.email}`, Icon: Mail },
  { label: 'GitHub', value: 'github.com/sekharg62', href: HERO_DATA.socials.github, Icon: FaGithub },
  { label: 'LinkedIn', value: 'sekhar-ghosh-cse26', href: HERO_DATA.socials.linkedin, Icon: FaLinkedin },
];

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [botField, setBotField] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const [openedAt] = useState(() => Date.now());

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (botField) return; // honeypot: real visitors never fill this in
    setError('');

    if (Date.now() - openedAt < MIN_FILL_MS) return;
    const last = Number(localStorage.getItem(LAST_SENT_KEY) || 0);
    if (Date.now() - last < COOLDOWN_MS) {
      setError('You just sent a message. Please wait a minute before sending another.');
      return;
    }
    if (CAPTCHA_ENABLED && !captchaToken) {
      setError('Please tick "I\'m not a robot" first.');
      return;
    }

    setLoading(true);
    try {
      await sendContactEmail({ ...form, captchaToken });
      localStorage.setItem(LAST_SENT_KEY, String(Date.now()));
      setSent(true);
      setForm({ name: '', email: '', message: '' });
    } catch {
      setError(`Sorry, your message could not be sent. Please email me directly at ${HERO_DATA.socials.email}.`);
    } finally {
      setCaptchaToken('');
      setCaptchaReset((n) => n + 1);
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="section-wrap">
      <div className="container-xl">
        <SectionHeader
          label="05 — Contact"
          title="Let's work together"
          subtitle="Have a project in mind? Tell me what you need. I usually reply within 2 hours."
        />

        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-4"
          >
            <ul className="border-t border-rule">
              {LINKS.map(({ label, value, href, Icon }) => (
                <li key={label} className="border-b border-rule">
                  <a
                    href={href}
                    target={href.startsWith('mailto') ? undefined : '_blank'}
                    rel="noreferrer"
                    className="group flex items-baseline justify-between gap-4 py-3"
                  >
                    <span className="eyebrow inline-flex items-center gap-2">
                      <Icon size={14} />
                      {label}
                    </span>
                    <span className="text-ink group-hover:text-accent transition-colors truncate inline-flex items-center gap-1">
                      {value}
                      <ArrowUpRight size={14} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass p-5 md:p-7 lg:col-span-7 lg:col-start-6"
          >
            {sent ? (
              <div className="py-6">
                <h3 className="text-2xl text-ink">Message sent.</h3>
                <p className="mt-3 text-muted">Thanks for reaching out. I'll get back to you soon.</p>
                <button onClick={() => setSent(false)} className="link-line mt-6 text-ink">
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Honeypot field: hidden from people, bots tend to fill it in */}
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={botField}
                  onChange={(e) => setBotField(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="eyebrow">Name</label>
                    <input id="name" name="name" type="text" value={form.name} onChange={handleChange} required placeholder="Your name" className="input-field" />
                  </div>
                  <div>
                    <label htmlFor="email" className="eyebrow">Email</label>
                    <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required placeholder="you@company.com" className="input-field" />
                  </div>
                </div>

                <div>
                  <label htmlFor="message" className="eyebrow">Project</label>
                  <textarea id="message" name="message" value={form.message} onChange={handleChange} required rows={4} placeholder="Tell me about your project" className="input-field resize-none" />
                </div>

                {CAPTCHA_ENABLED && (
                  <Recaptcha
                    siteKey={EMAILJS_CONFIG.recaptchaSiteKey}
                    onChange={setCaptchaToken}
                    resetKey={captchaReset}
                  />
                )}

                {error && (
                  <p role="alert" className="text-sm text-accent">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? 'Sending…' : (<>Send message <Send size={14} /></>)}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
