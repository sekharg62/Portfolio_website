import { EMAILJS_CONFIG } from '../config/emailjs';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  /** Token from the reCAPTCHA checkbox (empty when reCAPTCHA is not configured). */
  captchaToken?: string;
}

/** Sends the contact form through EmailJS. Throws an Error with a readable message on failure. */
export async function sendContactEmail({ name, email, message, captchaToken }: ContactPayload): Promise<void> {
  const res = await fetch(EMAILJS_CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_CONFIG.serviceId,
      template_id: EMAILJS_CONFIG.templateId,
      user_id: EMAILJS_CONFIG.publicKey,
      // These names must match the {{variables}} in your EmailJS template.
      template_params: {
        from_name: name,
        reply_to: email,
        message,
        ...(captchaToken ? { 'g-recaptcha-response': captchaToken } : {}),
      },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(detail || `Email service responded with ${res.status}`);
  }
}
