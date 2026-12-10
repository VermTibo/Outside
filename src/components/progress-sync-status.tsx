import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useProgress } from './progress-provider';

export function ProgressSyncStatus() {
  const { syncStatus, retrySync } = useProgress();
  const needsRetry = syncStatus === 'offline' || syncStatus === 'error';
  const text = syncStatus === 'saved' ? 'Saved to your account'
    : syncStatus === 'saving' ? 'Saving progress…'
      : syncStatus === 'offline' ? 'Waiting to sync. Your progress is on this device.'
        : syncStatus === 'error' ? 'Progress couldn’t be saved. Please retry.' : 'Loading progress…';
  return <View style={styles.row}>
    <Text accessibilityLiveRegion="polite" style={styles.copy}>{text}</Text>
    {needsRetry && <Pressable accessibilityRole="button" onPress={retrySync} style={styles.retry}><Text style={styles.link}>Retry</Text></Pressable>}
  </View>;
}
const styles = StyleSheet.create({
  row: { gap: 4 }, copy: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
  retry: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingRight: 20 },
  link: { color: '#163DB5', fontSize: 16, lineHeight: 24, fontWeight: '600' },
});
