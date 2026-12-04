import { jsPDF } from 'jspdf';
import type { ResumeData } from '../types/career';

/**
 * Generates and downloads a clean, ATS-friendly single- or multi-page PDF resume
 * strictly from the user's real CareerOS resume fields.
 */
export function exportResumeToPdf(resume: ResumeData): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 46;
  const maxWidth = pageWidth - marginX * 2;
  let y = 52;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(34);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 64, 175);
    doc.text(title.toUpperCase(), marginX, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 14;
    doc.setTextColor(15, 23, 42);
  };

  const addWrappedText = (
    text: string,
    opts?: { fontSize?: number; bold?: boolean; color?: [number, number, number]; indent?: number; lineHeight?: number }
  ) => {
    const clean = text.trim();
    if (!clean) return;
    const fontSize = opts?.fontSize ?? 10;
    const lineHeight = opts?.lineHeight ?? fontSize * 1.38;
    const indent = opts?.indent ?? 0;
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    if (opts?.color) {
      doc.setTextColor(opts.color[0], opts.color[1], opts.color[2]);
    } else {
      doc.setTextColor(30, 41, 59);
    }
    const lines = doc.splitTextToSize(clean, maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, marginX + indent, y);
      y += lineHeight;
    }
  };

  // Header
  const displayName = resume.fullName.trim() || 'CareerOS Candidate';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(displayName, marginX, y);
  y += 20;

  if (resume.headline.trim()) {
    addWrappedText(resume.headline, { fontSize: 11, bold: true, color: [51, 65, 85] });
  }

  const contactParts = [resume.email, resume.location, resume.links]
    .map((s) => s.trim())
    .filter(Boolean);
  if (contactParts.length > 0) {
    addWrappedText(contactParts.join('  |  '), { fontSize: 9.2, color: [71, 85, 105] });
  }

  // Summary
  if (resume.summary.trim()) {
    addSectionHeading('Professional Summary');
    addWrappedText(resume.summary, { fontSize: 10 });
  }

  // Skills
  if (resume.skills.length > 0) {
    addSectionHeading('Skills');
    addWrappedText(resume.skills.join('  •  '), { fontSize: 9.8 });
  }

  // Education
  if (resume.education.length > 0) {
    addSectionHeading('Education');
    for (const edu of resume.education) {
      const header = [edu.degree, edu.institution].filter(Boolean).join(' — ');
      if (header) {
        addWrappedText(`${header}${edu.year ? ` (${edu.year})` : ''}`, { fontSize: 10.2, bold: true });
      }
      if (edu.details.trim()) {
        addWrappedText(edu.details, { fontSize: 9.5, color: [71, 85, 105] });
      }
      y += 4;
    }
  }

  // Experience
  if (resume.experience.length > 0) {
    addSectionHeading('Experience');
    for (const exp of resume.experience) {
      const header = [exp.role, exp.organization].filter(Boolean).join(' — ');
      if (header) {
        addWrappedText(`${header}${exp.duration ? ` (${exp.duration})` : ''}`, {
          fontSize: 10.2,
          bold: true,
        });
      }
      for (const bullet of exp.bullets.filter((b) => b.trim())) {
        addWrappedText(`• ${bullet.trim()}`, { fontSize: 9.6, indent: 10 });
      }
      y += 4;
    }
  }

  // Projects
  if (resume.projects.length > 0) {
    addSectionHeading('Projects');
    for (const proj of resume.projects) {
      const header = proj.tools.trim() ? `${proj.name}  (${proj.tools.trim()})` : proj.name;
      if (header.trim()) {
        addWrappedText(header, { fontSize: 10.2, bold: true });
      }
      if (proj.description.trim()) {
        addWrappedText(proj.description, { fontSize: 9.6, indent: 10 });
      }
      y += 4;
    }
  }

  // Achievements
  if (resume.achievements.filter((a) => a.trim()).length > 0) {
    addSectionHeading('Achievements');
    for (const ach of resume.achievements.filter((a) => a.trim())) {
      addWrappedText(`• ${ach.trim()}`, { fontSize: 9.6, indent: 8 });
    }
  }

  const safeSlug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'careeros';
  const filename = `${safeSlug}_resume.pdf`;
  doc.save(filename);
  return filename;
}
