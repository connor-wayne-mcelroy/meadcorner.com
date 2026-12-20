# Scan Landing Page

This directory contains the public-facing scan landing page for QR code scanning.

## Overview

When someone scans a QR code from a Mead Corner label, they are directed to `/scan/:token` where they can:

- View batch information (if the batch is public)
- Leave reviews for the mead
- See appropriate messages for unassigned or private batches

## Features

### Public Access
- No authentication required
- Works for anyone who scans a QR code
- Responsive design for mobile and desktop

### Batch Information Display
- Shows batch name, description, volume, start date, and status
- Only displays full information for public batches
- Graceful handling of unassigned or private batches

### Review System
- Allows visitors to leave reviews
- Form validation and error handling
- Success confirmation after submission

### Error Handling
- Invalid token handling
- Network error handling
- Loading states

## API Integration

### Public Endpoints Used
- `GET /tags/:token` - Fetch tag and batch information
- `POST /tags/:token/review` - Submit a review

### Response Handling
- Handles both full batch data and simplified responses
- Respects batch privacy settings
- Proper error message display

## User Flow

1. **Scan QR Code** → User scans a QR code from a bottle label
2. **Land on Page** → Redirected to `/scan/:token`
3. **View Information** → See batch details (if public)
4. **Leave Review** → Optional review submission
5. **Success** → Confirmation message

## File Structure

```
src/pages/scan/
├── [token].tsx              # Main scan landing page
├── useTagByTokenPublic.ts   # Public hook for fetching tag data
└── README.md                # This file
```

## Styling

- Beautiful gradient header
- Clean, modern design
- Mobile-responsive layout
- Consistent with Mead Corner branding

## Security

- No authentication required (as intended)
- Backend handles data filtering based on batch privacy
- Public endpoints only 