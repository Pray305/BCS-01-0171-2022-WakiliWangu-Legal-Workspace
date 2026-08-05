import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import QRCode from 'qrcode';
import { translations } from './translations';

export async function generateInvoicePDF(invoiceData, lang = 'en') {
  const t = translations[lang].invoice;
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([600, 800]);
  const { width, height } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Logo / Header
  page.drawText('WAKILI WANGU LEGAL SYSTEM', {
    x: 50,
    y: height - 50,
    size: 20,
    font: boldFont,
    color: rgb(0.12, 0.45, 0.37), // Mint-ish
  });

  page.drawText(t.title, {
    x: width - 150,
    y: height - 50,
    size: 25,
    font: boldFont,
    color: rgb(0, 0, 0),
  });

  // Invoice Info
  const yStart = height - 120;
  page.drawText(`${t.date}: ${new Date().toLocaleDateString()}`, { x: 50, y: yStart, size: 10, font });
  page.drawText(`${t.orderId}: #${invoiceData.order_id}`, { x: 50, y: yStart - 15, size: 10, font });

  // Client Info
  page.drawText(t.billTo + ':', { x: 50, y: yStart - 50, size: 12, font: boldFont });
  page.drawText(invoiceData.client_name || 'Valued Client', { x: 50, y: yStart - 65, size: 10, font });

  // Table Header
  const tableTop = yStart - 120;
  page.drawRectangle({
    x: 50,
    y: tableTop - 5,
    width: 500,
    height: 25,
    color: rgb(0.95, 0.95, 0.95),
  });
  page.drawText(t.description, { x: 60, y: tableTop, size: 10, font: boldFont });
  page.drawText(t.amount, { x: 450, y: tableTop, size: 10, font: boldFont });

  // Table Row
  page.drawText(invoiceData.service_name || 'Legal Services', { x: 60, y: tableTop - 30, size: 10, font });
  page.drawText(`${invoiceData.amount.toLocaleString()} ${invoiceData.currency}`, { x: 450, y: tableTop - 30, size: 10, font });

  // Totals
  const totalY = tableTop - 100;
  page.drawLine({
    start: { x: 350, y: totalY + 15 },
    end: { x: 550, y: totalY + 15 },
    thickness: 1,
    color: rgb(0.8, 0.8, 0.8),
  });

  page.drawText(`${t.totalAmount}:`, { x: 350, y: totalY, size: 10, font: boldFont });
  page.drawText(`${invoiceData.amount.toLocaleString()} ${invoiceData.currency}`, { x: 480, y: totalY, size: 10, font: boldFont });

  page.drawText(`${t.totalPaid}:`, { x: 350, y: totalY - 20, size: 10, font });
  page.drawText(`${invoiceData.total_paid.toLocaleString()} ${invoiceData.currency}`, { x: 480, y: totalY - 20, size: 10, font });

  page.drawText(`${t.balanceDue}:`, { x: 350, y: totalY - 40, size: 10, font: boldFont, color: rgb(0.8, 0, 0) });
  page.drawText(`${invoiceData.balance.toLocaleString()} ${invoiceData.currency}`, { x: 480, y: totalY - 40, size: 10, font: boldFont, color: rgb(0.8, 0, 0) });

  // Payment Status & Logo
  if (invoiceData.status === 'PAID') {
    page.drawRectangle({
      x: width - 160,
      y: height - 200,
      width: 120,
      height: 45,
      borderColor: rgb(0, 0.6, 0),
      borderWidth: 2,
    });
    page.drawText('PAID', {
      x: width - 135,
      y: height - 190,
      size: 22,
      font: boldFont,
      color: rgb(0, 0.6, 0),
      rotate: { angle: 5, type: 'degrees' },
    });

    if (invoiceData.provider) {
      page.drawText(`Processed via ${invoiceData.provider}`, {
        x: width - 160,
        y: height - 215,
        size: 8,
        font: font,
        color: rgb(0.4, 0.4, 0.4),
      });
    }
  }

  // Footer
  page.drawText(t.footer, {
    x: 50,
    y: 50,
    size: 10,
    font,
    color: rgb(0.5, 0.5, 0.5),
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export async function generateDraftPDF(draft, caseData) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([600, 800]);
  const { width, height } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const boldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  // Legal Header
  page.drawText('IN THE HIGH COURT OF TANZANIA', {
    x: width / 2 - 100,
    y: height - 50,
    size: 14,
    font: boldFont,
  });

  page.drawText(`MATTER NO: ${caseData.case_no || 'DRAFT-VER'}`, {
    x: width - 200,
    y: height - 80,
    size: 10,
    font: boldFont,
  });

  page.drawText(`TITLE: ${caseData.title}`, {
    x: 50,
    y: height - 110,
    size: 11,
    font: boldFont,
  });

  page.drawLine({
    start: { x: 50, y: height - 120 },
    end: { x: width - 50, y: height - 120 },
    thickness: 1,
    color: rgb(0, 0, 0),
  });

  // Draft Content
  const text = draft.content || "";
  const lines = text.split('\n');
  let yPosition = height - 150;

  for (const line of lines) {
    if (yPosition < 50) {
      // Add new page if out of space
      const newPage = pdfDoc.addPage([600, 800]);
      yPosition = 750;
    }

    page.drawText(line, {
      x: 50,
      y: yPosition,
      size: 10,
      font: font,
      maxWidth: 500,
      lineHeight: 14,
    });
    yPosition -= 15;
  }

  // Footer Signature Line
  page.drawLine({
    start: { x: width - 200, y: 100 },
    end: { x: width - 50, y: 100 },
    thickness: 1,
    color: rgb(0, 0, 0),
  });
  page.drawText('Authorized Signature', {
    x: width - 180,
    y: 85,
    size: 8,
    font: font,
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export async function stampDocumentPDF(pdfInput, stampData) {
  // Use input bytes or fetch from URL if it's a string
  const existingPdfBytes = typeof pdfInput === 'string'
    ? await fetch(pdfInput).then(res => res.arrayBuffer())
    : pdfInput;

  // Load a PDFDocument from the existing PDF bytes
  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  // Get the first page of the document
  const pages = pdfDoc.getPages();
  const firstPage = pages[0];
  const { width, height } = firstPage.getSize();

  // Try to embed stamp and signature
  try {
    const stampImageUrl = stampData.stampUrl || '/stamp/stamp.png';
    const stampImageBytes = await fetch(stampImageUrl).then(res => {
      if (!res.ok) throw new Error(`Stamp asset not found at ${stampImageUrl}`);
      return res.arrayBuffer();
    });
    let stampImage;
    if (stampImageUrl.toLowerCase().includes('png') || stampImageUrl.startsWith('data:image/png')) {
      stampImage = await pdfDoc.embedPng(stampImageBytes);
    } else {
      stampImage = await pdfDoc.embedJpg(stampImageBytes);
    }

    let signatureImage;
    if (stampData.signatureUrl) {
      const sigBytes = await fetch(stampData.signatureUrl).then(res => res.arrayBuffer());
      if (stampData.signatureUrl.toLowerCase().includes('png') || stampData.signatureUrl.startsWith('data:image/png')) {
        signatureImage = await pdfDoc.embedPng(sigBytes);
      } else {
        signatureImage = await pdfDoc.embedJpg(sigBytes);
      }
    }

    const marker = stampData.marker || 'standard';

    if (marker === 'verified') {
      // Centerpiece style: Large stamp with signature overlay
      const stampWidth = 150;
      const stampHeight = 150;
      const centerX = width / 2;
      const centerY = height / 2;

      firstPage.drawImage(stampImage, {
        x: centerX - stampWidth / 2,
        y: centerY - stampHeight / 2,
        width: stampWidth,
        height: stampHeight,
        opacity: 0.85
      });

      if (signatureImage) {
        firstPage.drawImage(signatureImage, {
          x: centerX - 60,
          y: centerY - 30,
          width: 120,
          height: 60,
        });
      }
    } else {
      // Standard: Bottom-right corner
      const stampWidth = 100;
      const stampHeight = 100;
      firstPage.drawImage(stampImage, {
        x: width - stampWidth - 40,
        y: 40,
        width: stampWidth,
        height: stampHeight,
        rotate: { angle: -5, type: 'degrees' },
      });

      if (signatureImage) {
        firstPage.drawImage(signatureImage, {
          x: width - 130,
          y: 60,
          width: 80,
          height: 40,
        });
      }
    }

  } catch (err) {
    console.error("Failed to embed stamp/signature images", err);
  }

  // 3. Add Serial & Date overlay
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const textColor = rgb(0.1, 0.1, 0.4);

  firstPage.drawText(`VERIFIED SEAL: ${stampData.serial}`, {
    x: 50,
    y: 30,
    size: 7,
    font: font,
    color: textColor,
  });

  firstPage.drawText(`DIGITAL AUTH: ${new Date().toISOString()}`, {
    x: 50,
    y: 20,
    size: 7,
    font: font,
    color: textColor,
  });

  // 4. Add QR Code for Verification
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://wakiliwangu.legal';
    const verificationUrl = `${origin}/verify/${stampData.serial}`;
    const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
      margin: 1,
      width: 100,
      color: {
        dark: '#000080', // Navy blue
        light: '#FFFFFF'
      }
    });
    const qrImageBytes = await fetch(qrCodeDataUrl).then(res => res.arrayBuffer());
    const qrImage = await pdfDoc.embedPng(qrImageBytes);

    const qrSize = 50;
    firstPage.drawImage(qrImage, {
      x: width - qrSize - 50,
      y: 50, // Bottom right
      width: qrSize,
      height: qrSize,
    });

    firstPage.drawText('SCAN TO VERIFY', {
      x: width - qrSize - 50,
      y: 40,
      size: 6,
      font: font,
      color: textColor,
    });
  } catch (qrErr) {
    console.error("Failed to generate QR code", qrErr);
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export async function generateArchiveSummaryPDF(cases, lang = 'en') {
  const t = translations[lang] || translations.en;
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([600, 800]);
  let { width, height } = page.getSize();
  let currentY = height - 50;

  const drawHeader = (currentPage) => {
    currentPage.drawText('WAKILI WANGU LEGAL: ARCHIVE SUMMARY', {
      x: 50,
      y: height - 50,
      size: 16,
      font: boldFont,
      color: rgb(0.12, 0.45, 0.37),
    });

    currentPage.drawText(`Generated on: ${new Date().toLocaleDateString()}`, {
      x: 50,
      y: height - 70,
      size: 10,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });

    // Table Header
    const tableTop = height - 120;
    currentPage.drawRectangle({
      x: 40,
      y: tableTop - 5,
      width: 520,
      height: 25,
      color: rgb(0.95, 0.95, 0.95),
    });

    currentPage.drawText(t.cases.caseId || 'ID', { x: 50, y: tableTop, size: 10, font: boldFont });
    currentPage.drawText(t.cases.caseTitle || 'Title', { x: 120, y: tableTop, size: 10, font: boldFont });
    currentPage.drawText(t.cases.client || 'Client', { x: 300, y: tableTop, size: 10, font: boldFont });
    currentPage.drawText(t.common.date || 'Closed Date', { x: 450, y: tableTop, size: 10, font: boldFont });

    // Ensure we start drawing rows below the table header
    return tableTop - 25;
  };

  currentY = drawHeader(page);

  // List cases
  cases.forEach((c, index) => {
    // Check if we need a new page (margin 60)
    if (currentY < 60) {
      page = pdfDoc.addPage([600, 800]);
      currentY = drawHeader(page);
    }

    const rowY = currentY;
    page.drawText(String(c.id).substring(0, 8), { x: 50, y: rowY, size: 9, font });
    page.drawText(c.title?.substring(0, 35) || 'Untitled', { x: 120, y: rowY, size: 9, font });
    page.drawText(c.client_name?.substring(0, 25) || 'N/A', { x: 300, y: rowY, size: 9, font });
    page.drawText(c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : 'N/A', { x: 450, y: rowY, size: 9, font });

    // Divider
    page.drawLine({
      start: { x: 40, y: rowY - 5 },
      end: { x: 560, y: rowY - 5 },
      thickness: 0.5,
      color: rgb(0.9, 0.9, 0.9),
    });

    currentY -= 20;
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export async function generateCaseClosurePDF(caseData, caseDocs, orders, user) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([600, 800]);
  const { width, height } = page.getSize();

  // Header
  page.drawText('CASE CLOSURE REPORT', {
    x: 50,
    y: height - 50,
    size: 20,
    font: boldFont,
    color: rgb(0.12, 0.45, 0.37),
  });

  page.drawText(`Matter: ${caseData.case_no || 'N/A'}`, { x: 50, y: height - 80, size: 12, font: boldFont });
  page.drawText(`Title: ${caseData.title}`, { x: 50, y: height - 95, size: 10, font });
  page.drawText(`Date: ${new Date().toLocaleDateString()}`, { x: width - 150, y: height - 50, size: 10, font });

  // Summary
  page.drawText('EXECUTIVE SUMMARY', { x: 50, y: height - 130, size: 10, font: boldFont });
  const summary = `This matter is resolved. Final status: ${caseData.status}.`;
  page.drawText(summary, { x: 50, y: height - 145, size: 9, font, maxWidth: 500 });

  // Financials
  page.drawText('FINANCIAL CLEARANCE', { x: 50, y: height - 180, size: 10, font: boldFont });
  const totalAmount = orders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const balance = orders.filter(o => o.status !== 'PAID').reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  page.drawText(`Total Fees: TZS ${totalAmount.toLocaleString()}`, { x: 50, y: height - 195, size: 9, font });
  page.drawText(`Balance: TZS ${balance.toLocaleString()}`, { x: 50, y: height - 210, size: 9, font, color: balance > 0 ? rgb(0.8, 0, 0) : rgb(0, 0.5, 0) });

  // Checklist
  page.drawText('ARCHIVE CHECKLIST', { x: 50, y: height - 240, size: 10, font: boldFont });
  const checklist = [
    { label: 'Judgment Filed', checked: caseDocs.some(d => d.category === 'JUDGMENT' || d.original_filename.toLowerCase().includes('judgment')) },
    { label: 'Ledger Balanced', checked: balance === 0 },
    { label: 'Evidence Disposed', checked: caseData.evidence_disposed },
    { label: 'Client Handoff', checked: caseData.client_handoff }
  ];
  checklist.forEach((item, i) => {
    page.drawText(`[${item.checked ? 'X' : ' '}] ${item.label}`, { x: 60, y: height - 255 - (i * 15), size: 9, font });
  });

  // Footer
  page.drawText('Certified by Wakili Wangu Legal System', { x: 50, y: 50, size: 8, font, color: rgb(0.5, 0.5, 0.5) });

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}


