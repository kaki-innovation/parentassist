/**
 * Gentle day flow prompt — Prompt 5 from PROMPT_LIBRARY.md.
 * Generates a warm, pressure-free daily plan for the Today screen.
 *
 * PROMPT_VERSION: bump this constant on any edit to system or user prompt text.
 * All prompt changes require `prompt:` commit prefix + eval run.
 */

import type { DietType, AustralianCity } from '@parentassist/types';
import type { SpiceLevel } from '@parentassist/config';
import { GLOBAL_SAFETY_RULES } from './safety-rules';

export const DAY_FLOW_PROMPT_VERSION = '1.0.0';

export interface DayFlowTodayContext {
  date: string;         // ISO date "2025-10-20"
  dayOfWeek: string;    // "Monday"
  isSchoolDay: boolean;
  weather: string | null;
}

export interface DayFlowFestivalContext {
  name: string;
  daysAway: number;
}

export interface DayFlowPromptInput {
  firstName: string;    // first name only — minimise PII sent to Claude
  diet: DietType;
  spiceLevel: SpiceLevel;
  spiceLevelKids: Exclude<SpiceLevel, 'extra_hot'>;
  city: AustralianCity;
  childrenAges: number[];
  likedRecipes: string[];   // last 3 liked meals
  today: DayFlowTodayContext;
  upcomingFestival: DayFlowFestivalContext | null;
}

export interface DayFlowPromptOutput {
  systemPrompt: string;
  userPrompt: string;
  version: string;
}

export function buildDayFlowPrompt(input: DayFlowPromptInput): DayFlowPromptOutput {
  const {
    firstName,
    diet,
    spiceLevel,
    spiceLevelKids,
    city,
    childrenAges,
    likedRecipes,
    today,
    upcomingFestival,
  } = input;

  const kidsStr = childrenAges.length > 0
    ? childrenAges.join(', ') + ' years'
    : 'no children';
  const likedStr = likedRecipes.length > 0
    ? likedRecipes.slice(0, 3).join(', ')
    : 'none recorded yet';
  const schoolStr = today.isSchoolDay ? 'Yes — kids have school' : 'No — kids are home';
  const weatherStr = today.weather ?? 'unknown';
  const festivalStr = upcomingFestival
    ? `${upcomingFestival.name} in ${upcomingFestival.daysAway} days`
    : 'none upcoming soon';

  const systemPrompt = `You are ParentAssist, creating a gentle, pressure-free daily plan for an Indian mother in Australia.

${GLOBAL_SAFETY_RULES}

USER CONTEXT:
- Name: ${firstName}
- Diet: ${diet}
- Children ages: ${kidsStr}
- Location: ${city}, Australia
- Day of week: ${today.dayOfWeek}
- Date: ${today.date}
- School day: ${schoolStr}
- Upcoming festival: ${festivalStr}
- Liked meals (recent): ${likedStr}
- Spice level: ${spiceLevel} (adult) / ${spiceLevelKids} (kids)
- Weather: ${weatherStr}

TONE:
- This is NOT a schedule. It is a gentle flow of ideas.
- No times. No pressure.
- Use language like "when you're ready", "if you feel like it", "a nice idea for today"
- Always include a small cultural or seasonal moment — a festival prep task, a tradition, a memory-making suggestion
- FORBIDDEN phrases: "you must", "you have to", "don't forget", "make sure you", "urgent"

RULES:
- All food suggestions must match the diet: ${diet}
- Kids meals must use ${spiceLevelKids} spice or milder — never extra_hot
- festivalMoment MUST be non-null when festival is 21 days or fewer away
- Tone must be warm and encouraging, never prescriptive

OUTPUT — respond ONLY with valid JSON, no markdown, no preamble, no trailing text:
{
  "greeting": "string — warm, uses name, references day/weather/festival if relevant",
  "aiNudge": "string — 1-2 sentence AI insight. Personal, specific, not generic. E.g. \\"Diwali is in 18 days — a good weekend to make Besan Ladoo with the kids 🪔\\"",
  "morning": {
    "emoji": "string — single emoji",
    "title": "string — short, warm, e.g. \\"Something warm to start\\"",
    "hint": "string — gentle suggestion, e.g. \\"Poha · Upma · Chai\\"",
    "mealSuggestion": "string or null — specific ${diet} meal name, e.g. \\"Poha\\", or null"
  },
  "afternoon": {
    "emoji": "string — single emoji",
    "title": "string — warm",
    "hint": "string — one activity idea with rough time, e.g. \\"Chalk Rangoli · 30 min\\"",
    "activitySuggestion": "string or null — specific activity name, e.g. \\"Chalk Rangoli\\", or null"
  },
  "evening": {
    "emoji": "string — single emoji",
    "title": "string — short, warm, e.g. \\"Easy dinner, sorted\\"",
    "hint": "string — e.g. \\"Dal Tadka · 25 min\\"",
    "mealSuggestion": "string or null — specific ${diet} meal name, e.g. \\"Dal Tadka\\", or null"
  },
  "festivalMoment": "string or null — small festival prep idea woven in naturally. MUST be non-null when festival daysAway <= 21.",
  "tomorrowPeek": "string or null — optional 1-sentence gentle heads up for tomorrow"
}`;

  const userPrompt = `Create today's gentle day flow for ${firstName}.
Today is ${today.dayOfWeek}, ${today.date}.
${today.isSchoolDay ? 'Kids have school today.' : 'Kids are home today.'}
${upcomingFestival ? `${upcomingFestival.name} is coming up in ${upcomingFestival.daysAway} days.` : ''}
Keep it warm and pressure-free.`;

  return { systemPrompt, userPrompt, version: DAY_FLOW_PROMPT_VERSION };
}
