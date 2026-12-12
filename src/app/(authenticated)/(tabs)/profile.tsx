import { WalkAlertSettings } from '@/components/walk-alerts';
import { ProfileNameEditor } from '@/components/profile-name-editor';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/components/auth-provider';
import { useProgress } from '@/components/progress-provider';
import { ProgressSyncStatus } from '@/components/progress-sync-status';
import { OutsideMasthead } from '@/components/outside-masthead';
import { SignOutButton } from '@/components/sign-out-button';
import { characterLevel, XP_PER_LEVEL } from '@/lib/progression';
import { layout, posterTitle, softColors } from '@/constants/surfaces';

export default function ProfileScreen() {
  const { fontScale } = useWindowDimensions();
  const { session } = useAuth();
  const { xp, ready } = useProgress();
  const user = session?.user;
  const name = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  const created = user?.created_at ? new Date(user.created_at) : null;
  const joined = created && Number.isFinite(created.getTime()) ? created.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  const level = characterLevel(xp);
  const progress = xp % XP_PER_LEVEL;
  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      <OutsideMasthead title="PROFILE" />
      <View style={styles.account}>
        {user && <ProfileNameEditor key={user.id} userId={user.id} fallbackName={name} />}
        <Text style={styles.label}>Email</Text>
        <Text selectable style={styles.email}>{user?.email || 'Email unavailable'}</Text>
        {joined && <View style={styles.detail}><Text style={styles.label}>Member since</Text><Text style={styles.copy}>{joined}</Text></View>}
      </View>
      <View style={styles.progress}>
        <Text accessibilityRole="header" style={styles.title}>You & Sunny</Text>
        <View style={styles.stats}>
          <View style={[styles.stat, fontScale > 1.3 && styles.fullWidthStat]}><Text style={styles.label}>Sunny’s level</Text><Text style={styles.value}>{ready ? level : '—'}</Text></View>
          <View style={[styles.stat, fontScale > 1.3 && styles.fullWidthStat]}><Text style={styles.label}>Total XP</Text><Text style={styles.value}>{ready ? xp : '—'}</Text></View>
        </View>
        {ready && <View accessible accessibilityRole="progressbar" accessibilityLabel="Progress to Sunny’s next level" accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress, text: `${XP_PER_LEVEL - progress} XP to level ${level + 1}` }} style={styles.track}><View style={[styles.fill, { width: `${progress / XP_PER_LEVEL * 100}%` }]} /></View>}
        <Text style={styles.copy}>{ready ? `${XP_PER_LEVEL - progress} XP to level ${level + 1}` : 'Loading progress…'}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/sunny')} style={styles.sunnyButton}><Text style={styles.sunnyButtonText}>Visit Sunny</Text></Pressable>
        <ProgressSyncStatus />
      </View>
      <WalkAlertSettings />
      <View style={styles.footer}><SignOutButton /></View>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  fullWidthStat: { flexBasis: '100%', minWidth: 0 },
  safe: { flex: 1, backgroundColor: '#F4EBD3' }, page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 8, paddingBottom: 32, gap: 24 },
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' }, link: { fontSize: 16, lineHeight: 24, color: '#163DB5' },
  account: { gap: 12 }, title: { ...posterTitle, fontSize: 30, lineHeight: 38 }, label: { color: '#172B49', fontWeight: '600', fontSize: 16, lineHeight: 24 },
  email: { fontSize: 18, lineHeight: 28, color: '#163DB5', flexShrink: 1 }, detail: { paddingTop: 8, gap: 4 }, copy: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
  progress: { borderRadius: layout.radius, backgroundColor: softColors.gold, padding: layout.panelPadding, gap: 16 }, stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }, stat: { flex: 1, minWidth: 100, gap: 4 }, value: { ...posterTitle, fontSize: 44, lineHeight: 52 },
  track: { height: 10, borderRadius: 6, overflow: 'hidden', backgroundColor: '#E4D8B6' }, fill: { height: '100%', backgroundColor: '#163DB5' },
  sunnyButton: { borderRadius: layout.radius, minHeight: 52, backgroundColor: '#163DB5', justifyContent: 'center', alignItems: 'center', padding: 14 }, sunnyButtonText: { color: '#F4EBD3', fontSize: 16, lineHeight: 24, fontWeight: '600' }, footer: { paddingTop: 0 },
});
