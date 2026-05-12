import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, radii } from '@parentassist/config';
import { useDayFlow } from '../../src/hooks/useDayFlow';
import { useFilterStore } from '../../src/store/filter-store';
import { useUserStore } from '../../src/store/user-store';
import { FlowCard } from '../../src/components/today/FlowCard';
import { SkeletonFlowCard } from '../../src/components/today/SkeletonFlowCard';
import { AiInsightCard } from '../../src/components/today/AiInsightCard';
import { FestivalMomentCard } from '../../src/components/today/FestivalMomentCard';

export default function TodayScreen() {
  const router = useRouter();
  const { dayFlow, isLoading, refresh } = useDayFlow();
  const setMealType = useFilterStore((s) => s.setMealType);
  const upcomingFestival = useUserStore((s) => s.upcomingFestival);

  function goHomeBreakfast() {
    setMealType('breakfast');
    router.push('/');
  }

  function goHomeDinner() {
    setMealType('dinner');
    router.push('/');
  }

  function goKids() {
    router.push('/kids');
  }

  function goFestivals() {
    router.push('/festivals');
  }

  const showFestivalCard =
    !!dayFlow?.festivalMoment &&
    !!upcomingFestival &&
    upcomingFestival.daysAway <= 21;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.heading}>Your Gentle Day Flow</Text>
            <Text style={styles.subheading}>No schedule. Just ideas.</Text>
          </View>
          <TouchableOpacity onPress={refresh} style={styles.refreshBtn} hitSlop={8}>
            <Ionicons name="refresh-outline" size={20} color={colors.neutral[400]} />
          </TouchableOpacity>
        </View>

        {/* AI insight card */}
        {isLoading ? (
          <View style={styles.skeletonInsight} />
        ) : dayFlow?.aiNudge ? (
          <AiInsightCard nudge={dayFlow.aiNudge} />
        ) : null}

        {/* Three flow cards */}
        <View style={styles.cards}>
          {isLoading ? (
            <>
              <SkeletonFlowCard />
              <SkeletonFlowCard />
              <SkeletonFlowCard />
            </>
          ) : dayFlow ? (
            <>
              <FlowCard
                slot="morning"
                emoji={dayFlow.morning.emoji}
                title={dayFlow.morning.title}
                hint={dayFlow.morning.hint}
                imageName={dayFlow.morning.mealSuggestion}
                imageCategory="meal"
                onPress={goHomeBreakfast}
              />
              <FlowCard
                slot="afternoon"
                emoji={dayFlow.afternoon.emoji}
                title={dayFlow.afternoon.title}
                hint={dayFlow.afternoon.hint}
                imageName={dayFlow.afternoon.activitySuggestion}
                imageCategory="activity"
                onPress={goKids}
              />
              <FlowCard
                slot="evening"
                emoji={dayFlow.evening.emoji}
                title={dayFlow.evening.title}
                hint={dayFlow.evening.hint}
                imageName={dayFlow.evening.mealSuggestion}
                imageCategory="meal"
                onPress={goHomeDinner}
              />
            </>
          ) : null}
        </View>

        {/* Festival moment card — only when festival is within 21 days */}
        {showFestivalCard && (
          <FestivalMomentCard
            festivalKey={upcomingFestival!.key}
            festivalName={upcomingFestival!.name}
            festivalMoment={dayFlow!.festivalMoment!}
            onPress={goFestivals}
          />
        )}

        {/* Cross-link buttons */}
        <View style={styles.crossLinks}>
          <TouchableOpacity
            style={[styles.xlButton, styles.xlButtonOrange]}
            onPress={() => router.push('/')}
            activeOpacity={0.75}
          >
            <Text style={[styles.xlButtonText, styles.xlButtonTextOrange]}>
              🍛 Change a meal →
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.xlButton, styles.xlButtonBlue]}
            onPress={goKids}
            activeOpacity={0.75}
          >
            <Text style={[styles.xlButtonText, styles.xlButtonTextBlue]}>
              🎨 More kids activities →
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream[100],
  },
  scroll: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[6],
    paddingBottom: spacing[10],
    gap: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  heading: {
    fontFamily: typography.fonts.heading,
    fontSize: 26,
    color: '#2A1608',
  },
  subheading: {
    fontFamily: typography.fonts.body,
    fontSize: 13,
    color: '#B08060',
  },
  refreshBtn: {
    paddingTop: 4,
  },
  skeletonInsight: {
    height: 68,
    borderRadius: radii.lg,
    backgroundColor: '#EAE0D8',
  },
  cards: {
    gap: spacing[2],
  },
  crossLinks: {
    gap: spacing[3],
    marginTop: spacing[2],
  },
  xlButton: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  xlButtonOrange: {
    borderColor: colors.saffron[500],
  },
  xlButtonBlue: {
    borderColor: '#5890C8',
  },
  xlButtonText: {
    fontFamily: typography.fonts.bodyMedium,
    fontSize: 12,
    fontWeight: '500',
  },
  xlButtonTextOrange: {
    color: colors.saffron[600],
  },
  xlButtonTextBlue: {
    color: '#3D6EA8',
  },
});
