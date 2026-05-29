import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  colors, fonts, fontSizes, radius, space, shadows, palette,
} from '@parentassist/config';
import {
  FESTIVAL_IDS, getUpcomingFestivals,
} from '@parentassist/config';
import type { FestivalId, UpcomingFestivalInfo } from '@parentassist/config';
import { useFestivalStore } from '../../src/store/festival-store';
import { useRecipeImage } from '../../src/hooks/useRecipeImage';

// ── Constants ─────────────────────────────────────────────────────────────────

const BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';
const HERO_HEIGHT = 230;

const MONTH_NAMES = [
  '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// ── Hero card ─────────────────────────────────────────────────────────────────

function HeroCard({
  festival,
  onPress,
}: {
  festival: UpcomingFestivalInfo;
  onPress: () => void;
}) {
  const { data: image } = useRecipeImage(
    `${festival.name} festival celebration India`,
    'meal',
    420,
  );

  const daysLabel =
    festival.daysAway === 0
      ? 'Today! 🎉'
      : festival.daysAway === 1
      ? 'Tomorrow'
      : `In ${festival.daysAway} days`;

  return (
    <TouchableOpacity
      style={styles.heroCard}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <Image
        source={image ? { uri: image.uri } : undefined}
        placeholder={BLURHASH}
        contentFit="cover"
        style={StyleSheet.absoluteFillObject}
        transition={300}
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.72)']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Days badge */}
      <View style={[styles.heroDaysBadge, { backgroundColor: festival.primaryColor }]}>
        <Text style={styles.heroDaysBadgeText}>{daysLabel}</Text>
      </View>

      {/* Bottom overlay */}
      <View style={styles.heroOverlay}>
        <Text style={styles.heroEmoji}>{festival.emoji}</Text>
        <Text style={styles.heroName}>{festival.name}</Text>
        <Text style={styles.heroDate}>
          {new Date(festival.date).toLocaleDateString('en-AU', {
            day: 'numeric', month: 'long', year: 'numeric',
          })}
        </Text>
        <TouchableOpacity
          style={[styles.heroBtn, { backgroundColor: festival.primaryColor }]}
          onPress={onPress}
          activeOpacity={0.85}
        >
          <Text style={styles.heroBtnText}>Explore guide</Text>
          <Ionicons name="arrow-forward" size={14} color={palette.white} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ── Festival row ──────────────────────────────────────────────────────────────

function FestivalRow({
  festival,
  onPress,
}: {
  festival: UpcomingFestivalInfo;
  onPress: () => void;
}) {
  const approxMonth = festival.date
    ? MONTH_NAMES[new Date(festival.date).getMonth() + 1]
    : '';

  const daysLabel =
    festival.daysAway === 0
      ? 'Today'
      : festival.daysAway === 1
      ? 'Tomorrow'
      : `${festival.daysAway}d away`;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.72}>
      <View style={[styles.rowEmojiWrap, { backgroundColor: festival.primaryColor + '22' }]}>
        <Text style={styles.rowEmoji}>{festival.emoji}</Text>
      </View>
      <View style={styles.rowContent}>
        <Text style={styles.rowName}>{festival.name}</Text>
        <Text style={styles.rowDate}>
          {new Date(festival.date).toLocaleDateString('en-AU', {
            day: 'numeric', month: 'short',
          })}
          {approxMonth ? ` · ${approxMonth}` : ''}
        </Text>
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.rowDays, { color: festival.primaryColor }]}>{daysLabel}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function FestivalsScreen() {
  const router = useRouter();
  const setSelectedFestival = useFestivalStore((s) => s.setSelectedFestival);

  const all = getUpcomingFestivals(FESTIVAL_IDS);
  const hero = all[0] ?? null;
  const rest = all.slice(1);

  function navigateTo(key: FestivalId) {
    setSelectedFestival(key);
    router.push('/(app)/festival-detail' as never);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Festivals</Text>
        <TouchableOpacity hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="calendar-outline" size={21} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* ── Upcoming label ── */}
        <Text style={styles.sectionTitle}>Upcoming</Text>

        {/* ── Hero ── */}
        {hero && (
          <HeroCard festival={hero} onPress={() => navigateTo(hero.key)} />
        )}

        {/* ── More festivals ── */}
        {rest.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 28 }]}>More festivals</Text>
            <View style={styles.listCard}>
              {rest.map((f, idx) => (
                <View key={f.key}>
                  {idx > 0 && <View style={styles.divider} />}
                  <FestivalRow festival={f} onPress={() => navigateTo(f.key)} />
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },

  // Top bar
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
    fontSize: fontSizes['3xl'],
    color: colors.textPrimary,
  },

  // Scroll
  scroll: {
    paddingTop: 20,
    paddingHorizontal: space.pagePad,
    paddingBottom: 40,
  },

  sectionTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textSecondary,
    letterSpacing: 0.3,
    marginBottom: 12,
  },

  // Hero card
  heroCard: {
    height: HERO_HEIGHT,
    borderRadius: radius['3xl'],
    overflow: 'hidden',
    backgroundColor: colors.borderChip,
    justifyContent: 'flex-end',
    ...shadows.card,
  },
  heroDaysBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroDaysBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: palette.white,
  },
  heroOverlay: {
    padding: 18,
    gap: 4,
  },
  heroEmoji: {
    fontSize: 26,
    marginBottom: 2,
  },
  heroName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['5xl'],
    color: palette.white,
    lineHeight: 30,
  },
  heroDate: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 8,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  heroBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: palette.white,
  },

  // List card
  listCard: {
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    overflow: 'hidden',
    ...shadows.card,
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.borderDefault,
    marginLeft: 64,
  },

  // Festival row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowEmojiWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowEmoji: {
    fontSize: 20,
  },
  rowContent: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  rowDate: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowDays: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
  },
});
