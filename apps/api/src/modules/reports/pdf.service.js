import PDFDocument from 'pdfkit';
import { formatINR } from '@salary-mitra/shared';

export function buildMonthlyReportPdf({ user, summary, categories }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(22)
      .fillColor('#059669')
      .text('Salary Mitra', { continued: true })
      .fillColor('#1e293b')
      .text(`  |  Monthly Financial Statement`);

    doc
      .fontSize(11)
      .fillColor('#64748b')
      .text(`Prepared for: ${user.name} (${user.email})`)
      .text(`Statement Period: ${summary.month}`)
      .moveDown(1.5);

    // KPI Summary Box
    doc
      .fontSize(14)
      .fillColor('#0f172a')
      .text('1. Monthly Cash-Flow Overview')
      .moveDown(0.5);

    const rows = [
      ['Total Income', formatINR(summary.income)],
      ['Total EMIs', formatINR(summary.emiTotal)],
      ['Total Expenses', formatINR(summary.expenseTotal)],
      ['Net Savings', formatINR(summary.savings)],
      ['Savings Rate', `${summary.savingsRate}%`],
      ['EMI-to-Income Burden', `${summary.emiRatio}%${summary.emiWarning ? ' (Above 40% limit)' : ''}`],
    ];

    doc.fontSize(11);
    for (const [label, val] of rows) {
      doc
        .fillColor('#334155')
        .text(label, 50, doc.y, { continued: true, width: 250 })
        .fillColor('#0f172a')
        .text(val, { align: 'right' });
      doc.moveDown(0.35);
    }

    doc.moveDown(1.2);

    // Category Breakdown Table
    doc
      .fontSize(14)
      .fillColor('#0f172a')
      .text('2. Spending Breakdown by Topic')
      .moveDown(0.5);

    if (!categories.items.length) {
      doc.fontSize(11).fillColor('#64748b').text('No expenses recorded during this period.');
    } else {
      doc.fontSize(11);
      for (const item of categories.items) {
        const line = `${item.name} (${item.count} txns • ${item.sharePercent}%)`;
        doc
          .fillColor('#334155')
          .text(line, 50, doc.y, { continued: true, width: 320 })
          .fillColor('#0f172a')
          .text(formatINR(item.spent), { align: 'right' });
        doc.moveDown(0.35);
      }
    }

    // Footer
    doc
      .moveDown(2)
      .fontSize(9)
      .fillColor('#94a3b8')
      .text('Generated automatically by Salary Mitra. All figures are recorded in whole paise.', {
        align: 'center',
      });

    doc.end();
  });
}