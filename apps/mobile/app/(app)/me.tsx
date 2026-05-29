import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, radius, space, shadows, palette } from '@parentassist/config';
import { FESTIVALS, CUISINES, getUpcomingFestivals, type FestivalId } from '@parentassist/config';
import { useAuth } from '../../src/hooks/useAuth';
import { useUserStore } from '../../src/store/user-store';
import { useUserProfile, type ProfileUpdate } from '../../src/hooks/useUserProfile';

// ── Design palette ────────────────────────────────────────────────────────────

const C = {
  bannerFrom: '#3F635A',
  bannerTo:   '#537D72',
  rowBorder:  colors.borderChip,
  rowText:    colors.textPrimary,
  rowValue:   colors.primary,
  chevron:    colors.borderDefault,
  primaryName: colors.textPrimary,
  badgeBorder: colors.borderDefault,
  badgeText:  colors.primaryDark,
  bgScreen:   colors.bgApp,
  sectionLabel: colors.textSecondary,
};

type SheetType =
  | 'diet'
  | 'spice'
  | 'kids'
  | 'kidsSpice'
  | 'cookingTime'
  | 'festivals'
  | 'location'
  | 'cuisines'
  | null;

// ── Option lists ──────────────────────────────────────────────────────────────

const DIET_OPTIONS = [
  { key: 'vegetarian', label: 'Vegetarian', emoji: '🥦' },
  { key: 'non_vegetarian', label: 'Non-vegetarian', emoji: '🍗' },
  { key: 'eggetarian', label: 'Eggetarian', emoji: '🥚' },
] as const;

const SPICE_OPTIONS = [
  { key: 'mild', label: 'Mild', emoji: '🟡', desc: 'Gentle flavours' },
  { key: 'medium', label: 'Medium', emoji: '🟠', desc: 'Balanced heat' },
  { key: 'hot', label: 'Hot', emoji: '🔴', desc: 'Good kick' },
  { key: 'extra_hot', label: 'Extra hot', emoji: '🌶️', desc: 'The more the better' },
] as const;

const KIDS_SPICE_OPTIONS = [
  { key: 'mild', label: 'Mild', emoji: '🟡', desc: 'Gentle, no heat' },
  { key: 'medium', label: 'Medium', emoji: '🟠', desc: 'Just a little kick' },
  { key: 'hot', label: 'Hot', emoji: '🔴', desc: 'They like it spicy' },
] as const;

const COOKING_TIME_OPTIONS = [
  { key: 15, label: 'Under 15 min', emoji: '⚡', desc: 'Super quick' },
  { key: 30, label: 'Under 30 min', emoji: '🕐', desc: 'Quick weeknight' },
  { key: 45, label: 'Under 45 min', emoji: '🕑', desc: 'Some prep ok' },
  { key: 60, label: '1 hour+', emoji: '🕒', desc: 'Love cooking' },
] as const;

const FESTIVAL_OPTIONS = [
  { key: 'diwali', label: 'Diwali' },
  { key: 'holi', label: 'Holi' },
  { key: 'navratri', label: 'Navratri' },
  { key: 'eid_al_fitr', label: 'Eid' },
  { key: 'christmas', label: 'Christmas' },
  { key: 'raksha_bandhan', label: 'Raksha Bandhan' },
  { key: 'ganesh_chaturthi', label: 'Ganesh Chaturthi' },
] as const;

const CITY_OPTIONS = [
  { key: 'melbourne', label: 'Melbourne' },
  { key: 'sydney', label: 'Sydney' },
  { key: 'brisbane', label: 'Brisbane' },
  { key: 'perth', label: 'Perth' },
  { key: 'adelaide', label: 'Adelaide' },
  { key: 'other', label: 'Other' },
] as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, '-');
}

function dietLabel(diet: string | null): string {
  const found = DIET_OPTIONS.find((o) => o.key === diet);
  return found ? found.label : '—';
}

function spiceLabel(spice: string | null): string {
  const found = SPICE_OPTIONS.find((o) => o.key === spice);
  return found ? capitalize(found.label) : '—';
}

function cookingLabel(mins: number): string {
  const found = COOKING_TIME_OPTIONS.find((o) => o.key === mins);
  return found ? found.label : `${mins} min`;
}

function cityLabel(city: string): string {
  const found = CITY_OPTIONS.find((o) => o.key === city);
  return found ? found.label : capitalize(city);
}

function kidsAgesLabel(kids: { age: number }[]): string {
  if (kids.length === 0) return 'No kids added';
  if (kids.length === 1) return `${kids[0]?.age} yrs`;
  return kids.map((k) => k.age).join(' & ') + ' yrs';
}

function festivalsLabel(festivals: { festival_key: string; enabled: boolean }[]): string {
  const enabled = festivals.filter((f) => f.enabled).map((f) => {
    const meta = FESTIVALS[f.festival_key as keyof typeof FESTIVALS];
    return meta ? meta.name : capitalize(f.festival_key);
  });
  if (enabled.length === 0) return 'None selected';
  if (enabled.length <= 2) return enabled.join(', ');
  return `${enabled[0]}, +${enabled.length - 1} more`;
}

function streakDays(createdAt: string | null): number {
  if (!createdAt) return 0;
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000);
}

function nearestFestival(
  festivals: { festival_key: string; enabled: boolean }[],
): { emoji: string; name: string } | null {
  const enabledKeys = festivals.filter((f) => f.enabled).map((f) => f.festival_key as FestivalId);
  const upcoming = getUpcomingFestivals(enabledKeys);
  if (upcoming.length === 0) return null;
  return { emoji: upcoming[0].emoji, name: upcoming[0].name };
}

// ── Skeleton pref row ─────────────────────────────────────────────────────────

function SkeletonPrefRow({ last = false }: { last?: boolean }) {
  const anim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View style={[skelStyles.row, last && styles.prefRowLast, { opacity: anim }]}>
      <View style={skelStyles.icon} />
      <View style={skelStyles.title} />
      <View style={skelStyles.value} />
    </Animated.View>
  );
}

const skelStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderDefault,
    minHeight: 50,
    gap: 4,
  },
  icon: { width: 18, height: 18, borderRadius: 4, backgroundColor: colors.borderChip, flexShrink: 0 },
  title: { flex: 1, height: 13, borderRadius: 4, backgroundColor: colors.borderChip },
  value: { width: 64, height: 11, borderRadius: 4, backgroundColor: colors.borderChip },
});

// ── Sub-components ────────────────────────────────────────────────────────────

function OptionRow({
  emoji,
  label,
  desc,
  selected,
  onPress,
}: {
  emoji: string;
  label: string;
  desc?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[optStyles.row, selected && optStyles.rowSelected]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={optStyles.emoji}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[optStyles.label, selected && optStyles.labelSelected]}>{label}</Text>
        {desc ? <Text style={optStyles.desc}>{desc}</Text> : null}
      </View>
      <View style={[optStyles.radio, selected && optStyles.radioSelected]}>
        {selected ? <View style={optStyles.radioDot} /> : null}
      </View>
    </TouchableOpacity>
  );
}

const optStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: C.rowBorder,
    marginBottom: 4,
    backgroundColor: colors.bgSurface,
    gap: 6,
  },
  rowSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  emoji: { fontSize: 20 },
  label: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.base,
    color: C.rowText,
  },
  labelSelected: { color: colors.primary },
  desc: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
});

function SheetHeader({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}) {
  return (
    <View style={shStyles.header}>
      <View style={shStyles.handle} />
      <Text style={shStyles.title}>{title}</Text>
      <TouchableOpacity onPress={onClose} hitSlop={12}>
        <Text style={shStyles.cancel}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

function SaveButton({
  onPress,
  label = 'Save',
  disabled = false,
}: {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[shStyles.saveBtn, disabled && { opacity: 0.5 }]}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={disabled}
    >
      <Text style={shStyles.saveBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

const shStyles = StyleSheet.create({
  header: { alignItems: 'center', marginBottom: 10 },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderDefault,
    marginBottom: 8,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.lg,
    color: C.primaryName,
    marginBottom: 8,
    textAlign: 'center',
  },
  cancel: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.base,
    color: colors.textOnPrimary,
  },
});

// ── Main screen ───────────────────────────────────────────────────────────────

export default function MeScreen() {
  const user = useUserStore((s) => s.user);
  const displayName = useUserStore((s) => s.displayName);
  const dietPreference = useUserStore((s) => s.dietPreference);
  const spiceLevel = useUserStore((s) => s.spiceLevel);
  const spiceLevelKids = useUserStore((s) => s.spiceLevelKids);
  const cookingTimeMax = useUserStore((s) => s.cookingTimeMax);
  const locationCity = useUserStore((s) => s.locationCity);
  const kids = useUserStore((s) => s.kids);
  const festivals = useUserStore((s) => s.festivals);
  const cuisinePreferences = useUserStore((s) => s.cuisinePreferences);
  const createdAt = useUserStore((s) => s.createdAt);

  const { isLoading: profileLoading, updateProfile } = useUserProfile();
  const { signOut, isLoading: authLoading } = useAuth();

  const [openSheet, setOpenSheet] = useState<SheetType>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Toast
  const [toastVisible, setToastVisible] = useState(false);
  const toastAnim = useRef(new Animated.Value(80)).current;

  const showSuccessToast = useCallback(() => {
    setToastVisible(true);
    Animated.spring(toastAnim, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 80, duration: 220, useNativeDriver: true }).start(
        () => setToastVisible(false),
      );
    }, 2000);
  }, [toastAnim]);

  // Per-sheet local state
  const [localDiet, setLocalDiet] = useState('vegetarian');
  const [localSpice, setLocalSpice] = useState('medium');
  const [localKidsSpice, setLocalKidsSpice] = useState('mild');
  const [localCookingTime, setLocalCookingTime] = useState(30);
  const [localFestivals, setLocalFestivals] = useState<string[]>([]);
  const [localCuisines, setLocalCuisines] = useState<string[]>(['indian']);
  const [localCity, setLocalCity] = useState('melbourne');
  const [localCityOther, setLocalCityOther] = useState('');
  const [localKids, setLocalKids] = useState<{ name: string; birth_year: number }[]>([]);

  const openSheetWith = useCallback((sheet: SheetType) => {
    if (sheet === 'diet') setLocalDiet(dietPreference ?? 'vegetarian');
    if (sheet === 'spice') setLocalSpice(spiceLevel ?? 'medium');
    if (sheet === 'kidsSpice') setLocalKidsSpice(spiceLevelKids ?? 'mild');
    if (sheet === 'cookingTime') setLocalCookingTime(cookingTimeMax);
    if (sheet === 'festivals') {
      setLocalFestivals(festivals.filter((f) => f.enabled).map((f) => f.festival_key));
    }
    if (sheet === 'cuisines') {
      setLocalCuisines(cuisinePreferences.length > 0 ? cuisinePreferences : ['indian']);
    }
    if (sheet === 'location') {
      const isKnown = CITY_OPTIONS.some((c) => c.key === locationCity);
      setLocalCity(isKnown ? locationCity : 'other');
      setLocalCityOther(isKnown ? '' : locationCity);
    }
    if (sheet === 'kids') {
      setLocalKids(kids.map((k) => ({ name: k.name, birth_year: k.birth_year })));
    }
    setOpenSheet(sheet);
  }, [dietPreference, spiceLevel, spiceLevelKids, cookingTimeMax, festivals, cuisinePreferences, locationCity, kids]);

  const closeSheet = useCallback(() => setOpenSheet(null), []);

  const save = useCallback(async (update: ProfileUpdate) => {
    setIsSaving(true);
    try {
      await updateProfile(update);
      closeSheet();
      showSuccessToast();
    } catch {
      Alert.alert('Error', 'Could not save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [updateProfile, closeSheet, showSuccessToast]);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/welcome');
        },
      },
    ]);
  }, [signOut]);

  // Derived values for banner
  const streak = streakDays(createdAt);
  const userInitial = (displayName ?? user?.email ?? '?').charAt(0).toUpperCase();
  const kidCount = kids.length;
  const festivalMeta = nearestFestival(festivals);
  const dietEmoji = dietPreference === 'non_vegetarian' ? '🍗' : '🥗';

  // ── Festival chip toggle ───────────────────────────────────────────────────

  const toggleFestival = (key: string) => {
    setLocalFestivals((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  // ── Kids sheet helpers ─────────────────────────────────────────────────────

  const addKid = () => {
    setLocalKids((prev) => [
      ...prev,
      { name: `Child ${prev.length + 1}`, birth_year: new Date().getFullYear() - 5 },
    ]);
  };

  const removeKid = (idx: number) => {
    setLocalKids((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateKidName = (idx: number, name: string) => {
    setLocalKids((prev) => prev.map((k, i) => (i === idx ? { ...k, name } : k)));
  };

  const updateKidAge = (idx: number, delta: number) => {
    setLocalKids((prev) =>
      prev.map((k, i) => {
        if (i !== idx) return k;
        const currentAge = new Date().getFullYear() - k.birth_year;
        const newAge = Math.min(18, Math.max(1, currentAge + delta));
        return { ...k, birth_year: new Date().getFullYear() - newAge };
      }),
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Me</Text>
        <TouchableOpacity hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="settings-outline" size={21} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profile banner ── */}
        <LinearGradient
          colors={[C.bannerFrom, C.bannerTo]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={styles.banner}
        >
          <Text style={styles.bannerDecor}>🌿</Text>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{userInitial}</Text>
          </View>
          <Text style={styles.bannerName}>{displayName ?? 'Your profile'}</Text>
          <Text style={styles.bannerSub}>
            {cityLabel(locationCity)} · {kidCount} {kidCount === 1 ? 'kid' : 'kids'}
          </Text>
        </LinearGradient>

        {/* ── Quick stats ── */}
        <View style={styles.badgesRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeLarge}>{streak}</Text>
            <Text style={styles.badgeSmall}>day streak</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeLarge}>{dietEmoji}</Text>
            <Text style={styles.badgeSmall}>
              {dietPreference === 'non_vegetarian' ? 'Non-veg' : dietPreference === 'eggetarian' ? 'Eggetarian' : 'Veg'}
            </Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeLarge}>{festivalMeta?.emoji ?? '🌸'}</Text>
            <Text style={styles.badgeSmall} numberOfLines={1}>{festivalMeta?.name ?? 'Festivals'}</Text>
          </View>
        </View>

        {/* ── My kitchen ── */}
        <Text style={styles.sectionLabel}>My kitchen</Text>
        <View style={styles.prefGroup}>
          {profileLoading ? (
            <>
              <SkeletonPrefRow />
              <SkeletonPrefRow />
              <SkeletonPrefRow />
              <SkeletonPrefRow last />
            </>
          ) : (
            <>
              <PrefRow
                icon="🍳"
                title="Cuisines"
                value={
                  cuisinePreferences.length > 0
                    ? cuisinePreferences
                        .map((c) => CUISINES.find((x) => x.key === c)?.label ?? c)
                        .slice(0, 2)
                        .join(', ') +
                      (cuisinePreferences.length > 2 ? ` +${cuisinePreferences.length - 2}` : '')
                    : 'Indian'
                }
                onPress={() => openSheetWith('cuisines')}
              />
              <PrefRow
                icon="🍽️"
                title="Diet"
                value={dietLabel(dietPreference)}
                onPress={() => openSheetWith('diet')}
              />
              <PrefRow
                icon="🌶️"
                title="Spice level"
                value={spiceLabel(spiceLevel)}
                onPress={() => openSheetWith('spice')}
              />
              <PrefRow
                icon="⏱️"
                title="Cooking time"
                value={cookingLabel(cookingTimeMax)}
                onPress={() => openSheetWith('cookingTime')}
              />
              <PrefRow
                icon="📍"
                title="Location"
                value={cityLabel(locationCity)}
                onPress={() => openSheetWith('location')}
                last
              />
            </>
          )}
        </View>

        {/* ── Family ── */}
        <Text style={styles.sectionLabel}>Family</Text>
        <View style={styles.prefGroup}>
          {profileLoading ? (
            <>
              <SkeletonPrefRow />
              <SkeletonPrefRow />
              <SkeletonPrefRow last />
            </>
          ) : (
            <>
              <PrefRow
                icon="👧"
                title="Kids & ages"
                value={kidsAgesLabel(kids)}
                onPress={() => openSheetWith('kids')}
              />
              <PrefRow
                icon="🧒"
                title="Kids spice level"
                value={spiceLabel(spiceLevelKids)}
                onPress={() => openSheetWith('kidsSpice')}
              />
              <PrefRow
                icon="🪔"
                title="Festivals we celebrate"
                value={festivalsLabel(festivals)}
                onPress={() => openSheetWith('festivals')}
                last
              />
            </>
          )}
        </View>

        {/* ── My favourites ── */}
        <Text style={styles.sectionLabel}>My favourites</Text>
        <View style={styles.prefGroup}>
          <PrefRow
            icon="🍴"
            title="Saved recipes"
            value="0 saved"
            onPress={() =>
              Alert.alert('Saved Recipes', 'Save recipes by tapping the heart on any recipe card.')
            }
          />
          <PrefRow
            icon="🎨"
            title="Saved activities"
            value="0 saved"
            onPress={() =>
              Alert.alert('Saved Activities', 'Save activities by tapping the heart on any activity card.')
            }
            last
          />
        </View>

        {/* ── Settings ── */}
        <Text style={styles.sectionLabel}>Settings</Text>
        <View style={styles.prefGroup}>
          <PrefRow
            icon="🔔"
            title="Notifications"
            value=""
            onPress={() =>
              Alert.alert('Notifications', 'Notification settings coming soon.')
            }
          />
          <PrefRow
            icon="❓"
            title="Help & support"
            value=""
            onPress={() =>
              Alert.alert('Help & Support', 'Email us at support@parentassist.app')
            }
          />
          <PrefRow
            icon="🔒"
            title="Privacy & data"
            value=""
            onPress={() =>
              Alert.alert(
                'Privacy & data',
                'Your data is stored securely in Australia. Request deletion at privacy@parentassist.app',
              )
            }
            last
          />
        </View>

        {/* ── Sign out ── */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleSignOut}
          disabled={authLoading}
          activeOpacity={0.75}
        >
          <Ionicons name="log-out-outline" size={17} color={colors.accent} />
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Success toast ── */}
      {toastVisible && (
        <Animated.View
          style={[toastStyles.toast, { transform: [{ translateY: toastAnim }] }]}
        >
          <Text style={toastStyles.toastText}>Preferences saved ✓</Text>
        </Animated.View>
      )}

      {/* ── Edit sheets ─────────────────────────────────────────────── */}
      <Modal
        visible={openSheet !== null}
        animationType="slide"
        transparent
        onRequestClose={closeSheet}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={modalStyles.overlay}>
            <TouchableOpacity style={StyleSheet.absoluteFillObject} onPress={closeSheet} />

            <View style={modalStyles.sheet}>
              {/* DIET */}
              {openSheet === 'diet' && (
                <>
                  <SheetHeader title="What does your family eat?" onClose={closeSheet} />
                  {DIET_OPTIONS.map((opt) => (
                    <OptionRow
                      key={opt.key}
                      emoji={opt.emoji}
                      label={opt.label}
                      selected={localDiet === opt.key}
                      onPress={() => setLocalDiet(opt.key)}
                    />
                  ))}
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({
                        preferences: { diet: localDiet as 'vegetarian' | 'non_vegetarian' | 'eggetarian' | 'vegan' | 'jain' },
                      })
                    }
                  />
                </>
              )}

              {/* SPICE */}
              {openSheet === 'spice' && (
                <>
                  <SheetHeader title="Your preferred spice level" onClose={closeSheet} />
                  {SPICE_OPTIONS.map((opt) => (
                    <OptionRow
                      key={opt.key}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={localSpice === opt.key}
                      onPress={() => setLocalSpice(opt.key)}
                    />
                  ))}
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({ preferences: { spice_level: localSpice as 'mild' | 'medium' | 'hot' | 'extra_hot' } })
                    }
                  />
                </>
              )}

              {/* KIDS SPICE */}
              {openSheet === 'kidsSpice' && (
                <>
                  <SheetHeader title="Spice level for kids' meals" onClose={closeSheet} />
                  {KIDS_SPICE_OPTIONS.map((opt) => (
                    <OptionRow
                      key={opt.key}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={localKidsSpice === opt.key}
                      onPress={() => setLocalKidsSpice(opt.key)}
                    />
                  ))}
                  <Text style={modalStyles.noteText}>
                    Applied to recipes flagged as kid-friendly
                  </Text>
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({ preferences: { spice_level_kids: localKidsSpice as 'mild' | 'medium' | 'hot' } })
                    }
                  />
                </>
              )}

              {/* COOKING TIME */}
              {openSheet === 'cookingTime' && (
                <>
                  <SheetHeader title="How long can you cook on weeknights?" onClose={closeSheet} />
                  {COOKING_TIME_OPTIONS.map((opt) => (
                    <OptionRow
                      key={opt.key}
                      emoji={opt.emoji}
                      label={opt.label}
                      desc={opt.desc}
                      selected={localCookingTime === opt.key}
                      onPress={() => setLocalCookingTime(opt.key)}
                    />
                  ))}
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({ preferences: { cooking_time_max: localCookingTime } })
                    }
                  />
                </>
              )}

              {/* CUISINES */}
              {openSheet === 'cuisines' && (
                <>
                  <SheetHeader title="What cuisines do you cook?" onClose={closeSheet} />
                  <View style={modalStyles.chipGrid}>
                    {CUISINES.map((opt) => {
                      const selected = localCuisines.includes(opt.key);
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          style={[modalStyles.chip, selected && modalStyles.chipSelected]}
                          onPress={() =>
                            setLocalCuisines((prev) =>
                              prev.includes(opt.key) ? prev.filter((k) => k !== opt.key) : [...prev, opt.key],
                            )
                          }
                          activeOpacity={0.75}
                        >
                          <Text style={[modalStyles.chipText, selected && modalStyles.chipTextSelected]}>
                            {opt.emoji} {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({ preferences: { cuisine_preferences: localCuisines.length > 0 ? localCuisines : ['indian'] } })
                    }
                  />
                </>
              )}

              {/* FESTIVALS */}
              {openSheet === 'festivals' && (
                <>
                  <SheetHeader title="Which festivals do you celebrate?" onClose={closeSheet} />
                  <View style={modalStyles.chipGrid}>
                    {FESTIVAL_OPTIONS.map((opt) => {
                      const selected = localFestivals.includes(opt.key);
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          style={[modalStyles.chip, selected && modalStyles.chipSelected]}
                          onPress={() => toggleFestival(opt.key)}
                          activeOpacity={0.75}
                        >
                          <Text style={[modalStyles.chipText, selected && modalStyles.chipTextSelected]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <SaveButton disabled={isSaving} onPress={() => void save({ festivals: localFestivals })} />
                </>
              )}

              {/* LOCATION */}
              {openSheet === 'location' && (
                <>
                  <SheetHeader title="Where are you based?" onClose={closeSheet} />
                  {CITY_OPTIONS.map((opt) => (
                    <OptionRow
                      key={opt.key}
                      emoji={opt.key === 'other' ? '🗺️' : '📍'}
                      label={opt.label}
                      selected={localCity === opt.key}
                      onPress={() => setLocalCity(opt.key)}
                    />
                  ))}
                  {localCity === 'other' && (
                    <TextInput
                      style={modalStyles.textInput}
                      value={localCityOther}
                      onChangeText={setLocalCityOther}
                      placeholder="Enter your city"
                      placeholderTextColor={colors.textSecondary}
                    />
                  )}
                  <SaveButton
                    disabled={isSaving}
                    onPress={() =>
                      void save({
                        location_city: localCity === 'other' ? localCityOther.trim() || 'other' : localCity,
                      })
                    }
                  />
                </>
              )}

              {/* KIDS */}
              {openSheet === 'kids' && (
                <>
                  <SheetHeader title="How old are your kids?" onClose={closeSheet} />
                  <ScrollView
                    style={{ maxHeight: 320 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                  >
                    {localKids.map((kid, idx) => {
                      const age = new Date().getFullYear() - kid.birth_year;
                      return (
                        <View key={idx} style={modalStyles.kidRow}>
                          <TextInput
                            style={[modalStyles.textInput, { flex: 1 }]}
                            value={kid.name}
                            onChangeText={(v) => updateKidName(idx, v)}
                            placeholder="Child's name"
                            placeholderTextColor={colors.textSecondary}
                          />
                          <View style={modalStyles.ageStepper}>
                            <TouchableOpacity
                              style={modalStyles.stepBtn}
                              onPress={() => updateKidAge(idx, -1)}
                              hitSlop={8}
                            >
                              <Text style={modalStyles.stepBtnText}>−</Text>
                            </TouchableOpacity>
                            <Text style={modalStyles.ageText}>{age}y</Text>
                            <TouchableOpacity
                              style={modalStyles.stepBtn}
                              onPress={() => updateKidAge(idx, 1)}
                              hitSlop={8}
                            >
                              <Text style={modalStyles.stepBtnText}>+</Text>
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity onPress={() => removeKid(idx)} hitSlop={8}>
                            <Text style={modalStyles.deleteBtn}>🗑️</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </ScrollView>
                  <TouchableOpacity
                    style={modalStyles.addKidBtn}
                    onPress={addKid}
                    activeOpacity={0.75}
                  >
                    <Text style={modalStyles.addKidBtnText}>+ Add another child</Text>
                  </TouchableOpacity>
                  <SaveButton
                    disabled={isSaving}
                    onPress={() => void save({ kids: localKids })}
                  />
                </>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// ── PrefRow component ─────────────────────────────────────────────────────────

function PrefRow({
  icon,
  title,
  value,
  onPress,
  last = false,
}: {
  icon: string;
  title: string;
  value: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.prefRow, last && styles.prefRowLast]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.prefRowIcon}>{icon}</Text>
      <Text style={styles.prefRowTitle}>{title}</Text>
      {value ? <Text style={styles.prefRowValue}>{value}</Text> : null}
      <Text style={styles.prefRowChevron}>›</Text>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bgScreen },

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

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 12 },

  // Banner
  banner: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingBottom: 6,
  },
  bannerDecor: {
    position: 'absolute',
    fontSize: 64,
    opacity: 0.35,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarLetter: {
    fontFamily: fonts.bodyMed,
    fontSize: 24,
    color: colors.textOnPrimary,
  },
  bannerName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.textOnPrimary,
    marginBottom: 3,
  },
  bannerSub: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: 'rgba(255,255,255,0.75)',
  },

  // Quick stats
  badgesRow: {
    flexDirection: 'row',
    gap: space.gap,
    paddingHorizontal: space.pagePad,
    marginTop: 14,
    marginBottom: 12,
  },
  badge: {
    flex: 1,
    backgroundColor: palette.white,
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    borderRadius: radius['2xl'],
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
    ...shadows.card,
  },
  badgeLarge: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    lineHeight: 22,
  },
  badgeSmall: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Section label
  sectionLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    letterSpacing: 0.2,
    marginHorizontal: space.pagePad,
    marginBottom: 10,
    marginTop: 6,
  },

  // Preference group card
  prefGroup: {
    marginHorizontal: space.pagePad,
    marginBottom: 18,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    overflow: 'hidden',
    ...shadows.card,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
    minHeight: 50,
    gap: 10,
  },
  prefRowLast: { borderBottomWidth: 0 },
  prefRowIcon: { fontSize: 17, flexShrink: 0, width: 24, textAlign: 'center' },
  prefRowTitle: {
    fontFamily: fonts.body,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    flex: 1,
  },
  prefRowValue: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.primary,
    maxWidth: 130,
    textAlign: 'right',
  },
  prefRowChevron: {
    fontFamily: fonts.body,
    fontSize: fontSizes['2xl'],
    color: colors.borderDefault,
    marginLeft: 2,
  },

  // Sign out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: space.pagePad,
    marginTop: 4,
    marginBottom: 8,
    paddingVertical: 14,
    borderRadius: radius['2xl'],
    borderWidth: 1.5,
    borderColor: colors.accentLight,
    backgroundColor: colors.bgApp,
  },
  signOutText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.accent,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: colors.bgApp,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 10,
    paddingBottom: 16,
    maxHeight: '85%',
  },
  noteText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: C.rowBorder,
    backgroundColor: colors.bgSurface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: C.rowText,
  },
  chipTextSelected: { color: colors.primary },
  textInput: {
    borderWidth: 1.5,
    borderColor: C.rowBorder,
    borderRadius: radius.lg,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontFamily: fonts.body,
    fontSize: fontSizes.base,
    color: C.rowText,
    backgroundColor: colors.bgSurface,
    marginBottom: 4,
  },
  kidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  ageStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.rowBorder,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSurface,
    overflow: 'hidden',
  },
  stepBtn: {
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  stepBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.primary,
  },
  ageText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: C.rowText,
    paddingHorizontal: 2,
    minWidth: 28,
    textAlign: 'center',
  },
  deleteBtn: { fontSize: 18, paddingHorizontal: 2 },
  addKidBtn: {
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 2,
  },
  addKidBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.primary,
  },
});

const toastStyles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 90,
    left: 20,
    right: 20,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontFamily: fonts.bodyMed,
    fontSize: 14,
    color: colors.textOnPrimary,
  },
});
