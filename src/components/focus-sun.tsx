import { useCollection } from './collection-provider';
import { wears } from '@/lib/collection';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { completedRub, newRubTrace, startsRub, traceRub } from '@/lib/sunny-rub';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AccessibilityInfo, Animated, AppState, Easing, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';

const native = Platform.OS !== 'web';
const timing = (value: Animated.Value, toValue: number, duration: number) => Animated.timing(value, {
  toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native, isInteraction: false,
});
const accents = ['#365B77', '#577363', '#84657D', '#407D87'];

/** One coordinate system keeps the hat, cape and shoes attached during every gesture. */
export function FocusSun({ level: suppliedLevel = 0, size = 200, outfit: suggested = 'plain' }: { level?: number; size?: number; outfit?: 'plain' | 'scarf' | 'sunglasses' | 'raincoat' }) {
  const { data: { hidden, streak } } = useCollection();
  const outfit = hidden.includes(0) ? 'plain' : suggested;
  const coat = outfit === 'raincoat';
  const displaySize = Number.isFinite(size) ? Math.max(120, Math.min(400, size)) : 200;
  const level = Number.isFinite(suppliedLevel) ? Math.max(0, Math.floor(suppliedLevel)) : 0;
  const accent = accents[Math.max(0, level - 6) % accents.length];
  const [rubGlow] = useState(() => new Animated.Value(0));
  const [rubTilt] = useState(() => new Animated.Value(0));
  const [affection] = useState(() => new Animated.Value(0));
  const affectionAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const swayAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const rubbing = useRef(false);
  const [rubbed, setRubbed] = useState(false);
  const rubAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const rubTrace = useRef(newRubTrace());
  const rubComplete = useRef(false);
  const [breathe] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(1));
  const [look] = useState(() => new Animated.Value(0));
  const [greet] = useState(() => new Animated.Value(0));
  const [reaction] = useState(() => new Animated.Value(0));
  const reactionAnimation = useRef<Animated.CompositeAnimation | null>(null);
  const reduceMotion = useReducedMotion();
  const [greeting, setGreeting] = useState(false);
  const happyFace = greeting || (reduceMotion && rubbed);
  const [foreground, setForeground] = useState(AppState.currentState == null || AppState.currentState === 'active');
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const moving = focused && foreground && !reduceMotion;

  useEffect(() => {
    const app = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => app.remove();
  }, []);

  useEffect(() => {
    if (!moving) return;
    const breathing = Animated.loop(Animated.sequence([timing(breathe, 1, 1900), timing(breathe, 0, 1900)]));
    const blinking = Animated.loop(Animated.sequence([
      Animated.delay(2400), timing(blink, 0.08, 95), timing(blink, 1, 140),
      Animated.delay(3300), timing(blink, 0.08, 95), timing(blink, 1, 140),
      Animated.delay(160), timing(blink, 0.08, 95), timing(blink, 1, 140),
    ]));
    const curious = Animated.loop(Animated.sequence([
      Animated.delay(1000), timing(look, 1, 600), Animated.delay(1100), timing(look, -1, 950),
      Animated.delay(800), timing(look, 0, 600), Animated.delay(2600),
    ]));
    const hello = Animated.loop(Animated.sequence([
      Animated.delay(2200), timing(greet, 1, 450), timing(greet, 0.72, 180), timing(greet, 1, 180),
      timing(greet, 0.72, 180), timing(greet, 1, 180), timing(greet, 0, 500), Animated.delay(4200),
    ]));
    [breathing, blinking, curious, hello].forEach(animation => animation.start());
    return () => {
      [breathing, blinking, curious, hello].forEach(animation => animation.stop());
      breathe.setValue(0); blink.setValue(1); look.setValue(0); greet.setValue(0);
    };
  }, [moving, breathe, blink, look, greet]);

  useEffect(() => () => {
    reactionAnimation.current?.stop();
    reaction.setValue(0);
  }, [moving, reaction]);

  useEffect(() => () => {
    rubAnimation.current?.stop(); swayAnimation.current?.stop(); affectionAnimation.current?.stop();
    rubGlow.setValue(0); rubTilt.setValue(0); affection.setValue(0);
    rubbing.current = false; rubComplete.current = false; setRubbed(false);
  }, [moving, rubGlow, rubTilt, affection]);

  const rubResponder = useMemo(() => {
    function finishRub(cancelled = false) {
      if (!rubbing.current) return;
      const complete = rubComplete.current && !cancelled;
      rubbing.current = false; setRubbed(false);
      rubAnimation.current?.stop(); swayAnimation.current?.stop();
      rubTrace.current = newRubTrace(); rubComplete.current = false;
      if (cancelled) { affectionAnimation.current?.stop(); affection.setValue(0); }
      if (!moving) { rubGlow.setValue(0); rubTilt.setValue(0); return; }
      rubAnimation.current = Animated.parallel([
        Animated.spring(rubTilt, { toValue: 0, friction: 7, tension: 70, useNativeDriver: native, isInteraction: false }),
        Animated.sequence([Animated.delay(complete ? 1000 : 150), timing(rubGlow, 0, 650)]),
      ]);
      rubAnimation.current.start();
    }
    // PanResponder stores callbacks; these refs are only read when a gesture fires.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, gesture) => focused && foreground && startsRub(gesture.dx, gesture.dy, gesture.numberActiveTouches),
      onPanResponderGrant: (_, gesture) => {
        rubAnimation.current?.stop(); swayAnimation.current?.stop(); affectionAnimation.current?.stop();
        reactionAnimation.current?.stop(); reaction.setValue(0); affection.setValue(0);
        rubTrace.current = newRubTrace(gesture.dx); rubComplete.current = false; rubbing.current = true;
        setRubbed(true);
        if (moving) { rubAnimation.current = timing(rubGlow, 0.3, 100); rubAnimation.current.start(); }
      },
      onPanResponderMove: (_, gesture) => {
        if (!rubbing.current) return;
        if (gesture.numberActiveTouches !== 1) { finishRub(true); return; }
        const delta = gesture.dx - rubTrace.current.x;
        rubTrace.current = traceRub(rubTrace.current, gesture.dx);
        if (moving) {
          // Follow each stroke instead of getting stuck leaning toward the initial drag.
          if (Math.abs(delta) >= 2) {
            swayAnimation.current?.stop();
            swayAnimation.current = Animated.timing(rubTilt, { toValue: Math.max(-1, Math.min(1, delta / 10)), duration: 60, easing: Easing.out(Easing.quad), useNativeDriver: native, isInteraction: false });
            swayAnimation.current.start();
          }
          rubAnimation.current?.stop();
          rubGlow.setValue(Math.min(1, 0.3 + rubTrace.current.distance / 70));
        }
        if (!rubComplete.current && completedRub(rubTrace.current)) {
          rubComplete.current = true;
          if (moving) {
            affection.setValue(0);
            affectionAnimation.current = timing(affection, 1, 1400);
            affectionAnimation.current.start();
          }
        }
      },
      onPanResponderRelease: () => finishRub(),
      onPanResponderTerminate: () => finishRub(true),
      onPanResponderTerminationRequest: () => true,
    });
  }, [focused, foreground, moving, rubGlow, rubTilt, affection, reaction]);

  function petSunny() {
    setGreeting(true);
    AccessibilityInfo.announceForAccessibility('Sunny is smiling.');
  }

  function sayHello() {
    if (!focused || !foreground || rubbing.current) return;
    if (reduceMotion) { petSunny(); return; }
    setGreeting(false);
    AccessibilityInfo.announceForAccessibility('Sunny says hello.');
    reactionAnimation.current?.stop();
    reaction.setValue(0);
    // Anticipation, lift-off, a soft landing, then settle. Endpoints share the same pose.
    reactionAnimation.current = Animated.sequence([
      timing(reaction, 1, 180), timing(reaction, 2, 260), timing(reaction, 3, 300), timing(reaction, 4, 280),
    ]);
    reactionAnimation.current.start(({ finished }) => { if (finished) reaction.setValue(0); });
  }

  const keyframes = [0, 1, 2, 3, 4];
  const delight = reaction.interpolate({ inputRange: keyframes, outputRange: [0, 0.25, 1, 0.6, 0] });
  const lift = reaction.interpolate({ inputRange: keyframes, outputRange: [0, 7, -24, 3, 0] });
  return <View {...rubResponder.panHandlers}><Pressable accessibilityRole="button" accessibilityLabel={`Sunny, level ${level}${outfit === 'plain' ? '' : ', wearing ' + outfit}`} accessibilityHint={reduceMotion ? 'Activate for a smile' : 'Activate to say hello, or use the Pet Sunny action for a smile'} accessibilityActions={[{ name: 'pet', label: 'Pet Sunny' }]} onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'pet') petSunny(); }} onPress={sayHello} style={[styles.scene, { width: displaySize, height: displaySize * 1.2 }]}>
    {({ pressed }) => <View style={[styles.drawing, { transform: [{ scale: displaySize / 200 }] }]}>
      <Animated.View pointerEvents="none" style={[styles.ground, { opacity: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.17, 0.12] }), transform: [{ scaleX: reaction.interpolate({ inputRange: keyframes, outputRange: [1, 1.08, 0.6, 1.1, 1] }) }] }]} />
      <Animated.View pointerEvents="none" style={[styles.rubHalo, { opacity: rubGlow, transform: [{ scale: rubGlow.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }] }]} />
      {[-1, 1].map((side, index) => <Animated.View key={`heart-${side}`} pointerEvents="none" style={[styles.loveHeart, {
        left: side < 0 ? 27 : 157,
        opacity: affection.interpolate({ inputRange: [0, 0.12, 0.7, 1], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateY: affection.interpolate({ inputRange: [0, 1], outputRange: [18 + index * 8, -29 - index * 8] }) }, { translateX: Animated.multiply(affection, side * 9) }, { scale: affection.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.4, 1.05, 0.85] }) }, { rotate: '-45deg' }],
      }]}><View style={styles.heartTop} /><View style={styles.heartSide} /></Animated.View>)}
      <Animated.View pointerEvents="none" style={[styles.figure, { transform: [
        { rotate: rubTilt.interpolate({ inputRange: [-1, 1], outputRange: ['-5deg', '5deg'] }) },
        { translateY: Animated.add(lift, breathe.interpolate({ inputRange: [0, 1], outputRange: [0, -5] })) },
        { scaleX: reaction.interpolate({ inputRange: keyframes, outputRange: [1, 1.06, 0.96, 1.05, 1] }) },
        { scaleY: reaction.interpolate({ inputRange: keyframes, outputRange: [1, 0.94, 1.04, 0.96, 1] }) },
      ] }]}>
        {[-1, 1].map(side => <Animated.View key={side} style={[styles.greetingDash, { left: side < 0 ? 8 : 164, opacity: delight, transform: [{ rotate: `${side * 28}deg` }, { translateY: Animated.multiply(delight, -8) }] }]} />)}
        {wears(level, 5, hidden) && <Animated.View style={[styles.cape, { transformOrigin: '50% 0%', transform: [{ rotate: breathe.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '7deg'] }) }] }]}><View style={styles.capeSeam} /></Animated.View>}
        {[0, 1].map(side => <Animated.View key={side} style={[styles.leg, { left: side ? 103 : 66, transformOrigin: '50% 0%', transform: [{ rotate: Animated.add(breathe, delight).interpolate({ inputRange: [0, 2], outputRange: side ? ['-4deg', '-22deg'] : ['4deg', '22deg'] }) }] }]}>
          <View style={styles.sock} />
          {wears(level, 3, hidden) ? <View style={[styles.shoe, side === 1 && styles.rightShoe]}><View style={styles.shoeUpper} /><View style={styles.shoeSeam} /></View> : <View style={styles.bareFoot} />}
        </Animated.View>)}
        <View style={[styles.torso, { backgroundColor: coat ? '#137D85' : wears(level, 6, hidden) ? accent : '#E9AE3C' }]}>
          {streak.best >= 3 && <View style={styles.pin} />}
          {coat ? <View style={styles.zip}><View style={styles.pull} /></View> : wears(level, 6, hidden) && <View style={styles.outfit}><View style={styles.outfitStripe} /><View style={styles.outfitStripe} /><View style={styles.outfitButton} /></View>}
        </View>
        {[0, 1].map(side => <Animated.View key={side} style={[styles.arm, { left: side ? 118 : 56, zIndex: side ? 6 : 3, transform: [{ rotate: side ? Animated.add(greet, delight).interpolate({ inputRange: [0, 1, 2], outputRange: ['-25deg', '-135deg', '-150deg'] }) : breathe.interpolate({ inputRange: [0, 1], outputRange: ['22deg', '34deg'] }) }] }]}><View style={styles.hand} /></Animated.View>)}
        <Animated.View style={[styles.headGroup, { transform: [{ rotate: Animated.multiply(look, rubGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })).interpolate({ inputRange: [-1, 0, 1], outputRange: ['-5deg', '0deg', '5deg'] }) }] }]}>
          <Animated.View style={[styles.rayRing, { transform: [{ rotate: breathe.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) }] }]}>
            {Array.from({ length: 10 }, (_, i) => {
              // Keep rays clear of the hat and neck, so accessories never intersect them.
              if ((wears(level, 4, hidden) && [9, 0, 1].includes(i)) || [4, 5, 6].includes(i)) return null;
              return <View key={i} style={[styles.ray, { backgroundColor: i % 2 ? '#EBA842' : '#F6C964', transform: [{ translateX: Math.sin(i * Math.PI / 5) * 65 }, { translateY: -Math.cos(i * Math.PI / 5) * 62 }, { rotate: `${i * 36 + 45}deg` }] }]} />;
            })}
          </Animated.View>
          <View style={styles.head}>
            <View style={styles.lightSide} /><View style={styles.foreheadShine} />
            <Animated.View style={[styles.face, { transform: [{ translateX: Animated.multiply(look, rubGlow.interpolate({ inputRange: [0, 1], outputRange: [3, 0] })) }] }]}>
              <Animated.View style={[styles.eyes, { opacity: happyFace ? 0 : rubGlow.interpolate({ inputRange: [0, 0.65, 1], outputRange: [1, 0, 0] }) }]}>
                {[0, 1].map(i => <Animated.View key={i} style={[styles.eye, { transform: [{ scaleY: blink }] }]}><View style={styles.eyeShine} /></Animated.View>)}
              </Animated.View>
              <Animated.View style={[styles.happyEyes, { opacity: happyFace ? 1 : rubGlow }]}><View style={styles.happyEye} /><View style={styles.happyEye} /></Animated.View>
              <Animated.View style={[styles.rubCheeks, { opacity: happyFace ? 1 : rubGlow }]}><View style={styles.rubBlush} /><View style={styles.rubBlush} /></Animated.View>
              <View style={styles.nose} />
              <Animated.View style={[styles.smile, { transform: [{ scaleX: pressed || happyFace ? 1.3 : rubGlow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] }) }, { scaleY: reaction.interpolate({ inputRange: keyframes, outputRange: [1, 1, 1.4, 1.1, 1] }) }] }]} />
              {outfit === 'sunglasses' && !happyFace && <Animated.View style={[styles.glasses, { opacity: rubGlow.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
                <View style={styles.bridge} />{[0, 1].map(side => <View key={side} style={styles.lens}><View style={styles.glint} /></View>)}
              </Animated.View>}
              {wears(level, 2, hidden) && <View style={styles.cheeks}><View style={styles.cheek} /><View style={styles.cheek} /></View>}
            </Animated.View>
          </View>
          {outfit === 'scarf' && <View style={styles.scarf}><View style={styles.tail} /></View>}
          {coat && <View style={styles.collar} />}
          {wears(level, 4, hidden) && <View style={styles.hat}><View style={[styles.hatCrown, { backgroundColor: accent }]}><View style={styles.hatStitch} /></View><View style={[styles.hatBrim, { backgroundColor: accent }]} /><View style={styles.hatPin} /></View>}
        </Animated.View>
      </Animated.View>
    </View>}
  </Pressable></View>;
}

const styles = StyleSheet.create({
  loveHeart: { position: 'absolute', top: 34, zIndex: 10, width: 12, height: 12, backgroundColor: '#E79185', borderBottomLeftRadius: 2 },
  heartTop: { position: 'absolute', top: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: '#E79185' },
  heartSide: { position: 'absolute', right: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: '#E79185' },
  happyEyes: { position: 'absolute', top: 3, flexDirection: 'row', gap: 22 },
  happyEye: { width: 14, height: 9, borderTopWidth: 2.5, borderLeftWidth: 2, borderRightWidth: 2, borderColor: '#263A47', borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  rubCheeks: { position: 'absolute', top: 18, width: '100%', flexDirection: 'row', justifyContent: 'space-between' },
  rubBlush: { width: 17, height: 10, borderRadius: 8, backgroundColor: '#EC927A' },
  rubHalo: { position: 'absolute', top: 21, width: 158, height: 158, borderRadius: 80, borderWidth: 3, borderColor: '#FFE898', backgroundColor: '#FFD65A22' },
  scene: { width: 200, height: 240, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  drawing: { width: 200, height: 240, alignItems: 'center', justifyContent: 'center' },
  figure: { width: 180, height: 198 },
  ground: { position: 'absolute', bottom: 11, width: 87, height: 12, borderRadius: 50, backgroundColor: '#233C50' },
  greetingDash: { position: 'absolute', top: 46, width: 5, height: 16, borderRadius: 4, backgroundColor: '#FFF1C7' },
  headGroup: { zIndex: 4, position: 'absolute', top: 5, left: 0, width: 180, height: 145, transformOrigin: '50% 85%' },
  rayRing: { zIndex: 0, position: 'absolute', left: 15, top: 0, width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 25, height: 25, borderTopLeftRadius: 3, borderTopRightRadius: 10, borderBottomLeftRadius: 10, borderBottomRightRadius: 3 },
  head: { zIndex: 1, position: 'absolute', top: 20, left: 34, width: 112, height: 112, borderTopLeftRadius: 51, borderTopRightRadius: 51, borderBottomLeftRadius: 43, borderBottomRightRadius: 43, backgroundColor: '#F1B43E', overflow: 'hidden', boxShadow: '0px 4px 0px #C68B3266' },
  lightSide: { zIndex: 0, position: 'absolute', left: -12, top: -10, width: 119, height: 116, borderRadius: 53, backgroundColor: '#FFD972', backgroundImage: 'radial-gradient(circle at 35% 24%, #FFEBA4, #FFD56A 72%)' },
  foreheadShine: { zIndex: 1, position: 'absolute', top: 13, left: 21, width: 24, height: 6, borderRadius: 5, backgroundColor: '#FFF0B6', transform: [{ rotate: '-22deg' }] },
  pin: { position: 'absolute', zIndex: 2, top: 26, right: 11, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#915D14', backgroundColor: '#FFE480' },
  zip: { alignSelf: 'center', marginTop: 16, width: 2, height: 26, backgroundColor: '#B3E8D9' },
  pull: { marginLeft: -2, marginTop: 6, width: 6, height: 7, borderRadius: 2, backgroundColor: '#FFE193' },
  collar: { position: 'absolute', zIndex: 2, top: 123, left: 58, width: 64, height: 11, borderRadius: 7, backgroundColor: '#269E9B' },
  scarf: { position: 'absolute', zIndex: 2, top: 123, left: 56, width: 68, height: 12, borderRadius: 8, backgroundColor: '#CE4934' },
  tail: { marginLeft: 10, marginTop: 6, width: 13, height: 23, borderRadius: 4, backgroundColor: '#E85B40', borderBottomWidth: 4, borderColor: '#FFE3A0', transform: [{rotate: '18deg'}] },
  glasses: { position: 'absolute', top: -1, flexDirection: 'row', gap: 7 },
  lens: { width: 29, height: 19, backgroundColor: '#233750', borderRadius: 5, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  bridge: { position: 'absolute', top: 3, width: 65, height: 3, backgroundColor: '#233750' },
  glint: { marginLeft: 5, marginTop: 4, width: 9, height: 3, borderRadius: 2, backgroundColor: '#8BB3C4', transform: [{ rotate: '-22deg' }] },
  face: { zIndex: 2, position: 'absolute', top: 36, left: 17, width: 78, height: 57, alignItems: 'center' },
  eyes: { flexDirection: 'row', gap: 28 },
  eye: { width: 8, height: 16, borderRadius: 5, backgroundColor: '#263A47' },
  eyeShine: { width: 2, height: 3, marginTop: 3, marginLeft: 2, borderRadius: 2, backgroundColor: '#FFF2CA' },
  nose: { position: 'absolute', top: 14, width: 10, height: 7, borderRadius: 5, backgroundColor: '#E9AB49' },
  smile: { position: 'absolute', top: 25, width: 22, height: 12, borderBottomWidth: 2.5, borderLeftWidth: 2, borderRightWidth: 2, borderColor: '#263A47', borderBottomLeftRadius: 14, borderBottomRightRadius: 14, transform: [{ rotate: '-5deg' }] },
  cheeks: { position: 'absolute', top: 20, width: '100%', flexDirection: 'row', justifyContent: 'space-between' },
  cheek: { width: 14, height: 7, borderRadius: 7, backgroundColor: '#EFA16F', opacity: 0.8 },
  torso: { zIndex: 2, position: 'absolute', left: 61, top: 119, width: 58, height: 42, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, overflow: 'hidden' },
  outfit: { position: 'absolute', top: 13, left: 0, right: 0, gap: 6 },
  outfitStripe: { height: 3, backgroundColor: '#F3E4BC' },
  outfitButton: { position: 'absolute', top: -5, alignSelf: 'center', width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: '#F0D49A', backgroundColor: '#C69942' },
  arm: { position: 'absolute', top: 124, width: 7, height: 28, borderRadius: 5, backgroundColor: '#E4A13B', transformOrigin: '50% 0%' },
  hand: { position: 'absolute', bottom: -4, left: -3, width: 13, height: 15, borderRadius: 8, backgroundColor: '#FFD369' },
  leg: { zIndex: 1, position: 'absolute', top: 152, width: 24, height: 32, transformOrigin: '50% 0%' },
  sock: { position: 'absolute', left: 6, width: 8, height: 23, borderRadius: 5, backgroundColor: '#E4A13B' },
  bareFoot: { position: 'absolute', left: 0, bottom: 0, width: 22, height: 10, borderRadius: 8, backgroundColor: '#F2C055' },
  shoe: { position: 'absolute', left: -7, bottom: 0, width: 31, height: 15, borderTopLeftRadius: 15, borderTopRightRadius: 6, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: '#273E52', overflow: 'hidden', borderBottomWidth: 3, borderColor: '#D2B780' },
  rightShoe: { left: 0, transform: [{ scaleX: -1 }] },
  shoeUpper: { position: 'absolute', top: 0, right: 0, width: 15, height: 8, backgroundColor: '#436079', borderBottomLeftRadius: 7 },
  shoeSeam: { position: 'absolute', top: 5, right: 4, width: 7, height: 2, backgroundColor: '#F5E4BF' },
  cape: { zIndex: 0, position: 'absolute', top: 119, left: 47, width: 89, height: 49, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomLeftRadius: 28, borderBottomRightRadius: 7, backgroundColor: '#C66C48', overflow: 'hidden' },
  capeSeam: { position: 'absolute', top: 0, left: 12, width: 3, height: 48, backgroundColor: '#E89864', transform: [{ rotate: '12deg' }] },
  hat: { zIndex: 2, position: 'absolute', top: 8, left: 52, width: 80, height: 35, transform: [{ rotate: '-10deg' }] },
  hatCrown: { position: 'absolute', bottom: 6, left: 12, width: 56, height: 29, borderTopLeftRadius: 18, borderTopRightRadius: 12, overflow: 'hidden' },
  hatStitch: { position: 'absolute', bottom: 4, width: '100%', height: 3, backgroundColor: '#EED7A1' },
  hatBrim: { position: 'absolute', bottom: 0, width: 80, height: 10, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderBottomWidth: 2, borderColor: '#233C50' },
  hatPin: { position: 'absolute', right: 17, top: 14, width: 6, height: 6, borderRadius: 3, backgroundColor: '#F4C357' },
});
