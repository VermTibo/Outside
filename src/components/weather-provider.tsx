import { useTimeZone } from '@/hooks/use-time-zone';
import { zonedDate } from '@/lib/timezones';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Keyboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDeviceLocation } from '@/hooks/use-device-location';
import { restoreWeatherSnapshot } from '@/lib/weather-storage';
import { useProgress } from '@/components/progress-provider';
import { characterLevel, localDay } from '@/lib/progression';
import { BRUSSELS, fetchWeather, findBreak, forecastWindow, localTime, searchCities, upcomingHours, type City, type Weather } from '@/lib/weather';

function useWeatherModel() {
  const { xp, photoDay, quizDay, eveningDay } = useProgress();
  const [restored, setRestored] = useState(false);
  const [heroWidth, setHeroWidth] = useState(280);
  const [showSources, setShowSources] = useState(false);
  const [automaticLocation, setAutomaticLocation] = useState(true);
  const snapshotWrites = useRef(Promise.resolve());
  const preferenceWrites = useRef(Promise.resolve());
  const [city, setCity] = useState<City>(BRUSSELS);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [savedReport, setSavedReport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const searchAbort = useRef<AbortController | null>(null);
  const deviceLocation = useDeviceLocation(restored && automaticLocation, (current) => {
    if (!automaticLocation) return;
    if (city.latitude === current.latitude && city.longitude === current.longitude && city.name === current.name) return;
    setCity(current);
    setWeather(null);
    setSelectedTime(null);
    setLoading(true);
    setError('');
    snapshotWrites.current = snapshotWrites.current.then(() => AsyncStorage.setItem('outside.weather.v1', JSON.stringify({ city: current, weather: null }))).catch(() => {});
  });

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem('outside.weather.v1'), AsyncStorage.getItem('outside.location-mode.v1')]).then(([raw, mode]) => {
      if (active) setAutomaticLocation(mode !== 'manual');
      const saved = restoreWeatherSnapshot(raw);
      if (active && saved) { setCity(saved.city); setWeather(saved.weather); setSavedReport(saved.weather !== null); }
    }).catch(() => {}).finally(() => { if (active) setRestored(true); });
    return () => { active = false; };
  }, []);


  useEffect(() => {
    if (!restored) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 30000);
    fetchWeather(city, controller.signal).then((data) => {
      if (active) {
        setWeather(data); setSavedReport(false); setClock(Date.now()); setError('');
        snapshotWrites.current = snapshotWrites.current.then(() => AsyncStorage.setItem('outside.weather.v1', JSON.stringify({ city, weather: data }))).catch(() => {});
      }
    }).catch((failure) => {
      if (active) setError(failure instanceof Error && failure.name !== 'AbortError' ? failure.message : 'Weather request timed out. Please retry.');
    }).finally(() => {
      clearTimeout(timeout);
      if (active) setLoading(false);
    });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [city, revision, restored]);

  useEffect(() => {
    const clockInterval = setInterval(() => setClock(Date.now()), 60000);
    const refreshWeather = () => {
      if (AppState.currentState !== 'active') return;
      setClock(Date.now());
      setLoading(true);
      setRevision((value) => value + 1);
    };
    const weatherInterval = setInterval(refreshWeather, 10 * 60000);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refreshWeather(); });
    return () => {
      clearInterval(clockInterval);
      clearInterval(weatherInterval);
      subscription.remove();
      searchAbort.current?.abort();
    };
  }, []);

  function useCurrentLocation() {
    setAutomaticLocation(true);
    preferenceWrites.current = preferenceWrites.current.then(() => AsyncStorage.setItem('outside.location-mode.v1', 'auto')).catch(() => {});
    deviceLocation.retry();
    setShowSearch(false);
    Keyboard.dismiss();
  }

  function refresh() {
    setLoading(true);
    setError('');
    setRevision((value) => value + 1);
  }
  function chooseCity(value: City) {
    setAutomaticLocation(false);
    preferenceWrites.current = preferenceWrites.current.then(() => AsyncStorage.setItem('outside.location-mode.v1', 'manual')).catch(() => {});
    searchAbort.current?.abort();
    searchAbort.current = null;
    setSearching(false);
    setCity(value);
    snapshotWrites.current = snapshotWrites.current.then(() => AsyncStorage.setItem('outside.weather.v1', JSON.stringify({ city: value, weather: null }))).catch(() => {});
    setWeather(null);
    setSelectedTime(null);
    setShowSearch(false);
    setResults([]);
    setQuery('');
    setSearchMessage('');
    refresh();
    Keyboard.dismiss();
  }
  function updateQuery(value: string) {
    searchAbort.current?.abort();
    searchAbort.current = null;
    setSearching(false);
    setQuery(value);
    setResults([]);
    setSearchMessage('');
  }
  async function search() {
    searchAbort.current?.abort();
    if (query.trim().length < 2) {
      setSearching(false);
      setSearchMessage('Type at least two letters.');
      return;
    }
    const controller = new AbortController();
    searchAbort.current = controller;
    setSearching(true);
    setResults([]);
    setSearchMessage('');
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const cities = await searchCities(query, controller.signal);
      if (searchAbort.current === controller) {
        setResults(cities);
        if (!cities.length) setSearchMessage('No matching cities. Try a nearby town.');
      }
    } catch (failure) {
      if (searchAbort.current === controller) setSearchMessage(failure instanceof Error && failure.name !== 'AbortError' ? failure.message : 'Search timed out. Please try again.');
    } finally {
      clearTimeout(timeout);
      if (searchAbort.current === controller) setSearching(false);
    }
  }

  const hours = weather ? upcomingHours(weather, clock) : [];
  const best = findBreak(hours);
  const selected = weather?.hours.find((hour) => hour.time === selectedTime && (hour.periodEnd ?? hour.time + weather.intervalHours * 3600) * 1000 > clock) ?? hours[0];
  const timeZone = useTimeZone(weather?.timezone);
  const time = (value: number) => localTime(value, timeZone.displayTimezone);
  const stale = weather !== null && (clock - weather.fetchedAt > 30 * 60000 || (weather.observed && clock - weather.current.time * 1000 > 60 * 60000));
  const level = characterLevel(xp);
  const nextForecast = hours[0];
  const today = localDay();
  const completedActivities = [photoDay, quizDay, eveningDay].filter((day) => day === today).length;
  const sunrise = weather?.sun?.sunrise;
  const sunset = weather?.sun?.sunset;
  const daylightProgress = sunrise && sunset && sunset > sunrise ? Math.max(0, Math.min(1, (clock / 1000 - sunrise) / (sunset - sunrise))) : null;
  const daylightMinutes = sunset ? Math.max(0, Math.ceil((sunset * 1000 - clock) / 60000)) : 0;
  const daylightCaption = sunrise && sunset ? clock < sunrise * 1000 ? `Sunrise at ${time(sunrise)}` : clock >= sunset * 1000 ? 'The sun has set for today' : `${Math.floor(daylightMinutes / 60)}h ${daylightMinutes % 60}m until sunset` : null;
  const amountChart = weather?.source === 'MET Norway';
  const period = (hour: typeof hours[number]) => {
    const zone = timeZone.displayTimezone;
    const start = hour.periodStart ?? hour.time;
    const end = hour.periodEnd ?? hour.time;
    const date = zonedDate(start, zone);
    return `${date} · ${forecastWindow(hour, zone)}${zonedDate(end, zone) !== date ? ' (' + zonedDate(end, zone) + ')' : ''}`;
  };

  return { ...timeZone, restored, heroWidth, setHeroWidth, showSources, setShowSources, automaticLocation, city, weather, savedReport, loading, error, query, setQuery, results, setResults, searching, setSearching, searchMessage, setSearchMessage, showSearch, setShowSearch, selectedTime, setSelectedTime, clock, updateQuery, deviceLocation, useCurrentLocation, refresh, chooseCity, search, hours, best, selected, time, stale, level, nextForecast, today, completedActivities, daylightProgress, daylightCaption, amountChart, period, photoDay };
}

const WeatherContext = createContext<ReturnType<typeof useWeatherModel> | null>(null);
export function WeatherProvider({ children }: { children: ReactNode }) {
  const value = useWeatherModel();
  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}
export function useWeather() {
  const value = useContext(WeatherContext);
  if (!value) throw new Error("WeatherProvider is missing");
  return value;
}
