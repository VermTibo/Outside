import { Platform, StyleSheet, type TextStyle } from 'react-native';

export const posterFont = Platform.select({ ios: 'AvenirNextCondensed-Heavy', android: 'sans-serif-condensed', default: 'Impact, Haettenschweiler, Arial Narrow, sans-serif' });

// A single spacing and surface scale keeps every page aligned.
export const layout = { gutter: 20, panelPadding: 20, radius: 12, gap: 16 } as const;
export const softColors = { surface: '#FBF6E9', border: '#E1DAC9', blue: '#E7EDF7', gold: '#F5E6B8' } as const;

// Shared poster lettering without the hard offset shadow.
export const posterTitle: TextStyle = {
  fontFamily: posterFont, fontWeight: '900', textTransform: 'uppercase',
  color: '#163DB5', letterSpacing: -0.7, includeFontPadding: false,
};

export const surfaces = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: softColors.border,
    borderRadius: layout.radius,
    boxShadow: 'none',
  },
  button: {
    borderWidth: 1,
    borderColor: softColors.border,
    borderRadius: layout.radius,
    boxShadow: 'none',
  },
  pressed: {
    opacity: 0.78,
    boxShadow: 'none',
  },
});
