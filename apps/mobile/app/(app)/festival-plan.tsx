import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, radius, space, palette } from '@parentassist/config';
import { FESTIVALS } from '@parentassist/config';
import { useFestivalStore } from '../../src/store/festival-store';

export default function FestivalPlanScreen() {
  const router = useRouter();
  const festivalKey = useFestivalStore((s) => s.selectedFestivalKey);
  const meta = FESTIVALS[festivalKey];
  const festivalColor = meta?.primaryColor ?? colors.primary;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Plan for {meta?.name}</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.center}>
        <Text style={styles.emoji}>{meta?.emoji}</Text>
        <Text style={styles.title}>Coming soon</Text>
        <Text style={styles.sub}>
          Festival planning with recipes, activities and a full shopping list will be available here.
        </Text>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: festivalColor }]}
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>Back to {meta?.name} guide</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgApp },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  topTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.pagePad,
    gap: 12,
  },
  emoji: { fontSize: 48, marginBottom: 4 },
  title: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: fonts.body,
    fontSize: fontSizes['2xl'],
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  btn: {
    borderRadius: radius['2xl'],
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  btnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: palette.white,
  },
});
