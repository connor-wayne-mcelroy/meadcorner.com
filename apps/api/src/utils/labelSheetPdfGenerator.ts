import PDFDocument from 'pdfkit';
import { createLabelLoader } from './labelLoader.js';

export interface LabelItem {
  name: string;
  labelUrl: string;
}

export interface LabelPDFOptions {
  /** Fine-tune printer drift (inches). Positive moves right/down. */
  offsetXIn?: number;
  offsetYIn?: number;
  /** Draw faint label outlines for alignment tests. */
  debugOutlines?: boolean;
}

const IN = 72; // points per inch

// Avery Presta 94100 (US Letter) 4" square, 2x2 grid (4 per page)
const AVERY_94100 = {
  page: { w: 8.5 * IN, h: 11 * IN },            // 612 × 792 pt
  label: { w: 4.15 * IN, h: 4.15 * IN },          // 288 × 288 pt
  grid: { cols: 2, rows: 2 },                    // 4 per page
  // Side margins 0.25"; Top/Bottom chosen to yield ~0.5" vertical gap
  margins: { top: .9 * IN, left: 0.15 * IN, right: 0 * IN, bottom: 1 * IN },
  gaps: { h: 0.0 * IN, v: 0.5 * IN },
  pitch: { h: 4.06 * IN, v: 5.07 * IN }           // label size + gap
};

export async function generateBatchLabelsPDF(
  items: LabelItem[],
  options: LabelPDFOptions = {}
): Promise<Buffer> {
  const {
    offsetXIn = 0,
    offsetYIn = 0,
    debugOutlines = false
  } = options;

  const doc = new PDFDocument({
    size: [AVERY_94100.page.w, AVERY_94100.page.h],
    margins: { top: 0, bottom: 0, left: 0, right: 0 }
  });

  const chunks: Buffer[] = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  try {
    // Add instructions/intro page
    await addInstructionsPage(doc);
    doc.addPage({ size: [AVERY_94100.page.w, AVERY_94100.page.h], margins: { top: 0, bottom: 0, left: 0, right: 0 } });

    await addAvery94100ImageSheets(doc, items, {
      offsetXPt: offsetXIn * IN,
      offsetYPt: offsetYIn * IN,
      debugOutlines
    });

    doc.end();
  } catch (err) {
    doc.end();
    throw err;
  }

  return done;
}

async function addInstructionsPage(doc: InstanceType<typeof PDFDocument>): Promise<void> {
  const M = 50;
  // Use the initial page that PDFDocument automatically creates

  // Logo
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
      
      const contentStartY = y + logoH + 10;
      doc.fontSize(20).font('Helvetica-Bold')
        .text('Bottle Labels', M, contentStartY, { width: doc.page.width - M * 2, align: 'center' });
      doc.y = contentStartY + 40;
    }
  } catch {
    doc.moveDown(10);
    doc.fontSize(20).font('Helvetica-Bold')
      .text('Bottle Labels', M, undefined, { width: doc.page.width - M * 2, align: 'center' })
      .moveDown(1);
  }

  // How to Attach
  doc.fontSize(16).font('Helvetica-Bold').text('How do I attach them to my bottles?', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(0.5);
  doc.fontSize(12).font('Helvetica').text('Here are a few simple ways to attach your labels:', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('The Milk Method (DIY)', M);
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica-Oblique').text('Everyone laughs until they\'ve tried it — this is what I use for all my bottles!', M);
  doc.moveDown(0.5);
  [
    '• Cut the labels out with scissors',
    '• Dip a label in a small amount of milk',
    '• Press it firmly against the clean, dry bottle surface',
    '• The milk acts as a natural adhesive that dries clear',
    '• Easily removed later with warm water'
  ].forEach(t => doc.fontSize(11).font('Helvetica').text(t, M + 20, undefined, { width: doc.page.width - (M + 20) * 2 }));
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('Professional Sticker Paper', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('For the cleanest, most polished look, you can print on Avery 94100 (4" x 4" square) adhesive sticker paper. This premium option gives you professional-quality labels that are easy to apply.', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('Quick Adhesives', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('Use a glue stick, double-sided tape, or adhesive dots for a simple, no-fuss attachment. Perfect for temporary labeling or quick applications.', M, undefined, { width: doc.page.width - M * 2 });
  doc.moveDown(1.5);

  doc.fontSize(16).font('Helvetica-Bold').text('Pro Tips', M);
  [
    '• Clean, dry bottles work best for attachment',
    '• Verify printer scaling is set to 100% (no fit-to-page)',
    '• Each label is custom-designed for your batch'
  ].forEach(t => doc.fontSize(11).font('Helvetica').text(t, M + 20, undefined, { width: doc.page.width - (M + 20) * 2 }));
  doc.moveDown(1.5);

  doc.fontSize(16).font('Helvetica-Bold').text('Thank you for supporting Batch Journal!', M);
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica')
    .text('Your support helps keep Batch Journal free for the entire mead-making community. Every label you use contributes to maintaining and improving the platform for everyone.', M, undefined, { width: doc.page.width - M * 2 });
}

async function addAvery94100ImageSheets(
  doc: InstanceType<typeof PDFDocument>,
  items: LabelItem[],
  opts: { offsetXPt: number; offsetYPt: number; debugOutlines: boolean }
): Promise<void> {
  const { grid, margins, pitch, label, gaps } = AVERY_94100;
  const { offsetXPt, offsetYPt, debugOutlines } = opts;

  const getImageBuffer = createLabelLoader();

  let idx = 0;
  while (idx < items.length) {
    if (!doc.page) {
      doc.addPage({ size: [AVERY_94100.page.w, AVERY_94100.page.h], margins: { top: 0, bottom: 0, left: 0, right: 0 } });
    }

    for (let row = 0; row < grid.rows && idx < items.length; row++) {
      for (let col = 0; col < grid.cols && idx < items.length; col++) {
        const item = items[idx++];

        const xLabel = margins.left + col * pitch.h + offsetXPt;
        const yLabel = margins.top + row * pitch.v + offsetYPt;

        if (debugOutlines) {
          doc.save();
          doc.lineWidth(0.5).strokeColor('#cccccc');
          doc.rect(xLabel, yLabel, label.w, label.h).stroke();
          doc.rect(xLabel, yLabel + label.h, label.w, gaps.v).stroke();
          doc.restore();
        }

        // Place the label image centered, slightly inset from edges
        const inset = 4; // points
        const imgW = label.w - inset * 2;
        const imgH = label.h - inset * 2;
        try {
          const imgBuf = await getImageBuffer(item.labelUrl);
          doc.image(imgBuf, xLabel + inset, yLabel + inset, { fit: [imgW, imgH], align: 'center', valign: 'center' });
        } catch {
          // draw a placeholder if image fails
          doc.save();
          doc.lineWidth(1).strokeColor('#ff0000');
          doc.rect(xLabel + inset, yLabel + inset, imgW, imgH).stroke();
          doc.fontSize(8).font('Helvetica-Oblique').fillColor('#ff0000')
            .text('Image failed', xLabel + inset, yLabel + label.h / 2 - 4, { width: imgW, align: 'center' });
          doc.restore();
          doc.fillColor('black');
        }

        // No text below; labels-only layout
      }
    }

    if (idx < items.length) {
      doc.addPage({ size: [AVERY_94100.page.w, AVERY_94100.page.h], margins: { top: 0, bottom: 0, left: 0, right: 0 } });
    }
  }
}


