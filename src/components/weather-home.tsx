import { forecastExplanation } from '@/lib/forecast-explanation';
import { TimeZoneSelector } from '@/components/time-zone-selector';
import { WeatherBackdrop } from '@/components/weather-backdrop';
import { Disclosure } from '@/components/disclosure';
import { useWeather } from '@/components/weather-provider';
import { OutdoorPlanner } from '@/components/outdoor-planner';
import { OutsideMasthead } from '@/components/outside-masthead';
import { layout, posterFont, posterTitle, softColors, surfaces } from '@/constants/surfaces';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CharacterProgress } from '@/components/character-progress';
import { FocusSun } from '@/components/focus-sun';
import { EveningReflection } from '@/components/evening-reflection';
import { SkyQuiz } from '@/components/sky-quiz';
import { XP_REWARDS } from '@/lib/progression';
import { amountLabel, probabilityLabel, condition, rainDescription, rainReading, timezoneLabel } from '@/lib/weather';

const ink = '#172B49', paper = '#F4EBD3', blue = '#163DB5', acid = '#F6C749';

export function WeatherHome({ page = 'today' }: { page?: 'today' | 'forecast' | 'plan' | 'sunny' }) {
  const { displayTimezone, restored, heroWidth, setHeroWidth, showSources, setShowSources, automaticLocation, city, weather, loading, error, query, results, searching, searchMessage, showSearch, setShowSearch, selectedTime, setSelectedTime, clock, updateQuery, deviceLocation, useCurrentLocation, refresh, chooseCity, search, hours, best, selected, time, stale, level, nextForecast, today, completedActivities, daylightProgress, daylightCaption, amountChart, period, photoDay } = useWeather();
  const homeSunnySize = Math.max(240, Math.min(340, heroWidth - 72));
  const isHome = page === 'today';
  const insets = useSafeAreaInsets();
  const sceneHeight = useRef(Infinity);
  const [weatherBehindStatusBar, setWeatherBehindStatusBar] = useState(true);
  useFocusEffect(useCallback(() => {
    StatusBar.setStyle(isHome && weatherBehindStatusBar ? 'light' : 'dark');
    return () => StatusBar.setStyle('dark');
  }, [isHome, weatherBehindStatusBar]));

  const locationControls = <>
      <View style={styles.locationRow}>
        {page !== 'sunny' && <Pressable accessibilityRole="button" accessibilityLabel="Change forecast city" disabled={!restored} accessibilityState={{ expanded: showSearch, disabled: !restored }} onPress={() => setShowSearch(!showSearch)} style={styles.textButton}><Text style={[styles.link, isHome && styles.whiteText]}>{showSearch ? 'Close search' : 'Change city'}</Text></Pressable>}
        {!isHome && <OutsideMasthead title={page === 'forecast' ? 'THE FORECAST' : page === 'plan' ? 'GO OUTSIDE' : 'MEET SUNNY'} />}
        {page !== 'today' && page !== 'sunny' && <Text style={styles.pageCity}>{city.name}</Text>}
      </View>
      {page !== 'sunny' && automaticLocation && (deviceLocation.locating || deviceLocation.message || (showSearch && deviceLocation.city)) && <View accessibilityLiveRegion="polite" style={styles.locationStatus}>
        <Text style={styles.statusCopy}>{deviceLocation.locating ? 'Finding your location…' : deviceLocation.message || (deviceLocation.city ? 'Using your current location' : '')}</Text>
        {!!deviceLocation.message && <Pressable accessibilityRole="button" onPress={deviceLocation.retry} style={styles.textButton}><Text style={styles.link}>Retry location</Text></Pressable>}
      </View>}
      {page !== 'sunny' && showSearch && <View style={styles.searchPanel}>
        <Pressable accessibilityRole="button" disabled={automaticLocation && deviceLocation.locating} onPress={useCurrentLocation} style={styles.textButton}><Text style={styles.link}>{automaticLocation && deviceLocation.locating ? 'Finding your location…' : 'Use my current location'}</Text></Pressable>
        <Text style={styles.sectionTitle}>Where are you heading?</Text>
        <View style={styles.searchRow}>
          <TextInput autoFocus style={styles.input} value={query} onChangeText={updateQuery} placeholder="City or town" placeholderTextColor="#74786E" accessibilityLabel="City or town" autoCorrect={false} returnKeyType="search" onSubmitEditing={() => void search()} />
          <Pressable accessibilityRole="button" accessibilityLabel="Search cities" style={({ pressed }) => [surfaces.button, styles.searchSubmit, pressed && surfaces.pressed]} onPress={() => void search()}>{searching ? <ActivityIndicator color={paper} /> : <Text style={styles.whiteText}>Find</Text>}</Pressable>
        </View>
        {!!searchMessage && <Text accessibilityLiveRegion="polite" style={styles.copy}>{searchMessage}</Text>}
        {results.map((result) => <Pressable accessibilityRole="button" key={result.id} onPress={() => chooseCity(result)} style={styles.result}><Text style={styles.location}>{result.name}</Text><Text style={styles.copy}>{[result.region, result.country].filter(Boolean).join(', ')}</Text></Pressable>)}
      </View>}
  </>;

  return <SafeAreaView edges={isHome ? ['left', 'right'] : ['top', 'left', 'right']} style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="never" contentContainerStyle={[styles.page, isHome && styles.homePage]} scrollEventThrottle={32}
      onScroll={isHome ? ({ nativeEvent }) => setWeatherBehindStatusBar(nativeEvent.contentOffset.y < sceneHeight.current - insets.top) : undefined}
      refreshControl={<RefreshControl refreshing={loading && weather !== null} onRefresh={refresh} tintColor={isHome ? paper : blue} progressViewOffset={isHome ? insets.top : 0} />}>
      {!isHome && locationControls}

      {page === 'today' && <View onLayout={({ nativeEvent }) => setHeroWidth(nativeEvent.layout.width)} style={[surfaces.card, styles.hero]}>
        <View onLayout={({ nativeEvent }) => { sceneHeight.current = nativeEvent.layout.height; }} style={[styles.todayScene, { paddingTop: insets.top + 8 }]}>
          <WeatherBackdrop code={weather?.current.code} daylight={weather?.current.daylight} />
          <View pointerEvents="none" style={styles.todayShade} />
          {locationControls}
          <View style={styles.weatherHeading}><Text style={styles.heroLabel}>{weather?.observed === false ? 'LATEST FORECAST' : 'CURRENT WEATHER'}</Text><Text style={[styles.heroLabel, styles.alignRight]}>{loading ? 'UPDATING…' : weather ? `${weather.observed ? 'OBSERVED' : 'FORECAST'} ${time(weather.current.time)}` : 'UNAVAILABLE'}</Text></View>
          <Text accessibilityRole="header" adjustsFontSizeToFit minimumFontScale={0.5} numberOfLines={2} style={styles.cityTitle}>{city.name}</Text>
          <View style={styles.todayFocalRow}>
            <Text adjustsFontSizeToFit minimumFontScale={0.65} numberOfLines={1} style={styles.temperature}>{weather ? Math.round(weather.current.temperature) : '—'}°</Text>
          </View>
          <View style={styles.todayCharacter}><FocusSun level={level} size={homeSunnySize} /></View>
          <View style={styles.conditions}>
            <Text style={styles.condition}>{weather ? condition(weather.current.code) : loading ? 'Reading the sky…' : 'No reading yet'}</Text>
            {weather?.current.feels != null && <Text style={styles.feels}>Feels like {Math.round(weather.current.feels)}°C</Text>}
          </View>
        </View>
        {weather && <View style={styles.heroMetrics}>
          <View style={styles.homeMetric}><Text style={[styles.label, styles.homeMetricLabel]}>WIND</Text><Text style={styles.metricValue}>{Math.round(weather.current.wind)} <Text style={styles.label}>km/h</Text></Text></View>
          {nextForecast && <View style={styles.homeMetric}><Text style={[styles.label, styles.homeMetricLabel]}>PRECIPITATION</Text><Text style={styles.metricValue}>{rainReading(nextForecast)}</Text><Text style={styles.copy}>{period(nextForecast)}</Text></View>}
        </View>}
        <View style={styles.heroFooter}><Text style={styles.todayFooterLabel}>{weather ? `${weather.current.daylight ? 'DAYLIGHT' : 'AFTER DARK'} IN ${city.name.toUpperCase()}` : 'CHECKING WEATHER'}</Text><Pressable accessibilityRole="button" disabled={loading} onPress={refresh} style={styles.refreshButton}><Text style={[styles.link, { color: blue }]}>{loading ? 'Updating…' : 'Refresh'}</Text></Pressable></View>
      </View>

      }
      {page !== 'sunny' && !!error && <View accessibilityLiveRegion="polite" style={styles.error}><Text style={styles.errorText}>{error}{weather ? ' Showing the last fetched report.' : ''}</Text><Pressable accessibilityRole="button" onPress={refresh} style={styles.textButton}><Text style={styles.link}>Retry weather</Text></Pressable></View>}
      {page !== 'sunny' && stale && <Pressable accessibilityRole="button" onPress={refresh} style={styles.textButton}><Text style={styles.copy}>This weather report may be outdated. Tap to refresh.</Text></Pressable>}
      {page === 'forecast' && <>
      <TimeZoneSelector />
      <View style={styles.sectionHead}><Text style={styles.label}>RAIN & FORECAST</Text><Text style={[styles.label, styles.alignRight]}>NEXT 12 HOURS</Text></View>
      <View style={[surfaces.card, styles.window]}>
        <Text style={styles.label}>{selectedTime !== null && selected?.time === selectedTime ? 'SELECTED FORECAST PERIOD' : 'NEXT FORECAST PERIOD'}</Text>
        <Text style={styles.windowTime}>{selected ? period(selected) : loading ? 'Checking…' : 'No forecast yet'}</Text>
        <Text style={styles.windowCopy}>{selected ? `${Math.round(selected.wind)} km/h wind. ${Math.round(selected.temperature)}°C. ${selected.daylight ? 'Still daylight.' : 'After dark.'}` : 'Forecast unavailable.'}</Text>
        {selected && <Text style={styles.windowCopy}>{forecastExplanation(selected)[0]}</Text>}
        {selected && weather && <View style={styles.rainDetails}>
          <View style={styles.metricColumn}><Text style={[styles.label, styles.metricLabel]}>{selected.rain !== null ? 'PRECIPITATION CHANCE' : 'PRECIPITATION'}</Text><Text style={styles.rainValue}>{rainReading(selected)}</Text></View>
          {selected.rain !== null && selected.rainAmount !== null && <View style={styles.metricColumn}><Text style={[styles.label, styles.metricLabel]}>{weather.source === 'OpenWeatherMap' ? 'RAIN AMOUNT' : 'PRECIPITATION AMOUNT'}</Text><Text style={styles.rainValue}>{amountLabel(selected.rainAmount)}</Text></View>}
        </View>}
      </View>
      {!!hours.length && <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hours}>
          {hours.map((hour) => {
            const active = selected?.time === hour.time;
            const chartValue = amountChart ? hour.rainAmount : hour.rain;
            const chartText = chartValue === null ? '—' : amountChart ? amountLabel(chartValue) : probabilityLabel(chartValue);
            return <Pressable key={hour.time} accessibilityRole="button" accessibilityLabel={`${period(hour)}, ${rainDescription(hour)}, ${Math.round(hour.temperature)} degrees`} accessibilityState={{ selected: active }} onPress={() => setSelectedTime(hour.time)} style={({ pressed }) => [surfaces.button, styles.hour, active && styles.activeHour, pressed && surfaces.pressed]}>
              <Text style={[styles.hourTime, active && styles.whiteText]}>{period(hour)}</Text>
              <View style={styles.barTrack}><View style={{ width: 24, height: Math.max(0, Math.min(100, (chartValue ?? 0) * (amountChart ? 20 : 1))) * 0.48, backgroundColor: active ? acid : blue }} /></View>
              <Text style={[styles.rain, active && styles.whiteText]}>{chartText}</Text><Text style={[styles.copy, active && styles.whiteText]}>{Math.round(hour.temperature)}°</Text>
            </Pressable>;
          })}
        </ScrollView>
        {selectedTime !== null && <Pressable accessibilityRole="button" onPress={() => setSelectedTime(null)} style={styles.textButton}><Text style={styles.link}>Next forecast</Text></Pressable>}
      </>}
      <Text style={styles.copy}>Tap a forecast period to see its conditions. Taller bars mean {amountChart ? 'more predicted precipitation, with the chart capped at 5 mm' : 'a higher chance of precipitation'}. A dash means data is missing.</Text>
      {selected && <Disclosure title="What these numbers mean">{forecastExplanation(selected).slice(1).map(text => <Text key={text} style={styles.copy}>{text}</Text>)}</Disclosure>}
      <Disclosure title="Understanding the forecast"><Text style={styles.legend}>{weather?.source === 'MET Norway' ? 'PRECIPITATION · MM PER PERIOD · BARS CAPPED AT 5 MM' : 'BAR HEIGHT = PRECIPITATION CHANCE'}</Text>
      <Text style={styles.copy}>Each column covers the displayed forecast period. Temperature and wind describe a forecast point; precipitation describes the full period. These are predictions, so conditions can change within a period.</Text>
      <Text style={styles.copy}>Wind is shown in km/h, not gust speed. The temperature is air temperature; the feels-like reading on Today is a separate measure when supplied.</Text>
      {weather && <Text style={styles.copy}>Report fetched {Math.max(0, Math.floor((clock - weather.fetchedAt) / 60000))} minutes ago. Source: {weather.source}. {stale ? 'This report is outdated; refresh before relying on it.' : 'Pull down to request an update.'}</Text>}
      <Text style={styles.method}>{weather?.source ?? 'OpenWeatherMap'} · Forecast probability, not a guarantee. All times in {timezoneLabel(displayTimezone)}.</Text></Disclosure>
      {best && <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => setSelectedTime(best.time)}><Text style={styles.link}>Suggested outdoor time · {period(best)}</Text></Pressable>}

      </>}
      {page === 'today' && <Text style={[styles.copy, { marginTop: 12, textAlign: 'center' }]}>Tap Sunny for a hop, or rub him side to side.</Text>}
      {page === 'today' && <Pressable accessibilityRole="button" onPress={() => router.navigate('/plan')} style={styles.planLink}><View pointerEvents="none" style={styles.planRibbon} /><Text style={styles.label}>MAKE THE MOST OF TODAY</Text><Text style={styles.sectionTitle}>Find your time outside</Text><Text style={styles.copy}>Compare the weather for a walk, a ride or your next errand.</Text></Pressable>}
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
        <WeatherBackdrop code={weather?.current.code} daylight={weather?.current.daylight} />
        <View pointerEvents="none" style={styles.sunnyShade} />
        <View style={styles.sunnyPosterHeading}>
          <Text style={styles.sunnyKicker}>YOUR POCKET COMPANION</Text>
          <View style={styles.sunnyLevelSeal}><Text style={styles.sunnyLevelLabel}>LEVEL</Text><Text style={styles.sunnyLevelValue}>{level}</Text></View>
        </View>
        <View style={styles.sunnyStage}>
          <View style={styles.sunnyCharacter}><FocusSun level={level} size={260} /></View>
        </View>
        <Text accessibilityRole="header" style={styles.sunnyName}>HELLO, SUNNY.</Text>
        <View style={styles.sunnySpeech}>
          <View pointerEvents="none" style={styles.sunnySpeechTail} />
          <Text style={styles.sunnyCaption}>A little sunshine for your everyday adventures.</Text>
        </View>
        <Text style={styles.sunnyHint}>Tap Sunny to say hello · rub side to side for a happy wiggle · earn XP to unlock his next look</Text>
      </View>
      <Disclosure title="Sunny’s progress"><CharacterProgress /></Disclosure>
      <View style={styles.sectionHead}><Text style={styles.label}>SUNNY’S ACTIVITIES</Text><Text style={[styles.label, styles.alignRight]}>{completedActivities}/3 DAILY REWARDS</Text></View>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/camera', params: { name: city.name, country: city.country, latitude: String(city.latitude), longitude: String(city.longitude) } })} style={({ pressed }) => [surfaces.button, styles.cameraButton, pressed && surfaces.pressed]}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.cameraIllustration}>
          <View style={styles.cameraLens}><View style={styles.cameraGlint} /></View>
          <View style={styles.cameraRay} />
        </View>
        <Text style={styles.cameraTitle}>Photograph the sky</Text><Text style={[styles.copy, styles.ticketRule]}>{photoDay === today ? 'Today’s XP collected · take another photo' : `Daily +${XP_REWARDS.photo} XP`}</Text>
      </Pressable>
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
  homeMetric: { flex: 1, minWidth: 0, gap: 4 },
  homeMetricLabel: { minHeight: 44 },
  planRibbon: { position: 'absolute', right: -36, top: -44, width: 150, height: 150, borderRadius: 75, backgroundColor: '#F0D787', opacity: 0.35 },
  todayScene: { borderBottomLeftRadius: 80, overflow: 'hidden', padding: 20, paddingTop: 18, paddingBottom: 26 },
  todayShade: { ...StyleSheet.absoluteFill, backgroundColor: '#111D3B70', backgroundImage: 'linear-gradient(180deg, #111D3B55, #111D3B00 45%, #111D3B70)' },
  todayFocalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 12 },
  todayCharacter: { alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  todayFooterLabel: { color: ink, fontSize: 16, lineHeight: 22, flexShrink: 1 },
  sunnyPoster: { borderBottomLeftRadius: 12, borderBottomRightRadius: 12, marginHorizontal: -layout.gutter, backgroundColor: blue, overflow: 'hidden', padding: layout.gutter, paddingBottom: 32, gap: 16 },
  sunnyShade: { ...StyleSheet.absoluteFill, backgroundColor: '#111D3B26', backgroundImage: 'linear-gradient(180deg, #111D3B66 0%, #111D3B00 32%, #111D3BBF 100%)' },
  sunnyPosterHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 20 },
  sunnyKicker: { flex: 1, maxWidth: 240, color: paper, fontSize: 20, lineHeight: 27, fontWeight: '700', letterSpacing: 1, textShadowColor: '#172B49', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  sunnyLevelSeal: { minWidth: 88, minHeight: 88, borderRadius: 100, padding: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: acid, borderWidth: 2, borderColor: '#F4EBD3', gap: 2 },
  sunnyLevelLabel: { color: ink, fontSize: 16, lineHeight: 20, fontWeight: '700', letterSpacing: 1 },
  sunnyLevelValue: { color: blue, fontFamily: posterFont, fontSize: 32, lineHeight: 36, fontWeight: '900' },
  sunnyStage: { height: 320, alignItems: 'center', justifyContent: 'center' },
  sunnyCharacter: { alignItems: 'center', justifyContent: 'center' },
  sunnyName: { ...posterTitle, fontFamily: posterFont, fontWeight: '900', fontSize: 48, lineHeight: 56, textAlign: 'center', color: '#F6C749', textShadowColor: '#101F65' },
  sunnySpeech: { alignSelf: 'center', width: '100%', maxWidth: 480, backgroundColor: softColors.surface, borderRadius: layout.radius, padding: layout.panelPadding, marginTop: 8 },
  sunnySpeechTail: { position: 'absolute', top: -9, left: '48%', width: 20, height: 20, backgroundColor: softColors.surface, transform: [{ rotate: '45deg' }] },
  sunnyCaption: { color: ink, fontSize: 22, lineHeight: 30, textAlign: 'center', fontWeight: '500' },
  sunnyHint: { color: paper, fontSize: 18, lineHeight: 26, textAlign: 'center', alignSelf: 'center', maxWidth: 440, paddingTop: 4, textShadowColor: '#172B49', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  pageHeading: { alignSelf: 'stretch', borderBottomWidth: 2, borderColor: blue, paddingBottom: 18, gap: 8 },
  pageTitle: { fontFamily: posterFont, fontSize: 44, fontWeight: '900', color: blue },
  pageCity: { alignSelf: 'flex-start', fontSize: 18, lineHeight: 26, color: ink, flexShrink: 1, marginBottom: 12 },
  planLink: { borderRadius: layout.radius, backgroundColor: softColors.gold, overflow: 'hidden', marginTop: 24, marginBottom: 8, padding: layout.panelPadding, gap: 12 },
  locationStatus: { borderRadius: 10, marginBottom: 20, gap: 4, paddingVertical: 10, paddingHorizontal: 12, borderLeftWidth: 3, borderColor: acid, backgroundColor: '#EEE3C8' },
  statusCopy: { color: ink, fontSize: 16, lineHeight: 22 },
  alignRight: { textAlign: 'right', marginLeft: 'auto' },
  weatherHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 },
  cityTitle: { fontSize: 52, lineHeight: 62, fontWeight: '900', textTransform: 'uppercase', color: paper, textAlign: 'left', letterSpacing: -1.4, paddingTop: 20, flexShrink: 1 },
  sunsetColumn: { alignItems: 'flex-end' },
  metricLabel: { minHeight: 44, lineHeight: 22 },
  metricColumn: { flexGrow: 1, flexBasis: 130, minWidth: 0, gap: 4, justifyContent: 'space-between' },
  dayIllustration: { height: 100, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 10 },
  dayArc: { position: 'absolute', top: 10, width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: '#A88635' },
  daySun: { width: 78, height: 78, borderRadius: 39, backgroundColor: '#F6C749', backgroundImage: 'linear-gradient(135deg, #FFF2B1, #D7982F)', marginBottom: -16 },
  dayHorizon: { position: 'absolute', bottom: 0, width: '100%', height: 1, backgroundColor: '#A88635' },
  cameraIllustration: { height: 104, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cameraLens: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#172B49', borderWidth: 9, borderColor: '#F4EBD3', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  cameraGlint: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#75B4D3', backgroundImage: 'linear-gradient(135deg, #C7E6E7, #163DB5)' },
  cameraRay: { position: 'absolute', width: 140, height: 90, borderRadius: 70, backgroundColor: '#F8E9D1' },
  posterArt: { height: 230, marginHorizontal: -24, marginTop: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#75B4D3' },
  refreshButton: { marginLeft: 'auto', minHeight: 44, minWidth: 64, alignItems: 'flex-end', justifyContent: 'center' },
  dayTrack: { borderRadius: 6, height: 10, backgroundColor: '#E9E3D4', overflow: 'hidden' },
  dayFill: { height: '100%', backgroundColor: '#836326' },
  heroMetrics: { flexDirection: 'row', alignItems: 'flex-start', gap: layout.gap, marginHorizontal: layout.gutter, marginTop: 24, marginBottom: 12, padding: layout.panelPadding, borderRadius: layout.radius, backgroundColor: softColors.surface }, metricValue: { color: blue, fontSize: 26, lineHeight: 34, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 4 }, rainDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 8 }, rainValue: { color: blue, fontSize: 40, lineHeight: 48, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 4 }, breakSpacing: { marginTop: 28 },
  safe: { flex: 1, backgroundColor: paper }, page: { width: '100%', alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 8, paddingBottom: 32 },
  masthead: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 2, borderColor: ink, paddingTop: 9 }, label: { fontSize: 16, lineHeight: 22, letterSpacing: 0.2, color: ink, fontWeight: '500' },
  wordmark: { fontFamily: posterFont, fontSize: 88, lineHeight: 100, fontWeight: '900', letterSpacing: -1, color: blue, width: '100%', textAlign: 'center' },
  locationRow: { alignItems: 'flex-end', marginBottom: 8, gap: 8 }, location: { fontSize: 16, fontWeight: '600', color: ink, flexShrink: 1 },
  textButton: { minHeight: 44, justifyContent: 'center' }, link: { color: blue, fontSize: 16, lineHeight: 22 }, copy: { fontSize: 16, lineHeight: 24, color: '#4B5668' }, whiteText: { color: paper },
  searchPanel: { borderRadius: layout.radius, gap: 16, padding: layout.panelPadding, marginBottom: 24, backgroundColor: softColors.surface }, sectionTitle: { fontFamily: posterFont, fontSize: 25, letterSpacing: -0.7, color: ink, ...posterTitle }, searchRow: { borderRadius: 10, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: softColors.border }, input: { flex: 1, padding: 13, fontSize: 16, color: ink, minWidth: 0 }, searchSubmit: { borderRadius: 0, backgroundColor: blue, minWidth: 64, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 }, result: { paddingVertical: 12, borderBottomWidth: 1, borderColor: '#CCD0C2', gap: 4 },
  hero: { marginHorizontal: -layout.gutter, backgroundColor: paper, overflow: 'hidden', borderWidth: 0, borderRadius: 0 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }, heroLabel: { fontSize: 16, lineHeight: 22, color: paper, flexShrink: 1 }, headline: { fontSize: 47, lineHeight: 47, letterSpacing: -2.4, fontWeight: '600', color: ink, marginTop: 26 }, heroBottom: { marginTop: 24, marginBottom: 20 }, conditions: { alignItems: 'flex-end', gap: 6, paddingTop: 8 }, temperature: { flex: 1, minWidth: 0, textAlign: 'left', fontFamily: posterFont, fontSize: 104, lineHeight: 120, letterSpacing: -3, color: paper, fontWeight: '900', includeFontPadding: false }, condition: { lineHeight: 30, fontSize: 24, fontWeight: '600', color: paper, textAlign: 'right' }, feels: { lineHeight: 26, fontSize: 18, color: '#F7E7BA', textAlign: 'right' }, character: { alignItems: 'center' }, heroFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingHorizontal: 20, paddingVertical: 6, flexWrap: 'wrap' },
  cameraButton: { borderRadius: layout.radius, padding: layout.panelPadding, paddingTop: 24, backgroundColor: '#F4D9B8', gap: 16, marginTop: 0, borderWidth: 0, }, ticketNotch: { display: 'none', position: 'absolute', top: '50%', width: 22, height: 22, borderRadius: 11, backgroundColor: paper, borderWidth: 2, borderColor: '#805124', transform: [{ translateY: -11 }] }, leftNotch: { left: -13 }, rightNotch: { right: -13 }, ticketRule: { paddingTop: 4, textAlign: 'center' }, cameraTitle: { fontFamily: posterFont, fontSize: 30, lineHeight: 38, color: ink, textAlign: 'center', ...posterTitle },
  error: { borderRadius: 10, borderWidth: 1, borderColor: '#AD451E', padding: 14, marginTop: 14 }, errorText: { color: '#8C3719', fontSize: 16, lineHeight: 22 },
  sectionHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 32, marginBottom: 16 }, window: { padding: layout.panelPadding, backgroundColor: softColors.blue, gap: 12, borderWidth: 0 }, windowTime: { fontFamily: posterFont, fontSize: 34, letterSpacing: -0.5, color: ink }, windowCopy: { color: ink, fontSize: 16, lineHeight: 24 },
  hours: { paddingTop: 20, paddingBottom: 10, paddingRight: 6, gap: 10 }, hour: { borderRadius: layout.radius, width: 144, paddingHorizontal: 16, paddingVertical: 20, backgroundColor: softColors.surface, borderWidth: 0, gap: 8, alignItems: 'center' }, activeHour: { backgroundColor: blue, borderColor: blue }, hourTime: { minHeight: 44, lineHeight: 22, fontSize: 16, color: ink, textAlign: 'center' }, barTrack: { height: 55, width: 32, alignItems: 'center', justifyContent: 'flex-end', marginTop: 8, marginBottom: 8, borderBottomWidth: 1, borderColor: '#B4B9AA' }, rain: { fontSize: 16, fontWeight: '600', color: blue }, legend: { fontSize: 16, lineHeight: 22, color: '#686C61', marginTop: 12 }, method: { color: '#686C61', fontSize: 16, lineHeight: 22, marginTop: 16, marginBottom: 25 },
  daylightCard: { borderRadius: layout.radius, padding: 0, paddingTop: 8, backgroundColor: 'transparent', borderWidth: 0, marginBottom: 8, gap: 16 }, sunTime: { fontFamily: posterFont, fontSize: 36, lineHeight: 44, color: blue, letterSpacing: -1, fontVariant: ['tabular-nums'], marginTop: 8 },
  footer: { marginTop: 24, borderTopWidth: 1, borderColor: softColors.border, paddingTop: 12 }, footerBrand: { color: blue, fontSize: 27, fontWeight: '900', letterSpacing: -1.5, marginBottom: 10 },
});
