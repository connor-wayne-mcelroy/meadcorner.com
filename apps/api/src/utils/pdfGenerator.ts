import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface TagForPDF {
  id: number;
  token: string;
  assignedBatchId: number | null;
  createdAt: Date;
  batchName: string | null;
}

export interface PDFOptions {
  frontendUrl?: string;
  title?: string;
  /** Fine-tune printer drift (inches). Positive moves right/down. */
  offsetXIn?: number;
  offsetYIn?: number;
  /** QR size (inches). Default ~1.2" to leave room for text in a 1.5" label. */
  qrSizeIn?: number;
  /** Draw faint label outlines for alignment tests. */
  debugOutlines?: boolean;
}

const IN = 72; // points per inch

// Avery Presta 94106 (US Letter)
const AVERY_94106 = {
  page: { w: 8.5 * IN, h: 11 * IN },           // 612 × 792 pt
  label: { w: 1.5 * IN, h: 1.5 * IN },         // 108 × 108 pt
  grid: { cols: 4, rows: 5 },                   // 20 per page
  margins: { top: 0.625 * IN, left: 0.5 * IN, right: 0.5 * IN, bottom: 0.625 * IN },
  gaps: { h: 0.5 * IN, v: 0.5625 * IN },        // between labels
  pitch: { h: 2.0 * IN, v: 2.0625 * IN }        // label size + gap
};

export async function generateTagsPDF(
  tags: TagForPDF[],
  options: PDFOptions = {}
): Promise<Buffer> {
  // Sort tags: unassigned first, assigned last
  const sortedTags = [...tags].sort((a, b) => {
    if (a.assignedBatchId && !b.assignedBatchId) return 1;  // a assigned, b not assigned
    if (!a.assignedBatchId && b.assignedBatchId) return -1; // a not assigned, b assigned
    return 0; // both same status, maintain original order
  });

  const {
    frontendUrl = (process.env.TAGS_FRONTEND_URL || 'http://localhost:5173') + '/scan',
    title = 'Bottle Tags',
    offsetXIn = 0,
    offsetYIn = 0,
    qrSizeIn = 1.2,
    debugOutlines = false
  } = options;

  // Create PDF on US Letter with zero margins for precise placement
  const doc = new PDFDocument({
    size: [AVERY_94106.page.w, AVERY_94106.page.h],
    margins: { top: 0, bottom: 0, left: 0, right: 0 }
  });

  // Pipe to buffer
  const chunks: Buffer[] = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  try {
    // 1) Instructions page
    await addInstructionsPage(doc, title);

    // 2) Start first label sheet
    doc.addPage({ size: [AVERY_94106.page.w, AVERY_94106.page.h], margins: { top: 0, bottom: 0, left: 0, right: 0 } });

    // 3) Draw all tags on Avery 94106 sheets
    await addAvery94106LabelSheets(doc, sortedTags, frontendUrl, {
      offsetXPt: offsetXIn * IN,
      offsetYPt: offsetYIn * IN,
      qrSizePt: qrSizeIn * IN,
      debugOutlines
    });

    doc.end();
  } catch (err) {
    doc.end();
    throw err;
  }

  return done;
}

async function addInstructionsPage(doc: InstanceType<typeof PDFDocument>, title: string): Promise<void> {
  // Manual content margin for this page (since doc has 0 margins)
  const M = 50;

  // Logo (Node 18+ has global fetch)
  try {
    const logoUrl = 'https://assets.example.test/transparent_logo.png';
    const res = await fetch(logoUrl, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const logoW = 250;
      const logoH = 150;
      const pageW = doc.page.width - M * 2;
      const x = M + (pageW - logoW) / 2;
      const y = M;
      doc.image(buf, x, y, { fit: [logoW, logoH], align: 'center' });
      
      // Position content below the logo
      const contentStartY = y + logoH + 10; // 30 points gap after logo
      
      // Title
      doc.fontSize(20).font('Helvetica-Bold')
        .text(title || 'Bottle Tags', M, contentStartY, { width: doc.page.width - M * 2, align: 'center' });
      
      // Set current Y position for subsequent content
      doc.y = contentStartY + 40; // 40 points after title
    }
  } catch {
    // ignore logo failures
    // If logo fails, start content at normal position
    doc.moveDown(10);
    
    // Title
    doc.fontSize(20).font('Helvetica-Bold')
      .text(title || 'Bottle Tags', M, undefined, { width: doc.page.width - M * 2, align: 'center' })
      .moveDown(1);
  }

  // How to Attach
  doc.fontSize(16).font('Helvetica-Bold').text('How do I attach them to my bottles?', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(0.5);
  doc.fontSize(12).font('Helvetica').text('Here are a few simple ways to attach your tags:', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('Professional Sticker Paper', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('For the cleanest, most polished look, print on Avery 94106 adhesive sticker paper. This premium option gives you professional-quality labels that are easy to apply. You can find the exact sticker paper we recommend on the Supplies page in the app or website.', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('The Milk Method (DIY)', M);
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica-Oblique').text('Everyone laughs until they\'ve tried it — this is what I use for all my bottles!', M);
  doc.moveDown(0.5);
  [
    '• Cut the tags out with scissors',
    '• Dip a tag in a small amount of milk',
    '• Press it firmly against the clean, dry bottle surface',
    '• The milk acts as a natural adhesive that dries clear',
    '• Easily removed later with warm water'
  ].forEach(t => doc.fontSize(11).font('Helvetica').text(t, M + 20, undefined, { width: doc.page.width - (M + 20) * 2 }));
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('Quick Adhesives', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('Use a glue stick, double-sided tape, or adhesive dots for a simple, no-fuss attachment. Perfect for temporary labeling or quick applications.', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1.5);

  doc.fontSize(16).font('Helvetica-Bold').text('Pro Tips', M);
  [
    '• Clean, dry bottles work best for attachment',
    '• Each tag is unique and tied to your account',
    '• Assigned tags show the batch name for easy identification'
  ].forEach(t => doc.fontSize(11).font('Helvetica').text(t, M + 20, undefined, { width: doc.page.width - (M + 20) * 2 }));
  doc.moveDown(1.5);

  doc.fontSize(16).font('Helvetica-Bold').text('Thank you for supporting Batch Journal!', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('Your support helps keep Batch Journal free for the entire mead-making community. Every tag you use contributes to maintaining and improving the platform for everyone.', M, undefined, { width: doc.page.width - M * 2 });
}

async function addAvery94106LabelSheets(
  doc: InstanceType<typeof PDFDocument>,
  tags: TagForPDF[],
  frontendUrl: string,
  opts: { offsetXPt: number; offsetYPt: number; qrSizePt: number; debugOutlines: boolean }
): Promise<void> {
  const { grid, margins, pitch, label, gaps } = AVERY_94106;
  const { offsetXPt, offsetYPt, qrSizePt, debugOutlines } = opts;

  // QR -> Buffer (prefer buffer for PDFKit)
  const qrToBuffer = async (text: string, sizePt: number) => {
    const dataUrl = await QRCode.toDataURL(text, {
      width: Math.round(sizePt),
      margin: 0,
      color: { dark: '#000000', light: '#FFFFFF' }
    });
    return Buffer.from(dataUrl.split(',')[1], 'base64');
  };

  let idx = 0;
  while (idx < tags.length) {
    if (!doc.page) {
      doc.addPage({
        size: [AVERY_94106.page.w, AVERY_94106.page.h],
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
    }

    for (let row = 0; row < grid.rows && idx < tags.length; row++) {
      for (let col = 0; col < grid.cols && idx < tags.length; col++) {
        const tag = tags[idx++];

        const xLabel = margins.left + col * pitch.h + offsetXPt;
        const yLabel = margins.top + row * pitch.v + offsetYPt;

        // Optional faint label border for alignment tests
        if (debugOutlines) {
          doc.save();
          doc.lineWidth(0.5).strokeColor('#cccccc');
          doc.rect(xLabel, yLabel, label.w, label.h).stroke();
          // draw the gap box too, for clarity
          doc.rect(xLabel, yLabel + label.h, label.w, gaps.v).stroke();
          doc.restore();
        }

        // === QR INSIDE STICKER (centered in the 1.5" square) ===
        const qrSize = Math.min(qrSizePt, label.w, label.h); // no reserved band inside
        const qrX = xLabel + (label.w - qrSize) / 2;
        const qrY = yLabel + (label.h - qrSize) / 2; // centers vertically (moves down a bit from the very top)

        const url = `${frontendUrl}/${tag.token}`;
        const pngBuf = await qrToBuffer(url, qrSize);
        doc.image(pngBuf, qrX, qrY, { width: qrSize, height: qrSize });

        // === TEXT OUTSIDE STICKER (in the vertical gap below) ===
        const padFromSticker = 0.12 * IN; // ~0.12" from the sticker edge (increased from 0.08")
        const textY1 = yLabel + label.h + padFromSticker; // token line
        const textY2 = textY1 + 9; // secondary line, 9 pt below

        const tokenShort = tag.token.slice(0, 8);
        doc.font('Helvetica').fontSize(7).text(tokenShort, xLabel + 4, textY1, {
          width: label.w - 8,
          align: 'center',
          lineBreak: false
        });

        const secondary = tag.assignedBatchId && tag.batchName ? tag.batchName : 'Scan to view';
        doc.font(tag.assignedBatchId && tag.batchName ? 'Helvetica-Bold' : 'Helvetica-Oblique')
          .fontSize(7)
          .text(
            secondary.length > 20 ? secondary.slice(0, 20) + '…' : secondary,
            xLabel + 4,
            textY2,
            { width: label.w - 8, align: 'center', lineBreak: false }
          );
      }
    }

    if (idx < tags.length) {
      doc.addPage({
        size: [AVERY_94106.page.w, AVERY_94106.page.h],
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
    }
  }
}
