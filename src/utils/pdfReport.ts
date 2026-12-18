/**
 * Generates a valid single-page PDF 1.4 file in pure TypeScript and returns
 * a Blob or triggers a client-side download without popups.
 */
function escapePdfText(text: string): string {
  const normalized = text.replace(/₹/g, 'INR ');
  return normalized
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export interface PdfReportData {
  title: string;
  subtitle: string;
  lines: Array<{ label: string; value: string }>;
  formula: string;
  notes: string[];
  filename: string;
}

export function createPdfBlob(data: PdfReportData): Blob {
  const ops: string[] = [];

  // Header bar background
  ops.push('0.016 0.086 0.153 rg'); // #041627
  ops.push('0 720 612 72 re f');

  // Header title
  ops.push('BT /F2 20 Tf 1 1 1 rg 48 754 Td (' + escapePdfText('FinCalc — ' + data.title) + ') Tj ET');
  ops.push('BT /F1 10 Tf 0.72 0.78 0.87 rg 48 736 Td (' + escapePdfText(data.subtitle) + ') Tj ET');

  // Generated date
  const generatedStr = 'Generated: ' + new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  ops.push('BT /F1 9 Tf 0.35 0.38 0.42 rg 48 690 Td (' + escapePdfText(generatedStr) + ') Tj ET');

  // Divider line
  ops.push('0.88 0.89 0.90 RG 1 w 48 680 m 564 680 l S');

  // Key figures section
  let y = 650;
  ops.push('BT /F2 13 Tf 0.016 0.086 0.153 rg 48 ' + y + ' Td (Calculation Summary) Tj ET');
  y -= 26;

  data.lines.forEach((item, idx) => {
    if (idx % 2 === 0) {
      ops.push('0.96 0.97 0.98 rg 48 ' + (y - 6) + ' 516 22 re f');
    }
    ops.push('BT /F1 11 Tf 0.27 0.28 0.30 rg 58 ' + y + ' Td (' + escapePdfText(item.label) + ') Tj ET');
    ops.push('BT /F2 11 Tf 0.016 0.086 0.153 rg 320 ' + y + ' Td (' + escapePdfText(item.value) + ') Tj ET');
    y -= 24;
  });

  // Formula box
  y -= 16;
  ops.push('BT /F2 13 Tf 0.016 0.086 0.153 rg 48 ' + y + ' Td (Formula & Breakdown) Tj ET');
  y -= 24;
  ops.push('0.95 0.96 0.97 rg 48 ' + (y - 8) + ' 516 28 re f');
  ops.push('BT /F2 11 Tf 0.00 0.43 0.22 rg 58 ' + y + ' Td (' + escapePdfText(data.formula) + ') Tj ET');

  y -= 34;
  data.notes.forEach((note) => {
    ops.push('BT /F1 10 Tf 0.27 0.28 0.30 rg 48 ' + y + ' Td (' + escapePdfText(note) + ') Tj ET');
    y -= 18;
  });

  // Footer
  ops.push('0.88 0.89 0.90 RG 1 w 48 56 m 564 56 l S');
  ops.push('BT /F1 9 Tf 0.45 0.47 0.50 rg 48 40 Td (FinCalc Financial Calculation Suite) Tj ET');

  const streamContent = ops.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadPdfReport(data: PdfReportData): void {
  const blob = createPdfBlob(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = data.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
