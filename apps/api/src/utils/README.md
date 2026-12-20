# Utils Directory

This directory contains utility functions and helpers used throughout the application.

## Files

### `pdfGenerator.ts`
Generates PDF documents with bottle tags for printing.

**Exports:**
- `generateTagsPDF()` - Main function to generate PDF with bottle tags
- `TagForPDF` - Interface for tag data used in PDF generation
- `PDFOptions` - Interface for PDF generation options

**Features:**
- Creates professional PDFs with introduction/instructions page
- Generates bottle tags with full frontend URLs
- Only includes unassigned tags (no clutter)
- Automatic pagination and layout optimization
- Configurable options (frontend URL, title, instructions)

**Usage:**
```typescript
import { generateTagsPDF } from '../utils/pdfGenerator.js';

const pdfBuffer = await generateTagsPDF(tags, {
  frontendUrl: 'https://journal.example.test/scan',
  title: 'Custom Title',
  includeInstructions: true
});
```

### `recipePdfGenerator.ts`
Generates PDF documents with mead recipe information for printing.

**Exports:**
- `generateRecipePDF()` - Main function to generate PDF with recipe details
- `RecipeIngredient` - Interface for ingredient data used in PDF generation
- `RecipeBatch` - Interface for batch data used in PDF generation
- `RecipePDFOptions` - Interface for PDF generation options

**Features:**
- Creates professional recipe PDFs with Mead Corner branding
- Includes batch name, description, and volume information
- Lists all ingredients with amounts, units, and notes
- Includes recipe instructions if available
- Generates QR code linking to the public batch URL
- Automatic layout optimization and pagination
- Handles missing data gracefully

**Usage:**
```typescript
import { generateRecipePDF } from '../utils/recipePdfGenerator.js';

const pdfBuffer = await generateRecipePDF({
  batch: batchData,
  ingredients: ingredientsList,
  publicUrl: 'https://www.journal.example.test/share/batch/123'
});
```

### `tokens.ts`
Utility functions for generating secure tokens for QR codes.

**Exports:**
- `generateSecureToken()` - Generate a single secure token
- `generateMultipleTokens()` - Generate multiple unique tokens
- `isValidToken()` - Validate token format

### `fermentation.ts`
Utility functions for fermentation calculations and statistics.

### `fetchBatchDetails.ts`
Shared utility for fetching and formatting complete batch details including all related data.

**Exports:**
- `fetchBatchDetails()` - Main function to fetch complete batch details
- `BatchDetails` - Interface for the complete batch data structure

**Features:**
- Fetches batch with unit information
- Includes all related data (readings, photos, notes, ingredients, etc.)
- Proper data sanitization and formatting
- Reusable across different routes

**Usage:**
```typescript
import { fetchBatchDetails } from '../utils/fetchBatchDetails.js';

const batchDetails = await fetchBatchDetails(batchId);
// Returns: { batch, readings, photos, notes, additions, batchIngredients, bottlings }
```

### `ownership.ts`
Utility functions for checking user ownership of resources. 