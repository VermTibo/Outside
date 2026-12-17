import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Keep existing animations still until the device preference is known. */
export function useReducedMotion() {
  return useReduceMotionPreference() ?? true;
}

/** Startup needs to distinguish an unresolved preference from an explicit opt-out. */
export function useReduceMotionPreference() {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      if (active) setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active && !changed) setReduced(value);
    }).catch(() => {
      if (active && !changed) setReduced(true);
    });
    return () => { active = false; subscription.remove(); };
  }, []);
  return reduced;
}
