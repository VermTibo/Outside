export function LocationMapView({ uri, name }: { uri: string; name: string }) {
  return <iframe key={uri} title={`Map of ${name}`} src={uri} loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: 220, border: 0, display: 'block', backgroundColor: '#D1DFE0' }} />;
}
