import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useUserStore } from '../store/user-store';
import { apiPost } from '../services/api-client';
import type { KidsActivitiesResponse, KidsActivitySuggestion } from '@parentassist/types';

// ── Filter types ──────────────────────────────────────────────────────────────

export type AgeGroup = '3-5' | '6-8' | '9+' | 'mixed';
export type TimeFilter = 10 | 20 | 30 | null;
export type ActivityType = 'creative' | 'quiet_time' | 'brain_boost' | 'movement' | 'festival_fun' | null;
export type ParentContext = 'while_cooking' | 'work_call' | 'quick_reset' | 'rainy_day' | 'before_dinner' | 'wind_down' | null;

export interface KidsFilters {
  ageGroup: AgeGroup;
  timeFilter: TimeFilter;
  activityType: ActivityType;
  parentContext: ParentContext;
}

function ageGroupToRange(group: AgeGroup): { min: number; max: number } | undefined {
  if (group === '3-5') return { min: 3, max: 5 };
  if (group === '6-8') return { min: 6, max: 8 };
  if (group === '9+') return { min: 9, max: 12 };
  return undefined;
}

function kidsAgesToDefaultGroup(ages: number[]): AgeGroup {
  if (ages.length === 0) return 'mixed';
  const min = Math.min(...ages);
  const max = Math.max(...ages);
  if (min !== max) return 'mixed';
  if (min <= 5) return '3-5';
  if (min <= 8) return '6-8';
  return '9+';
}

const ACTIVITY_TYPE_ROTATION: ActivityType[] = [
  'creative', 'quiet_time', 'brain_boost', 'movement', 'festival_fun',
];

const CLIENT_FALLBACK_ACTIVITIES: KidsActivitySuggestion[] = [
  {
    id: 'paper-rangoli',
    name: 'Paper Rangoli',
    description: 'Create beautiful rangoli patterns by cutting and arranging coloured paper petals.',
    ageMin: 4, ageMax: 12, timeMinutes: 20,
    setting: 'indoor', supervisionLevel: 'light',
    safetyNote: 'Use child-safe scissors. Supervise glue use.',
    materialsNeeded: 'Coloured paper, safety scissors, glue, crayons',
    learningValue: 'Fine motor skills, creativity, pattern recognition',
    culturalConnection: 'Rangoli is a traditional Indian art form celebrating festivals.',
    messLevel: 'low', siblingFriendly: true, costAud: '$2-5',
    steps: [
      { step: 1, instruction: 'Cut coloured paper into petal shapes.', tip: 'Let kids choose their favourite colours.' },
      { step: 2, instruction: 'Arrange the petals in a circular pattern on paper.' },
      { step: 3, instruction: 'Glue the pieces down carefully.' },
      { step: 4, instruction: 'Decorate the centre with stickers or drawings.' },
    ],
    parentInvolvement: 'minimal',
    parentInvolvementNote: 'Kids can do most of it on their own.',
    parentTips: ['Set up materials before cooking.', 'Place newspaper underneath for easy cleanup.'],
    whyItWorks: 'Keeps children focused independently while you cook.',
  },
  {
    id: 'sticker-scene',
    name: 'Sticker Scene',
    description: 'Create a story scene using stickers on a blank piece of paper.',
    ageMin: 3, ageMax: 8, timeMinutes: 15,
    setting: 'indoor', supervisionLevel: 'independent',
    safetyNote: 'Non-toxic stickers only.',
    materialsNeeded: 'Sticker sheets, blank paper',
    learningValue: 'Storytelling, imagination, language development',
    culturalConnection: null,
    messLevel: 'none', siblingFriendly: true, costAud: '$3-5',
    steps: [
      { step: 1, instruction: 'Lay out blank paper and sticker sheets.' },
      { step: 2, instruction: 'Pick a theme — jungle, space, festival, farm.' },
      { step: 3, instruction: 'Place stickers to build the scene.' },
    ],
    parentInvolvement: 'solo',
    parentInvolvementNote: 'Completely independent.',
    parentTips: ['Leave sticker sheets and paper on the table before you start cooking.'],
    whyItWorks: 'Zero setup, zero mess, zero supervision.',
  },
  {
    id: 'puzzle-time',
    name: 'Puzzle Time',
    description: 'Work through an age-appropriate jigsaw puzzle.',
    ageMin: 4, ageMax: 10, timeMinutes: 25,
    setting: 'indoor', supervisionLevel: 'independent',
    safetyNote: 'Choose puzzle piece size appropriate for age.',
    materialsNeeded: 'Age-appropriate jigsaw puzzle',
    learningValue: 'Problem solving, spatial reasoning, patience',
    culturalConnection: null,
    messLevel: 'none', siblingFriendly: true, costAud: null,
    steps: [
      { step: 1, instruction: 'Tip puzzle pieces onto a flat surface.' },
      { step: 2, instruction: 'Find the edge pieces first and build the border.' },
      { step: 3, instruction: 'Fill in the middle section by colour or pattern.' },
    ],
    parentInvolvement: 'solo',
    parentInvolvementNote: 'Fully independent once set up.',
    parentTips: ['Keep a few favourite puzzles in a dedicated box.'],
    whyItWorks: 'Builds deep focus for 20-30 minutes without interruption.',
  },
  {
    id: 'colouring-fun',
    name: 'Colouring Fun',
    description: 'Colour in printed mandalas, animals, or festival scenes.',
    ageMin: 3, ageMax: 10, timeMinutes: 20,
    setting: 'indoor', supervisionLevel: 'independent',
    safetyNote: 'Non-toxic washable markers or crayons only.',
    materialsNeeded: 'Colouring pages (printed), crayons or markers',
    learningValue: 'Fine motor skills, colour recognition, calm focus',
    culturalConnection: 'Print Indian festival or mandala colouring pages.',
    messLevel: 'none', siblingFriendly: true, costAud: null,
    steps: [
      { step: 1, instruction: 'Choose a colouring page together.' },
      { step: 2, instruction: 'Pick colours and start with the outline sections.' },
      { step: 3, instruction: 'Fill in the background last.' },
    ],
    parentInvolvement: 'solo',
    parentInvolvementNote: 'Fully independent.',
    parentTips: ['Print a few pages in advance and keep in a colouring folder.'],
    whyItWorks: 'Instantly calming and absorbing — perfect for wind-down or while cooking.',
  },
];

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface KidInfo {
  name: string | null;
  age: number;
}

export interface UseKidsActivitiesResult {
  activities: KidsActivitySuggestion[];
  safetyReminder: string;
  isLoading: boolean;
  isPaywalled: boolean;
  paywallMessage: string | null;
  filters: KidsFilters;
  setAgeGroup: (group: AgeGroup) => void;
  setTimeFilter: (time: TimeFilter) => void;
  setActivityType: (type: ActivityType) => void;
  setParentContext: (context: ParentContext) => void;
  clearFilters: () => void;
  refresh: () => void;
  kidsInfo: KidInfo[];
  activeFilterCount: number;
}

export function useKidsActivities(): UseKidsActivitiesResult {
  const session = useUserStore((s) => s.session);
  const user = useUserStore((s) => s.user);
  const kids = useUserStore((s) => s.kids);

  const kidsInfo: KidInfo[] = (kids ?? []).map((k) => ({
    name: k.name || null,
    age: k.age,
  }));
  const kidsAges = kidsInfo.map((k) => k.age);

  const [ageGroup, setAgeGroup] = useState<AgeGroup>('mixed');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>(null);
  const [activityType, setActivityType] = useState<ActivityType>(null);
  const [parentContext, setParentContext] = useState<ParentContext>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [isPaywalled, setIsPaywalled] = useState(false);
  const [paywallMessage, setPaywallMessage] = useState<string | null>(null);

  // ── Use a ref for seenIds so it doesn't cause re-renders ──────────────────
  const seenActivityIdsRef = useRef<string[]>([]);

  // ── Debounced filters ─────────────────────────────────────────────────────
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedFilters, setDebouncedFilters] = useState<KidsFilters>({
    ageGroup: 'mixed', timeFilter: null, activityType: null, parentContext: null,
  });

  // Initialise age group from profile once
  const initialised = useRef(false);
  useEffect(() => {
    if (initialised.current || kidsAges.length === 0) return;
    initialised.current = true;
    const defaultGroup = kidsAgesToDefaultGroup(kidsAges);
    setAgeGroup(defaultGroup);
    setDebouncedFilters((prev) => ({ ...prev, ageGroup: defaultGroup }));
  }, [user?.id]);

  // Debounce filter changes
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedFilters({ ageGroup, timeFilter, activityType, parentContext });
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [ageGroup, timeFilter, activityType, parentContext]);

  // Rotate activity type on refresh
  const rotatedType = activityType ??
    ACTIVITY_TYPE_ROTATION[refreshNonce % ACTIVITY_TYPE_ROTATION.length] ??
    'creative';

  const { data, isLoading, isFetching } = useQuery<KidsActivitiesResponse>({
    queryKey: [
      'kids-activities',
      debouncedFilters.ageGroup,
      debouncedFilters.timeFilter,
      debouncedFilters.activityType,
      debouncedFilters.parentContext,
      refreshNonce,
    ],
    queryFn: async (): Promise<KidsActivitiesResponse> => {
      if (!session?.access_token) throw new Error('No session');
      const ageOverride = ageGroupToRange(debouncedFilters.ageGroup);

      const response = await apiPost<KidsActivitiesResponse>(
        '/ai/kids-activities',
        {
          setting: 'indoor',
          timeAvailable: debouncedFilters.timeFilter ?? 20,
          activityType: rotatedType,
          parentContext: debouncedFilters.parentContext,
          ...(ageOverride ? { ageOverride } : {}),
          count: 6,
          // ← Read from ref, not state — no re-render on update
          seenActivityIds: seenActivityIdsRef.current,
          regenerate: refreshNonce > 0,
        },
        session.access_token,
      );

      // Update paywall state
      if (!response.success && response.error === 'free_tier_limit') {
        setIsPaywalled(true);
        setPaywallMessage('Upgrade for unlimited activity ideas');
      } else {
        setIsPaywalled(false);
        setPaywallMessage(null);
      }

      // ← Update ref, not state — prevents re-render cascade
      if (response.success && response.activities) {
        const newIds = response.activities.map((a: KidsActivitySuggestion) => a.id);
        seenActivityIdsRef.current = [...seenActivityIdsRef.current, ...newIds];
      }

      return response;
    },
    enabled: !!session,
    staleTime: 0,
    retry: false,
  });

  // ── refresh — stable, just increments nonce ───────────────────────────────
  const refresh = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []); // ← no deps — always stable reference

  const clearFilters = useCallback(() => {
    const defaultGroup = kidsAgesToDefaultGroup(kidsAges);
    setAgeGroup(defaultGroup);
    setTimeFilter(null);
    setActivityType(null);
    setParentContext(null);
  }, [kidsAges.join(',')]); // stable dep

  const activeFilterCount = [timeFilter, activityType, parentContext].filter(Boolean).length;

  const DEFAULT_SAFETY = 'Always supervise children during activities and check materials are age-appropriate.';

  let activities: KidsActivitySuggestion[] = CLIENT_FALLBACK_ACTIVITIES;
  let safetyReminder = DEFAULT_SAFETY;

  if (data?.success && data.activities?.length > 0) {
    activities = data.activities;
    safetyReminder = data.safetyReminder ?? DEFAULT_SAFETY;
  } else if (data && !data.success && 'fallbackActivities' in data) {
    activities = (data as any).fallbackActivities ?? CLIENT_FALLBACK_ACTIVITIES;
    safetyReminder = (data as any).safetyReminder ?? DEFAULT_SAFETY;
  }

  return {
    activities,
    safetyReminder,
    isLoading: !!session && (isLoading || (isFetching && !data)),
    isPaywalled,
    paywallMessage,
    filters: { ageGroup, timeFilter, activityType, parentContext },
    setAgeGroup,
    setTimeFilter,
    setActivityType,
    setParentContext,
    clearFilters,
    refresh,
    kidsInfo,
    activeFilterCount,
  };
}
