import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Dimensions, Linking, Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useCallback } from 'react';
import { colors, fonts, fontSizes, radius, space, shadows } from '@parentassist/config';
import { useActivityStore } from '../store/activity-store';
import { usePlanStore } from '../store/plan-store';
import { useShoppingStore, HOME_SUPPLIES } from '../store/shopping-store';
import { useRecipeImage } from '../hooks/useRecipeImage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FOOD_BLURHASH = 'L6Bk|q~q4oxt~qRjs:of?^xuM{of';

export function ActivityDetailScreen() {
  const router = useRouter();
  const activity = useActivityStore((s) => s.activeActivity);
  const { setAfternoonActivity } = usePlanStore();
  const [saved, setSaved] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [materialsSheetOpen, setMaterialsSheetOpen] = useState(false);
  const { addActivityMaterials } = useShoppingStore();

  const imageQuery = activity ? `${activity.name} children craft indoor` : '';
  const { data: imageData } = useRecipeImage(imageQuery, 'activity', SCREEN_WIDTH * 2);

  const openYouTube = useCallback(() => {
    if (!activity) return;
    const query = encodeURIComponent(`${activity.name} for kids`);
    Linking.openURL(`https://www.youtube.com/results?search_query=${query}`);
  }, [activity]);

  const handleAddToPlan = useCallback(() => {
    if (!activity) return;
    setAfternoonActivity(activity);
    setToastVisible(true);
    setTimeout(() => {
      setToastVisible(false);
      router.push('/(app)/today');
    }, 1200);
  }, [activity, setAfternoonActivity, router]);

  if (!activity) return null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <Image
            source={imageData ? { uri: imageData.uri } : undefined}
            placeholder={FOOD_BLURHASH}
            contentFit="cover"
            style={StyleSheet.absoluteFillObject}
            transition={300}
          />
          <LinearGradient
            colors={['transparent', 'rgba(46,41,37,0.75)']}
            start={{ x: 0, y: 0.3 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.heroActions}>
            <TouchableOpacity style={styles.heroIconBtn} onPress={() => setSaved((s) => !s)}>
              <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? colors.accent : '#fff'} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroIconBtn} onPress={openYouTube}>
              <Ionicons name="logo-youtube" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.heroOverlay}>
            <Text style={styles.heroName}>{activity.name}</Text>
            <Text style={styles.heroSub}>
              {activity.parentContext
                ? `${activity.parentContext.replace(/_/g, ' ')} · ${activity.timeMinutes} min`
                : `Indoor · ${activity.timeMinutes} min`}
            </Text>
          </View>
        </View>

        <View style={styles.body}>

          {/* ── Badges ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badgeRow}>
            {[
              `👶 Ages ${activity.ageMin}–${activity.ageMax}`,
              `⏱ ${activity.timeMinutes} min`,
              `🧹 ${activity.messLevel === 'none' ? 'No mess' : activity.messLevel + ' mess'}`,
              ...(activity.costAud ? [`💰 ${activity.costAud}`] : []),
            ].map((b) => (
              <View key={b} style={styles.badge}><Text style={styles.badgeText}>{b}</Text></View>
            ))}
          </ScrollView>

          {/* ── Why it works ── */}
          {activity.whyItWorks && (
            <View style={styles.plainSection}>
              <Text style={styles.cardTitle}>💡 Why this works</Text>
              <Text style={styles.cardText}>{activity.whyItWorks}</Text>
            </View>
          )}

          {/* ── Materials ── */}
          {(() => {
            const allMats = activity.materialsNeeded.split(',').map((m) => m.trim()).filter(Boolean);
            const atHome = allMats.filter((m) => HOME_SUPPLIES.some((s) => m.toLowerCase().includes(s)));
            const missing = allMats.filter((m) => !HOME_SUPPLIES.some((s) => m.toLowerCase().includes(s)));
            return (
              <>
                <Text style={styles.sectionLabel}>Materials</Text>
                {atHome.length > 0 && (
                  <View style={styles.materialsSection}>
                    <Text style={styles.materialsSectionLabel}>Probably at home</Text>
                    {atHome.map((m, i) => (
                      <View key={i} style={styles.materialRow}>
                        <Text style={styles.materialCheck}>✓</Text>
                        <Text style={[styles.materialRowText, styles.materialRowDim]}>{m}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {missing.length > 0 && (
                  <TouchableOpacity
                    style={styles.missingCard}
                    onPress={() => setMaterialsSheetOpen(true)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.missingCardTitle}>
                      🛒 {missing.length} item{missing.length > 1 ? 's' : ''} to pick up
                    </Text>
                    <Text style={styles.missingCardSub}>{missing.join(' · ')}</Text>
                  </TouchableOpacity>
                )}
              </>
            );
          })()}

          {/* ── Steps ── */}
          {activity.steps && activity.steps.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>Steps</Text>
              {activity.steps.map((s) => (
                <View key={s.step} style={styles.stepRow}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>{s.step}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepText}>{s.instruction}</Text>
                    {s.tip && <Text style={styles.stepTip}>💡 {s.tip}</Text>}
                  </View>
                </View>
              ))}
            </>
          )}

          {/* ── Parent tips ── */}
          {activity.parentTips && activity.parentTips.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>❤️ Parent tips</Text>
              {activity.parentTips.map((t, i) => (
                <Text key={i} style={styles.cardText}>• {t}</Text>
              ))}
            </View>
          )}

          {/* ── Learning + Safety ── */}
          <View style={styles.twoCol}>
            <View style={[styles.twoColCard, styles.learningCard]}>
              <Text style={styles.twoColTitle}>🧠 Learning</Text>
              <Text style={styles.twoColText}>{activity.learningValue}</Text>
            </View>
            <View style={[styles.twoColCard, styles.safetyCard]}>
              <Text style={styles.twoColTitleCoral}>🛡 Safety</Text>
              <Text style={styles.twoColTextCoral}>{activity.safetyNote}</Text>
            </View>
          </View>

          {/* ── Parent involvement ── */}
          {activity.parentInvolvement && (
            <View style={styles.plainSection}>
              <View style={styles.involvementHeader}>
                <Text style={styles.cardTitle}>👥 Parent involvement</Text>
                <View style={styles.involvementBadge}>
                  <Text style={styles.involvementBadgeText}>
                    {activity.parentInvolvement === 'solo' ? 'Solo' :
                     activity.parentInvolvement === 'minimal' ? 'Minimal help' :
                     activity.parentInvolvement === 'some_help' ? 'Some help' : 'Together'}
                  </Text>
                </View>
              </View>
              <View style={styles.involvementBar}>
                {(['solo', 'minimal', 'some_help', 'together'] as const).map((level, i) => {
                  const activeIdx = ['solo', 'minimal', 'some_help', 'together'].indexOf(activity.parentInvolvement ?? 'minimal');
                  return <View key={level} style={[styles.involvementSegment, i <= activeIdx && styles.involvementSegmentActive]} />;
                })}
              </View>
              <View style={styles.involvementLabels}>
                {['Solo', 'Minimal', 'Some help', 'Together'].map((l) => (
                  <Text key={l} style={styles.involvementLabel}>{l}</Text>
                ))}
              </View>
              {activity.parentInvolvementNote && (
                <Text style={styles.cardText}>{activity.parentInvolvementNote}</Text>
              )}
            </View>
          )}

          {/* ── Cultural connection ── */}
          {activity.culturalConnection && (
            <Text style={styles.culturalText}>🪔 {activity.culturalConnection}</Text>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* ── Sticky CTA ── */}
      <View style={styles.cta}>
        <TouchableOpacity style={styles.startBtn} activeOpacity={0.85}
          onPress={() => {}}>
          <Ionicons name="play" size={16} color="#fff" />
          <Text style={styles.startBtnText}>Start Activity</Text>
        </TouchableOpacity>
        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.ctaOutline} onPress={handleAddToPlan} activeOpacity={0.8}>
            <Ionicons name="calendar-outline" size={14} color={colors.primary} />
            <Text style={styles.ctaOutlineText}>
              {toastVisible ? 'Added ✓' : 'Add to Today'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.ctaOutline} onPress={() => setMaterialsSheetOpen(true)} activeOpacity={0.8}>
            <Ionicons name="cart-outline" size={14} color={colors.primary} />
            <Text style={styles.ctaOutlineText}>Add missing items</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Materials sheet ── */}
      <Modal
        visible={materialsSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMaterialsSheetOpen(false)}
      >
        <View style={styles.sheetContainer}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={() => setMaterialsSheetOpen(false)}
          />
          <View style={styles.sheet}>
            {(() => {
              const allMats = activity.materialsNeeded.split(',').map((m) => m.trim()).filter(Boolean);
              const atHome = allMats.filter((m) => HOME_SUPPLIES.some((s) => m.toLowerCase().includes(s)));
              const missing = allMats.filter((m) => !HOME_SUPPLIES.some((s) => m.toLowerCase().includes(s)));
              return (
                <>
                  <View style={styles.sheetHandle} />
                  <Text style={styles.sheetTitle}>Materials needed</Text>
                  {missing.length > 0 && (
                    <>
                      <Text style={styles.sheetSectionLabel}>Need to pick up</Text>
                      {missing.map((m, i) => (
                        <View key={i} style={styles.sheetRow}>
                          <Ionicons name="cart-outline" size={14} color={colors.accent} />
                          <Text style={styles.sheetRowText}>{m}</Text>
                        </View>
                      ))}
                    </>
                  )}
                  {atHome.length > 0 && (
                    <>
                      <Text style={styles.sheetSectionLabel}>Probably at home</Text>
                      {atHome.map((m, i) => (
                        <View key={i} style={styles.sheetRow}>
                          <Ionicons name="checkmark-circle-outline" size={14} color={colors.primary} />
                          <Text style={[styles.sheetRowText, styles.sheetRowDim]}>{m}</Text>
                        </View>
                      ))}
                    </>
                  )}
                  {missing.length > 0 ? (
                    <TouchableOpacity
                      style={styles.sheetCta}
                      activeOpacity={0.85}
                      onPress={() => {
                        addActivityMaterials(activity.name, missing);
                        setMaterialsSheetOpen(false);
                      }}
                    >
                      <Text style={styles.sheetCtaText}>
                        Add {missing.length} item{missing.length > 1 ? 's' : ''} to shopping list
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.sheetAllGood}>✓ You've got everything at home!</Text>
                  )}
                </>
              );
            })()}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgApp },
  content: { paddingBottom: 0 },
  hero: { width: SCREEN_WIDTH, height: 260, backgroundColor: colors.cardBgDosa, overflow: 'hidden' },
  backBtn: { position: 'absolute', top: 14, left: 16, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  backBtnText: { fontFamily: fonts.body, fontSize: fontSizes.sm, color: '#fff' },
  heroActions: { position: 'absolute', top: 14, right: 14, flexDirection: 'row', gap: 8 },
  heroIconBtn: { width: 34, height: 34, borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  heroOverlay: { position: 'absolute', bottom: 14, left: 16, right: 14 },
  heroName: { fontFamily: fonts.bodyMed, fontSize: fontSizes['5xl'], color: '#fff', lineHeight: 28, marginBottom: 4 },
  heroSub: { fontFamily: fonts.body, fontSize: fontSizes.md, color: 'rgba(255,255,255,0.8)' },
  body: { paddingHorizontal: space.pagePad, paddingTop: 4 },
  badgeRow: { gap: 7, paddingVertical: 14 },
  badge: { backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.borderChip, borderRadius: radius.full, paddingHorizontal: 11, paddingVertical: 5 },
  badgeText: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.primaryDark },
  card: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: 13, marginBottom: 12 },
  plainSection: { marginBottom: 20, paddingTop: 4 },
  cardTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.primaryDark, marginBottom: 5 },
  cardText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.primary, lineHeight: 20, marginBottom: 3 },
  sectionLabel: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.textPrimary, marginBottom: 8, marginTop: 16 },
  bodyText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textSecondary, lineHeight: 20, marginBottom: 12 },
  materialsSection: { marginBottom: 4 },
  materialsSectionLabel: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: colors.textSecondary, marginBottom: 4, marginTop: 10 },
  materialRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  materialCheck: { fontSize: 12, color: colors.primary, width: 16, textAlign: 'center' },
  materialRowText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textPrimary },
  materialRowDim: { color: colors.textSecondary },
  missingCard: { backgroundColor: colors.accentLight, borderRadius: radius.lg, padding: 12, marginTop: 8, marginBottom: 12 },
  missingCardTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.lg, color: colors.accentDark, marginBottom: 3 },
  missingCardSub: { fontFamily: fonts.body, fontSize: fontSizes.sm, color: colors.accentDark, lineHeight: 17, opacity: 0.85 },
  sheetContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: colors.bgSurface, borderTopLeftRadius: radius['3xl'], borderTopRightRadius: radius['3xl'], paddingHorizontal: space.pagePad, paddingBottom: 40, paddingTop: 12 },
  sheetHandle: { width: 40, height: 4, borderRadius: radius.full, backgroundColor: colors.borderDefault, alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xl, color: colors.textPrimary, marginBottom: 4 },
  sheetSectionLabel: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: colors.textSecondary, marginTop: 14, marginBottom: 6 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  sheetRowText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textPrimary },
  sheetRowDim: { color: colors.textSecondary },
  sheetCta: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingVertical: 13, alignItems: 'center', marginTop: 20 },
  sheetCtaText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xl, color: '#fff' },
  sheetAllGood: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.primary, textAlign: 'center', marginTop: 24, marginBottom: 4 },
  stepsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  stepsCount: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.accent },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 10 },
  stepNum: { width: 26, height: 26, borderRadius: radius.full, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  stepNumText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primaryDark },
  stepText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.textPrimary, lineHeight: 20 },
  stepTip: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  twoCol: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  twoColCard: { flex: 1, borderRadius: radius.lg, padding: 10 },
  learningCard: { backgroundColor: colors.primaryLight },
  safetyCard: { backgroundColor: colors.accentLight },
  twoColTitle: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primaryDark, marginBottom: 5 },
  twoColTitleCoral: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.accentDark, marginBottom: 5 },
  twoColText: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.primary, lineHeight: 18 },
  twoColTextCoral: { fontFamily: fonts.body, fontSize: fontSizes.md, color: colors.accentDark, lineHeight: 18 },
  involvementHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  involvementBadge: { backgroundColor: colors.borderChip, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  involvementBadgeText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.sm, color: colors.primaryDark },
  involvementBar: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  involvementSegment: { flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.borderChip },
  involvementSegmentActive: { backgroundColor: colors.primary },
  involvementLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  involvementLabel: { fontFamily: fonts.body, fontSize: fontSizes.xs, color: colors.textSecondary },
  culturalText: { fontFamily: fonts.body, fontSize: fontSizes.lg, color: colors.accent, lineHeight: 20, marginBottom: 12 },
  cta: { paddingHorizontal: space.pagePad, paddingTop: 12, paddingBottom: 28, borderTopWidth: 0.5, borderTopColor: colors.borderDefault, backgroundColor: colors.bgSurface, gap: 8, ...shadows.card },
  startBtn: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingVertical: 13, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  startBtnText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.xl, color: '#fff' },
  ctaRow: { flexDirection: 'row', gap: 8 },
  ctaOutline: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primaryLight, borderWidth: 1.5, borderColor: colors.borderChip, borderRadius: radius.lg, paddingVertical: 10 },
  ctaOutlineText: { fontFamily: fonts.bodyMed, fontSize: fontSizes.md, color: colors.primary },
});