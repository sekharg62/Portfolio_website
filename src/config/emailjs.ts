/**
 * EmailJS settings for the contact form.
 * These three values are public by design (EmailJS expects them in browser code).
 * Tip: in the EmailJS dashboard (Security), restrict the public key to your site's domain.
 */
export const EMAILJS_CONFIG = {
  serviceId: 'service_di24l5y',
  templateId: 'template_gjntv3t',
  publicKey: 'xb-_tDkQl8ccBPoxM',
  /**
   * Google reCAPTCHA v2 ("I'm not a robot") SITE key. This one is public.
   * Paste it here. The matching SECRET key goes in EmailJS → Security (never in this code).
   * While this is empty the checkbox is hidden and the form is NOT protected.
   */
  recaptchaSiteKey: '',
  endpoint: 'https://api.emailjs.com/api/v1.0/email/send',
} as const;
