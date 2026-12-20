import { errorCategory } from '../middleware/errorHandler.js';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface RecipeIngredient {
  id: number;
  amount: number;
  notes: string | null;
  ingredientName: string;
  unitName: string;
  unitAbbreviation: string;
}

export interface RecipeBatch {
  id: number;
  name: string;
  description: string | null;
  gallons: number;
  recipeInstructions: string | null;
  isPublic: boolean;
  preferredVolumeUnitId: number | null;
  unitKey: string | null;
  unitName: string | null;
  unitAbbreviation: string | null;
}

export interface RecipePDFOptions {
  batch: RecipeBatch;
  ingredients: RecipeIngredient[];
  publicUrl: string;
}

export async function generateRecipePDF(options: RecipePDFOptions): Promise<Buffer> {
  const { batch, ingredients, publicUrl } = options;

  // Create PDF document
  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: 50,
      bottom: 50,
      left: 50,
      right: 50
    }
  });

  // Generate PDF to buffer
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => chunks.push(chunk));

  return new Promise(async (resolve, reject) => {
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      resolve(pdfBuffer);
    });

    doc.on('error', (error) => {
      reject(error);
    });

    try {
      // Add logo and header
      await addHeader(doc, batch);
      
      // Add recipe information
      addRecipeInfo(doc, batch);
      
      // Add ingredients list
      addIngredientsList(doc, ingredients);
      
      // Add recipe instructions
      if (batch.recipeInstructions) {
        addRecipeInstructions(doc, batch.recipeInstructions);
      }
      
      // Add QR code
      await addQRCode(doc, publicUrl, batch.name);

      // Finalize the PDF
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

async function addHeader(doc: InstanceType<typeof PDFDocument>, batch: RecipeBatch): Promise<void> {
  // Try to add logo
  try {
    const logoUrl = 'https://assets.example.test/transparent_logo.png';
    
    // Fetch the logo from GitHub
    const response = await fetch(logoUrl, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const logoBuffer = await response.arrayBuffer();
      
      // Center the logo horizontally
      const logoWidth = 200;
      const pageWidth = 595.28 - 100; // A4 width minus margins
      const x = 50 + (pageWidth - logoWidth) / 2; // Center horizontally
      const y = 50; // Start from top margin
      
      doc.image(logoBuffer, x, y, { 
        fit: [logoWidth, 100], // Maintain aspect ratio, max height 100
        align: 'center'
      });
      
      doc.moveDown(8); // Space after logo
    }
  } catch (error) {
    console.warn('Logo not found, continuing without logo:', errorCategory(error));
  }

  // Recipe title
  doc.fontSize(24)
     .font('Helvetica-Bold')
     .text(batch.name, { align: 'center' })
     .moveDown(.5);

}

function addRecipeInfo(doc: InstanceType<typeof PDFDocument>, batch: RecipeBatch): void {
  // Recipe description
  if (batch.description) {
    doc.fontSize(12)
       .font('Helvetica')
       .text(batch.description, { align: 'center' })
       .moveDown(1);
  }

  // Batch size
  const volumeUnit = batch.unitName || 'gallons';
  doc.fontSize(12)
     .font('Helvetica-Bold')
     .text(`Batch Size: ${batch.gallons} ${volumeUnit}`, { align: 'center' })
     .moveDown(2);
}

function addIngredientsList(doc: InstanceType<typeof PDFDocument>, ingredients: RecipeIngredient[]): void {
  // Ingredients section header
  doc.fontSize(16)
     .font('Helvetica-Bold')
     .text('Ingredients')
     .moveDown(0.5);

  // Add a line under the header
  const pageWidth = 595.28 - 100; // A4 width minus margins
  doc.moveTo(50, doc.y)
     .lineTo(50 + pageWidth, doc.y)
     .stroke()
     .moveDown(1);

  if (ingredients.length === 0) {
    doc.fontSize(12)
       .font('Helvetica-Oblique')
       .text('No ingredients added yet.')
       .moveDown(2);
    return;
  }

  // Ingredients table
  ingredients.forEach((ingredient) => {
    const y = doc.y;
    
    // Amount and unit
    const amountText = `${ingredient.amount} ${ingredient.unitAbbreviation}`;
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text(amountText, 50, y, { width: 100 });

    // Ingredient name
    doc.fontSize(12)
       .font('Helvetica')
       .text(ingredient.ingredientName, 160, y, { width: 300 });

    // Notes (if any)
    if (ingredient.notes) {
      doc.fontSize(10)
         .font('Helvetica-Oblique')
         .text(`Note: ${ingredient.notes}`, 50, doc.y + 5, { width: pageWidth });
      doc.moveDown(0.5);
    } else {
      doc.moveDown(0.3);
    }
  });

  doc.moveDown(1);
}

function addRecipeInstructions(doc: InstanceType<typeof PDFDocument>, instructions: string): void {
  // Instructions section header - explicitly position at left margin
  doc.fontSize(16)
     .font('Helvetica-Bold')
     .text('Instructions', 50, doc.y)
     .moveDown(0.5);

  // Add a line under the header
  const pageWidth = 595.28 - 100; // A4 width minus margins
  doc.moveTo(50, doc.y)
     .lineTo(50 + pageWidth, doc.y)
     .stroke()
     .moveDown(1);

  // Instructions text - explicitly position at left margin to avoid carryover from ingredients
  doc.fontSize(12)
     .font('Helvetica')
     .text(instructions, 50, doc.y, { 
       width: pageWidth,
       align: 'left',
       indent: 0
     })
     .moveDown(2);
}

async function addQRCode(doc: InstanceType<typeof PDFDocument>, publicUrl: string, _batchName: string): Promise<void> {
  // Check if we need a new page
  if (doc.y > 700) {
    doc.addPage();
  }

  // No QR Code section header

  // Define pageWidth outside try block so it's available in catch block
  const pageWidth = 595.28 - 100; // A4 width minus margins

  try {
    // Generate QR code
    const qrDataUrl = await QRCode.toDataURL(publicUrl, {
      width: 150,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Add QR code to PDF
    const qrSize = 150;
    const x = 50 + (pageWidth - qrSize) / 2; // Center horizontally
    const y = doc.y;

    doc.image(qrDataUrl, x, y, { width: qrSize, height: qrSize });

    // Add text below QR code
    doc.fontSize(10)
       .font('Helvetica')
       .text('Scan to view more details', x, y + qrSize + 10, {
         width: qrSize,
         align: 'center'
       });

    doc.fontSize(8)
       .font('Helvetica-Oblique')
       .text(publicUrl, x, y + qrSize + 25, {
         width: qrSize,
         align: 'center'
       });

  } catch (error) {
    console.error('Error generating QR code:', errorCategory(error));
    // Add fallback text if QR code generation fails
    doc.fontSize(12)
       .font('Helvetica')
       .text('Share URL:', 50, doc.y)
       .moveDown(0.5);

    doc.fontSize(10)
       .font('Helvetica-Oblique')
       .text(publicUrl, 50, doc.y, { width: pageWidth });
  }

  doc.moveDown(2);
} 