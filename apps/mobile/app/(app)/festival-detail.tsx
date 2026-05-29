import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  FlatList, StatusBar,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  colors, fonts, fontSizes, radius, space, shadows, palette,
} from '@parentassist/config';
import { FESTIVALS } from '@parentassist/config';
import type { FestivalId } from '@parentassist/config';
import { useFestivalStore } from '../../src/store/festival-store';
import { useRecipeStore } from '../../src/store/recipe-store';
import { useRecipeImage } from '../../src/hooks/useRecipeImage';

// ── Static guide content ──────────────────────────────────────────────────────

interface GuideRecipe {
  name: string;
  timeMinutes: number;
  emoji: string;
  diet: 'veg' | 'nonveg';
}

interface GuideTradition {
  emoji: string;
  title: string;
  description: string;
}

interface GuideDecorItem {
  emoji: string;
  item: string;
  tip: string;
}

interface GuideCheckItem {
  id: string;
  label: string;
}

interface FestivalGuide {
  subtitle: string;
  recipes: GuideRecipe[];
  traditions: GuideTradition[];
  decor: GuideDecorItem[];
  checklist: GuideCheckItem[];
}

const GUIDES: Partial<Record<FestivalId, FestivalGuide>> = {
  diwali: {
    subtitle: 'Celebrate with sweets, lights & togetherness',
    recipes: [
      { name: 'Besan Ladoo', timeMinutes: 45, emoji: '🟡', diet: 'veg' },
      { name: 'Kaju Katli', timeMinutes: 35, emoji: '🍬', diet: 'veg' },
      { name: 'Kheer', timeMinutes: 40, emoji: '🍚', diet: 'veg' },
      { name: 'Gulab Jamun', timeMinutes: 50, emoji: '🟤', diet: 'veg' },
      { name: 'Chivda', timeMinutes: 20, emoji: '🥜', diet: 'veg' },
    ],
    traditions: [
      { emoji: '🪔', title: 'Light the diyas', description: 'Place oil lamps around the home at dusk to welcome Lakshmi, goddess of prosperity.' },
      { emoji: '🎨', title: 'Draw rangoli', description: 'Create colourful patterns at the entrance for good luck — kids can join with chalk versions.' },
      { emoji: '🙏', title: 'Lakshmi puja', description: 'Evening prayer with flowers, sweets, and incense to invite blessings into the home.' },
      { emoji: '🎁', title: 'Exchange gifts & sweets', description: 'Visit family and neighbours with homemade mithai and small token gifts.' },
    ],
    decor: [
      { emoji: '🪔', item: 'Diyas & candles', tip: 'Line windowsills and doorways for a warm glow.' },
      { emoji: '🌸', item: 'Marigold garlands', tip: 'String across doorways — auspicious and fragrant.' },
      { emoji: '🎑', item: 'Rangoli stencils', tip: 'Pre-made stencils make it easy for little ones to help.' },
      { emoji: '✨', item: 'Fairy lights', tip: 'Wrap around windows and balcony railings.' },
      { emoji: '🏮', item: 'Paper lanterns', tip: 'Hang in clusters at different heights for drama.' },
    ],
    checklist: [
      { id: 'c1', label: 'Buy diyas and oil' },
      { id: 'c2', label: 'Prepare sweets and snacks' },
      { id: 'c3', label: 'Buy puja items (flowers, incense)' },
      { id: 'c4', label: 'String fairy lights' },
      { id: 'c5', label: 'Make or buy rangoli colours' },
      { id: 'c6', label: 'Prepare gift boxes / mithai tins' },
      { id: 'c7', label: 'Deep clean & decorate home' },
      { id: 'c8', label: 'Plan puja time with family' },
    ],
  },

  holi: {
    subtitle: 'Spring festival of colours and renewal',
    recipes: [
      { name: 'Gujiya', timeMinutes: 60, emoji: '🥮', diet: 'veg' },
      { name: 'Thandai', timeMinutes: 15, emoji: '🥛', diet: 'veg' },
      { name: 'Puran Poli', timeMinutes: 50, emoji: '🫓', diet: 'veg' },
      { name: 'Malpua', timeMinutes: 30, emoji: '🥞', diet: 'veg' },
      { name: 'Dahi Bhalla', timeMinutes: 40, emoji: '🍛', diet: 'veg' },
    ],
    traditions: [
      { emoji: '🔥', title: 'Holika Dahan', description: 'Bonfire the night before Holi — symbolises the victory of good over evil.' },
      { emoji: '🎨', title: 'Play with colours', description: 'Use dry gulal powder or water pistols. Choose organic colours safe for kids.' },
      { emoji: '🥛', title: 'Drink thandai', description: 'Chilled spiced milk — a Holi tradition shared with neighbours and friends.' },
      { emoji: '🏘️', title: 'Community celebration', description: 'Join street celebrations or host a backyard colour party for neighbours.' },
    ],
    decor: [
      { emoji: '🌈', item: 'Gulal bowls', tip: 'Fill small clay bowls with different colour powders — doubles as decor.' },
      { emoji: '🌸', item: 'Marigold bunting', tip: 'Bright orange and yellow flowers strung as garlands.' },
      { emoji: '🎈', item: 'Coloured balloons', tip: 'Fill with water for a fun outdoor activity.' },
      { emoji: '🪣', item: 'Water guns & pichkaris', tip: 'Prepare water stations for outdoor play.' },
    ],
    checklist: [
      { id: 'c1', label: 'Buy organic gulal colours' },
      { id: 'c2', label: 'Prepare gujiya and sweets' },
      { id: 'c3', label: 'Set up outdoor play area' },
      { id: 'c4', label: 'Prepare thandai' },
      { id: 'c5', label: 'Lay out old clothes for colour play' },
      { id: 'c6', label: 'Invite family and neighbours' },
    ],
  },

  christmas: {
    subtitle: 'Carols, gifts, baking and family time',
    recipes: [
      { name: 'Christmas Cake', timeMinutes: 90, emoji: '🎂', diet: 'veg' },
      { name: 'Gingerbread Cookies', timeMinutes: 45, emoji: '🍪', diet: 'veg' },
      { name: 'Mulled Wine / Juice', timeMinutes: 20, emoji: '🍷', diet: 'veg' },
      { name: 'Roast Vegetables', timeMinutes: 60, emoji: '🥕', diet: 'veg' },
      { name: 'Plum Pudding', timeMinutes: 120, emoji: '🍮', diet: 'veg' },
    ],
    traditions: [
      { emoji: '🎄', title: 'Decorate the tree', description: 'A classic family activity — involve kids with non-breakable ornaments.' },
      { emoji: '🎁', title: 'Exchange gifts', description: 'Leave gifts under the tree Christmas Eve — stockings for little ones.' },
      { emoji: '🎶', title: 'Sing carols', description: 'Carols at home or a local church service — timeless and cozy.' },
      { emoji: '🍪', title: 'Bake together', description: 'Gingerbread cookies and Christmas cake are perfect family baking projects.' },
    ],
    decor: [
      { emoji: '🎄', item: 'Christmas tree', tip: 'Real or faux — let kids hang their own ornaments.' },
      { emoji: '🕯️', item: 'Advent candles', tip: 'Light one each Sunday of Advent for anticipation building.' },
      { emoji: '⭐', item: 'Star lights', tip: 'Warm white LEDs draped on the mantle or windows.' },
      { emoji: '🧦', item: 'Stockings', tip: 'Hang by the fireplace or door — personalise with name tags.' },
      { emoji: '🌿', item: 'Holly & mistletoe', tip: 'Simple greenery brings festive warmth.' },
    ],
    checklist: [
      { id: 'c1', label: 'Put up the Christmas tree' },
      { id: 'c2', label: 'Buy and wrap gifts' },
      { id: 'c3', label: 'Bake Christmas treats' },
      { id: 'c4', label: 'Write Christmas cards' },
      { id: 'c5', label: 'Hang stockings' },
      { id: 'c6', label: 'Plan Christmas dinner menu' },
      { id: 'c7', label: 'Organise carol singing or service' },
    ],
  },

  navratri: {
    subtitle: 'Nine nights of dance, devotion & colour',
    recipes: [
      { name: 'Sabudana Khichdi', timeMinutes: 30, emoji: '🍚', diet: 'veg' },
      { name: 'Kuttu Puri', timeMinutes: 25, emoji: '🫓', diet: 'veg' },
      { name: 'Singhare Ka Halwa', timeMinutes: 35, emoji: '🍯', diet: 'veg' },
      { name: 'Makhana Kheer', timeMinutes: 30, emoji: '🥛', diet: 'veg' },
      { name: 'Aloo Sabzi (vrat)', timeMinutes: 25, emoji: '🥔', diet: 'veg' },
    ],
    traditions: [
      { emoji: '💃', title: 'Garba & Dandiya', description: 'Circle dance performed each night — find a local community event or dance at home.' },
      { emoji: '🌺', title: 'Nine colours of Navratri', description: 'Each day has a colour — dress accordingly and involve the whole family.' },
      { emoji: '🙏', title: 'Devi puja', description: 'Prayers to the nine forms of Goddess Durga each evening.' },
      { emoji: '🍽️', title: 'Vrat fasting', description: 'Many fast during Navratri, eating only specific vrat-friendly foods.' },
    ],
    decor: [
      { emoji: '💃', item: 'Dandiya sticks', tip: 'Painted in bright colours — kids can decorate their own.' },
      { emoji: '🌸', item: 'Flower rangoli', tip: 'Fresh marigold and rose petals arranged in patterns.' },
      { emoji: '🏮', item: 'Coloured lanterns', tip: 'Match the colour of the day for a cohesive look.' },
      { emoji: '🪔', item: 'Kalash (sacred pot)', tip: 'Decorated clay pot with coconut is traditional centrepiece.' },
    ],
    checklist: [
      { id: 'c1', label: 'Plan nine daily colours outfits' },
      { id: 'c2', label: 'Stock up on vrat ingredients' },
      { id: 'c3', label: 'Find a local garba event' },
      { id: 'c4', label: 'Prepare puja items' },
      { id: 'c5', label: 'Decorate home with flowers' },
      { id: 'c6', label: 'Get dandiya sticks for kids' },
    ],
  },
};

// Generic fallback for festivals without specific guide data
function getGuide(key: FestivalId): FestivalGuide {
  const specific = GUIDES[key];
  if (specific) return specific;

  const meta = FESTIVALS[key];
  return {
    subtitle: meta?.description ?? 'A special celebration for the whole family.',
    recipes: [
      { name: 'Festive Sweet Dish', timeMinutes: 45, emoji: '🍬', diet: 'veg' },
      { name: 'Special Rice', timeMinutes: 30, emoji: '🍚', diet: 'veg' },
      { name: 'Festive Snack', timeMinutes: 20, emoji: '🍿', diet: 'veg' },
      { name: 'Traditional Curry', timeMinutes: 40, emoji: '🍛', diet: 'veg' },
    ],
    traditions: [
      { emoji: '🙏', title: 'Prayer & reflection', description: 'Take time to gather as a family and observe the meaning of this festival.' },
      { emoji: '👨‍👩‍👧‍👦', title: 'Family gathering', description: 'Invite loved ones to share food, stories and celebration.' },
      { emoji: '🎁', title: 'Give & share', description: 'Exchange small gifts or sweets with neighbours and friends.' },
    ],
    decor: [
      { emoji: '🌸', item: 'Fresh flowers', tip: 'Simple florals brighten any room for a celebration.' },
      { emoji: '🕯️', item: 'Candles', tip: 'Warm candlelight creates a festive atmosphere.' },
      { emoji: '✨', item: 'String lights', tip: 'Easy to hang, great for indoor and outdoor spaces.' },
    ],
    checklist: [
      { id: 'c1', label: 'Plan the menu' },
      { id: 'c2', label: 'Invite family and friends' },
      { id: 'c3', label: 'Prepare decorations' },
      { id: 'c4', label: 'Buy ingredients' },
      { id: 'c5', label: 'Prepare special dishes' },
      { id: 'c6', label: 'Organise activities for kids' },
    ],
  };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';
const HERO_HEIGHT = 220;
const TABS = ['Recipes', 'Traditions', 'Decor', 'Checklist'] as const;
type TabName = typeof TABS[number];

// ── Recipe card ───────────────────────────────────────────────────────────────

function RecipeCard({
  recipe,
  festivalColor,
  onPress,
}: {
  recipe: GuideRecipe;
  festivalColor: string;
  onPress: () => void;
}) {
  const { data: image } = useRecipeImage(recipe.name, 'meal', 200);

  return (
    <TouchableOpacity style={styles.recipeCard} onPress={onPress} activeOpacity={0.85}>
      <Image
        source={image ? { uri: image.uri } : undefined}
        placeholder={BLURHASH}
        contentFit="cover"
        style={styles.recipeCardImage}
        transition={200}
      />
      <View style={styles.recipeCardBody}>
        <Text style={styles.recipeCardName} numberOfLines={2}>{recipe.name}</Text>
        <Text style={styles.recipeCardMeta}>{recipe.timeMinutes} min</Text>
        <TouchableOpacity
          style={[styles.recipeCardBtn, { backgroundColor: festivalColor }]}
          onPress={onPress}
          activeOpacity={0.8}
        >
          <Text style={styles.recipeCardBtnText}>View →</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ── Traditions tab ────────────────────────────────────────────────────────────

function TraditionsTab({ guide }: { guide: FestivalGuide }) {
  return (
    <View style={styles.tabContent}>
      {guide.traditions.map((t, i) => (
        <View key={i} style={styles.traditionCard}>
          <Text style={styles.traditionEmoji}>{t.emoji}</Text>
          <View style={styles.traditionBody}>
            <Text style={styles.traditionTitle}>{t.title}</Text>
            <Text style={styles.traditionDesc}>{t.description}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// ── Decor tab ─────────────────────────────────────────────────────────────────

function DecorTab({ guide, festivalColor }: { guide: FestivalGuide; festivalColor: string }) {
  return (
    <View style={styles.tabContent}>
      <Text style={styles.tabSectionLabel}>Ideas for your home</Text>
      {guide.decor.map((d, i) => (
        <View key={i} style={styles.decorRow}>
          <View style={[styles.decorEmojiWrap, { backgroundColor: festivalColor + '22' }]}>
            <Text style={styles.decorEmoji}>{d.emoji}</Text>
          </View>
          <View style={styles.decorBody}>
            <Text style={styles.decorItem}>{d.item}</Text>
            <Text style={styles.decorTip}>{d.tip}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// ── Checklist tab ─────────────────────────────────────────────────────────────

function ChecklistTab({
  guide,
  festivalColor,
  checked,
  onToggle,
}: {
  guide: FestivalGuide;
  festivalColor: string;
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
}) {
  const total = guide.checklist.length;
  const done = guide.checklist.filter((c) => checked[c.id]).length;
  const progress = total > 0 ? done / total : 0;

  return (
    <View style={styles.tabContent}>
      {/* Progress */}
      <View style={styles.progressCard}>
        <Text style={styles.progressLabel}>
          {done === total && total > 0
            ? '🎉 All done!'
            : `${done} of ${total} tasks completed`}
        </Text>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progress * 100}%`, backgroundColor: festivalColor },
            ]}
          />
        </View>
      </View>

      {/* Items */}
      {guide.checklist.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.checkRow}
          onPress={() => onToggle(item.id)}
          activeOpacity={0.7}
        >
          <View style={[
            styles.checkbox,
            checked[item.id] && { backgroundColor: festivalColor, borderColor: festivalColor },
          ]}>
            {checked[item.id] && (
              <Ionicons name="checkmark" size={13} color={palette.white} />
            )}
          </View>
          <Text style={[
            styles.checkLabel,
            checked[item.id] && styles.checkLabelDone,
          ]}>
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function FestivalDetailScreen() {
  const router = useRouter();
  const festivalKey = useFestivalStore((s) => s.selectedFestivalKey);
  const setActiveRecipe = useRecipeStore((s) => s.setActiveRecipe);

  const meta = FESTIVALS[festivalKey];
  const guide = getGuide(festivalKey);

  const [activeTab, setActiveTab] = useState<TabName>('Recipes');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const { data: heroImage } = useRecipeImage(
    `${meta?.name ?? ''} festival celebration India`,
    'meal',
    420,
  );

  const festivalColor = meta?.primaryColor ?? colors.primary;

  const toggleChecked = useCallback((id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  function openRecipe(recipe: GuideRecipe) {
    setActiveRecipe({
      id: `festival-${festivalKey}-${recipe.name.toLowerCase().replace(/\s+/g, '-')}`,
      name: recipe.name,
      timeMinutes: recipe.timeMinutes,
      diet: recipe.diet,
      servings: 4,
      isAIPick: false,
    });
    router.push('/(app)/recipe-detail' as never);
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* ── Hero ── */}
      <View style={[styles.hero, { height: HERO_HEIGHT }]}>
        <Image
          source={heroImage ? { uri: heroImage.uri } : undefined}
          placeholder={BLURHASH}
          contentFit="cover"
          style={StyleSheet.absoluteFillObject}
          transition={300}
        />
        <LinearGradient
          colors={['rgba(0,0,0,0.28)', 'rgba(0,0,0,0.72)']}
          style={StyleSheet.absoluteFillObject}
        />

        <SafeAreaView edges={['top']} style={styles.heroSafe}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            hitSlop={8}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={palette.white} />
          </TouchableOpacity>
        </SafeAreaView>

        <View style={styles.heroOverlay}>
          <Text style={styles.heroEmoji}>{meta?.emoji}</Text>
          <Text style={styles.heroTitle}>{meta?.name} Guide</Text>
          <Text style={styles.heroSub}>{guide.subtitle}</Text>
        </View>
      </View>

      {/* ── Tabs ── */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabBtn,
              activeTab === tab && { borderBottomColor: festivalColor, borderBottomWidth: 2.5 },
            ]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.tabBtnText,
              activeTab === tab && { color: festivalColor },
            ]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Tab content ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Recipes tab */}
        {activeTab === 'Recipes' && (
          <View style={styles.tabContent}>
            <Text style={styles.tabSectionLabel}>Popular recipes</Text>
            <FlatList
              horizontal
              data={guide.recipes}
              keyExtractor={(r) => r.name}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recipeList}
              renderItem={({ item }) => (
                <RecipeCard
                  recipe={item}
                  festivalColor={festivalColor}
                  onPress={() => openRecipe(item)}
                />
              )}
            />
          </View>
        )}

        {activeTab === 'Traditions' && <TraditionsTab guide={guide} />}

        {activeTab === 'Decor' && (
          <DecorTab guide={guide} festivalColor={festivalColor} />
        )}

        {activeTab === 'Checklist' && (
          <ChecklistTab
            guide={guide}
            festivalColor={festivalColor}
            checked={checked}
            onToggle={toggleChecked}
          />
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Sticky CTA ── */}
      <View style={styles.stickyFooter}>
        <TouchableOpacity
          style={[styles.planBtn, { backgroundColor: festivalColor }]}
          onPress={() => router.push('/(app)/festival-plan' as never)}
          activeOpacity={0.88}
        >
          <Ionicons name="calendar-outline" size={17} color={palette.white} />
          <Text style={styles.planBtnText}>Plan for {meta?.name}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgApp,
  },

  // Hero
  hero: {
    justifyContent: 'flex-end',
    backgroundColor: colors.borderChip,
  },
  heroSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  backBtn: {
    margin: space.pagePad,
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlay: {
    paddingHorizontal: space.pagePad,
    paddingBottom: 18,
    gap: 3,
  },
  heroEmoji: {
    fontSize: 24,
    marginBottom: 2,
  },
  heroTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['5xl'],
    color: palette.white,
    lineHeight: 30,
  },
  heroSub: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: 'rgba(255,255,255,0.80)',
  },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.white,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
  },

  // Scroll content
  scroll: {
    paddingBottom: 24,
  },

  tabContent: {
    paddingHorizontal: space.pagePad,
    paddingTop: 20,
    gap: 12,
  },
  tabSectionLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
    marginBottom: 4,
  },

  // Recipe cards (horizontal scroll)
  recipeList: {
    paddingRight: space.pagePad,
    gap: 12,
  },
  recipeCard: {
    width: 140,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    overflow: 'hidden',
    ...shadows.card,
  },
  recipeCardImage: {
    width: '100%',
    height: 90,
    backgroundColor: colors.borderChip,
  },
  recipeCardBody: {
    padding: 10,
    gap: 5,
  },
  recipeCardName: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.lg,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  recipeCardMeta: {
    fontFamily: fonts.body,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  recipeCardBtn: {
    borderRadius: radius.md,
    paddingVertical: 5,
    alignItems: 'center',
    marginTop: 2,
  },
  recipeCardBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes.sm,
    color: palette.white,
  },

  // Traditions
  traditionCard: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    padding: 14,
    ...shadows.card,
  },
  traditionEmoji: {
    fontSize: 26,
    marginTop: 2,
  },
  traditionBody: {
    flex: 1,
    gap: 4,
  },
  traditionTitle: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  traditionDesc: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Decor
  decorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    padding: 14,
    ...shadows.card,
  },
  decorEmojiWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorEmoji: { fontSize: 20 },
  decorBody: { flex: 1, gap: 3 },
  decorItem: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  decorTip: {
    fontFamily: fonts.body,
    fontSize: fontSizes.lg,
    color: colors.textSecondary,
    lineHeight: 19,
  },

  // Checklist
  progressCard: {
    backgroundColor: palette.white,
    borderRadius: radius['2xl'],
    borderWidth: 0.5,
    borderColor: colors.borderChip,
    padding: 14,
    gap: 10,
    marginBottom: 4,
    ...shadows.card,
  },
  progressLabel: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.borderDefault,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.borderDefault,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: fontSizes['2xl'],
    color: colors.textPrimary,
  },
  checkLabelDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },

  // Sticky footer
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.bgSurface,
    borderTopWidth: 0.5,
    borderTopColor: colors.borderDefault,
    paddingHorizontal: space.pagePad,
    paddingTop: 12,
    paddingBottom: 28,
    ...shadows.card,
  },
  planBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius['2xl'],
    paddingVertical: 15,
  },
  planBtnText: {
    fontFamily: fonts.bodyMed,
    fontSize: fontSizes['2xl'],
    color: palette.white,
  },
});
