import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import {
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { SupplyProduct } from './supplies.data';
import { supplyProducts, categories } from './supplies.data';

const { width } = Dimensions.get('window');

export function SuppliesScreen() {
  const theme = useAppTheme();

  const handleProductClick = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Cannot open this link');
      }
    } catch {
      Alert.alert('Error', 'Failed to open link');
    }
  };

  const getProductsByCategory = (category: string) => {
    return supplyProducts.filter((product: SupplyProduct) => product.category === category);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={[styles.heroBackground, { backgroundColor: theme.colors.background }]}>
            <View style={styles.heroContent}>
              <View
                style={[styles.heroIconContainer, { backgroundColor: theme.colors.surface + '20' }]}
              >
                <Icon name="shopping-cart" type="material" color={theme.colors.text} size={40} />
              </View>
              <Text style={[styles.heroTitle, { color: theme.colors.text }]}>
                Mead Making Supplies
              </Text>
              <Text style={[styles.heroSubtitle, { color: theme.colors.text + 'CC' }]}>
                Curated equipment and ingredients for your brewing journey
              </Text>
            </View>
          </View>
        </View>

        {/* Products Grid */}
        {categories.map((category: string) => {
          const products = getProductsByCategory(category);
          if (products.length === 0) return null;

          return (
            <View key={category} style={styles.productsSection}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{category}</Text>
                <Text style={[styles.productCount, { color: theme.colors.muted }]}>
                  {products.length} items
                </Text>
              </View>

              <View style={styles.productsGrid}>
                {products.map((product: SupplyProduct, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.productCard, { borderColor: theme.colors.divider }]}
                    onPress={() => handleProductClick(`https://www.amazon.com/s?k=${encodeURIComponent(product.name)}`)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.productCardContent}>
                      <View style={styles.productInfo}>
                        <Text style={[styles.productName, { color: theme.colors.text }]}>
                          {product.name}
                        </Text>
                        <Text style={[styles.productDescription, { color: theme.colors.muted }]}>
                          {product.description}
                        </Text>
                      </View>
                      <View style={styles.amazonBadge}>
                        <Icon
                          name="shopping-cart"
                          type="material"
                          color={theme.colors.surface}
                          size={14}
                        />
                        <Text style={[styles.amazonBadgeText, { color: theme.colors.surface }]}>
                          Search Amazon
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroSection: {
    marginBottom: 24,
  },
  heroBackground: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  heroIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  productsSection: {
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  productCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: { width: (width - 48) / 2, paddingVertical: 14, borderBottomWidth: 1 },
  productCardContent: {
    padding: 16,
    flex: 1,
    justifyContent: 'space-between',
  },
  productInfo: {
    gap: 8,
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: 'bold',
    lineHeight: 18,
  },
  productDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  amazonBadge: {
    backgroundColor: '#FF6B35',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  amazonBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
});
