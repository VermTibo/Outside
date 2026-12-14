import { WalkAlertSettings } from '@/components/walk-alerts';
import { ProfileNameEditor } from '@/components/profile-name-editor';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/components/auth-provider';
import { CharacterProgress } from '@/components/character-progress';
import { OutsideMasthead } from '@/components/outside-masthead';
import { SignOutButton } from '@/components/sign-out-button';
import { layout, softColors, surfaces } from '@/constants/surfaces';

export default function ProfileScreen() {
  const { session } = useAuth();
  const user = session?.user;
  const name = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  const created = user?.created_at ? new Date(user.created_at) : null;
  const joined = created && Number.isFinite(created.getTime()) ? created.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      <OutsideMasthead title="PROFILE" />
      {user && <ProfileNameEditor key={user.id} userId={user.id} fallbackName={name}>
        <Text selectable style={styles.email}>{user.email || 'Email unavailable'}</Text>
        {joined && <Text style={styles.caption}>Member since {joined}</Text>}
      </ProfileNameEditor>}
      <CharacterProgress showTotal>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate('/sunny')}
          style={({ pressed }) => [styles.sunnyButton, pressed && surfaces.pressed]}>
          <Text style={styles.sunnyButtonText}>Visit Sunny</Text>
          <View style={styles.chevron} />
        </Pressable>
      </CharacterProgress>
      <View style={styles.settings}>
        <WalkAlertSettings />
      </View>
      <SignOutButton />
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4EBD3' },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 8, paddingBottom: 32 },
  email: { fontSize: 16, lineHeight: 24, color: '#172B49', marginTop: 4 },
  caption: { color: '#4B5668', fontSize: 14, lineHeight: 20, marginTop: 4 },
  sunnyButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, borderRadius: layout.radius, minHeight: 60, backgroundColor: softColors.gold, paddingVertical: 14, paddingHorizontal: layout.panelPadding },
  sunnyButtonText: { flexShrink: 1, color: '#163DB5', fontSize: 16, lineHeight: 24, fontWeight: '700' },
  chevron: { width: 9, height: 9, borderRightWidth: 2, borderTopWidth: 2, borderColor: '#163DB5', transform: [{ rotate: '45deg' }] },
  settings: { marginVertical: 20 },
});
