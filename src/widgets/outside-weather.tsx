import { Circle, HStack, RoundedRectangle, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, offset, rotationEffect } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetReading } from '@/lib/widget-readings';

function OutsideWeather(props: WidgetReading, environment: WidgetEnvironment) {
  'widget';
  const medium = environment.widgetFamily === 'systemMedium';
  const ink = '#172B49';
  const blue = '#163DB5';
  const fit = [lineLimit(1), minimumScaleFactor(0.6)];
  return <VStack spacing={4} modifiers={[containerBackground('#F4EBD3', 'widget')]}>
    <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(blue), ...fit]}>{props.city}</Text>
    <HStack spacing={medium ? 20 : 6}>
      <ZStack modifiers={[frame({ width: 52, height: 52 })]}>
        <RoundedRectangle cornerRadius={6} modifiers={[foregroundStyle('#EDAC39'), frame({ width: 42, height: 42 })]} />
        <RoundedRectangle cornerRadius={6} modifiers={[foregroundStyle('#F6C749'), frame({ width: 42, height: 42 }), rotationEffect(45)]} />
        <Circle modifiers={[foregroundStyle('#FFDD75'), frame({ width: 42, height: 42 })]} />
        <Circle modifiers={[foregroundStyle(ink), frame({ width: 4, height: 4 }), offset({ x: -7, y: -3 })]} />
        <Circle modifiers={[foregroundStyle(ink), frame({ width: 4, height: 4 }), offset({ x: 7, y: -3 })]} />
        <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(ink), offset({ y: 5 })]}>⌣</Text>
      </ZStack>
      {props.degrees ? <Text modifiers={[font({ size: medium ? 44 : 32, weight: 'heavy' }), foregroundStyle(ink), ...fit]}>{props.degrees}</Text> : null}
    </HStack>
    <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(ink), ...fit]}>{props.label}</Text>
    <Text modifiers={[font({ size: 12 }), foregroundStyle('#475A70'), ...fit]}>{props.caption}</Text>
  </VStack>;
}

export default createWidget('OutsideWeather', OutsideWeather, {
  city: 'Outside', degrees: '', label: 'Open Outside', caption: 'Choose a city',
});
