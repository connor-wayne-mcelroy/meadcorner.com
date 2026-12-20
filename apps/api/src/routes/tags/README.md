# Tags Routes Structure

This directory contains the tags API routes, organized by authentication requirements and route specificity.

## File Structure
```
src/routes/tags/
├── index.ts      # Main router with specific routes and sub-route mounting
├── public.ts     # Public endpoints (no authentication required)
├── protected.ts  # Protected endpoints (authentication required)
└── README.md     # This file
```

## Route Organization

### Main Router (`index.ts`)
Contains specific routes that must be defined before parameterized routes:
- `GET /sets` - List all tag sets for the user (requires auth)
- `GET /` - List all tags for the user (requires auth)
- `GET /pdf` - Generate PDF with QR codes for all user's tags (requires auth)

### Public Routes (`public.ts`)
Endpoints that don't require authentication (parameterized routes):
- `GET /:token` - Get tag details for QR code scanning
- `POST /:token/review` - Create a review for a tag

### Protected Routes (`protected.ts`)
Endpoints that require authentication (action routes):
- `POST /generate` - Generate a new tag set with tags
- `POST /assign` - Assign a tag to a batch
- `POST /reset` - Reset a tag (clear assignment and review data)

## Benefits of This Structure

1. **Route Ordering**: Specific routes (`/sets`, `/`, `/pdf`) are defined first in the main router, preventing conflicts with parameterized routes (`/:token`)
2. **Clear Separation**: Public vs protected routes are clearly separated
3. **Easier Maintenance**: Each file has a single responsibility
4. **Better Testing**: Can test public and protected routes independently
5. **Improved Readability**: Smaller, focused files are easier to understand

## Route Order Strategy

The key insight is that **specific routes must be defined before parameterized routes** to prevent the parameterized route from catching requests meant for specific routes.

### Before (Problematic):
```typescript
// This would catch /sets and treat "sets" as a token
app.get('/:token', ...)

// This would never be reached
app.get('/sets', ...)
```

### After (Fixed):
```typescript
// Specific routes defined first
app.get('/sets', ...)
app.get('/', ...)
app.get('/pdf', ...)

// Parameterized routes defined last
app.route('/', publicRoutes) // Contains /:token
app.route('/', protectedRoutes) // Contains action routes
```

## Usage

The main `index.ts` file combines all route types in the correct order:
```typescript
// 1. Specific routes first (no conflicts)
app.get('/sets', withAuth, ...)
app.get('/', withAuth, ...)
app.get('/pdf', withAuth, ...)

// 2. Sub-routes mounted last (parameterized routes come after)
app.route('/', publicRoutes);    // /:token routes
app.route('/', protectedRoutes); // action routes
```

This ensures that specific endpoints like `GET /sets` are matched correctly before any parameterized routes can incorrectly intercept them. 