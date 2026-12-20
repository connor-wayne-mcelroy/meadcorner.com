import { useAppTheme } from '@/theme';
import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Mead color palette
export const meadColors = [
  '#FFFFFF', // White (default/no color)
  '#F4A300', // Amber (classic mead/honey vibe)
  '#8E3B76', // Deep Plum (fruit meads, berries)
  '#6BA368', // Sage Green (herbals, botanicals)
  '#C94A3A', // Cider Red (apple/cyser tones)
  '#FFD54F', // Golden Yellow (bright & cheerful)
  '#3AAFA9', // Teal (for experimental/clean category)
  '#9E9E9E', // Soft Gray (neutral/base batches)
  '#424242', // Charcoal (for dark/roast meads)
  '#3C6EAF', // Blueberry Blue (berry‑inspired)
  '#F79D65', // Apricot (stone fruits, summery)
];

interface ColorPickerProps {
  value: string | undefined;
  onChange: (color: string) => void;
  disabled?: boolean;
}

export function ColorPicker({ value, onChange, disabled }: ColorPickerProps) {
  const { colors } = useAppTheme();
  const [showPicker, setShowPicker] = useState(false);
  const currentColor = value || '#FFFFFF';

  const getColorName = (color: string): string => {
    switch (color) {
      case '#FFFFFF':
        return 'None';
      case '#F4A300':
        return 'Amber';
      case '#8E3B76':
        return 'Deep Plum';
      case '#6BA368':
        return 'Sage Green';
      case '#C94A3A':
        return 'Cider Red';
      case '#FFD54F':
        return 'Golden Yellow';
      case '#3AAFA9':
        return 'Teal';
      case '#9E9E9E':
        return 'Soft Gray';
      case '#424242':
        return 'Charcoal';
      case '#3C6EAF':
        return 'Blueberry Blue';
      case '#F79D65':
        return 'Apricot';
      default:
        return 'Unknown';
    }
  };

  return (
    <View style={styles.colorSliderContainer}>
      <Text style={[styles.colorLabel, { color: colors.text }]}>Tag with a color</Text>

      {/* Color preview */}
      <TouchableOpacity
        style={[
          styles.colorPreview,
          { borderColor: colors.outline, backgroundColor: colors.surface },
        ]}
        onPress={() => !disabled && setShowPicker(true)}
        disabled={disabled}
      >
        <View
          style={[
            styles.colorSwatch,
            { backgroundColor: currentColor },
            currentColor === '#FFFFFF' && styles.whiteSwatch,
          ]}
        />
        <Text style={[styles.colorName, { color: colors.text }]}>{getColorName(currentColor)}</Text>
      </TouchableOpacity>

      {/* Color picker modal */}
      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={styles.pickerOverlay}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Choose Color</Text>
            <View style={styles.colorGrid}>
              {meadColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  accessibilityRole="radio"
                  accessibilityLabel={getColorName(color)}
                  accessibilityState={{ checked: currentColor === color }}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    color === '#FFFFFF' && styles.whiteOption,
                    currentColor === color && { borderWidth: 2, borderColor: colors.primary },
                  ]}
                  onPress={() => {
                    onChange(color);
                    setShowPicker(false);
                  }}
                >
                  {currentColor === color && (
                    <Text
                      style={[
                        styles.checkmark,
                        { color: color === '#FFFFFF' || color === '#FFD54F' ? '#101316' : 'white' },
                      ]}
                    >
                      ✓
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: colors.subtle }]}
              onPress={() => setShowPicker(false)}
            >
              <Text style={[styles.cancelText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  colorSliderContainer: {
    marginBottom: 15,
  },
  colorLabel: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: 'bold',
  },
  colorSubtext: {
    fontSize: 14,
    marginBottom: 10,
  },
  colorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 1,
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  colorName: {
    fontSize: 14,
  },
  whiteSwatch: {
    borderWidth: 2,
    borderColor: '#ccc',
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerContainer: {
    borderRadius: 10,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  pickerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    margin: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  whiteOption: {
    borderWidth: 2,
    borderColor: '#ccc',
  },

  checkmark: {
    fontSize: 18,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  cancelText: {
    fontSize: 16,
  },
});
