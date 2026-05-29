import { useCallback, useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSizes, radius, space, shadows, palette } from '@parentassist/config';
import { useRecipeStore, type ActiveRecipe } from '../store/recipe-store';
import { usePlanStore } from '../store/plan-store';
import { useFilterStore } from '../store/filter-store';
import { useShoppingStore } from '../store/shopping-store';
import { useRecipeImage } from '../hooks/useRecipeImage';
import { useRecipeSummary, type RecipeIngredient } from '../hooks/useRecipeSummary';

const FOOD_BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const INGREDIENT_PREVIEW_COUNT = 5;

// ── Helpers ───────────────────────────────────────────────────────────────────

function scaleQuantity(quantity: string, factor: number): string {
  if (factor === 1) return quantity;
  const m = quantity.match(/^(\d+(?:\.\d+)?)\s*(.*)/);
  if (!m || !m[1]) return quantity;
  const scaled = parseFloat(m[1]) * factor;
  const rounded = Math.round(scaled * 4) / 4;
  const formatted =
    rounded === Math.floor(rounded)
      ? String(Math.floor(rounded))
      : rounded.toFixed(2).replace(/\.?0+$/, '');
  return `${formatted} ${m[2] ?? ''}`.trim();
}

function difficultyLabel(minutes: number): string {
  if (minutes <= 20) return 'Easy';
  if (minutes <= 35) return 'Medium';
  return 'Takes time';
}

function mealTypeToSlot(mealType: string): 'morning' | 'afternoon' | 'evening' {
  if (mealType === 'breakfast') return 'morning';
  if (mealType === 'dinner') return 'evening';
  return 'afternoon';
}

function mealTypeToBadge(
  mealType: string,
): 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' {
  if (mealType === 'breakfast') return 'Breakfast';
  if (mealType === 'lunch') return 'Lunch';
  if (mealType === 'snack') return 'Snack';
  return 'Dinner';
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function MetaCell({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metaCell}>
      <Text style={styles.metaIcon}>{icon}</Text>
      <Text style={styles.metaValue}>{value}</Text>
      <Text style={styles.metaLabel}>{label}</Text>
    </View>
  );
}

function SkeletonLine({
  width = '100%' as string | number,
  height = 14,
}: {
  width?: string | number;
  height?: number;
}) {
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.75, duration: 550, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 550, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={[styles.skeletonLine, { width: width as any, height, opacity }]}
    />
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export function RecipeDetailScreen() {
  const router = useRouter();
  const recipe = useRecipeStore((s) => s.activeRecipe) as ActiveRecipe;
  const mealTypeFromFilter = useFilterStore((s) => s.mealType);
  const addMeal = usePlanStore((s) => s.addMeal);
  const addFromRecipe = useShoppingStore((s) => s.addFromRecipe);

  const [activeTab, setActiveTab] = useState<'ingredients' | 'method'>('ingredients');
  const [servings, setServings] = useState(recipe?.servings ?? 4);
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const toastAnim = useRef(new Animated.Value(80)).current;

  const { data: image } = useRecipeImage(recipe?.name ?? '', 'meal');
  const { summary, steps, ingredients, isLoading } = useRecipeSummary({
    recipeId: recipe?.id ?? '',
    recipeName: recipe?.name ?? '',
    timeMinutes: recipe?.timeMinutes ?? 30,
    diet: recipe?.diet ?? 'veg',
    servings: recipe?.servings ?? 4,
    mealType: recipe?.mealType,
  });

  const baseServings = recipe?.servings ?? 4;
  const factor = servings / baseServings;

  const scaledIngredients = useMemo((): (RecipeIngredient & { displayQuantity: string })[] => {
    if (!ingredients.length) return [];
    return ingredients.map((ing) => ({
      ...ing,
      displayQuantity: scaleQuantity(ing.quantity, factor),
    }));
  }, [ingredients, factor]);

  const displayedIngredients = showAllIngredients
    ? scaledIngredients
    : scaledIngredients.slice(0, INGREDIENT_PREVIEW_COUNT);

  const showToast = useCallback(() => {
    setToastVisible(true);
    Animated.spring(toastAnim, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 6,
    }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 80,
        duration: 220,
        useNativeDriver: true,
      }).start(() => setToastVisible(false));
    }, 2200);
  }, [toastAnim]);

  const handleAddToShoppingList = useCallback(() => {
    if (!recipe || !ingredients.length) return;
    addFromRecipe({
      recipeName: recipe.name,
      ingredients: ingredients.map((i) => ({
        name: i.name,
        quantity: scaleQuantity(i.quantity, factor),
        category: i.category,
      })),
    });
    router.push('/(app)/shopping-list' as any);
  }, [recipe, ingredients, factor, addFromRecipe, router]);

  const handleAddToToday = useCallback(() => {
    if (!recipe) return;
    const mealType = recipe.mealType ?? mealTypeFromFilter ?? 'dinner';
    addMeal({
      name: recipe.name,
      timeSlot: mealTypeToSlot(mealType),
      durationMinutes: recipe.timeMinutes,
      servings,
      typeBadge: mealTypeToBadge(mealType),
      imageQuery: recipe.name,
    });
    showToast();
    setTimeout(() => router.push('/(app)/today'), 300);
  }, [recipe, mealTypeFromFilter, servings, addMeal, showToast, router]);

  if (!recipe) return null;

  const difficulty = difficultyLabel(recipe.timeMinutes);
  const dietLabel = recipe.diet;
  const hasIngredients = ingredients.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <Image
            source={image ? { uri: image.uri } : undefined}
            placeholder={FOOD_BLURHASH}
            contentFit="cover"
            style={StyleSheet.absoluteFillObject}
            transition={300}
          />
          <View style={styles.heroGradient} />

          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={18} color="#fff" />
          </TouchableOpacity>

          <View style={styles.heroActions}>
            <TouchableOpacity
              style={styles.circleIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Save recipe"
            >
              <Ionicons name="heart-outline" size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.circleIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Share recipe"
            >
              <Ionicons name="share-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.heroOverlay}>
            {recipe.isAIPick && (
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>✨ AI pick</Text>
              </View>
            )}
            <Text style={styles.heroName}>{recipe.name}</Text>
          </View>
        </View>

        {/* ── 4-column meta row ── */}
        <View style={styles.metaRow}>
          <MetaCell icon="⏱" label="Time" value={`${recipe.timeMinutes} min`} />
          <View style={styles.metaDivider} />
          <MetaCell icon="📊" label="Level" value={difficulty} />
          <View style={styles.metaDivider} />
          <MetaCell
            icon={recipe.diet?.toLowerCase().includes('veg') ? '🥗' : '🍗'}
            label="Diet"
            value={dietLabel}
          />
          <View style={styles.metaDivider} />
          <MetaCell icon="👥" label="Serves" value={String(servings)} />
        </View>

        {/* ── Short description ── */}
        <View style={styles.descSection}>
          {isLoading ? (
            <View style={{ gap: 8 }}>
              <SkeletonLine />
              <SkeletonLine width="75%" />
            </View>
          ) : (
            <Text style={styles.descText}>{summary ?? ''}</Text>
          )}
        </View>

        {/* ── CTAs ── */}
        <View style={styles.ctaSection}>
          <TouchableOpacity
            style={[
              styles.ctaBtn,
              styles.ctaBtnPrimary,
              !hasIngredients && styles.ctaBtnDisabled,
            ]}
            onPress={handleAddToShoppingList}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add ingredients to shopping list"
            disabled={!hasIngredients}
          >
            <Text style={styles.ctaBtnPrimaryText}>🛒 Add ingredients to shopping list</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ctaBtn, styles.ctaBtnOutline]}
            onPress={handleAddToToday}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add to Today"
          >
            <Text style={styles.ctaBtnOutlineText}>📅 Add to Today</Text>
          </TouchableOpacity>
        </View>

        {/* ── Tab switcher ── */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'ingredients' && styles.tabActive]}
            onPress={() => setActiveTab('ingredients')}
            accessibilityRole="tab"
          >
            <Text style={[styles.tabText, activeTab === 'ingredients' && styles.tabTextActive]}>
              Ingredients
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'method' && styles.tabActive]}
            onPress={() => setActiveTab('method')}
            accessibilityRole="tab"
          >
            <Text style={[styles.tabText, activeTab === 'method' && styles.tabTextActive]}>
              Method
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Ingredients tab ── */}
        {activeTab === 'ingredients' && (
          <View style={styles.tabContent}>
            {/* Servings adjuster */}
            <View style={styles.servingsRow}>
              <Text style={styles.servingsLabel}>Servings</Text>
              <View style={styles.servingsControl}>
                <TouchableOpacity
                  style={styles.servingsBtn}
                  onPress={() => setServings((s) => Math.max(1, s - 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease servings"
                >
                  <Text style={styles.servingsBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.servingsValue}>{servings}</Text>
                <TouchableOpacity
                  style={styles.servingsBtn}
                  onPress={() => setServings((s) => Math.min(20, s + 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Increase servings"
                >
                  <Text style={styles.servingsBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Ingredient rows */}
            {isLoading
              ? [0, 1, 2, 3, 4].map((i) => (
                  <View key={i} style={styles.ingredientRow}>
                    <SkeletonLine width="55%" />
                    <SkeletonLine width="28%" />
                  </View>
                ))
              : displayedIngredients.map((ing, i) => (
                  <View key={i} style={styles.ingredientRow}>
                    <Text style={styles.ingredientName}>{ing.name}</Text>
                    <Text style={styles.ingredientQty}>{ing.displayQuantity}</Text>
                  </View>
                ))}

            {/* Expand link */}
            {!showAllIngredients &&
              scaledIngredients.length > INGREDIENT_PREVIEW_COUNT && (
                <TouchableOpacity
                  style={styles.viewAllBtn}
                  onPress={() => setShowAllIngredients(true)}
                  accessibilityRole="button"
                >
                  <Text style={styles.viewAllText}>
                    View all {scaledIngredients.length} ingredients ∨
                  </Text>
                </TouchableOpacity>
              )}
          </View>
        )}

        {/* ── Method tab ── */}
        {activeTab === 'method' && (
          <View style={styles.tabContent}>
            {isLoading
              ? [0, 1, 2, 3].map((i) => (
                  <View key={i} style={styles.stepRow}>
                    <View style={styles.stepCircleSkeleton} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <SkeletonLine />
                      <SkeletonLine width="50%" height={10} />
                    </View>
                  </View>
                ))
              : (steps ?? []).map((step, i) => (
                  <View key={i} style={styles.stepRow}>
                    <View style={styles.stepCircle}>
                      <Text style={styles.stepNum}>{i + 1}</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepInstruction}>{step.instruction}</Text>
                      <Text style={styles.stepTime}>{step.time}</Text>
                    </View>
                  </View>
                ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Toast ── */}
      {toastVisible && (
        <Animated.View
          style={[styles.toast, { transform: [{ translateY: toastAnim }] }]}
        >
          <Text style={styles.toastText}>{recipe.name} added to Today ✓</Text>
          <TouchableOpacity
            onPress={() => router.push('/(app)/today')}
            style={styles.toastAction}
          >
            <Text style={styles.toastActionText}>View →</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },

  // Hero
  hero: {
    width: SCREEN_WIDTH,
    height: 220,
    backgroundColor: '#C4926A',
    overflow: 'hidden',
  },
  heroGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  backBtn: {
    position: 'absolute',
    top: 14,
    left: 14,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActions: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    flexDirection: 'row',
    gap: 8,
  },
  circleIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 14,
  },
  aiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(221,170,85,0.92)',
    borderRadius: radius.md,
    paddingVertical: 2,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  aiBadgeText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: palette.white,
  },
  heroName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes['5xl'],
    color: palette.white,
    lineHeight: 28,
  },

  // Meta row
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.white,
    paddingVertical: 14,
    paddingHorizontal: space.pagePad,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  metaCell: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  metaDivider: {
    width: 0.5,
    height: 32,
    backgroundColor: colors.borderDefault,
  },
  metaIcon: {
    fontSize: 16,
  },
  metaValue: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: colors.textPrimary,
  },
  metaLabel: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },

  // Description
  descSection: {
    paddingHorizontal: space.pagePad,
    paddingVertical: 14,
    backgroundColor: palette.white,
  },
  descText: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    lineHeight: 22,
  },

  // CTAs
  ctaSection: {
    paddingHorizontal: space.pagePad,
    paddingBottom: 16,
    paddingTop: 4,
    backgroundColor: palette.white,
    gap: 10,
  },
  ctaBtn: {
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaBtnPrimary: {
    backgroundColor: colors.primary,
    ...shadows.button,
  },
  ctaBtnOutline: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
  },
  ctaBtnDisabled: {
    opacity: 0.45,
  },
  ctaBtnPrimaryText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xl,
    color: palette.white,
  },
  ctaBtnOutlineText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xl,
    color: colors.primary,
  },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.white,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
    marginTop: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
  },

  // Tab content
  tabContent: {
    paddingHorizontal: space.pagePad,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: palette.white,
  },

  // Servings adjuster
  servingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
    marginBottom: 8,
  },
  servingsLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  servingsControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  servingsBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  servingsBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['4xl'],
    color: colors.primaryDark,
    lineHeight: 32,
    includeFontPadding: false,
  },
  servingsValue: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    minWidth: 28,
    textAlign: 'center',
  },

  // Ingredient list
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
    gap: 12,
  },
  ingredientName: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    flex: 1,
    textTransform: 'capitalize',
  },
  ingredientQty: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  viewAllBtn: {
    paddingVertical: 13,
    alignItems: 'center',
  },
  viewAllText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.md,
    color: colors.primary,
  },

  // Method steps
  stepRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingBottom: 16,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepCircleSkeleton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.borderChip,
    flexShrink: 0,
  },
  stepNum: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: colors.primaryDark,
  },
  stepContent: {
    flex: 1,
    gap: 4,
  },
  stepInstruction: {
    fontFamily: fonts.body,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  stepTime: {
    fontFamily: fonts.body,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },

  // Skeleton
  skeletonLine: {
    backgroundColor: colors.borderChip,
    borderRadius: 4,
  },

  // Toast
  toast: {
    position: 'absolute',
    bottom: 90,
    left: 20,
    right: 20,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.card,
  },
  toastText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: palette.white,
    flex: 1,
  },
  toastAction: {
    paddingLeft: 12,
  },
  toastActionText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.xs,
    color: 'rgba(255,255,255,0.85)',
  },
});
