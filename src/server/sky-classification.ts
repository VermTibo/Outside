// Prompts include dull winter skies as well as blue skies. Scores are relative
// to this candidate set, not calibrated probabilities of sky being present.
export const skyLabels = [
  'an open sky with white clouds', 'a clear blue sky',
  'a grey overcast sky completely covered with clouds',
  'a pale white cloudy sky on a winter day', 'a sunset or sunrise sky',
  'a night sky with stars or the moon', 'a sky full of dark storm clouds',
  'an outdoor sky above a small strip of rooftops or trees',
];
export const otherLabels = [
  'a table or desk indoors', 'an indoor room with a blank ceiling',
  'a close-up of a plain wall', 'furniture indoors', 'a close-up of an object',
  'a person', 'a computer or phone screen',
  'a landscape mostly filled with mountains, trees, or buildings',
  'a black or unrecognizable blurry photo',
];
export function assessSky(results: { label: string; score: number }[]) {
  if (!results.length || results.some(result => !Number.isFinite(result.score) || result.score < 0 || result.score > 1)) return false;
  const sky = results.filter(result => skyLabels.includes(result.label));
  const other = results.filter(result => !skyLabels.includes(result.label));
  const skyScore = sky.reduce((total, result) => total + result.score, 0);
  const topSky = Math.max(0, ...sky.map(result => result.score));
  const topOther = Math.max(0, ...other.map(result => result.score));
  return skyScore >= 0.65 && topSky >= topOther * 1.5;
}
