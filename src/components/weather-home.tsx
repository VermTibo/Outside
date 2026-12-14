import { FavouriteCities } from '@/components/favourite-cities';
import { WeekForecast } from '@/components/week-forecast';
import { forecastExplanation } from '@/lib/forecast-explanation';
import { TimeZoneSelector } from '@/components/time-zone-selector';
import { WeatherBackdrop } from '@/components/weather-backdrop';
import { WeatherFreshness } from '@/components/weather-freshness';
import { ClothingAdvice } from '@/components/clothing-advice';
import { Disclosure } from '@/components/disclosure';
import { useWeather } from '@/components/weather-provider';
import { OutdoorPlanner } from '@/components/outdoor-planner';
import { OutdoorSummary } from '@/components/outdoor-summary';
import { OutsideMasthead } from '@/components/outside-masthead';
import { layout, posterFont, posterTitle, softColors, surfaces } from '@/constants/surfaces';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SkyJournal } from '@/components/sky-journal';
import { Achievements } from '@/components/achievements';
import { OutdoorStreak } from '@/components/outdoor-streak';
import { BreakTimer } from '@/components/break-timer';
import { Wardrobe } from '@/components/wardrobe';
import { CharacterProgress } from '@/components/character-progress';
import { weatherOutfit } from '@/lib/sunny';
import { FocusSun } from '@/components/focus-sun';
import { EveningReflection } from '@/components/evening-reflection';
import { SkyQuiz } from '@/components/sky-quiz';
import { XP_REWARDS } from '@/lib/progression';
import { zonedDate } from '@/lib/timezones';
import { amountLabel, probabilityLabel, condition, forecastWindow, rainDescription, rainReading, timezoneLabel } from '@/lib/weather';

const ink = '#172B49', paper = '#F4EBD3', blue = '#163DB5', acid = '#F6C749';
const forecastGap = 10;

export function WeatherHome({ page = 'today' }: { page?: 'today' | 'forecast' | 'plan' | 'sunny' }) {
  const { displayTimezone, restored, heroWidth, setHeroWidth, showSources, setShowSources, automaticLocation, city, weather, loading, error, query, results, searching, searchMessage, showSearch, setShowSearch, selectedTime, setSelectedTime, clock, updateQuery, deviceLocation, useCurrentLocation, refresh, chooseCity, search, hours, selected, time, stale, level, nextForecast, today, completedActivities, daylightProgress, daylightCaption, amountChart, period, photoDay } = useWeather();
  const { height, width, fontScale } = useWindowDimensions();
  const largeText = fontScale > 1.3;
  const startDate = selected && zonedDate(selected.periodStart ?? selected.time, displayTimezone);
  const endDate = selected && zonedDate(selected.periodEnd ?? selected.time, displayTimezone);
  const forecastCardWidth = Math.min(Math.max(144, 144 * fontScale), Math.max(144, width - layout.gutter * 2));
  const homeSunnySize = Math.max(200, Math.min(290, heroWidth - 80, height * 0.33));
  const longestCityWord = Math.max(1, ...city.name.trim().split(/\s+/).map(word => word.length));
  const cityFontSize = Math.max(24, Math.min(44, (heroWidth - layout.gutter * 2) / (longestCityWord * 0.76)));
  const isHome = page === 'today';
  const insets = useSafeAreaInsets();
  const sceneHeight = useRef(Infinity);
  const pageScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const forecastHeading = useRef<ComponentRef<typeof View>>(null);
  const forecastTop = useRef(0);
  const hourStrip = useRef<ComponentRef<typeof ScrollView>>(null);
  const stripViewport = useRef({ x: 0, width: 0 });
  const cardStride = forecastCardWidth + forecastGap;

  function selectHour(index: number) {
    setSelectedTime(hours[index].time);
    const { x, width } = stripViewport.current;
    if (!width) return;

    // Reveal a card tapped at either edge without moving cards already in view.
    const left = layout.gutter + index * cardStride;
    const right = left + forecastCardWidth;
    if (left < x) {
      hourStrip.current?.scrollTo({ x: left - layout.gutter, animated: false });
    } else if (right > x + width) {
      hourStrip.current?.scrollTo({ x: right + layout.gutter - width, animated: false });
    }
  }

  function showForecast(time: number) {
    setSelectedTime(time);
    const reveal = (y: number) => pageScroll.current?.scrollTo({ y: Math.max(0, y - 16), animated: false });
    // Web layout events only track size, so remeasure after the summary changes height.
    if (Platform.OS === 'web') forecastHeading.current?.measure((_, y) => reveal(y));
    else reveal(forecastTop.current);
    const index = hours.findIndex(hour => hour.time === time);
    if (index >= 0) hourStrip.current?.scrollTo({ x: index * cardStride, animated: false });
  }
  const [homeCloudTop, setHomeCloudTop] = useState(320);
  const [weatherBehindStatusBar, setWeatherBehindStatusBar] = useState(true);
  useFocusEffect(useCallback(() => {
    StatusBar.setStyle(isHome && weatherBehindStatusBar ? 'light' : 'dark');
    return () => StatusBar.setStyle('dark');
  }, [isHome, weatherBehindStatusBar]));

  const locationControls = <>
      {!isHome && <OutsideMasthead title={page === 'forecast' ? 'FORECAST' : page === 'plan' ? 'PLAN' : 'SUNNY'} />}
      {page !== 'sunny' && <View style={[styles.locationRow, !isHome && styles.pageLocationRow, !isHome && largeText && styles.stackedControls]}>
        {!isHome && <Text style={[styles.pageCity, largeText && styles.naturalField]}>{city.name}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={showSearch ? 'Close city search' : 'Change forecast city'} disabled={!restored} accessibilityState={{ expanded: showSearch, disabled: !restored }} onPress={() => setShowSearch(!showSearch)} style={({ pressed }) => [styles.cityButton, isHome && styles.homeCityButton, pressed && surfaces.pressed, !restored && styles.disabledButton]}><Text style={[styles.cityButtonText, isHome && styles.whiteText]}>{showSearch ? 'Close search' : 'Change city'}</Text></Pressable>
      </View>}
      {page !== 'sunny' && automaticLocation && (deviceLocation.locating || deviceLocation.message || (showSearch && deviceLocation.city)) && <View accessibilityLiveRegion="polite" style={styles.locationStatus}>
        <Text style={styles.statusCopy}>{deviceLocation.locating ? 'Finding your location…' : deviceLocation.message || (deviceLocation.city ? 'Using your current location' : '')}</Text>
        {!!deviceLocation.message && <Pressable accessibilityRole="button" onPress={deviceLocation.retry} style={styles.textButton}><Text style={styles.link}>Retry location</Text></Pressable>}
      </View>}
      {page !== 'sunny' && showSearch && <View style={styles.searchPanel}>
        <Pressable accessibilityRole="button" disabled={automaticLocation && deviceLocation.locating} accessibilityState={{ disabled: automaticLocation && deviceLocation.locating, busy: automaticLocation && deviceLocation.locating }} onPress={useCurrentLocation} style={styles.textButton}><Text style={styles.link}>{automaticLocation && deviceLocation.locating ? 'Finding your location…' : 'Use my current location'}</Text></Pressable>
        <Text style={styles.sectionTitle}>Where are you heading?</Text>
        <View style={[styles.searchRow, largeText && styles.stackedControls]}>
          <TextInput autoFocus style={[styles.input, largeText && styles.naturalField]} value={query} onChangeText={updateQuery} placeholder="City or town" placeholderTextColor="#586475" accessibilityLabel="City or town" autoCorrect={false} returnKeyType="search" onSubmitEditing={() => void search()} />
          <Pressable accessibilityRole="button" accessibilityLabel="Search cities" accessibilityState={{ busy: searching }} style={({ pressed }) => [surfaces.button, styles.searchSubmit, pressed && surfaces.pressed]} onPress={() => void search()}>{searching ? <ActivityIndicator color={paper} /> : <Text style={styles.whiteText}>Find</Text>}</Pressable>
        </View>
        {!!searchMessage && <Text accessibilityLiveRegion="polite" style={styles.copy}>{searchMessage}</Text>}
        {results.map((result) => <Pressable accessibilityRole="button" key={result.id} onPress={() => chooseCity(result)} style={styles.result}><Text style={styles.location}>{result.name}</Text><Text style={styles.copy}>{[result.region, result.country].filter(Boolean).join(', ')}</Text></Pressable>)}
        <FavouriteCities />
      </View>}
  </>;

  return <SafeAreaView edges={isHome ? ['left', 'right'] : ['top', 'left', 'right']} style={styles.safe}>
    <ScrollView ref={pageScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="never" contentContainerStyle={[styles.page, isHome && styles.homePage]} scrollEventThrottle={32}
      onScroll={isHome ? ({ nativeEvent }) => setWeatherBehindStatusBar(nativeEvent.contentOffset.y < sceneHeight.current - insets.top) : undefined}
      refreshControl={<RefreshControl refreshing={loading && weather !== null} onRefresh={refresh} tintColor={isHome ? paper : blue} progressViewOffset={isHome ? insets.top : 0} />}>
      {!isHome && locationControls}

      {page === 'today' && <View onLayout={({ nativeEvent }) => setHeroWidth(nativeEvent.layout.width)} style={[surfaces.card, styles.hero]}>
        <View onLayout={({ nativeEvent }) => { sceneHeight.current = nativeEvent.layout.height; }} style={[styles.todayScene, { paddingTop: insets.top + 8 }]}>
          <WeatherBackdrop sun={weather?.sun} now={clock} code={weather?.current.code} daylight={weather?.current.daylight} cloudTop={homeCloudTop} />
          <View pointerEvents="none" style={styles.todayShade} />
          {locationControls}
          <View style={styles.weatherHeading}><Text style={styles.heroLabel}>{weather?.observed === false ? 'Forecast' : 'Current weather'}</Text><Text style={[styles.heroLabel, styles.alignRight]}>{loading ? 'Updating…' : weather ? `${weather.observed ? 'Observed' : 'Forecast'} ${time(weather.current.time)}` : 'Unavailable'}</Text></View>
          <Text accessibilityRole="header" adjustsFontSizeToFit={!largeText} minimumFontScale={0.5} numberOfLines={largeText ? undefined : 2} style={[styles.cityTitle, { fontSize: cityFontSize, lineHeight: cityFontSize * 1.2 }]}>{city.name}</Text>
          <View style={styles.todayFocalRow}>
            <Text accessibilityLabel={weather ? `${Math.round(weather.current.temperature)} degrees Celsius` : 'Temperature unavailable'} adjustsFontSizeToFit minimumFontScale={0.65} numberOfLines={1} style={styles.temperature}>{weather ? Math.round(weather.current.temperature) : '—'}°</Text>
          </View>
          <View onLayout={({ nativeEvent }) => setHomeCloudTop(nativeEvent.layout.y + 16)} style={styles.todayCharacter}><FocusSun outfit={weatherOutfit(weather?.current)} level={level} size={homeSunnySize} /></View>
          <View style={styles.conditions}>
            <Text style={styles.condition}>{weather ? condition(weather.current.code) : loading ? 'Reading the sky…' : 'No reading yet'}</Text>
            {weather?.current.feels != null && <Text style={styles.feels}>Feels like {Math.round(weather.current.feels)}°C</Text>}
          </View>
        </View>
        {weather && <View style={styles.heroMetrics}>
          <View style={[styles.homeMetric, largeText && styles.fullWidthMetric]}><Text style={[styles.label, styles.homeMetricLabel]}>WIND</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.metricValue}>{Math.round(weather.current.wind)} <Text style={styles.label}>km/h</Text></Text></View>
          {nextForecast && <View style={[styles.homeMetric, largeText && styles.fullWidthMetric]}><Text style={[styles.label, styles.homeMetricLabel]}>PRECIPITATION</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.metricValue}>{rainReading(nextForecast)}</Text><Text style={styles.copy}>{period(nextForecast)}</Text></View>}
        </View>}
        <View style={styles.heroFooter}><Text style={styles.todayFooterLabel}>{weather ? `${weather.current.daylight ? 'DAYLIGHT' : 'AFTER DARK'} IN ${city.name.toUpperCase()}` : 'CHECKING WEATHER'}</Text><Pressable accessibilityRole="button" disabled={loading} accessibilityState={{ disabled: loading, busy: loading }} onPress={refresh} style={styles.refreshButton}><Text style={[styles.link, { color: blue }]}>{loading ? 'Updating…' : 'Refresh'}</Text></Pressable></View>
      </View>

      }
      {page !== 'sunny' && <WeatherFreshness />}
      {page !== 'sunny' && !!error && <View accessibilityLiveRegion="polite" style={styles.error}><Text style={styles.errorText}>{error}{weather ? ' Showing the last fetched report.' : ''}</Text><Pressable accessibilityRole="button" onPress={refresh} style={styles.textButton}><Text style={styles.link}>Retry weather</Text></Pressable></View>}
      {page !== 'sunny' && stale && <Pressable accessibilityRole="button" onPress={refresh} style={styles.textButton}><Text style={styles.copy}>This weather report may be outdated. Tap to refresh.</Text></Pressable>}
      {page === 'forecast' && <>
      <TimeZoneSelector />
      <OutdoorSummary onShowForecast={showForecast} />
      <View ref={forecastHeading} onLayout={({ nativeEvent }) => { forecastTop.current = nativeEvent.layout.y; }} style={styles.sectionHead}><Text style={styles.label}>RAIN & FORECAST</Text><Text style={[styles.label, styles.alignRight]}>NEXT 12 HOURS</Text></View>
      <View style={[surfaces.card, styles.window]}>
        <Text style={styles.label}>{selectedTime !== null && selected?.time === selectedTime ? 'SELECTED FORECAST PERIOD' : 'NEXT FORECAST PERIOD'}</Text>
        {selected && <Text style={styles.copy}>{startDate === endDate ? startDate : `${startDate} – ${endDate}`}</Text>}
        <Text style={styles.windowTime}>{selected ? forecastWindow(selected, displayTimezone) : loading ? 'Loading forecast…' : 'No forecast yet'}</Text>
        {selected && <Text style={styles.windowCopy}>{condition(selected.code)} · {Math.round(selected.temperature)}°C{'\n'}Wind {Math.round(selected.wind)} km/h · {selected.daylight ? 'Daylight' : 'After dark'}</Text>}
        {selected && weather && <View style={styles.rainDetails}>
          <View style={[styles.metricColumn, largeText && styles.fullWidthMetric]}><Text style={[styles.label, styles.metricLabel]}>{selected.rain !== null ? 'PRECIPITATION CHANCE' : 'PRECIPITATION'}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.rainValue}>{rainReading(selected)}</Text></View>
          {selected.rain !== null && selected.rainAmount !== null && <View style={[styles.metricColumn, largeText && styles.fullWidthMetric]}><Text style={[styles.label, styles.metricLabel]}>{weather.source === 'OpenWeatherMap' ? 'RAIN AMOUNT' : 'PRECIPITATION AMOUNT'}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.rainValue}>{amountLabel(selected.rainAmount)}</Text></View>}
        </View>}
      </View>
      {!!hours.length && <>
        <ScrollView
          ref={hourStrip}
          horizontal
          style={styles.hourStrip}
          contentContainerStyle={styles.hours}
          onLayout={({ nativeEvent }) => { stripViewport.current.width = nativeEvent.layout.width; }}
          onScroll={({ nativeEvent }) => { stripViewport.current.x = nativeEvent.contentOffset.x; }}
          scrollEventThrottle={32}
          showsHorizontalScrollIndicator={false}
        >
          {hours.map((hour, index) => {
            const active = selected?.time === hour.time;
            const chartValue = amountChart ? hour.rainAmount : hour.rain;
            const chartText = chartValue === null ? '—' : amountChart ? amountLabel(chartValue) : probabilityLabel(chartValue);
            return <Pressable key={hour.time} accessibilityRole="button" accessibilityLabel={`${period(hour)}, ${rainDescription(hour)}, ${Math.round(hour.temperature)} degrees Celsius, ${condition(hour.code)}, wind ${Math.round(hour.wind)} kilometres per hour, ${hour.daylight ? 'daylight' : 'after dark'}`} accessibilityState={{ selected: active }} onPress={() => selectHour(index)} style={({ pressed }) => [surfaces.button, styles.hour, { width: forecastCardWidth }, active && styles.activeHour, pressed && surfaces.pressed]}>
              <Text style={[styles.hourTime, active && styles.whiteText]}>{period(hour)}</Text>
              <View style={styles.barTrack}><View style={{ width: 24, height: Math.max(0, Math.min(100, (chartValue ?? 0) * (amountChart ? 20 : 1))) * 0.48, backgroundColor: active ? acid : blue }} /></View>
              <Text style={[styles.rain, active && styles.whiteText]}>{chartText}</Text><Text style={[styles.copy, active && styles.whiteText]}>{Math.round(hour.temperature)}°</Text>
            </Pressable>;
          })}
        </ScrollView>
        {selectedTime !== null && <Pressable accessibilityRole="button" onPress={() => { setSelectedTime(null); hourStrip.current?.scrollTo({ x: 0, animated: false }); }} style={styles.textButton}><Text style={styles.link}>Next forecast</Text></Pressable>}
      </>}
      <Text style={styles.copy}>Select a period for details.</Text>
      {restored && <WeekForecast key={[city.latitude, city.longitude, weather?.fetchedAt, weather && zonedDate(clock / 1000, weather.timezone)].join('/')} latitude={city.latitude} longitude={city.longitude} />}
      {selected && <Disclosure title="What these numbers mean">{forecastExplanation(selected).slice(1).map(text => <Text key={text} style={styles.copy}>{text}</Text>)}</Disclosure>}
      <Disclosure title="Understanding the forecast"><Text style={styles.legend}>{weather?.source === 'MET Norway' ? 'PRECIPITATION · MM PER PERIOD · BARS CAPPED AT 5 MM' : 'BAR HEIGHT = PRECIPITATION CHANCE'}</Text>
      <Text style={styles.copy}>Taller bars mean {amountChart ? 'more predicted precipitation, capped at 5 mm' : 'a higher chance of precipitation'}. A dash means data is missing.</Text>
      <Text style={styles.copy}>Each column covers the displayed forecast period. Temperature and wind describe a forecast point; precipitation describes the full period. These are predictions, so conditions can change within a period.</Text>
      <Text style={styles.copy}>Wind is shown in km/h, not gust speed. The temperature is air temperature; the feels-like reading on Today is a separate measure when supplied.</Text>
      {weather && <Text style={styles.copy}>Report fetched {Math.max(0, Math.floor((clock - weather.fetchedAt) / 60000))} minutes ago. Source: {weather.source}. {stale ? 'This report is outdated; refresh before relying on it.' : 'Pull down to request an update.'}</Text>}
      <Text style={styles.method}>{weather?.source ?? 'OpenWeatherMap'} · Forecast probability, not a guarantee. All times in {timezoneLabel(displayTimezone)}.</Text></Disclosure>

      </>}
      {page === 'today' && <><ClothingAdvice /><OutdoorSummary /></>}
      {page === 'plan' && <OutdoorPlanner />}
      {page === 'forecast' && <Disclosure title="Daylight & sun times"><View style={[surfaces.card, styles.daylightCard]}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.dayIllustration}>
          <View style={styles.dayArc} /><View style={styles.daySun} /><View style={styles.dayHorizon} />
        </View>
        <Text style={styles.label}>DAYLIGHT IN {city.name.toUpperCase()}</Text>
        <View style={styles.row}>
          <View><Text style={styles.copy}>Sunrise</Text><Text style={styles.sunTime}>{weather?.sun?.sunrise ? time(weather.sun.sunrise) : '—'}</Text></View>
          <View style={styles.sunsetColumn}><Text style={styles.copy}>Sunset</Text><Text style={styles.sunTime}>{weather?.sun?.sunset ? time(weather.sun.sunset) : '—'}</Text></View>
        </View>
        {daylightProgress !== null && <View accessible accessibilityLabel={daylightCaption ?? 'Daylight'} style={styles.dayTrack}><View style={[styles.dayFill, { width: `${daylightProgress * 100}%` }]} /></View>}
        {!!daylightCaption && <Text style={styles.copy}>{daylightCaption}</Text>}
        {!!weather?.sunError && <Text style={styles.errorText}>{weather.sunError}</Text>}
        {weather?.sun && (weather.sun.sunrise === null || weather.sun.sunset === null) && <Text style={styles.copy}>Some sun events do not occur here today.</Text>}
        <Pressable accessibilityRole="link" style={styles.textButton} onPress={() => void Linking.openURL('https://sunrise-sunset.org/')}><Text style={styles.link}>Sun times by Sunrise-Sunset.org</Text></Pressable>
      </View></Disclosure>
      }
      {page === 'sunny' && <>
      <View style={styles.sunnyPoster}>
        <WeatherBackdrop sun={weather?.sun} now={clock} code={weather?.current.code} daylight={weather?.current.daylight} />
        <View pointerEvents="none" style={styles.sunnyShade} />
        <View style={styles.sunnyStage}>
          <View style={styles.sunnyCharacter}><FocusSun outfit={weatherOutfit(weather?.current)} level={level} size={260} /></View>
        </View>
        <Text style={styles.sunnyHint}>Tap to say hello. Rub gently for a smile.</Text>
      </View>
      <CharacterProgress />
      <OutdoorStreak now={clock} />
      <Wardrobe level={level} />
      <Achievements />
      <View style={styles.sectionHead}><Text style={styles.label}>SUNNY’S ACTIVITIES</Text><Text style={[styles.label, styles.alignRight]}>{completedActivities}/3 DAILY REWARDS</Text></View>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/camera', params: { name: city.name, country: city.country, latitude: String(city.latitude), longitude: String(city.longitude) } })} style={({ pressed }) => [surfaces.button, styles.cameraButton, pressed && surfaces.pressed]}>
        <Text style={styles.cameraTitle}>Photograph the sky</Text><Text style={styles.copy}>{photoDay === today ? 'Today’s XP collected · take another photo' : `Daily +${XP_REWARDS.photo} XP`}</Text>
      </Pressable>
      <Disclosure title="Sky photo journal" lazy><SkyJournal /></Disclosure>
      <Disclosure title="Outdoor break"><BreakTimer /></Disclosure>
      <Disclosure title="Daily sky quiz"><SkyQuiz key={`quiz-${today}`} /></Disclosure>
      <Disclosure title="Evening reflection"><EveningReflection key={`evening-${today}`} now={clock} /></Disclosure>

      </>}
      {page === 'today' && <TimeZoneSelector />}
      {page !== 'sunny' && <View style={styles.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSources }} onPress={() => setShowSources(!showSources)} style={styles.textButton}><Text style={styles.link}>{showSources ? 'Hide weather sources' : 'Weather sources & details'}</Text></Pressable>
        {showSources && <View>
        <Pressable accessibilityRole="link" style={styles.textButton} onPress={() => void Linking.openURL(weather?.sourceUrl ?? 'https://openweathermap.org/')}><Text style={styles.link}>Weather by {weather?.source ?? 'OpenWeatherMap'}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={refresh} style={styles.textButton}><Text style={styles.link}>{loading ? 'Updating…' : weather ? `Fetched ${time(weather.fetchedAt / 1000)} · Refresh` : 'Refresh weather'}</Text></Pressable>
        <Text style={styles.copy}>All times in {timezoneLabel(displayTimezone)}. {weather ? `${weather.observed ? 'Observed' : 'Forecast for'} ${time(weather.current.time)}.` : ''}</Text>
        {weather?.source === 'MET Norway' && <Pressable accessibilityRole="link" style={styles.textButton} onPress={() => void Linking.openURL('https://creativecommons.org/licenses/by/4.0/')}><Text style={styles.link}>MET Norway · CC BY 4.0 · Units converted for display</Text></Pressable>}
        <Pressable accessibilityRole="link" style={styles.textButton} onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')}><Text style={styles.link}>City search fallback © OpenStreetMap contributors · Photon</Text></Pressable>
        </View>}
      </View>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  homePage: { paddingTop: 0 },
  stackedControls: { flexDirection: 'column', alignItems: 'stretch' },
  naturalField: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  fullWidthMetric: { flexBasis: '100%', minWidth: 0 },
  homeMetric: { flex: 1, flexBasis: 140, minWidth: 140, gap: 4 },
  homeMetricLabel: { minHeight: 22 },
  todayScene: { borderBottomLeftRadius: 56, overflow: 'hidden', padding: layout.gutter, paddingBottom: 24 },
  todayShade: { ...StyleSheet.absoluteFill, backgroundColor: '#111D3BAA', backgroundImage: 'linear-gradient(180deg, #111D3B55, #111D3B00 45%, #111D3B70)' },
  todayFocalRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  todayCharacter: { alignItems: 'center', justifyContent: 'center', marginTop: 0 },
  todayFooterLabel: { color: ink, fontSize: 16, lineHeight: 22, flexShrink: 1 },
  sunnyPoster: { borderBottomLeftRadius: 12, borderBottomRightRadius: 12, marginHorizontal: -layout.gutter, backgroundColor: blue, overflow: 'hidden', padding: layout.gutter, paddingBottom: 32, gap: 16 },
  sunnyShade: { ...StyleSheet.absoluteFill, backgroundColor: '#111D3B26', backgroundImage: 'linear-gradient(180deg, #111D3B66 0%, #111D3B00 32%, #111D3BBF 100%)' },
  sunnyStage: { height: 320, alignItems: 'center', justifyContent: 'center' },
  sunnyCharacter: { alignItems: 'center', justifyContent: 'center' },
  sunnyHint: { backgroundColor: '#172B49', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, color: paper, fontSize: 16, lineHeight: 24, textAlign: 'center', alignSelf: 'center', maxWidth: 440 },
  pageHeading: { alignSelf: 'stretch', borderBottomWidth: 2, borderColor: blue, paddingBottom: 18, gap: 8 },
  pageTitle: { fontFamily: posterFont, fontSize: 44, fontWeight: '900', color: blue },
  pageLocationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 16 },
  pageCity: { flex: 1, minWidth: 0, fontSize: 18, lineHeight: 26, color: ink },
  locationStatus: { borderRadius: 10, marginBottom: 20, gap: 4, paddingVertical: 10, paddingHorizontal: 12, borderLeftWidth: 3, borderColor: acid, backgroundColor: '#EEE3C8' },
  statusCopy: { color: ink, fontSize: 16, lineHeight: 22 },
  alignRight: { textAlign: 'right', marginLeft: 'auto' },
  weatherHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 },
  cityTitle: { fontSize: 44, lineHeight: 52, fontWeight: '900', textTransform: 'uppercase', color: paper, textAlign: 'left', letterSpacing: -1, paddingTop: 16, flexShrink: 1 },
  sunsetColumn: { alignItems: 'flex-end' },
  metricLabel: { minHeight: 44, lineHeight: 22 },
  metricColumn: { flex: 1, flexBasis: 130, minWidth: 130, gap: 4 },
  dayIllustration: { height: 100, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 10 },
  dayArc: { position: 'absolute', top: 10, width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: '#A88635' },
  daySun: { width: 78, height: 78, borderRadius: 39, backgroundColor: '#F6C749', backgroundImage: 'linear-gradient(135deg, #FFF2B1, #D7982F)', marginBottom: -16 },
  dayHorizon: { position: 'absolute', bottom: 0, width: '100%', height: 1, backgroundColor: '#A88635' },
  posterArt: { height: 230, marginHorizontal: -24, marginTop: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#75B4D3' },
  refreshButton: { marginLeft: 'auto', minHeight: 44, minWidth: 64, alignItems: 'flex-end', justifyContent: 'center' },
  dayTrack: { borderRadius: 6, height: 10, backgroundColor: '#E9E3D4', overflow: 'hidden' },
  dayFill: { height: '100%', backgroundColor: '#836326' },
  heroMetrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: layout.gap, marginHorizontal: layout.gutter, marginTop: 24, marginBottom: 12, padding: layout.panelPadding, borderRadius: layout.radius, backgroundColor: softColors.surface }, metricValue: { color: blue, fontSize: 26, lineHeight: 34, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 4 }, rainDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 8 }, rainValue: { color: blue, fontSize: 32, lineHeight: 40, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 4 }, breakSpacing: { marginTop: 28 },
  safe: { flex: 1, backgroundColor: paper }, page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 8, paddingBottom: 32 },
  masthead: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 2, borderColor: ink, paddingTop: 9 }, label: { fontSize: 16, lineHeight: 22, letterSpacing: 0.2, color: ink, fontWeight: '500' },
  wordmark: { fontFamily: posterFont, fontSize: 88, lineHeight: 100, fontWeight: '900', letterSpacing: -1, color: blue, width: '100%', textAlign: 'center' },
  locationRow: { alignItems: 'flex-end', marginBottom: 8, gap: 8 }, location: { fontSize: 16, fontWeight: '600', color: ink, flexShrink: 1 },
  cityButton: { minHeight: 48, paddingVertical: 11, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderColor: blue, backgroundColor: softColors.surface, alignItems: 'center', justifyContent: 'center' },
  homeCityButton: { borderColor: '#F4EBD380', backgroundColor: '#172B49' },
  cityButtonText: { color: blue, fontSize: 16, lineHeight: 24, fontWeight: '600' }, disabledButton: { opacity: 0.5 },
  textButton: { minHeight: 44, justifyContent: 'center' }, link: { color: blue, fontSize: 16, lineHeight: 22 }, copy: { fontSize: 16, lineHeight: 24, color: '#4B5668' }, whiteText: { color: paper },
  searchPanel: { borderRadius: layout.radius, gap: 16, padding: layout.panelPadding, marginBottom: 24, backgroundColor: softColors.surface }, sectionTitle: { fontFamily: posterFont, fontSize: 25, letterSpacing: -0.7, color: ink, ...posterTitle }, searchRow: { borderRadius: 10, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: softColors.border }, input: { flex: 1, padding: 13, fontSize: 16, color: ink, minWidth: 0 }, searchSubmit: { minHeight: 48, paddingVertical: 12, borderRadius: 0, backgroundColor: blue, minWidth: 64, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 }, result: { paddingVertical: 12, borderBottomWidth: 1, borderColor: '#CCD0C2', gap: 4 },
  hero: { marginHorizontal: -layout.gutter, backgroundColor: paper, overflow: 'hidden', borderWidth: 0, borderRadius: 0 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }, heroLabel: { fontSize: 16, lineHeight: 22, color: paper, flexShrink: 1 }, headline: { fontSize: 47, lineHeight: 47, letterSpacing: -2.4, fontWeight: '600', color: ink, marginTop: 26 }, heroBottom: { marginTop: 24, marginBottom: 20 }, conditions: { alignItems: 'flex-end', gap: 6, paddingTop: 8 }, temperature: { flex: 1, minWidth: 0, textAlign: 'left', fontFamily: posterFont, fontSize: 104, lineHeight: 120, letterSpacing: -3, color: paper, fontWeight: '900', includeFontPadding: false }, condition: { lineHeight: 30, fontSize: 24, fontWeight: '600', color: paper, textAlign: 'right' }, feels: { lineHeight: 26, fontSize: 18, color: '#F7E7BA', textAlign: 'right' }, character: { alignItems: 'center' }, heroFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingHorizontal: 20, paddingVertical: 6, flexWrap: 'wrap' },
  cameraButton: { borderRadius: layout.radius, padding: layout.panelPadding, backgroundColor: '#F4D9B8', gap: 8, borderWidth: 0 }, cameraTitle: { ...posterTitle, fontSize: 26, lineHeight: 34, color: ink },
  error: { borderRadius: 10, borderWidth: 1, borderColor: '#AD451E', padding: 14, marginTop: 14 }, errorText: { color: '#8C3719', fontSize: 16, lineHeight: 22 },
  sectionHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 32, marginBottom: 16 }, window: { padding: layout.panelPadding, backgroundColor: softColors.blue, gap: 12, borderWidth: 0 }, windowTime: { fontFamily: posterFont, fontSize: 34, lineHeight: 42, letterSpacing: -0.5, color: ink }, windowCopy: { color: ink, fontSize: 16, lineHeight: 24 },
  // Let cards scroll through the page margins. Only the ends of the row need padding.
  hourStrip: { marginHorizontal: -layout.gutter },
  hours: { paddingHorizontal: layout.gutter, paddingTop: 20, paddingBottom: 10, gap: forecastGap },
  hour: { borderRadius: layout.radius, width: 144, paddingHorizontal: 16, paddingVertical: 20, backgroundColor: softColors.surface, borderWidth: 0, gap: 8, alignItems: 'center' }, activeHour: { backgroundColor: blue, borderColor: blue }, hourTime: { flexGrow: 1, minHeight: 44, lineHeight: 22, fontSize: 16, color: ink, textAlign: 'center' }, barTrack: { height: 55, width: 32, alignItems: 'center', justifyContent: 'flex-end', marginTop: 8, marginBottom: 8, borderBottomWidth: 1, borderColor: '#B4B9AA' }, rain: { fontSize: 16, fontWeight: '600', color: blue }, legend: { fontSize: 16, lineHeight: 22, color: '#686C61', marginTop: 12 }, method: { color: '#686C61', fontSize: 16, lineHeight: 22, marginTop: 16, marginBottom: 25 },
  daylightCard: { borderRadius: layout.radius, padding: 0, paddingTop: 8, backgroundColor: 'transparent', borderWidth: 0, marginBottom: 8, gap: 16 }, sunTime: { fontFamily: posterFont, fontSize: 36, lineHeight: 44, color: blue, letterSpacing: -1, fontVariant: ['tabular-nums'], marginTop: 8 },
  footer: { marginTop: 24, borderTopWidth: 1, borderColor: softColors.border, paddingTop: 12 }, footerBrand: { color: blue, fontSize: 27, fontWeight: '900', letterSpacing: -1.5, marginBottom: 10 },
});
