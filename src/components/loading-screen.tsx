import { useReduceMotionPreference } from '@/hooks/use-reduced-motion';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function LoadingScreen({ onIntroEnd }: { onIntroEnd?: () => void }) {
  const [rise] = useState(() => new Animated.Value(0));
  const reducedMotion = useReduceMotionPreference();
  useEffect(() => {
    if (reducedMotion === null) return;
    if (reducedMotion) {
      onIntroEnd?.();
      return;
    }
    const cycle = Animated.sequence([
      Animated.timing(rise, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web', isInteraction: false }),
      Animated.timing(rise, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web', isInteraction: false }),
    ]);
    // Play once on launch, then loop only while saved data is still loading.
    const animation = onIntroEnd ? cycle : Animated.loop(cycle);
    animation.start(({ finished }) => {
      if (finished) onIntroEnd?.();
    });
    return () => { animation.stop(); rise.setValue(0); };
  }, [rise, reducedMotion, onIntroEnd]);

  return <SafeAreaView style={styles.safe} accessibilityViewIsModal>
    <ScrollView contentContainerStyle={styles.poster}>
      <View style={styles.middle}>
        <Text style={styles.out} adjustsFontSizeToFit numberOfLines={1}>OUT</Text>
        <View style={styles.landscape} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Animated.View style={[styles.sun, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [15, -15] }) }, { rotate: rise.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '8deg'] }) }] }]}>
            <View style={styles.eyes}><View style={styles.eye} /><View style={styles.eye} /></View><View style={styles.smile} />
          </Animated.View>
          <View style={styles.hill} />
          <View style={styles.horizon} />
        </View>
        <Text style={styles.side} adjustsFontSizeToFit numberOfLines={1}>SIDE.</Text>
      </View>
      <View style={styles.bottom}><Text accessibilityLiveRegion="polite" style={styles.loading}>Loading…</Text></View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { ...StyleSheet.absoluteFill, backgroundColor: '#F4EBD3', zIndex: 10 },
  poster: { flexGrow: 1, width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 28, paddingVertical: 24, justifyContent: 'space-between' },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTopWidth: 2, borderColor: '#163DB5' }, small: { fontSize: 16, letterSpacing: 1.3, color: '#163DB5' },
  middle: { flex: 1, flexShrink: 1, justifyContent: 'center', paddingVertical: 20 },
  out: { color: '#163DB5', fontSize: 132, lineHeight: 138, fontWeight: '900', letterSpacing: -10 },
  side: { color: '#C36236', fontSize: 112, lineHeight: 120, fontWeight: '900', letterSpacing: -8, textAlign: 'right' },
  landscape: { height: 140, overflow: 'hidden', backgroundColor: '#D1DFE0', borderTopLeftRadius: 80, borderTopRightRadius: 80 },
  sun: { position: 'absolute', width: 104, height: 104, borderRadius: 52, backgroundColor: '#F6C749', alignSelf: 'center', top: 17, alignItems: 'center', justifyContent: 'center' },
  eyes: { flexDirection: 'row', gap: 24 }, eye: { width: 6, height: 11, backgroundColor: '#163DB5', borderRadius: 3 }, smile: { width: 18, height: 9, borderBottomWidth: 2, borderColor: '#163DB5', borderBottomLeftRadius: 12, borderBottomRightRadius: 12, marginTop: 11 },
  hill: { position: 'absolute', bottom: -75, left: -40, width: 280, height: 130, backgroundColor: '#E98D73', borderRadius: 140, transform: [{ rotate: '-8deg' }] },
  horizon: { position: 'absolute', bottom: -102, right: -50, width: 280, height: 145, borderRadius: 140, backgroundColor: '#163DB5' },
  bottom: { borderTopWidth: 1, borderColor: '#163DB5', paddingTop: 16, gap: 7 }, tagline: { fontSize: 17, color: '#163DB5', fontWeight: '600' }, loading: { fontSize: 16, color: '#5B675D', lineHeight: 22 },
});
