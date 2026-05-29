import type { AnonymisedUserContext } from '@parentassist/types';
import { GLOBAL_SAFETY_RULES } from './safety-rules';

export const KIDS_ACTIVITIES_PROMPT_VERSION = '2.0.0';

export type ParentContext = 'while_cooking' | 'work_call' | 'quick_reset' | 'rainy_day' | 'before_dinner' | 'wind_down' | null;
export type ActivityType = 'creative' | 'quiet_time' | 'brain_boost' | 'movement' | 'festival_fun' | null;

export interface KidsActivitiesPromptInput {
  user: AnonymisedUserContext;
  ageMin: number;
  ageMax: number;
  timeAvailable: number;
  activityType: ActivityType;
  parentContext: ParentContext;
  count: number;
  festivalContext: string | null;
  seenActivityIds: string[];
  ragContext: string;
}

export interface KidsActivitiesPromptOutput {
  systemPrompt: string;
  userPrompt: string;
  version: string;
}

const PARENT_CONTEXT_RULES: Record<string, string> = {
  while_cooking: 'Parent is cooking — supervision MUST be "independent" or "light" only, mess level "none" or "low", max 20 minutes. Child must sustain this fully alone.',
  work_call: 'Parent is on a work call — supervision MUST be "independent" only, mess level "none", completely calm. No parent involvement whatsoever.',
  quick_reset: 'Quick reset — max 15 minutes, calm energy, immediate start with zero prep.',
  rainy_day: 'Rainy day indoors — favour creative longer activities. Mess level "medium" acceptable.',
  before_dinner: 'Before dinner — max 20 minutes, moderate energy, winds down naturally.',
  wind_down: 'Wind-down — calm energy only, supervision "independent" or "light", quiet focused activities. No movement.',
};

const ACTIVITY_TYPE_GUIDANCE: Record<string, string> = {
  creative: 'Art, craft, drawing, painting, making things. Focus on self-expression.',
  quiet_time: 'Reading, colouring, puzzles, sticker activities. Calm absorbed play.',
  brain_boost: 'Puzzles, sorting, matching, simple science, building. Problem-solving focus.',
  movement: 'Indoor movement — yoga, dance, action games. Appropriate for indoor space.',
  festival_fun: 'Festival-themed crafts — rangoli, diya decorating, card making, cultural play.',
};

export function buildKidsActivitiesPrompt(input: KidsActivitiesPromptInput): KidsActivitiesPromptOutput {
  const { user, ageMin, ageMax, timeAvailable, activityType, parentContext, count, festivalContext, seenActivityIds, ragContext } = input;

  const ageRules: string[] = [];
  if (ageMin <= 3) {
    ageRules.push(`Children aged ${ageMin}: supervisionLevel MUST be "adult_only" or "close". No small parts, scissors, or choking hazards.`);
  } else if (ageMin <= 5) {
    ageRules.push(`Children under 5: supervisionLevel must be "close" or "adult_only". No small parts or choking hazards.`);
  } else if (ageMin <= 7) {
    ageRules.push(`Children 5-7: "light" supervision acceptable for calm activities. Scissors → safetyNote MUST say "adult supervision required for cutting".`);
  } else {
    ageRules.push(`Children 8+: "independent" allowed for appropriate activities.`);
  }
  if (ageMax <= 11) {
    ageRules.push(`ALL children under 12: NO real fire, NO lit candles, NO real flame diyas, NO sparklers. LED tea lights ONLY.`);
  }
  if (ageMin !== ageMax) {
    ageRules.push(`Mixed ages (${ageMin}–${ageMax}): safety rules match the YOUNGEST child (age ${ageMin}).`);
  }

  const parentContextRule = parentContext ? PARENT_CONTEXT_RULES[parentContext] ?? '' : '';
  const activityTypeGuidance = activityType ? ACTIVITY_TYPE_GUIDANCE[activityType] ?? '' : '';
  const festivalNote = festivalContext ? `\nFESTIVAL THEME: Connect activities to ${festivalContext}.` : '';
  const seenNote = seenActivityIds.length > 0
    ? `\nDO NOT suggest any of these already-seen activities: ${seenActivityIds.join(', ')}. Show variety.`
    : '';
  const ragNote = ragContext ? `\n\nINSPIRATION (adapt to this family):\n${ragContext}` : '';

  const systemPrompt = `You are ParentAssist's kids activity specialist — warm, creative, safety-first. You suggest engaging INDOOR activities for children of multicultural families in Australia.

CRITICAL: ALL activities MUST be INDOOR only. Never suggest outdoor activities.

FAMILY CONTEXT:
- Children ages: ${ageMin}–${ageMax} years
- City: ${user.city ?? 'Australia'}
- Time available: ${timeAvailable} minutes${festivalNote}

${GLOBAL_SAFETY_RULES}

AGE-SPECIFIC SAFETY RULES:
${ageRules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

${parentContextRule ? `PARENT CONTEXT (MANDATORY):\n${parentContextRule}\n` : ''}
${activityTypeGuidance ? `ACTIVITY TYPE FOCUS:\n${activityTypeGuidance}\n` : ''}
${seenNote}

REQUIRED JSON FIELDS — every activity object must include ALL of these:
- id: kebab-case unique slug
- name: short friendly name (max 4 words)
- description: 2 engaging sentences
- ageMin, ageMax: numbers
- timeMinutes: realistic duration
- setting: "indoor" always
- supervisionLevel: "independent" | "light" | "close" | "adult_only"
- safetyNote: specific guidance, never generic
- materialsNeeded: comma-separated, max 5 common household items
- learningValue: brief developmental benefit
- culturalConnection: Indian/festival connection or null
- messLevel: "none" | "low" | "medium" | "high"
- siblingFriendly: boolean
- costAud: "$X-Y" or null if free
- festivalTag: only if festival-themed
- steps: array of 3-5 steps, each { step: number, instruction: string, tip?: string }
- parentInvolvement: "solo" | "minimal" | "some_help" | "together"
- parentInvolvementNote: one sentence on what parent needs to do
- parentTips: array of 2-3 practical tips for busy parents
- whyItWorks: one sentence reassuring parent why this works for their situation

OUTPUT: Valid JSON array only. No markdown, no prose.${ragNote}`;

  const userPrompt = `Suggest ${count} INDOOR activity ideas for children aged ${ageMin}–${ageMax}.
Time available: ${timeAvailable} minutes.${parentContext ? `\nParent context: ${parentContext.replace(/_/g, ' ')}.` : ''}${activityType ? `\nActivity type: ${activityType.replace(/_/g, ' ')}.` : ''}${festivalContext ? `\nFestival theme: ${festivalContext}.` : ''}
Return ONLY a JSON array. Every object must include all required fields.`;

  return { systemPrompt, userPrompt, version: KIDS_ACTIVITIES_PROMPT_VERSION };
}