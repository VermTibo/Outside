import { skyColors } from '@/lib/sky-colors';
import type { Weather } from '@/lib/weather';
import { StyleSheet, View } from 'react-native';

export function weatherScene(code?: number) {
  if (code == null) return 'unknown';
  if (code >= 200 && code < 300) return 'storm';
  if (code >= 300 && code < 600) return 'rain';
  if (code >= 600 && code < 700) return 'snow';
  if (code >= 700 && code < 800) return 'mist';
  if (code === 800) return 'clear';
  if (code === 801 || code === 802) return 'partly';
  if (code === 803 || code === 804) return 'cloud';
  return 'unknown';
}

const daytimeSkies = {
  clear: ['#185CE2', '#52D8F3'],
  partly: ['#296BDA', '#75DDEE'],
  cloud: ['#446FC1', '#9FD8ED'],
  rain: ['#33549B', '#6FAEC5'],
  storm: ['#303669', '#777FB7'],
  snow: ['#5486C6', '#DAF5FA'],
  mist: ['#5984AA', '#BEE2DC'],
  unknown: ['#567FB3', '#A1D9E4'],
};

/** Decorative scenery shared by Today and Sunny; never intercepts character taps. */
export function WeatherBackdrop({ code, daylight: reported = true, cloudTop = 28, sun, now }: { sun?: Weather['sun']; now: number; code?: number; daylight?: boolean; cloudTop?: number }) {
  const daylight = sun?.sunrise && sun.sunset ? now >= sun.sunrise * 1000 && now < sun.sunset * 1000 : reported;
  const scene = weatherScene(code);
  const clear = scene === 'clear' || scene === 'partly';
  const clouds = ['partly', 'cloud', 'rain', 'snow', 'storm'].includes(scene);
  const sky = skyColors(daytimeSkies[scene], daylight, sun, now);
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: sky[0], backgroundImage: `linear-gradient(165deg, ${sky[0]}, ${sky[1]})` }]}>
    {clear && <View style={[styles.orb, { backgroundColor: daylight ? '#FFCE50' : '#F1E9C9', width: daylight ? 190 : 75, height: daylight ? 190 : 75, top: daylight ? 22 : 25 }]} />}
    {!daylight && clear && [9, 25, 48, 72, 88].map((left, i) => <View key={left} style={{ position: 'absolute', left: `${left}%`, top: 25 + (i % 3) * 35, width: 3, height: 3, borderRadius: 2, backgroundColor: '#F4EBD3' }} />)}
    {clouds && [0, 1, 2].map(i => <View key={i} style={[styles.cloud, { left: `${i * 36 - 12}%`, top: cloudTop + (i % 2) * 30, opacity: daylight ? 0.72 : 0.3, backgroundColor: scene === 'storm' ? '#A3ADCF' : '#F6FBFF' }]} />)}
    {(scene === 'rain' || scene === 'storm' || scene === 'snow') && Array.from({ length: 20 }, (_, i) => <View key={i} style={{ position: 'absolute', left: `${5 + (i * 17) % 92}%`, top: cloudTop + 72 + (i * 29) % 150, width: scene === 'snow' ? 5 : 2, height: scene === 'snow' ? 5 : 20, borderRadius: 3, backgroundColor: '#EDF3E9', opacity: 0.65, transform: [{ rotate: '18deg' }] }} />)}
    {scene === 'mist' && [65, 110, 160, 210].map(top => <View key={top} style={{ position: 'absolute', top: cloudTop + top - 28, left: '-10%', width: '120%', height: 12, backgroundColor: '#DEE4D5', opacity: 0.35, transform: [{ rotate: '-6deg' }] }} />)}
    <View style={[styles.land, { backgroundColor: daylight ? '#40B7A1' : '#285991' }]} />
    <View style={[styles.land, { left: '30%', bottom: -88, backgroundColor: daylight ? '#197C91' : '#1E3877', transform: [{ rotate: '-12deg' }] }]} />
  </View>;
}
const styles = StyleSheet.create({
  orb: { position: 'absolute', right: '12%', borderRadius: 100 },
  cloud: { position: 'absolute', width: 170, height: 66, borderRadius: 50 },
  land: { position: 'absolute', width: '110%', height: 130, bottom: -80, left: '-25%', transform: [{ rotate: '12deg' }] },
});
