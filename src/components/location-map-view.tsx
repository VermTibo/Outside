import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

export function LocationMapView({ uri, name }: { uri: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return <View style={styles.frame}>
    {failed ? <Text style={styles.error}>Map unavailable. Use “Open map” to try in your browser.</Text> : <WebView
      accessibilityLabel={`Map of ${name}`} source={{ uri }} style={styles.map} startInLoadingState scrollEnabled={false}
      renderLoading={() => <View style={styles.loading}><ActivityIndicator color="#163DB5" /></View>}
      onError={() => setFailed(true)} onHttpError={() => setFailed(true)}
      onShouldStartLoadWithRequest={(request) => {
        if (request.url === uri || request.url === 'about:blank') return true;
        if (request.url.startsWith('https://www.openstreetmap.org/')) void Linking.openURL(request.url);
        return false;
      }}
    />}
  </View>;
}
const styles = StyleSheet.create({ frame: { height: 220, backgroundColor: '#D1DFE0', justifyContent: 'center' }, map: { flex: 1, backgroundColor: '#D1DFE0' }, loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' }, error: { color: '#172B49', fontSize: 16, lineHeight: 22, padding: 20 } });
