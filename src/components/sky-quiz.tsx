import { layout, posterFont, posterTitle, softColors, surfaces } from '@/constants/surfaces';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { localDay, XP_REWARDS } from '@/lib/progression';
import { useProgress } from './progress-provider';

const questions = [
  { question: 'What makes clouds?', choices: ['Tiny water droplets or ice crystals', 'Smoke from the ground', 'Pieces of sunlight'], answer: 0, explanation: 'Clouds form when water vapour cools into tiny droplets or ice crystals.' },
  { question: 'When is the sun lowest in the sky?', choices: ['At midday', 'Near sunrise and sunset', 'At the same height all day'], answer: 1, explanation: 'At sunrise and sunset, the sun is close to the horizon.' },
  { question: 'What does a 30% rain chance describe?', choices: ['Rain for exactly 30 minutes', 'Rain over 30% of your photo', 'The probability of rain for that forecast'], answer: 2, explanation: 'Rain probability describes how likely rain is at a location during the forecast period.' },
];

export function SkyQuiz() {
  const { quizDay, ready, award } = useProgress();
  const [feedback, setFeedback] = useState('');
  const today = localDay();
  const question = questions[new Date().getDate() % questions.length];
  const completed = quizDay === today;
  function answer(index: number) {
    if (completed || !ready) return;
    if (index !== question.answer) {
      setFeedback('Try another answer.');
      return;
    }
    setFeedback('');
    award('quiz');
  }
  return <View style={[surfaces.card, styles.card]}>
    <View style={styles.heading}><Text style={styles.label}>DAILY SKY QUIZ</Text><Text style={[styles.label, { textAlign: 'right' }]}>{completed ? 'COMPLETED' : `+${XP_REWARDS.quiz} XP`}</Text></View>
    <Text style={styles.question}>{question.question}</Text>
    {completed ? <Text accessibilityLiveRegion="polite" style={styles.explanation}>{question.explanation} Next quiz tomorrow.</Text> : question.choices.map((choice, index) => <Pressable key={choice} accessibilityRole="button" disabled={!ready} accessibilityState={{ disabled: !ready }} onPress={() => answer(index)} style={({ pressed }) => [surfaces.button, styles.answer, pressed && surfaces.pressed]}><Text style={styles.answerText}>{choice}</Text></Pressable>)}
    {!!feedback && <Text accessibilityLiveRegion="polite" style={styles.explanation}>{feedback}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: 'transparent', gap: 16, borderWidth: 0 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingBottom: 4 },
  label: { color: '#4B5668', fontSize: 16, lineHeight: 24, letterSpacing: 0.8 },
  question: { fontFamily: posterFont, color: '#172B49', fontSize: 28, lineHeight: 36, marginVertical: 4, ...posterTitle },
  answer: { borderRadius: layout.radius, minHeight: 52, padding: 16, borderWidth: 0, backgroundColor: softColors.blue, justifyContent: 'center' },
  answerText: { color: '#163DB5', fontSize: 16, lineHeight: 24 },
  explanation: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
});
