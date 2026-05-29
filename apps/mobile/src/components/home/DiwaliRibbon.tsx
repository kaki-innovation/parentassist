import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts, fontSizes, radius, space } from '@parentassist/config';
import { getUpcomingFestivals, type FestivalId } from '@parentassist/config';
import { useUserStore } from '../../store/user-store';
import { useFestivalStore } from '../../store/festival-store';

const MAX_DAYS_RIBBON = 90;

export function DiwaliRibbon() {
  const festivals = useUserStore((s) => s.festivals);
  const setSelectedFestival = useFestivalStore((s) => s.setSelectedFestival);

  const enabledKeys = festivals
    .filter((f) => f.enabled)
    .map((f) => f.festival_key as FestivalId);

  const keysToCheck: FestivalId[] =
    enabledKeys.length > 0
      ? enabledKeys
      : ['diwali', 'holi', 'navratri', 'ganesh_chaturthi', 'raksha_bandhan', 'janmashtami', 'christmas', 'pongal'];

  const upcoming = getUpcomingFestivals(keysToCheck).find(
    (f) => f.daysAway <= MAX_DAYS_RIBBON,
  );

  if (!upcoming) return null;

  function handlePress() {
    setSelectedFestival(upcoming!.key);
    router.push('/(app)/festivals');
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.85}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={`${upcoming.name} is ${upcoming.daysAway} days away. Tap to open Festivals.`}
    >
      <View style={styles.left}>
        <Text style={[styles.eyebrow, { color: colors.primaryDark }]}>Coming up</Text>
        <Text style={styles.title}>{upcoming.name}</Text>
        <Text style={styles.subtitle}>Food · crafts · gifts · shopping</Text>
      </View>
      <View style={[styles.badge, { backgroundColor: upcoming.primaryColor }]}>
        <Text style={styles.badgeDays}>{upcoming.daysAway}</Text>
        <Text style={styles.badgeLabel}>days</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.festivalRibbon,
    borderWidth: 0.5,
    borderColor: colors.festivalBorder,
    borderRadius: radius['2xl'],
    paddingHorizontal: space.cardPad,
    paddingVertical: 10,
    minHeight: 44,
  },
  left: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  badgeDays: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textOnPrimary,
    lineHeight: 18,
  },
  badgeLabel: {
    fontFamily: fonts.body,
    fontSize: 9,
    color: colors.textOnPrimary,
    opacity: 0.85,
  },
});
