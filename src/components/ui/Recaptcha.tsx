import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

type Grecaptcha = {
  ready: (cb: () => void) => void;
  render: (el: HTMLElement, opts: Record<string, unknown>) => number;
  reset: (id?: number) => void;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

const SCRIPT_ID = 'recaptcha-script';

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.grecaptcha) return resolve();
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject());
      return;
    }
    const s = document.createElement('script');
    s.id = SCRIPT_ID;
    s.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject();
    document.head.appendChild(s);
  });
}

interface Props {
  siteKey: string;
  onChange: (token: string) => void;
  /** change this number to reset the checkbox (e.g. after a send) */
  resetKey?: number;
}

/** Google reCAPTCHA v2 "I'm not a robot" checkbox. */
export function Recaptcha({ siteKey, onChange, resetKey = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<number | null>(null);
  const { theme } = useTheme();
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        window.grecaptcha?.ready(() => {
          if (cancelled || !box.current) return;
          box.current.innerHTML = '';
          widgetId.current = window.grecaptcha!.render(box.current, {
            sitekey: siteKey,
            theme,
            callback: (token: string) => onChangeRef.current(token),
            'expired-callback': () => onChangeRef.current(''),
            'error-callback': () => onChangeRef.current(''),
          });
        });
      })
      .catch(() => onChangeRef.current(''));
    return () => {
      cancelled = true;
    };
  }, [siteKey, theme]);

  useEffect(() => {
    if (resetKey > 0 && widgetId.current !== null) {
      window.grecaptcha?.reset(widgetId.current);
      onChangeRef.current('');
    }
  }, [resetKey]);

  return <div ref={box} />;
}
