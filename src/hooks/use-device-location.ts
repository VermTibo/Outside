import { useEffect, useEffectEvent, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Location from 'expo-location';
import { requestJSON, type City } from '@/lib/weather';

async function coordinates() {
  if (Platform.OS === 'web') {
    if (!globalThis.navigator?.geolocation) throw new Error('Location is unavailable in this browser. Choose a city instead.');
    return new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), (error) => reject(new Error(error.code === 1 ? 'Location access is off. Allow it in your browser settings, or choose a city.' : 'Could not find your location. Try again or choose a city.')), { timeout: 15000, maximumAge: 60000, enableHighAccuracy: true });
    });
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Location access is off. Allow it in your device settings, or choose a city.');
  return (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })).coords;
}

export function useDeviceLocation(enabled: boolean, onLocate: (city: City) => void) {
  const notifyLocation = useEffectEvent(onLocate);
  const [city, setCity] = useState<City | null>(null);
  const [message, setMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let busy = false;
    let controller: AbortController | undefined;
    async function update() {
      if (!active || busy) return;
      busy = true;
      setLocating(true);
      setMessage('');
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const coords = await Promise.race([
          coordinates(),
          new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Location took too long. Try again or choose a city.')), 25000); }),
        ]);
        clearTimeout(timer);
        if (!active) return;
        // Weather needs neighbourhood-level coordinates, not a precise street address.
        const latitude = Number(coords.latitude.toFixed(3));
        const longitude = Number(coords.longitude.toFixed(3));
        const current: City = { id: `device:${latitude},${longitude}`, name: 'Current location', country: '', latitude, longitude };
        controller = new AbortController();
        timer = setTimeout(() => controller?.abort(), 12000);
        try {
          const named = await requestJSON(`/api/location?lat=${latitude}&lon=${longitude}`, controller.signal);
          if (typeof named.name === 'string' && named.name.trim()) { current.name = named.name; current.country = typeof named.country === 'string' ? named.country : ''; }
        } catch { /* Coordinates still provide the correct forecast if naming fails. */ }
        if (active) { setCity(current); notifyLocation(current); }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Could not find your location. Choose a city instead.');
      } finally {
        clearTimeout(timer);
        busy = false;
        if (active) setLocating(false);
      }
    }
    void update();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') void update(); });
    return () => { active = false; controller?.abort(); subscription.remove(); };
  }, [enabled, revision]);

  return { city: enabled ? city : null, message: enabled ? message : '', locating: enabled && locating, retry: () => setRevision((value) => value + 1) };
}
