import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import { useCallback, useEffect } from 'react';
import { blankReading, widgetReadings } from '@/lib/widget-readings';
import { useAuth } from './auth-provider';
import { useWeather } from './weather-provider';

const supported = !isRunningInExpoGo() && !!requireOptionalNativeModule('ExpoWidgets');

type Widget = typeof import('@/widgets/outside-weather').default;
function useWidget(publish: (widget: Widget) => void, enabled: boolean) {
  useEffect(() => {
    if (!supported || !enabled) return;
    let active = true;
    import('@/widgets/outside-weather').then(({ default: widget }) => {
      if (active) publish(widget);
    }).catch(() => { if (__DEV__) console.warn('Outside could not update the iOS widget.'); });
    return () => { active = false; };
  }, [enabled, publish]);
}

export function WidgetSync() {
  const { city, weather, restored } = useWeather();
  useWidget(useCallback((widget: Widget) => {
    if (weather) widget.updateTimeline(widgetReadings(city.name, weather, Date.now()));
    else widget.updateSnapshot(blankReading);
  }, [weather, city.name]), restored);
  return null;
}

export function ClearSignedOutWidget() {
  const { session, ready } = useAuth();
  useWidget(useCallback((widget: Widget) => widget.updateSnapshot(blankReading), []), ready && !session);
  return null;
}
