import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Animated,
  StyleSheet,
  Dimensions,
  TouchableWithoutFeedback,
  Linking,
} from 'react-native';
import { useRef, useState, useCallback, useEffect } from 'react';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, fontSizes, radius, space, shadows } from '@parentassist/config';
import { useKidsActivities } from '../../src/hooks/useKidsActivities';
import type { AgeGroup, TimeFilter, ActivityType, ParentContext } from '../../src/hooks/useKidsActivities';
import { usePlanStore } from '../../src/store/plan-store';
import { useUserStore } from '../../src/store/user-store';
import { useRecipeImage } from '../../src/hooks/useRecipeImage';
import type { KidsActivitySuggestion } from '@parentassist/types';
import { useActivityStore } from '../../src/store/activity-store';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.floor((SCREEN_WIDTH - space.pagePad * 2 - space.gap) / 2);
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.25);
const FOOD_BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';

function SkeletonCard() {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 0.4, duration: 700, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [anim]);
  return <Animated.View style={[styles.skeletonCard, { opacity: anim }]} />;
}

function ActivityCard({ activity, onPress, isSaved, onSave }: {
  activity: KidsActivitySuggestion;
  onPress: () => void;
  isSaved: boolean;
  onSave: () => void;
}) {
  const imageQuery = `${activity.name} children craft indoor`;
  const { data: imageData } = useRecipeImage(imageQuery, 'activity', CARD_WIDTH * 3);
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      <Image
        source={imageData ? { uri: imageData.uri } : undefined}
        placeholder={FOOD_BLURHASH}
        contentFit="cover"
        style={StyleSheet.absoluteFillObject}
        transition={300}
      />
      <LinearGradient
        colors={['transparent', 'rgba(46,41,37,0.85)']}
        start={{ x: 0, y: 0.3 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <TouchableOpacity style={styles.heartBtn} onPress={(e) => { e.stopPropagation(); onSave(); }} hitSlop={8}>
        <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={16} color={isSaved ? colors.accent : '#fff'} />
      </TouchableOpacity>
      <View style={styles.cardOverlay}>
        <Text style={styles.cardName} numberOfLines={2}>{activity.name}</Text>
        <View style={styles.cardTypeRow}>
          <View style={styles.cardDot} />
          <Text style={styles.cardType} numberOfLines={1}>
            {activity.supervisionLevel === 'independent' ? 'Solo' : 'Light supervision'}
            {' · '}{activity.messLevel === 'none' ? 'No mess' : `${activity.messLevel} mess`}
          </Text>
        </View>
        <Text style={styles.cardMeta}>{activity.timeMinutes} min · Ages {activity.ageMin}–{activity.ageMax}</Text>
      </View>
    </TouchableOpacity>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.chip, active && styles.chipActive]} onPress={onPress} activeOpacity={0.75}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function KidsFilterSheet({ visible, onClose, filters, setAgeGroup, setTimeFilter, setActivityType, setParentContext, clearFilters }: {
  visible: boolean;
  onClose: () => void;
  filters: { ageGroup: AgeGroup; timeFilter: TimeFilter; activityType: ActivityType; parentContext: ParentContext };
  setAgeGroup: (v: AgeGroup) => void;
  setTimeFilter: (v: TimeFilter) => void;
  setActivityType: (v: ActivityType) => void;
  setParentContext: (v: ParentContext) => void;
  clearFilters: () => void;
}) {
  const slideAnim = useRef(new Animated.Value(500)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 260 }),
        Animated.timing(overlayAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 500, duration: 220, useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, slideAnim, overlayAnim]);

  const hasFilters = !!(filters.timeFilter || filters.activityType || filters.parentContext);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: overlayAnim }]}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
      </Animated.View>
      <Animated.View style={[styles.filterSheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.sheetHandle} />
        <View style={styles.filterSheetHeader}>
          <Text style={styles.filterSheetTitle}>Filter activities</Text>
          <TouchableOpacity onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.filterSheetContent}>
          <Text style={styles.filterSectionLabel}>Time available</Text>
          <View style={styles.filterChips}>
            {([10, 20, 30] as TimeFilter[]).map((t) => (
              <Chip key={String(t)} label={t === 30 ? '30+ mins' : `${t} mins`}
                active={filters.timeFilter === t}
                onPress={() => setTimeFilter(filters.timeFilter === t ? null : t)} />
            ))}
          </View>
          <View style={styles.filterDivider} />
          <Text style={styles.filterSectionLabel}>Activity type</Text>
          <View style={styles.filterChips}>
            {([
              ['creative', '🎨 Creative'],
              ['quiet_time', '📖 Quiet Time'],
              ['brain_boost', '🧠 Brain Boost'],
              ['movement', '🏃 Movement'],
              ['festival_fun', '🪔 Festival Fun'],
            ] as [ActivityType, string][]).map(([val, label]) => (
              <Chip key={val!} label={label} active={filters.activityType === val}
                onPress={() => setActivityType(filters.activityType === val ? null : val)} />
            ))}
          </View>
          <View style={styles.filterDivider} />
          <Text style={styles.filterSectionLabel}>Age group</Text>
          <View style={styles.filterChips}>
            {([
              ['3-5', '👶 3–5 yrs'],
              ['6-8', '🧒 6–8 yrs'],
              ['9+', '🧑 9+ yrs'],
              ['mixed', '👨‍👩‍👧 Mixed'],
            ] as [AgeGroup, string][]).map(([val, label]) => (
              <Chip key={val} label={label} active={filters.ageGroup === val}
                onPress={() => setAgeGroup(val)} />
            ))}
          </View>
          <View style={styles.filterDivider} />
          <Text style={styles.filterSectionLabel}>Parent context</Text>
          <View style={styles.filterChips}>
            {([
              ['while_cooking', '🍳 While Cooking'],
              ['work_call', '💻 Work Call'],
              ['quick_reset', '⚡ Quick Reset'],
              ['rainy_day', '🌧 Rainy Day'],
              ['before_dinner', '🌙 Before Dinner'],
              ['wind_down', '😴 Wind Down'],
            ] as [ParentContext, string][]).map(([val, label]) => (
              <Chip key={val!} label={label} active={filters.parentContext === val}
                onPress={() => setParentContext(filters.parentContext === val ? null : val)} />
            ))}
          </View>
        </ScrollView>
        <View style={styles.filterFooter}>
          {hasFilters && (
            <TouchableOpacity onPress={clearFilters} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>Clear all</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onClose} style={styles.applyBtn} activeOpacity={0.85}>
            <Text style={styles.applyBtnText}>Apply filters</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

export default function KidsTabScreen() {
  const router = useRouter();
  const { setAfternoonActivity } = usePlanStore();
  const upcomingFestival = useUserStore((s) => s.upcomingFestival);

  const {
    activities, safetyReminder, isLoading,
    filters, setAgeGroup, setTimeFilter, setActivityType, setParentContext,
    clearFilters, refresh, kidsInfo, activeFilterCount,
  } = useKidsActivities();

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const toastAnim = useRef(new Animated.Value(80)).current;

  const kidsSubtitle = (() => {
    if (kidsInfo.length === 0) return 'Matched to your family';
    const hasNames = kidsInfo.some((k) => k.name);
    if (hasNames) return 'For ' + kidsInfo.map((k) => k.name ? `${k.name} (${k.age})` : `age ${k.age}`).join(' & ');
    return 'For ages ' + kidsInfo.map((k) => k.age).join(' & ');
  })();

  const openDetail = useCallback((activity: KidsActivitySuggestion) => {
    useActivityStore.getState().setActiveActivity(activity);
    router.push('/(app)/activity-detail');
  }, [router]);



  const showToast = useCallback(() => {
    setToastVisible(true);
    Animated.spring(toastAnim, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 80, duration: 220, useNativeDriver: true })
        .start(() => setToastVisible(false));
    }, 2500);
  }, [toastAnim]);



  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }, []);

  const openYouTube = useCallback((name: string) => {
    const query = encodeURIComponent(`${name} for kids`);
    Linking.openURL(`https://www.youtube.com/results?search_query=${query}`);
  }, []);

  const row1 = isLoading ? [] : activities.slice(0, 2);
  const row2 = isLoading ? [] : activities.slice(2, 4);

  const activePills: { label: string; onRemove: () => void }[] = [];
  if (filters.parentContext) {
    const labels: Record<string, string> = {
      while_cooking: '🍳 While Cooking', work_call: '💻 Work Call',
      quick_reset: '⚡ Quick Reset', rainy_day: '🌧 Rainy Day',
      before_dinner: '🌙 Before Dinner', wind_down: '😴 Wind Down',
    };
    activePills.push({ label: labels[filters.parentContext] ?? filters.parentContext, onRemove: () => setParentContext(null) });
  }
  if (filters.activityType) {
    const labels: Record<string, string> = {
      creative: '🎨 Creative', quiet_time: '📖 Quiet Time',
      brain_boost: '🧠 Brain Boost', movement: '🏃 Movement', festival_fun: '🪔 Festival Fun',
    };
    activePills.push({ label: labels[filters.activityType] ?? filters.activityType, onRemove: () => setActivityType(null) });
  }
  if (filters.timeFilter) {
    activePills.push({ label: `⏱ ${filters.timeFilter} mins`, onRemove: () => setTimeFilter(null) });
  }

  const contextNote = ['Indoor', filters.ageGroup === 'mixed' ? 'Mixed ages' : `Ages ${filters.ageGroup}`].join(' · ');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        <View style={styles.header}>
          <Text style={styles.heading}>Kids Activities 🎨</Text>
          <View style={styles.headerRow2}>
            <Text style={styles.subheading}>{kidsSubtitle}</Text>
            <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterSheetOpen(true)} activeOpacity={0.8}>
              <Ionicons name="options-outline" size={15} color={colors.textOnPrimary} />
              <Text style={styles.filterBtnText}>Filters</Text>
              {activeFilterCount > 0 && (
                <View style={styles.filterCount}>
                  <Text style={styles.filterCountText}>{activeFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {activePills.length > 0 && (
          <View style={styles.pillsRow}>
            {activePills.map((p) => (
              <TouchableOpacity key={p.label} style={styles.activePill} onPress={p.onRemove} activeOpacity={0.75}>
                <Text style={styles.activePillText}>{p.label}</Text>
                <Ionicons name="close" size={11} color={colors.accentDark} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Suggested for now</Text>
          <Text style={styles.contextNote}>{contextNote}</Text>
        </View>

        <View style={styles.cardRow}>
          {isLoading ? [0, 1].map((i) => <SkeletonCard key={i} />) : row1.map((a) => (
            <ActivityCard key={a.id} activity={a} onPress={() => openDetail(a)}
              isSaved={savedIds.includes(a.id)} onSave={() => toggleSave(a.id)} />
          ))}
        </View>

        <View style={styles.cardRow}>
          {isLoading ? [0, 1].map((i) => <SkeletonCard key={i} />) : row2.map((a) => (
            <ActivityCard key={a.id} activity={a} onPress={() => openDetail(a)}
              isSaved={savedIds.includes(a.id)} onSave={() => toggleSave(a.id)} />
          ))}
        </View>

        <View style={styles.refreshBlock}>
          <View style={styles.refreshLeft}>
            <View style={styles.refreshIcon}>
              <Ionicons name="sparkles" size={14} color="#fff" />
            </View>
            <View>
              <Text style={styles.refreshTitle}>Not feeling these?</Text>
              <Text style={styles.refreshSub}>{contextNote}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={refresh} disabled={isLoading} activeOpacity={0.8}>
            <Ionicons name="refresh" size={12} color="#fff" />
            <Text style={styles.refreshBtnText}>{isLoading ? 'Loading…' : 'Refresh'}</Text>
          </TouchableOpacity>
        </View>


        <View style={styles.safetyReminder}>
          <Text style={styles.safetyText}>🛡 {safetyReminder}</Text>
        </View>

      </ScrollView>

      <KidsFilterSheet
        visible={filterSheetOpen} onClose={() => setFilterSheetOpen(false)}
        filters={filters} setAgeGroup={setAgeGroup} setTimeFilter={setTimeFilter}
        setActivityType={setActivityType} setParentContext={setParentContext} clearFilters={clearFilters}
      />



      {toastVisible && (
        <Animated.View style={[styles.toast, { transform: [{ translateY: toastAnim }] }]}>
          <Text style={styles.toastText}>Added to today's plan ✓</Text>
          <TouchableOpacity onPress={() => router.push('/(app)/today')} style={styles.toastAction}>
            <Text style={styles.toastActionText}>View →</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgApp },
  scroll: { flex: 1 },
  content: { paddingBottom: 24 },
  header: { paddingHorizontal: space.pagePad, paddingTop: 20, paddingBottom: 8 },
  heading: { fontFamily: fonts.bodyMed, fontSize: fontSizes['6xl'], color: colors.textPrimary, marginBottom: 4 },
  headerRow2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subheading: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.textSecondary, flex: 1 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 6, paddingHorizontal: 11, ...shadows.button },
  filterBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.textOnPrimary },
  filterCount: { backgroundColor: colors.accent, borderRadius: radius.full, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  filterCountText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xs, color: '#fff' },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: space.pagePad, paddingBottom: 8 },
  activePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accentLight, borderWidth: 1, borderColor: colors.borderActivePill, borderRadius: radius.full, paddingVertical: 4, paddingHorizontal: 10 },
  activePillText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: colors.accentDark },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.pagePad, paddingBottom: 10 },
  sectionTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes['2xl'], color: colors.textPrimary },
  contextNote: { fontFamily: fonts.body, fontSize: fontSizes.sm, color: colors.textSecondary },
  cardRow: { flexDirection: 'row', gap: space.gap, paddingHorizontal: space.pagePad, marginBottom: space.gap },
  card: { width: CARD_WIDTH, height: CARD_HEIGHT, borderRadius: radius['3xl'], overflow: 'hidden', backgroundColor: colors.cardBgDosa },
  heartBtn: { position: 'absolute', top: 8, right: 8, zIndex: 2, width: 28, height: 28, borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  cardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 10, gap: 2 },
  cardName: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xl, color: '#fff', lineHeight: 18 },
  cardTypeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardDot: { width: 5, height: 5, borderRadius: radius.full, backgroundColor: '#5ec45e' },
  cardType: { fontFamily: fonts.body, fontSize: fontSizes.xs, color: 'rgba(255,255,255,0.78)', flex: 1 },
  cardMeta: { fontFamily: fonts.body, fontSize: fontSizes.xs, color: 'rgba(255,255,255,0.65)' },
  skeletonCard: { width: CARD_WIDTH, height: CARD_HEIGHT, borderRadius: radius['3xl'], backgroundColor: colors.borderChip },
  refreshBlock: { marginHorizontal: space.pagePad, marginBottom: 10, backgroundColor: colors.primaryLight, borderWidth: 0.5, borderColor: colors.borderChip, borderRadius: radius['2xl'], paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  refreshLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  refreshIcon: { width: 32, height: 32, borderRadius: radius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  refreshTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.primaryDark },
  refreshSub: { fontFamily: fonts.body, fontSize: fontSizes.base, color: colors.textSecondary },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accent, borderRadius: radius.lg, paddingVertical: 6, paddingHorizontal: 12 },
  refreshBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: '#fff' },
  safetyReminder: { backgroundColor: colors.primaryLight, borderTopWidth: 0.5, borderTopColor: colors.borderChip, paddingHorizontal: space.pagePad, paddingVertical: 10 },
  safetyText: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.primaryDark, lineHeight: 18 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(46,41,37,0.45)' },
  filterSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.bgSurface, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 34, maxHeight: '88%' },
  sheetHandle: { width: 36, height: 4, borderRadius: radius.full, backgroundColor: colors.borderDefault, alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  filterSheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.pagePad, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: colors.borderDefault },
  filterSheetTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes['2xl'], color: colors.textPrimary },
  filterSheetContent: { paddingVertical: 8 },
  filterSectionLabel: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xs, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.7, paddingHorizontal: space.pagePad, paddingTop: 12, paddingBottom: 8 },
  filterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: space.pagePad, paddingBottom: 8 },
  filterDivider: { height: 0.5, backgroundColor: colors.borderDefault, marginHorizontal: space.pagePad, marginTop: 4 },
  filterFooter: { paddingHorizontal: space.pagePad, paddingTop: 12, gap: 8, borderTopWidth: 0.5, borderTopColor: colors.borderDefault },
  clearBtn: { alignItems: 'center', paddingVertical: 4 },
  clearBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.textSecondary },
  applyBtn: { backgroundColor: colors.primary, borderRadius: radius.lg, paddingVertical: 13, alignItems: 'center', ...shadows.button },
  applyBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes['2xl'], color: '#fff' },
  chip: { borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1.5, borderColor: colors.borderDefault, backgroundColor: colors.bgSurface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.textSecondary },
  chipTextActive: { color: '#fff' },
  detailContent: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 8 },
  detailHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 6 },
  detailTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes['5xl'], color: colors.textPrimary, flex: 1, marginRight: 12 },
  detailDesc: { fontFamily: fonts.body, fontSize: fontSizes.xl, color: colors.textSecondary, lineHeight: 21, marginBottom: 12 },
  badgeRow: { gap: 6, marginBottom: 12 },
  badge: { backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.borderChip, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.primaryDark },
  whyCard: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: 12, marginBottom: 12 },
  whyTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.primaryDark, marginBottom: 4 },
  whyText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.primary, lineHeight: 20 },
  sectionLabel: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.textPrimary, marginBottom: 6 },
  materialsText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textSecondary, marginBottom: 12, lineHeight: 20 },
  stepsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  stepsCount: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.accent },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 10 },
  stepNum: { width: 26, height: 26, borderRadius: radius.full, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  stepNumText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primaryDark },
  stepInstruction: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textPrimary, lineHeight: 20 },
  stepTip: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  tipsCard: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: 12, marginBottom: 12 },
  tipsTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.primaryDark, marginBottom: 6 },
  tipText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.primary, lineHeight: 20, marginBottom: 3 },
  twoCol: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  twoColCard: { flex: 1, borderRadius: radius.lg, padding: 10 },
  learningCard: { backgroundColor: colors.primaryLight },
  safetyCard: { backgroundColor: colors.accentLight },
  twoColTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primaryDark, marginBottom: 5 },
  twoColTitleCoral: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.accentDark, marginBottom: 5 },
  twoColText: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.primary, lineHeight: 18 },
  twoColTextCoral: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.accentDark, lineHeight: 18 },
  involvementCard: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: 12, marginBottom: 12 },
  involvementHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  involvementTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.primaryDark },
  involvementBadge: { backgroundColor: colors.borderChip, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  involvementBadgeText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: colors.primaryDark },
  involvementBar: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  involvementSegment: { flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.borderChip },
  involvementSegmentActive: { backgroundColor: colors.primary },
  involvementLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  involvementLabel: { fontFamily: fonts.body, fontSize: fontSizes.xs, color: colors.textSecondary },
  involvementNote: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.primary, lineHeight: 20 },
  culturalText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.accent, lineHeight: 20, marginBottom: 8 },
  detailCta: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopWidth: 0.5, borderTopColor: colors.borderDefault, gap: 8 },
  startBtn: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingVertical: 13, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  startBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xl, color: '#fff' },
  ctaRow: { flexDirection: 'row', gap: 8 },
  ctaOutline: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primaryLight, borderWidth: 1.5, borderColor: colors.borderChip, borderRadius: radius.lg, paddingVertical: 10 },
  ctaOutlineText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primary },
  toast: { position: 'absolute', bottom: 90, left: 20, right: 20, backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...shadows.card },
  toastText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: '#fff', flex: 1 },
  toastAction: { paddingLeft: 12 },
  toastActionText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: 'rgba(255,255,255,0.85)' },
});