import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Container,
  Paper,
  Divider,
} from '@mui/material';
import { ShoppingCart, OpenInNew } from '@mui/icons-material';

interface SupplyProduct {
  name: string;
  description: string;
  category: string;
  price?: string;
}

const supplyProducts: SupplyProduct[] = [
  // Starter Kits & Equipment
  {
    name: 'Basic Mead Making Kit',
    description: 'Complete starter kit for beginning mead makers',
    category: 'Starter Kits',
  },
  {
    name: 'Auto Siphon',
    description: 'Essential tool for transferring mead between containers',
    category: 'Equipment',
  },
  {
    name: 'Hydrometer',
    description: 'Measure specific gravity and track fermentation progress',
    category: 'Equipment',
  },
  {
    name: 'Refractometer',
    description: 'Precise tool for measuring sugar content in mead',
    category: 'Equipment',
  },
  {
    name: 'Double Lever Corker',
    description: 'Professional corking tool for bottling your mead',
    category: 'Equipment',
  },

  // Fermentation Vessels
  {
    name: '1 Gallon Carboy with Airlock',
    description: 'Perfect for small batch mead making',
    category: 'Fermentation Vessels',
  },
  {
    name: '1 Gallon Wide Mouth Carboy',
    description: 'Easy to clean wide mouth design with airlock',
    category: 'Fermentation Vessels',
  },
  {
    name: '2 Gallon Fermentation Bucket',
    description: 'Ideal for medium-sized batches',
    category: 'Fermentation Vessels',
  },
  {
    name: '6.5 Gallon Fermentation Bucket',
    description: 'Large capacity for bigger batches',
    category: 'Fermentation Vessels',
  },

  // Bottling Supplies
  {
    name: 'Bottle Tag Sticker Paper',
    description: 'Avery 94106 Labels for Bottle Tags',
    category: 'Bottling Supplies',
  },
  {
    name: '12 Pack 750mL Wine Bottles',
    description: '750mL bottles with corks and shrink tops',
    category: 'Bottling Supplies',
  },
  {
    name: '12 Pack 500mL Wine Bottles',
    description: '16oz bottles with push corks and shrink tops',
    category: 'Bottling Supplies',
  },

  // Yeast & Fermentation
  {
    name: 'Lalvin EC-1118 (10 Pack)',
    description: 'High alcohol tolerance yeast for strong meads',
    category: 'Yeast & Fermentation',
  },
  {
    name: 'Lalvin D-47 (10 Pack)',
    description: 'Popular yeast for traditional mead styles',
    category: 'Yeast & Fermentation',
  },
  {
    name: 'Red Star Yeast Variety Pack',
    description: '10-pack variety of different yeast strains',
    category: 'Yeast & Fermentation',
  },
  {
    name: 'Bubble Airlock 4 Pack',
    description: 'Essential for monitoring fermentation activity',
    category: 'Yeast & Fermentation',
  },

  // Nutrients & Additives
  {
    name: 'Fermaid-O 2oz',
    description: 'Organic nitrogen source for yeast health',
    category: 'Nutrients & Additives',
  },
  {
    name: 'Fermaid-O 8oz',
    description: 'Larger size for multiple batches',
    category: 'Nutrients & Additives',
  },
  {
    name: 'Go-Ferm 8oz',
    description: 'Yeast rehydration nutrient',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Yeast Nutrient 3.5oz',
    description: 'General purpose yeast nutrient',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Pectic Enzyme 2oz',
    description: 'Clarifies mead made with fruits',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Potassium Sorbate 2oz',
    description: 'Stabilizes mead to prevent re-fermentation',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Bentonite 1lb',
    description: 'Natural fining agent for clear mead',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Wine Tannins 2oz',
    description: 'Adds complexity and mouthfeel to mead',
    category: 'Nutrients & Additives',
  },
  {
    name: 'North Mountain Campden Tablets',
    description: 'Sulfite tablets for sanitization and stabilization',
    category: 'Nutrients & Additives',
  },

  // Accessories
  {
    name: 'Brew Bags 100 Count',
    description: 'Fine mesh bags for fruit and herb additions',
    category: 'Accessories',
  },
  {
    name: 'Star San 32oz',
    description: 'No-rinse sanitizer for equipment',
    category: 'Accessories',
  },
];

const categories = [
  'Starter Kits',
  'Equipment',
  'Fermentation Vessels',
  'Bottling Supplies',
  'Yeast & Fermentation',
  'Nutrients & Additives',
  'Accessories',
];

export function AffiliateLinksPage() {
  const handleProductClick = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getProductsByCategory = (category: string) => {
    return supplyProducts.filter(product => product.category === category);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Mead Making Supplies
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 3 }}>
          Curated selection of essential equipment and ingredients for your mead making journey
        </Typography>
      </Box>

      {categories.map((category) => {
        const products = getProductsByCategory(category);
        if (products.length === 0) return null;

        return (
          <Box key={category} sx={{ mb: 6 }}>
            <Typography variant="h4" component="h2" gutterBottom sx={{ mb: 3 }}>
              {category}
            </Typography>
                         <Grid container spacing={3}>
               {products.map((product, index) => (
                 <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                  <Card 
                    sx={{ 
                      height: '100%', 
                      display: 'flex', 
                      flexDirection: 'column',
                      transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: 4,
                      }
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography variant="h6" component="h3" gutterBottom>
                        {product.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {product.description}
                      </Typography>
                      <Chip 
                        label={category} 
                        size="small" 
                        color="primary" 
                        variant="outlined"
                      />
                    </CardContent>
                    <Divider />
                    <CardActions sx={{ p: 2 }}>
                      <Button
                        variant="contained"
                        startIcon={<ShoppingCart />}
                        endIcon={<OpenInNew />}
                        fullWidth
                        onClick={() => handleProductClick(`https://www.amazon.com/s?k=${encodeURIComponent(product.name)}`)}
                        sx={{ 
                          background: 'linear-gradient(45deg, #FF6B35 30%, #F7931E 90%)',
                          '&:hover': {
                            background: 'linear-gradient(45deg, #E55A2B 30%, #E0851A 90%)',
                          }
                        }}
                      >
                        Search Amazon
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        );
      })}

      <Box sx={{ mt: 6, textAlign: 'center' }}>
        <Paper sx={{ p: 4, backgroundColor: 'grey.50' }}>
          <Typography variant="h6" gutterBottom>
            🍯 Ready to Start Your Mead Making Journey?
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Start with a basic kit and gradually build your collection as you explore different mead styles and techniques.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
}
