import {
  useCallback, useEffect, useRef, useState, useMemo,
} from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Dimensions, Modal, Animated, TouchableWithoutFeedback, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  colors, fonts, fontSizes, radius, space, shadows,
  FESTIVALS, type FestivalId,
} from '@parentassist/config';

import { useUserStore } from '../../src/store/user-store';
import { useFilterStore, type MealType } from '../../src/store/filter-store';
import { useRecipeStore } from '../../src/store/recipe-store';
import { useActivityStore } from '../../src/store/activity-store';
import { useShoppingStore } from '../../src/store/shopping-store';
import { useUserProfile } from '../../src/hooks/useUserProfile';
import { useAISuggestions } from '../../src/hooks/useAISuggestions';
import { useKidsActivities } from '../../src/hooks/useKidsActivities';
import { FilterSheet } from '../../src/components/home/FilterSheet';
import { MealCard, type DishData, CARD_HEIGHT } from '../../src/components/home/MealCard';
import { ActivityCard } from '../../src/components/home/ActivityCard';
import { SkeletonCard } from '../../src/components/home/SkeletonCard';
import type { KidsActivitySuggestion } from '@parentassist/types';
import type { ParentContext, ActivityType, TimeFilter as ActTimeFilter, KidsFilters } from '../../src/hooks/useKidsActivities';

// ── Fallback meals (shown while API loads) ────────────────────────────────────

const FALLBACK_MEALS: DishData[] = [
  { name: 'Dal Tadka', time: '30 min', isVeg: true, description: 'Comforting yellow lentil curry with tempered spices.' },
  { name: 'Poha', time: '15 min', isVeg: true, description: 'Light flattened rice with mustard seeds and curry leaves.' },
  { name: 'Paneer Butter Masala', time: '35 min', isVeg: true, description: 'Rich tomato cream curry with soft paneer.' },
  { name: 'Aloo Gobi', time: '25 min', isVeg: true, description: 'Dry potato and cauliflower stir fry with spices.' },
  { name: 'Idli Sambar', time: '30 min', isVeg: true, description: 'Steamed rice cakes with tangy lentil soup.' },
  { name: 'Rajma Chawal', time: '40 min', isVeg: true, description: 'Kidney bean curry served over steamed rice.' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

function displayName(user: ReturnType<typeof useUserStore.getState>['user']): string {
  if (!user) return '';
  const meta = user.user_metadata as Record<string, unknown>;
  const name = (meta['name'] ?? meta['full_name'] ?? '') as string;
  return name.split(' ')[0] ?? '';
}

function mealTypeForHour(hour: number): MealType {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 15 && hour < 18) return 'snack';
  return 'dinner';
}

function cookingTimeToFilter(mins: number): '15min' | '30min' | 'more' {
  if (mins <= 15) return '15min';
  if (mins <= 30) return '30min';
  return 'more';
}

const SKELETONS = [0, 1, 2];

// ── Main screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  useUserProfile();

  const router = useRouter();
  const user             = useUserStore((s) => s.user);
  const cookingTimeMax   = useUserStore((s) => s.cookingTimeMax);
  const cuisinePrefs     = useUserStore((s) => s.cuisinePreferences);
  const dietPreference   = useUserStore((s) => s.dietPreference);
  const upcomingFestival = useUserStore((s) => s.upcomingFestival);

  const mealType           = useFilterStore((s) => s.mealType);
  const hasBeenInitialised = useFilterStore((s) => s.hasBeenInitialised);
  const setMealType        = useFilterStore((s) => s.setMealType);
  const initialiseFilters  = useFilterStore((s) => s.initialise);

  const setActiveRecipe   = useRecipeStore((s) => s.setActiveRecipe);
  const setActiveActivity = useActivityStore((s) => s.setActiveActivity);

  // Safe shopping count — select raw data, compute inline (avoids infinite loop)
  const shoppingItems  = useShoppingStore((s) => s.items);
  const missingCount   = shoppingItems.filter((i) => !i.checked && !i.isStaple).length;

  const [mealFilterSheetOpen, setMealFilterSheetOpen]         = useState(false);
  const [activityFilterSheetOpen, setActivityFilterSheetOpen] = useState(false);
  const [chipSelection, setChipSelection]                     = useState<MealType | 'all'>('all');

  // - Meal Active Filter Count
  const mealType_val = useFilterStore((s) => s.mealType);
  const timeFilter_val = useFilterStore((s) => s.timeFilter);
  const mood_val = useFilterStore((s) => s.mood);
  const selectedCuisine_val = useFilterStore((s) => s.selectedCuisine);
  const mealActiveFilterCount = [
    timeFilter_val !== '30min' ? timeFilter_val : null,
    mood_val !== 'comfort' ? mood_val : null,
    selectedCuisine_val,
  ].filter(Boolean).length;

  // ── Meal suggestions ────────────────────────────────────────────────────────

  const { aiDishes, isLoading: mealIsLoading, refresh: refreshMeals } = useAISuggestions();

  const [displayMeals, setDisplayMeals]   = useState<DishData[]>([]);
  const mealPoolRef                        = useRef<DishData[]>([]);
  const mealSeenRef                        = useRef<Set<string>>(new Set());
  const prevMealLoadingRef                 = useRef(false);
  const mealLoadingMoreRef                 = useRef(false);

  // Reset on new load
  useEffect(() => {
    if (mealIsLoading && !prevMealLoadingRef.current) {
      setDisplayMeals([]);
      mealPoolRef.current = [];
      mealSeenRef.current = new Set();
      mealLoadingMoreRef.current = false;
    }
    prevMealLoadingRef.current = mealIsLoading;
  }, [mealIsLoading]);

  // Seed display when AI returns data
  useEffect(() => {
    if (!aiDishes || aiDishes.length === 0 || mealIsLoading) return;
    mealLoadingMoreRef.current = false;
    const newDishes = aiDishes.filter((d) => !mealSeenRef.current.has(d.name));
    if (newDishes.length === 0) return;
    newDishes.forEach((d) => mealSeenRef.current.add(d.name));
    const toShow = newDishes.slice(0, 4);
    mealPoolRef.current = newDishes.slice(4);
    setDisplayMeals(toShow);
  }, [aiDishes, mealIsLoading]);

  const loadMoreMeals = useCallback(() => {
    if (mealIsLoading || mealLoadingMoreRef.current) return;
    const pool = mealPoolRef.current;
    if (pool.length >= 2) {
      const next = pool.slice(0, 2);
      mealPoolRef.current = pool.slice(2);
      setDisplayMeals((prev) => [...prev, ...next]);
      if (mealPoolRef.current.length < 3) {
        mealLoadingMoreRef.current = true;
        refreshMeals();
      }
    } else if (pool.length > 0) {
      mealPoolRef.current = [];
      setDisplayMeals((prev) => [...prev, ...pool]);
      mealLoadingMoreRef.current = true;
      refreshMeals();
    } else if (!mealLoadingMoreRef.current) {
      mealLoadingMoreRef.current = true;
      refreshMeals();
    }
  }, [mealIsLoading, refreshMeals]);

  // ── Activity suggestions ────────────────────────────────────────────────────

  const {
    activities,
    isLoading: actIsLoading,
    refresh: refreshActivities,
    filters: actFilters,
    setParentContext,
    setActivityType,
    setTimeFilter: setActTimeFilter,
  } = useKidsActivities();

  const [displayActivities, setDisplayActivities] = useState<KidsActivitySuggestion[]>([]);
  const actPoolRef                                  = useRef<KidsActivitySuggestion[]>([]);
  const actSeenRef                                  = useRef<Set<string>>(new Set());
  const prevActLoadingRef                           = useRef(false);
  const actLoadingMoreRef                           = useRef(false);

  useEffect(() => {
    if (actIsLoading && !prevActLoadingRef.current) {
      setDisplayActivities([]);
      actPoolRef.current = [];
      actSeenRef.current = new Set();
      actLoadingMoreRef.current = false;
    }
    prevActLoadingRef.current = actIsLoading;
  }, [actIsLoading]);

  useEffect(() => {
    if (!activities || activities.length === 0 || actIsLoading) return;
    actLoadingMoreRef.current = false;
    const newActs = activities.filter((a) => !actSeenRef.current.has(a.id));
    if (newActs.length === 0) return;
    newActs.forEach((a) => actSeenRef.current.add(a.id));
    const toShow = newActs.slice(0, 4);
    actPoolRef.current = newActs.slice(4);
    setDisplayActivities(toShow);
  }, [activities, actIsLoading]);

  const loadMoreActivities = useCallback(() => {
    if (actIsLoading || actLoadingMoreRef.current) return;
    const pool = actPoolRef.current;
    if (pool.length >= 2) {
      const next = pool.slice(0, 2);
      actPoolRef.current = pool.slice(2);
      setDisplayActivities((prev) => [...prev, ...next]);
      if (actPoolRef.current.length < 3) {
        actLoadingMoreRef.current = true;
        refreshActivities();
      }
    } else if (pool.length > 0) {
      actPoolRef.current = [];
      setDisplayActivities((prev) => [...prev, ...pool]);
      actLoadingMoreRef.current = true;
      refreshActivities();
    } else if (!actLoadingMoreRef.current) {
      actLoadingMoreRef.current = true;
      refreshActivities();
    }
  }, [actIsLoading, refreshActivities]);

  // ── Initialise filters from profile (once per session) ───────────────────

  useEffect(() => {
    if (hasBeenInitialised) return;
    initialiseFilters({
      mealType: mealTypeForHour(new Date().getHours()),
      timeFilter: cookingTimeToFilter(cookingTimeMax),
      selectedCuisine: cuisinePrefs.length === 1 ? (cuisinePrefs[0] ?? null) : null,
      diet: dietPreference ?? 'veg',
    });
  }, [hasBeenInitialised, initialiseFilters, cookingTimeMax, cuisinePrefs, dietPreference]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleMealPress = useCallback(
    (dish: DishData) => {
      setActiveRecipe({
        id: dish.name.toLowerCase().replace(/\s+/g, '-'),
        name: dish.name,
        timeMinutes: dish.timeMinutes ?? (parseInt(dish.time, 10) || 30),
        diet: dish.isVeg ? 'Vegetarian' : 'Non-vegetarian',
        servings: 4,
        isAIPick: dish.isAIPick,
        mealType,
        moodTags: dish.moodTags,
        kidsRating: dish.kidsRating,
        allergyNote: dish.allergyNote,
      });
      router.push('/(app)/recipe-detail');
    },
    [setActiveRecipe, router, mealType],
  );

  const handleActivityPress = useCallback(
    (activity: KidsActivitySuggestion) => {
      setActiveActivity(activity);
      router.push('/(app)/activity-detail');
    },
    [setActiveActivity, router],
  );

  // ── Festival — nearest from all configured festivals ─────────────────────

  const activeFestival = useMemo(() => {
    if (upcomingFestival) return upcomingFestival;
    const now = new Date();
    const year = now.getFullYear();
    let nearest: { name: string; daysAway: number } | null = null;
    for (const festId of Object.keys(FESTIVALS) as FestivalId[]) {
      const meta = FESTIVALS[festId];
      let d = new Date(year, meta.approximate_month - 1, 15);
      if (d < now) d = new Date(year + 1, meta.approximate_month - 1, 15);
      const daysAway = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (!nearest || daysAway < nearest.daysAway) {
        nearest = { name: meta.name, daysAway };
      }
    }
    return nearest;
  }, [upcomingFestival]);

  const showFestivalStrip = !!activeFestival && activeFestival.daysAway <= 90;

  // ── Active filter counts ───────────────────────────────────────────────────

  const actActiveFilterCount = [
    actFilters.timeFilter,
    actFilters.activityType,
    actFilters.parentContext,
  ].filter(Boolean).length;

  // ── Derived ────────────────────────────────────────────────────────────────

  const greeting = greetingForHour(new Date().getHours());
  const name = displayName(user);

  // ── Render helpers ─────────────────────────────────────────────────────────

  const renderMealCard = useCallback(
    ({ item }: { item: DishData }) => (
      <MealCard dish={item} onPress={() => handleMealPress(item)} />
    ),
    [handleMealPress],
  );

  const renderActivityCard = useCallback(
    ({ item }: { item: KidsActivitySuggestion }) => (
      <ActivityCard activity={item} onPress={() => handleActivityPress(item)} />
    ),
    [handleActivityPress],
  );

  const mealKeyExtractor = useCallback((item: DishData) => item.name, []);
  const actKeyExtractor  = useCallback((item: KidsActivitySuggestion) => item.id, []);

  // ── UI ─────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>

        {/* ── Header: greeting + cart + bell ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>
              {greeting}{name ? `, ${name}` : ''} ✨
            </Text>
            <Text style={styles.subtext}>Let's make today feel easier.</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity
              onPress={() => router.push('/(app)/shopping-list' as any)}
              style={styles.iconBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Shopping list, ${missingCount} items`}
            >
              <Ionicons name="cart-outline" size={22} color={colors.textPrimary} />
              {missingCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {missingCount > 99 ? '99+' : missingCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Meal type chips ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {([
            ['all', 'All'],
            ['breakfast', 'Breakfast'],
            ['lunch', 'Lunch'],
            ['dinner', 'Dinner'],
            ['snack', 'Snack'],
          ] as [MealType | 'all', string][]).map(([type, label]) => {
            const active = chipSelection === type;
            return (
              <TouchableOpacity
                key={type}
                style={[styles.mealChip, active && styles.mealChipActive]}
                onPress={() => {
                  setChipSelection(type);
                  if (type === 'all') {
                    setMealType(mealTypeForHour(new Date().getHours()));
                  } else {
                    setMealType(type);
                  }
                  refreshMeals();
                }}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`${label} meals`}
              >
                <Text style={[styles.mealChipText, active && styles.mealChipTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── Meal section header ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>🍲 Quick meal ideas</Text>
          <View style={styles.sectionActions}>
            <TouchableOpacity
              onPress={() => setMealFilterSheetOpen(true)}
              style={styles.filterBtn}
            >
              <Ionicons name="options-outline" size={13} color={colors.primaryDark} />
              <Text style={styles.filterBtnText}>Filters</Text>
              {mealActiveFilterCount > 0 && (
                <View style={styles.filterCountBadge}>
                  <Text style={styles.filterCountText}>{mealActiveFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={refreshMeals}
              style={styles.refreshBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Try different meal ideas"
            >
              <Ionicons name="sparkles" size={13} color={colors.gold} />
              <Text style={styles.refreshBtnText}>Try different</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Meal cards ── */}
        {mealIsLoading && displayMeals.length === 0 ? (
          <View style={styles.skeletonRow}>
            {SKELETONS.map((i) => <SkeletonCard key={i} />)}
          </View>
        ) : displayMeals.length === 0 ? (
          // Fallback while waiting or on error
          <FlatList
            horizontal
            data={FALLBACK_MEALS}
            renderItem={({ item }) => (
              <MealCard dish={item} onPress={() => handleMealPress(item)} />
            )}
            keyExtractor={(item) => item.name}
            showsHorizontalScrollIndicator={false}
            style={styles.cardList}
            contentContainerStyle={styles.flatListContent}
            ItemSeparatorComponent={() => <View style={{ width: space.gap }} />}
          />
        ) : (
          <FlatList
            horizontal
            data={displayMeals}
            renderItem={renderMealCard}
            keyExtractor={mealKeyExtractor}
            showsHorizontalScrollIndicator={false}
            style={styles.cardList}
            contentContainerStyle={styles.flatListContent}
            ItemSeparatorComponent={() => <View style={{ width: space.gap }} />}
            onEndReached={displayMeals.length > 2 ? loadMoreMeals : undefined}
            onEndReachedThreshold={0.3}
            scrollEventThrottle={16}
          />
        )}

        {/* ── Divider ── */}
        <View style={styles.divider} />

        {/* ── Activity section header ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>🎨 Keep little hands busy</Text>
          <View style={styles.sectionActions}>
            <TouchableOpacity
              onPress={() => setActivityFilterSheetOpen(true)}
              style={styles.filterBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Activity filters"
            >
              <Ionicons name="options-outline" size={13} color={colors.primaryDark} />
              <Text style={styles.filterBtnText}>Filters</Text>
              {actActiveFilterCount > 0 && (
                <View style={styles.filterCountBadge}>
                  <Text style={styles.filterCountText}>{actActiveFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={refreshActivities}
              style={styles.refreshBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Try different activity ideas"
            >
              <Ionicons name="sparkles" size={13} color={colors.gold} />
              <Text style={styles.refreshBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Activity cards ── */}
        {actIsLoading && displayActivities.length === 0 ? (
          <View style={styles.skeletonRow}>
            {SKELETONS.map((i) => <SkeletonCard key={i} />)}
          </View>
        ) : (
          <FlatList
            horizontal
            data={displayActivities}
            renderItem={renderActivityCard}
            keyExtractor={actKeyExtractor}
            showsHorizontalScrollIndicator={false}
            style={styles.cardList}
            contentContainerStyle={styles.flatListContent}
            ItemSeparatorComponent={() => <View style={{ width: space.gap }} />}
            onEndReached={displayActivities.length > 2 ? loadMoreActivities : undefined}
            onEndReachedThreshold={0.3}
            scrollEventThrottle={16}
          />
        )}

        {/* ── Festival strip ── */}
        {showFestivalStrip && activeFestival ? (
          <TouchableOpacity
            onPress={() => router.push('/(app)/festivals')}
            style={styles.festivalStrip}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`${activeFestival.name} coming up`}
          >
            <View style={styles.festivalLeft}>
              <Text style={styles.festivalTitle}>
                🪔 {activeFestival.name}
                {activeFestival.daysAway === 0 ? ' · Today! 🎉'
                  : activeFestival.daysAway === 1 ? ' · Tomorrow'
                  : ` · In ${activeFestival.daysAway} days`}
              </Text>
              <Text style={styles.festivalSub}>Recipes · crafts · traditions</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
          </TouchableOpacity>
        ) : null}

        <View style={styles.bottomPad} />
      </View>

      {/* ── Filter sheets ── */}
      <FilterSheet
        visible={mealFilterSheetOpen}
        onClose={() => setMealFilterSheetOpen(false)}
      />

      {/* Activity filter sheet — reuse KidsFilterSheet from kids.tsx */}
      {activityFilterSheetOpen && (
        <ActivityFilterSheet
          visible={activityFilterSheetOpen}
          onClose={() => setActivityFilterSheetOpen(false)}
          filters={actFilters}
          setParentContext={setParentContext}
          setActivityType={setActivityType}
          setTimeFilter={setActTimeFilter}
        />
      )}
    </SafeAreaView>
  );
}


function ActivityFilterSheet({
  visible, onClose, filters, setParentContext, setActivityType, setTimeFilter,
}: {
  visible: boolean;
  onClose: () => void;
  filters: KidsFilters;
  setParentContext: (v: ParentContext) => void;
  setActivityType: (v: ActivityType) => void;
  setTimeFilter: (v: ActTimeFilter) => void;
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
  }, [visible]);

  const hasFilters = !!(filters.timeFilter || filters.activityType || filters.parentContext);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(46,41,37,0.45)', opacity: overlayAnim }]}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
      </Animated.View>
      <Animated.View style={[aStyles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={aStyles.handle} />
        <View style={aStyles.sheetHeader}>
          <Text style={aStyles.sheetTitle}>Filter activities</Text>
          <TouchableOpacity onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={aStyles.content}>

          <Text style={aStyles.label}>Time available</Text>
          <View style={aStyles.chips}>
            {([10, 20, 30] as ActTimeFilter[]).map((t) => (
              <Chip key={String(t)}
                label={t === 30 ? '30+ mins' : `${t} mins`}
                active={filters.timeFilter === t}
                onPress={() => setTimeFilter(filters.timeFilter === t ? null : t)}
              />
            ))}
          </View>

          <View style={aStyles.divider} />
          <Text style={aStyles.label}>Activity type</Text>
          <View style={aStyles.chips}>
            {([
              ['creative', '🎨 Creative'],
              ['quiet_time', '📖 Quiet Time'],
              ['brain_boost', '🧠 Brain Boost'],
              ['movement', '🏃 Movement'],
              ['festival_fun', '🪔 Festival Fun'],
            ] as [ActivityType, string][]).map(([val, lbl]) => (
              <Chip key={val!} label={lbl}
                active={filters.activityType === val}
                onPress={() => setActivityType(filters.activityType === val ? null : val)}
              />
            ))}
          </View>

          <View style={aStyles.divider} />
          <Text style={aStyles.label}>Parent context</Text>
          <View style={aStyles.chips}>
            {([
              ['while_cooking', '🍳 While Cooking'],
              ['work_call', '💻 Work Call'],
              ['quick_reset', '⚡ Quick Reset'],
              ['rainy_day', '🌧 Rainy Day'],
              ['before_dinner', '🌙 Before Dinner'],
              ['wind_down', '😴 Wind Down'],
            ] as [ParentContext, string][]).map(([val, lbl]) => (
              <Chip key={val!} label={lbl}
                active={filters.parentContext === val}
                onPress={() => setParentContext(filters.parentContext === val ? null : val)}
              />
            ))}
          </View>

        </ScrollView>
        <View style={aStyles.footer}>
          {hasFilters && (
            <TouchableOpacity onPress={() => {
              setTimeFilter(null);
              setActivityType(null);
              setParentContext(null);
            }} style={aStyles.clearBtn}>
              <Text style={aStyles.clearBtnText}>Clear all</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onClose} style={aStyles.applyBtn} activeOpacity={0.85}>
            <Text style={aStyles.applyBtnText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[aStyles.chip, active && aStyles.chipActive]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={[aStyles.chipText, active && aStyles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },
  container: {
    flex: 1,
    gap: 0,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
  },
  headerLeft: { flex: 1 },
  greeting: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['6xl'],
    color: colors.textPrimary,
    lineHeight: 32,
  },
  subtext: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    marginTop: 2,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    minWidth: 17,
    height: 17,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 1,
    borderWidth: 1.5,
    borderColor: colors.bgApp,
  },
  cartBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: 9,
    color: colors.textOnAccent,
    lineHeight: 12,
  },

  // Meal type chips
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: space.pagePad,
    paddingVertical: 10,
  },
  mealChip: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  mealChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  mealChipText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  mealChipTextActive: {
    color: '#fff',
  },

  // Section headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingTop: 14,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    borderRadius: radius.lg,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  filterBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.primaryDark,
  },
  filterCountBadge: {
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    width: 14, height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    fontFamily: fonts.bodyMed,
    fontSize: 9,
    color: '#fff',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  refreshBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.primaryDark,
  },

  // Cards
  cardList: {
    height: CARD_HEIGHT,
    flexShrink: 0,
  },
  flatListContent: {
    paddingLeft: space.pagePad,
    paddingRight: space.pagePad,
  },
  skeletonRow: {
    flexDirection: 'row',
    paddingHorizontal: space.pagePad,
    gap: space.gap,
  },

  // Divider
  divider: {
    height: 0.5,
    backgroundColor: colors.borderDefault,
    marginHorizontal: space.pagePad,
    marginTop: 12,
  },

  // Festival
  festivalStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: space.pagePad,
    marginTop: 14,
    backgroundColor: colors.primaryLight,
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    borderRadius: radius['2xl'],
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  festivalLeft: { flex: 1 },
  festivalTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.primaryDark,
  },
  festivalSub: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: 1,
  },

  bottomPad: { height: 24 },
});

// Activity filter sheet styles
const aStyles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: colors.bgSurface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    maxHeight: '88%',
  },
  handle: {
    width: 36, height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.borderDefault,
    alignSelf: 'center',
    marginTop: 10, marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.pagePad,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  sheetTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  content: { paddingVertical: 8 },
  label: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    paddingHorizontal: space.pagePad,
    paddingTop: 12,
    paddingBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    paddingHorizontal: space.pagePad,
    paddingBottom: 8,
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.borderDefault,
    marginHorizontal: space.pagePad,
    marginTop: 4,
  },
  chip: {
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    backgroundColor: colors.bgSurface,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  chipTextActive: { color: '#fff' },
  footer: {
    paddingHorizontal: space.pagePad,
    paddingTop: 12,
    gap: 8,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
  },
  clearBtn: { alignItems: 'center', paddingVertical: 4 },
  clearBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    ...shadows.button,
  },
  applyBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: '#fff',
  },
});
