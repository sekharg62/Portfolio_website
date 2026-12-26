import { jsPDF } from 'jspdf';
import {
  HERO_DATA,
  EXPERIENCE,
  SKILLS,
  CLIENT_PROJECTS,
  EDUCATION,
  RESUME_CONTACT,
} from '../data/portfolioData';

const MARGIN = 40;
const BODY = 10;
const LINE = 13.5;

export function generateResume() {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const width = pageW - MARGIN * 2;
  let y = MARGIN;

  const ensure = (h: number) => {
    if (y + h > pageH - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const text = (
    t: string,
    opts: { size?: number; bold?: boolean; italic?: boolean; x?: number; w?: number; gap?: number } = {},
  ) => {
    const { size = BODY, bold = false, italic = false, x = MARGIN, w = width, gap = LINE } = opts;
    doc.setFont('helvetica', bold ? (italic ? 'bolditalic' : 'bold') : italic ? 'italic' : 'normal');
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(t, w) as string[];
    for (const l of lines) {
      ensure(gap);
      doc.text(l, x, y + size);
      y += gap;
    }
  };

  const section = (title: string) => {
    ensure(34);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(title.toUpperCase(), MARGIN, y + 12);
    y += 17;
    doc.setDrawColor(60);
    doc.setLineWidth(0.7);
    doc.line(MARGIN, y, pageW - MARGIN, y);
    y += 7;
  };

  const rightText = (t: string, size = BODY, italic = false) => {
    doc.setFont('helvetica', italic ? 'italic' : 'normal');
    doc.setFontSize(size);
    doc.text(t, pageW - MARGIN, y + size, { align: 'right' });
  };

  const bullets = (items: string[]) => {
    for (const item of items) {
      const lines = doc.splitTextToSize(item, width - 14) as string[];
      ensure(LINE * Math.min(lines.length, 2));
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(BODY);
      doc.text('•', MARGIN + 2, y + BODY);
      for (const l of lines) {
        ensure(LINE);
        doc.text(l, MARGIN + 14, y + BODY);
        y += LINE;
      }
      y += 1.5;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(HERO_DATA.name, pageW / 2, y + 20, { align: 'center' });
  y += 30;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(HERO_DATA.title, pageW / 2, y + 11, { align: 'center' });
  y += 20;

  const contact = [
    { label: HERO_DATA.socials.email, url: `mailto:${HERO_DATA.socials.email}` },
    { label: RESUME_CONTACT.phone, url: `tel:${RESUME_CONTACT.phone.replace(/\s/g, '')}` },
    { label: 'LinkedIn', url: HERO_DATA.socials.linkedin },
    { label: 'GitHub', url: HERO_DATA.socials.github },
    { label: 'Portfolio', url: RESUME_CONTACT.portfolio },
  ];
  doc.setFontSize(9.5);
  const sep = '  |  ';
  const sepW = doc.getTextWidth(sep);
  const total = contact.reduce((a, c) => a + doc.getTextWidth(c.label), 0) + sepW * (contact.length - 1);
  let x = (pageW - total) / 2;
  contact.forEach((c, i) => {
    doc.setTextColor(0, 51, 153);
    doc.textWithLink(c.label, x, y + 9.5, { url: c.url });
    x += doc.getTextWidth(c.label);
    doc.setTextColor(0);
    if (i < contact.length - 1) {
      doc.text(sep, x, y + 9.5);
      x += sepW;
    }
  });
  doc.setTextColor(0);
  y += 14;

  // Experience
  section('Work Experience');
  EXPERIENCE.forEach((e) => {
    ensure(50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(e.company, MARGIN, y + 10.5);
    rightText(e.duration);
    y += LINE + 1;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(BODY);
    doc.text(e.position, MARGIN, y + BODY);
    rightText(e.location, BODY, true);
    y += LINE + 2;
    bullets(e.responsibilities);
    y += 4;
  });

  // Skills
  section('Skills');
  SKILLS.forEach((s) => {
    const label = `${s.title}: `;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(BODY);
    const lw = doc.getTextWidth(label) + 3;
    const lines = doc.splitTextToSize(s.skills.join(', '), width - lw) as string[];
    ensure(LINE * lines.length);
    doc.text(label, MARGIN, y + BODY);
    doc.setFont('helvetica', 'normal');
    lines.forEach((l) => {
      doc.text(l, MARGIN + lw, y + BODY);
      y += LINE;
    });
  });

  // Projects
  section('Projects');
  CLIENT_PROJECTS.forEach((p) => {
    ensure(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(`${p.client} – ${p.title}`, MARGIN, y + 10.5);
    doc.setTextColor(0, 51, 153);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(BODY);
    doc.textWithLink('Link', pageW - MARGIN - doc.getTextWidth('Link'), y + BODY, { url: p.link });
    doc.setTextColor(0);
    y += LINE + 2;
    text(p.description);
    if (p.techStack.length) text(`Technologies: ${p.techStack.join(', ')}`, { italic: true });
    y += 5;
  });

  // Education
  section('Education');
  EDUCATION.forEach((ed) => {
    ensure(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(BODY);
    doc.text(ed.school, MARGIN, y + BODY);
    rightText(ed.duration);
    y += LINE;
    doc.setFont('helvetica', 'normal');
    doc.text(ed.degree, MARGIN, y + BODY);
    rightText(ed.score);
    y += LINE;
  });

  doc.save('Sekhar_Ghosh_Resume.pdf');
}
