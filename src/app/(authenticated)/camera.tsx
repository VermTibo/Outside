import { SaveToJournal } from '@/components/sky-journal';
import { useCollection } from '@/components/collection-provider';
import { recordPhoto } from '@/lib/collection';
import { useWeather } from '@/components/weather-provider';
import { resolveTimeZone } from '@/lib/timezones';
import { posterFont, surfaces } from '@/constants/surfaces';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useProgress } from '@/components/progress-provider';
import { BRUSSELS, condition, fetchWeather, forecastWindow, localTime, rainReading, requestJSON, timezoneLabel, upcomingHours, type City, type Weather } from '@/lib/weather';

export default function CameraScreen() {
  const { update } = useCollection();
  const { timeZonePreference } = useWeather();
  const { award, ready: progressReady, message: progressMessage } = useProgress();
  const params = useLocalSearchParams<{ name?: string; latitude?: string; longitude?: string; country?: string }>();
  const city = useMemo<City>(() => {
    const latitude = Number(params.latitude), longitude = Number(params.longitude);
    if (!params.name || !params.latitude || !params.longitude || !Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return BRUSSELS;
    return { id: 0, name: params.name, country: params.country ?? '', latitude, longitude };
  }, [params.name, params.latitude, params.longitude, params.country]);
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(true);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const captureLock = useRef(false);
  const alive = useRef(false);
  const generation = useRef(0);
  const request = useRef<AbortController | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<{ uri: string; base64: string; time: number } | null>(null);
  const [photo, setPhoto] = useState<{ uri: string; time: number } | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const displayTimezone = resolveTimeZone(timeZonePreference, weather?.timezone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);

  useFocusEffect(useCallback(() => {
    alive.current = true; setFocused(true);
    return () => { alive.current = false; generation.current++; request.current?.abort(); setFocused(false); };
  }, []));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state !== 'active') setReady(false);
      else void getPermission().catch(() => {});
    });
    return () => subscription.remove();
  }, [getPermission]);

  function close() {
    generation.current++; request.current?.abort();
    if (router.canGoBack()) router.back(); else router.replace('/');
  }
  async function allowCamera() {
    setPermissionBusy(true); setCameraError('');
    try { await requestPermission(); }
    catch { if (alive.current) setCameraError('Camera permission could not be requested. Please try again.'); }
    finally { if (alive.current) setPermissionBusy(false); }
  }
  async function loadReport() {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setLoading(true); setError(''); setWeather(null);
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const data = await fetchWeather(city, controller.signal);
      if (alive.current && request.current === controller) setWeather(data);
    } catch (failure) {
      if (alive.current && request.current === controller) setError(failure instanceof Error && failure.name !== 'AbortError' ? failure.message : 'Weather request timed out. Please retry.');
    } finally {
      clearTimeout(timeout);
      if (alive.current && request.current === controller) setLoading(false);
    }
  }
  async function capture() {
    if ((!pendingPhoto && (!ready || !camera.current)) || !progressReady || captureLock.current) return;
    captureLock.current = true; setCapturing(true); setCameraError('');
    const currentGeneration = generation.current;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 180000);
    try {
      const picture = pendingPhoto ?? await camera.current?.takePictureAsync({ quality: 0.7, exif: false, base64: true });
      if (!alive.current || currentGeneration !== generation.current) return;
      if (!picture?.uri || !picture.base64) throw new Error('The photo could not be read. Please retake it.');
      // Expo web returns a data URL. Only the image payload belongs in the validation request.
      const base64 = picture.base64.replace(/^data:image\/[\w.+-]+;base64,/i, '');
      const captured = { uri: picture.uri, base64, time: pendingPhoto?.time ?? Date.now() };
      setPendingPhoto(captured);
      const result = await requestJSON('/api/validate-sky', controller.signal, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: captured.base64 }) });
      if (!alive.current || currentGeneration !== generation.current) return;
      if (result.valid !== true) throw new Error('Sky could not be confirmed. Please take another photo.');
      award('photo');
      update(data => recordPhoto(data, captured.time));
      setPhoto({ uri: captured.uri, time: captured.time }); setPendingPhoto(null); setReady(false);
      void loadReport();
    } catch (failure) {
      if (alive.current && currentGeneration === generation.current) setCameraError(failure instanceof Error && failure.name !== 'AbortError' ? failure.message : 'Photo validation timed out. Please try again.');
    } finally {
      clearTimeout(timeout);
      captureLock.current = false;
      if (alive.current) setCapturing(false);
    }
  }
  function retake() {
    generation.current++; request.current?.abort(); request.current = null;
    setPhoto(null); setPendingPhoto(null); setWeather(null); setError(''); setCameraError(''); setLoading(false); setReady(false);
  }
  const hour = weather ? upcomingHours(weather, weather.fetchedAt)[0] : undefined;

  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back to weather" style={styles.back} onPress={close}><Text style={styles.backText}>Back</Text></Pressable><Text style={styles.label}>OUTSIDE / SKY REPORT</Text></View>
    {photo ? <ScrollView contentContainerStyle={styles.report}>
      <Text accessibilityRole="header" style={styles.title}>Your sky photo</Text>
      <Text style={styles.city}>{city.name}{city.country ? `, ${city.country}` : ''}</Text>
      <Image source={{ uri: photo.uri }} accessibilityLabel="Your captured weather photo" style={styles.photo} resizeMode="cover" />
      <Text style={styles.caption}>YOUR PHOTO · {weather ? localTime(photo.time / 1000, displayTimezone) : 'JUST CAPTURED'} · SKY VERIFIED</Text>
      {loading && <View accessibilityLiveRegion="polite" style={styles.loading}><ActivityIndicator color="#163DB5" /><Text style={styles.body}>Fetching the weather for {city.name}…</Text></View>}
      {!!error && <View accessibilityLiveRegion="polite" style={styles.error}><Text style={styles.body}>{error}</Text><Pressable accessibilityRole="button" style={styles.secondary} onPress={() => void loadReport()}><Text style={styles.secondaryText}>Retry weather</Text></Pressable></View>}
      {weather && <View style={[surfaces.card, styles.readings]}>
        <Text style={styles.label}>{weather.observed ? 'CURRENT WEATHER' : 'LATEST FORECAST'} / {city.name.toUpperCase()}</Text>
        <Text style={styles.temperature}>{Math.round(weather.current.temperature)}°C</Text>
        <Text style={styles.condition}>{condition(weather.current.code)}</Text>
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.metricLabel}>FEELS LIKE</Text><Text style={styles.metricValue}>{weather.current.feels === null ? '—' : Math.round(weather.current.feels)}°</Text></View>
          <View style={styles.metric}><Text style={styles.metricLabel}>WIND</Text><Text style={styles.metricValue}>{Math.round(weather.current.wind)}<Text style={styles.unit}> km/h</Text></Text></View>
          <View style={styles.metric}><Text style={styles.metricLabel}>PRECIPITATION</Text><Text style={styles.metricValue}>{hour ? rainReading(hour) : '—'}</Text></View>
        </View>
        <Text style={styles.dataNote}>{weather.observed ? 'Observed at ' : 'Forecast for '}{localTime(weather.current.time, displayTimezone)}. {hour ? `Precipitation forecast ${forecastWindow(hour, displayTimezone)}.` : 'Precipitation forecast unavailable.'}{ '\n' }Times in {timezoneLabel(displayTimezone)}.</Text>
      </View>}
      <View style={styles.explanation}><Text style={styles.explanationTitle}>Sky verified</Text><Text style={styles.body}>Weather from {weather?.source ?? 'the weather service'} for {city.name}.</Text></View>
      {!loading && <SaveToJournal key={photo.time} photo={photo} place={[city.name, city.country].filter(Boolean).join(', ')} weather={weather} />}
      {!!progressMessage && <Text accessibilityLiveRegion="polite" style={styles.body}>{progressMessage}</Text>}
      <Pressable accessibilityRole="button" style={({ pressed }) => [surfaces.button, styles.primary, pressed && surfaces.pressed]} onPress={retake}><Text style={styles.primaryText}>Take another picture</Text></Pressable>
      <Pressable accessibilityRole="button" style={styles.secondary} onPress={close}><Text style={styles.secondaryText}>Back to the forecast</Text></Pressable>
    </ScrollView> : <ScrollView contentContainerStyle={styles.capturePage}>
      <Text accessibilityRole="header" style={styles.title}>Photograph the sky</Text>
      <Text style={styles.city}>Report for {city.name} · change city on the home screen</Text>
      <Text style={styles.body}>Fill the frame with sky. Your photo is sent to the app server for validation.</Text>
      <View style={styles.viewfinder}>
        {pendingPhoto ? <Image source={{ uri: pendingPhoto.uri }} accessibilityLabel="Photo waiting for sky verification" style={StyleSheet.absoluteFill} resizeMode="contain" /> : !permission ? <ActivityIndicator color="#F6C749" /> : !permission.granted ? <View style={styles.permission}>
          <Text style={styles.permissionTitle}>Camera access</Text>
          <Text style={styles.permissionText}>Allow camera access to take a photo. Your photo is sent to the app server when you tap Check sky.</Text>
          {permission.canAskAgain ? <Pressable accessibilityRole="button" disabled={permissionBusy} accessibilityState={{ disabled: permissionBusy, busy: permissionBusy }} style={({ pressed }) => [surfaces.button, styles.primary, pressed && surfaces.pressed]} onPress={() => void allowCamera()}><Text style={styles.primaryText}>{permissionBusy ? 'Requesting…' : 'Allow camera'}</Text></Pressable> : <><Text style={styles.permissionText}>{Platform.OS === 'web' ? 'Enable camera access in your browser’s site settings, then reload.' : 'Camera access is off. Enable it in Settings, then return here.'}</Text>{Platform.OS !== 'web' && <Pressable accessibilityRole="button" style={({ pressed }) => [surfaces.button, styles.primary, pressed && surfaces.pressed]} onPress={() => void Linking.openSettings().catch(() => setCameraError('Open Settings manually to enable camera access.'))}><Text style={styles.primaryText}>Open Settings</Text></Pressable>}</>}
        </View> : focused && foreground ? <>
          <CameraView key={cameraKey} ref={camera} style={StyleSheet.absoluteFill} facing="back" mode="picture" flash="off" autofocus="on" onCameraReady={() => { setReady(true); setCameraError(''); }} onMountError={() => { setReady(false); setCameraError('Camera unavailable. Close other camera apps and retry on your phone.'); }} />
          <View pointerEvents="none" style={styles.frame}><View style={styles.frameCorner} /><Text style={styles.frameLabel}>FRAME THE SKY</Text><View style={[styles.frameCorner, styles.bottomCorner]} /></View>
        </> : <Text style={styles.permissionText}>Camera paused</Text>}
      </View>
      {!!cameraError && <View accessibilityLiveRegion="polite"><Text style={styles.errorText}>{cameraError}</Text>{permission?.granted && !pendingPhoto && !ready && <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => { setCameraError(''); setReady(false); setCameraKey((value) => value + 1); }}><Text style={styles.secondaryText}>Restart camera</Text></Pressable>}</View>}
      <Pressable accessibilityRole="button" accessibilityLabel={pendingPhoto ? 'Retry sky verification' : 'Take photo and verify sky'} accessibilityState={{ busy: capturing, disabled: (!pendingPhoto && !ready) || capturing || !progressReady }} disabled={(!pendingPhoto && !ready) || capturing || !progressReady} onPress={() => void capture()} style={({ pressed }) => [surfaces.button, styles.shutter, ((!pendingPhoto && !ready) || capturing || !progressReady) && styles.disabled, pressed && surfaces.pressed]}>{capturing ? <Text style={styles.shutterText}>Checking sky…</Text> : <Text style={styles.shutterText}>{pendingPhoto ? 'Retry sky check' : 'Check sky'}</Text>}</Pressable>
      {pendingPhoto && !capturing && <Pressable accessibilityRole="button" style={styles.secondary} onPress={retake}><Text style={styles.secondaryText}>Retake photo</Text></Pressable>}
    </ScrollView>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4EBD3' }, header: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#CCD0C2' }, back: { minHeight: 48, justifyContent: 'center', paddingRight: 16 }, backText: { color: '#163DB5', fontSize: 16 }, label: { flexShrink: 1, fontSize: 16, letterSpacing: 1, color: '#172B49' },
  capturePage: { flexGrow: 1, padding: 20, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }, title: { fontFamily: posterFont, fontSize: 40, lineHeight: 48, fontWeight: '700', letterSpacing: -2, color: '#163DB5' }, city: { fontSize: 16, color: '#4B5668', lineHeight: 24 }, body: { fontSize: 16, color: '#4B5668', lineHeight: 24 },
  viewfinder: { borderRadius: 12, borderWidth: 1, borderColor: '#D8DDE7', flexGrow: 1, flexShrink: 0, minHeight: 240, backgroundColor: '#172B49', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }, permission: { padding: 22, gap: 14, width: '100%' }, permissionTitle: { fontSize: 25, color: '#F6C749', fontWeight: '600' }, permissionText: { color: '#F4EBD3', fontSize: 16, lineHeight: 24 }, primary: { backgroundColor: '#F5E6B8', minHeight: 54, padding: 16, justifyContent: 'center', alignItems: 'center' }, primaryText: { color: '#172B49', fontSize: 16, lineHeight: 24, textAlign: 'center', fontWeight: '600' },
  frame: { ...StyleSheet.absoluteFill, margin: 22, justifyContent: 'center', alignItems: 'center' }, frameCorner: { position: 'absolute', left: 0, top: 0, width: 30, height: 30, borderLeftWidth: 2, borderTopWidth: 2, borderColor: '#F6C749' }, bottomCorner: { left: undefined, top: undefined, right: 0, bottom: 0, transform: [{ rotate: '180deg' }] }, frameLabel: { borderRadius: 8, color: '#FFFFFF', backgroundColor: '#172B49CC', padding: 8, fontSize: 16, letterSpacing: 2 }, shutter: { minHeight: 58, paddingVertical: 16, backgroundColor: '#163DB5', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 }, shutterText: { color: '#F4EBD3', fontSize: 16, fontWeight: '600' }, disabled: { opacity: 0.5 },
  report: { padding: 20, gap: 16, width: '100%', maxWidth: 760, alignSelf: 'center' }, photo: { borderRadius: 12, borderWidth: 1, borderColor: '#D8DDE7', width: '100%', aspectRatio: 1.15, backgroundColor: '#CCD0C2' }, caption: { color: '#656C5B', fontSize: 16, letterSpacing: 0.7 }, loading: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center', paddingVertical: 20 }, error: { borderRadius: 12, backgroundColor: '#F9E7DC', padding: 16 }, errorText: { color: '#AD451E', fontSize: 16, lineHeight: 24 }, secondary: { minHeight: 48, justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: '#163DB5', fontSize: 16 }, readings: { borderRadius: 12, backgroundColor: '#F5E6B8', padding: 20 }, temperature: { fontFamily: posterFont, color: '#172B49', fontSize: 67, letterSpacing: -4, marginTop: 10 }, condition: { color: '#172B49', fontSize: 22, fontWeight: '600' }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, borderTopWidth: 1, borderColor: '#DDD1AE', marginTop: 20, paddingTop: 16 }, metric: { minWidth: 65, gap: 8 }, metricLabel: { fontSize: 16, letterSpacing: 0.5, color: '#495125' }, metricValue: { fontSize: 25, color: '#172B49' }, unit: { fontSize: 16 }, dataNote: { color: '#495125', fontSize: 16, lineHeight: 24, marginTop: 18 }, explanation: { gap: 7 }, explanationTitle: { fontSize: 17, color: '#172B49', fontWeight: '600' },
});
