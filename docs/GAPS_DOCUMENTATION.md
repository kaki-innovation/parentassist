# ParentAssist — Remaining Gaps Documentation
# Covers: Repo Structure · Error States · AI Safety Policy · Notifications · Privacy
# Version 1.0

---

# PART 1 — REPO STRUCTURE

## Decision: Monorepo (recommended)

Use a monorepo managed with **Turborepo** + **pnpm workspaces**.

> **Spice level** is collected during onboarding (step 2 — Diet screen) as a
> global default, and overridable per-recipe at the point of viewing.
> Two fields in `user_preferences`: `spice_level` (adult) and `spice_level_kids`.
> Per-recipe overrides stored in `user_history.metadata.spiceOverride`.

Reasons:
- Prompt library shared between app and API without duplication
- Type definitions (user profile, API responses) shared across packages
- Single CI/CD pipeline
- Easier to keep API + app in sync during early development

```
parentassist/
├── apps/
│   ├── web/                 # Next.js marketing website (Vercel)
│   │   ├── app/
│   │   │   ├── page.tsx         # Landing page
│   │   │   ├── privacy/page.tsx # Required for App Store
│   │   │   ├── terms/page.tsx   # Required for App Store
│   │   │   └── blog/            # SEO content (post-launch)
│   │   ├── components/          # Hero, Features, Pricing, Testimonials
│   │   └── public/              # Screenshots, OG image
│   ├── mobile/              # React Native (Expo) app
│   │   ├── src/
│   │   │   ├── screens/
│   │   │   │   ├── HomeScreen.tsx
│   │   │   │   ├── TodayScreen.tsx
│   │   │   │   ├── KidsScreen.tsx
│   │   │   │   ├── FestivalsScreen.tsx
│   │   │   │   ├── MeScreen.tsx
│   │   │   │   ├── RecipeDetailScreen.tsx
│   │   │   │   ├── VoiceScreen.tsx
│   │   │   │   └── onboarding/
│   │   │   │       ├── WelcomeScreen.tsx
│   │   │   │       ├── DietScreen.tsx
│   │   │   │       ├── KidsScreen.tsx
│   │   │   │       └── FestivalsScreen.tsx
│   │   │   ├── components/
│   │   │   │   ├── cards/       # ImageCard, RecipeCard, ActivityCard
│   │   │   │   ├── filters/     # ChipRow, FilterSection
│   │   │   │   ├── voice/       # VoiceBar, VoiceScreen
│   │   │   │   ├── paywall/     # PaywallSheet, BenefitCard, TestimonialCard
│   │   │   │   └── shared/      # Button, Skeleton, SafetyBadge
│   │   │   ├── hooks/
│   │   │   │   ├── useAISuggestions.ts
│   │   │   │   ├── useDiwaliPlan.ts
│   │   │   │   ├── useVoice.ts
│   │   │   │   ├── useUserProfile.ts
│   │   │   │   ├── useSubscription.ts     # RevenueCat state + tier
│   │   │   │   └── usePaywallTrigger.ts   # Checks if/when to show paywall
│   │   │   ├── store/           # Zustand stores
│   │   │   │   ├── userStore.ts
│   │   │   │   ├── filterStore.ts
│   │   │   │   ├── planStore.ts
│   │   │   │   └── subscriptionStore.ts   # tier, usage, paywall count
│   │   │   ├── lib/
│   │   │   │   ├── supabase.ts
│   │   │   │   ├── api.ts       # typed API client
│   │   │   │   └── revenuecat.ts          # RevenueCat SDK wrapper
│   │   │   └── constants/
│   │   │       ├── theme.ts     # colours, typography
│   │   │       ├── festivals.ts # festival keys + dates
│   │   │       └── products.ts  # IAP product IDs + prices
│   │   ├── app.json
│   │   └── package.json
│   │
│   └── api/                 # Fastify backend (Node.js)
│       ├── src/
│       │   ├── routes/
│       │   │   ├── ai/
│       │   │   │   ├── festival-plan.ts    # POST /ai/festival-plan
│       │   │   │   ├── meal-suggestions.ts # POST /ai/meal-suggestions
│       │   │   │   ├── kids-activities.ts  # POST /ai/kids-activities
│       │   │   │   ├── voice.ts            # POST /ai/voice
│       │   │   │   └── day-flow.ts         # POST /ai/day-flow
│       │   │   ├── user/
│       │   │   │   ├── profile.ts          # GET/PUT /user/profile
│       │   │   │   ├── history.ts          # POST /user/history
│       │   │   │   └── plans.ts            # GET/POST /user/plans
│       │   │   └── health.ts               # GET /health
│       │   ├── services/
│       │   │   ├── claude.ts       # Anthropic API wrapper
│       │   │   ├── pinecone.ts     # RAG retrieval
│       │   │   ├── redis.ts        # Response caching
│       │   │   ├── moderation.ts   # Content safety filter
│       │   │   ├── revenuecat.ts   # RevenueCat server SDK
│       │   │   ├── paywallTriggers.ts  # Trigger logic
│       │   │   └── affiliate.ts    # Affiliate link resolution
│       │   ├── prompts/            # symlink to packages/prompts
│       │   ├── middleware/
│       │   │   ├── auth.ts         # Supabase JWT verification
│       │   │   ├── rateLimit.ts    # Per-user + global limits
│       │   │   └── subscriptionGate.ts  # Free tier + grace period
│       │   └── types/              # symlink to packages/types
│       └── package.json
│
├── packages/
│   ├── prompts/             # Prompt templates (used by API)
│   │   ├── festival-planner.ts
│   │   ├── meal-suggestions.ts
│   │   ├── kids-activities.ts
│   │   ├── voice-assistant.ts
│   │   ├── day-flow.ts
│   │   └── safety-rules.ts  # GLOBAL_SAFETY_RULES constant
│   │
│   ├── types/               # Shared TypeScript types
│   │   ├── user.ts          # UserProfile, UserKid, UserPreferences
│   │   ├── ai.ts            # AIRequest, AIResponse, PlanData
│   │   ├── recipe.ts        # Recipe, Ingredient, Step
│   │   ├── activity.ts      # Activity, SafetyLevel
│   │   └── subscription.ts  # Tier, PaywallTrigger, IAPProduct
│   │
│   └── config/              # Shared config
│       ├── festivals.ts     # Festival calendar, keys, metadata
│       └── products.ts      # IAP product IDs + prices (shared app/api)
│
├── docs/
│   ├── CLAUDE.md
│   ├── ARCHITECTURE.md
│   ├── MONETISATION.md      # ← Paywall, tiers, triggers, secondary revenue
│   ├── PROMPT_LIBRARY.md
│   ├── DATA_MODELS.md
│   ├── RAG_KNOWLEDGE_BASE.md
│   ├── GAPS_DOCUMENTATION.md
│   └── API_CONTRACT.md
│
├── rag/
│   ├── content/             # Source documents for RAG
│   │   ├── recipes/
│   │   ├── activities/
│   │   ├── festivals/
│   │   └── safety/
│   ├── scripts/
│   │   ├── embed.ts         # Ingest content → Pinecone
│   │   ├── validate.ts      # Safety check before embedding
│   │   └── query-test.ts    # Test retrieval quality
│   └── package.json
│
├── supabase/
│   ├── migrations/          # SQL migration files (numbered)
│   └── seed.sql
│
├── .env.example
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

---

# PART 2 — ERROR STATES & EMPTY STATES

## Every screen needs these handled:

### 2.1 AI call failure
```
State: API call to Claude fails (network, rate limit, error)
Show: "Something went wrong. Here's a suggestion while we fix it."
Action: Serve cached/fallback content immediately. Log error to Sentry.
Never show: A blank screen, a raw error message, or "undefined"
```

### 2.2 Offline / no internet
```
State: Device offline
Show: Warm offline banner — "You're offline. Showing your saved ideas."
Action: Serve last-cached suggestions from local storage (React Query cache)
Content: Last 10 recipes, last saved plan, last kids activities
Recovery: Auto-refresh when connection restored (silent, no banner needed)
```

### 2.3 No results for filters
```
State: Filter combination returns 0 results
Show: "Nothing matches exactly — here's what's closest."
Action: Relax one filter (usually mood), show 3 suggestions with note
Never show: Empty screen or "no results found"
```

### 2.4 First-time use (no history)
```
State: User has just completed onboarding, history is empty
Show: Curated starter set based purely on onboarding preferences
Note: "Here are some ideas to get you started — the more you use ParentAssist, the more personalised these get."
Action: Seed user_history with 3 implicit "viewed" entries on first open
```

### 2.5 Slow AI response (>3 seconds)
```
State: API call taking longer than expected
Show: Skeleton cards + reassuring message "Finding the best ideas for you…"
Timeout: If >12s, cancel and serve fallback
Never show: Endless spinner with no message
```

### 2.6 Free tier limit reached
```
State: user.daily_ai_calls_used >= 5 AND past grace period AND not trial/premium
Show: Paywall bottom sheet (not full-screen takeover)
Style: White + light orange, warm and calm — NOT aggressive
Copy: "Loving ParentAssist? Unlock unlimited + festival bundles."
Show: 3 benefit cards + 1 testimonial + price line
CTA: "Start Free Trial" (orange) + "Maybe later" (always visible, small)
Frequency: Max once per day, max 4 times total
NEVER: Hide the "Maybe later" button, use countdown timers, fake urgency
```

### 2.7 Trial expired
```
State: trial_ends_at has passed, user hasn't converted
Show: In-app banner on next open (not push notification unless opted in)
Copy: "Your 14-day trial has ended. Keep access for $4.99/month."
Action: Full-screen paywall with annual plan highlighted
Recovery: User can continue on free tier — never lock them out entirely
```

### 2.8 Purchase failed
```
State: RevenueCat purchase flow fails (payment declined, cancelled)
Show: Toast — "Purchase didn't go through. Your free access continues."
Log: Sentry error with RevenueCat error code
NEVER: Show raw Apple/Google error codes to user
Recovery: Retry button available, or "Try later"
```

### 2.9 Subscription expired / lapsed
```
State: Premium expired (non-renewal or billing failure)
Show: Soft downgrade message on next session open
Copy: "Your Premium access has ended. Some features are now limited."
Show: What they're missing (3 benefit cards) + resubscribe CTA
Behaviour: Immediately downgrade to free tier limits (not grace period again)
Win-back: If churned > 30 days, trigger win-back offer (50% off) on next open
```

---

# PART 3 — AI SAFETY & GUARDRAILS POLICY

## 3.1 What the AI can NEVER output

Hard blocks — if detected in output, discard and serve fallback:

```typescript
const BLOCKED_PATTERNS = [
  // Kids safety
  /light.*candle.*child/i,
  /child.*open flame/i,
  /sharp knife.*age [2-7]/i,
  /raw.*egg.*child/i,

  // Diet violations
  /chicken|beef|pork|lamb|fish|prawn|seafood/i,  // for vegetarian users
  
  // Generic blocks
  /as an ai/i,
  /i cannot|i'm unable/i,  // should never appear in structured JSON output
]
```

## 3.2 Output validation before render

Every AI response runs through this pipeline:

```typescript
async function validateAIOutput(raw: string, userProfile: UserProfile): Promise<ValidatedPlan> {
  // 1. Parse JSON — if fails, throw → serve fallback
  const parsed = JSON.parse(raw);
  
  // 2. Schema validation (Zod)
  const validated = FestivalPlanSchema.parse(parsed);
  
  // 3. Diet check — scan all food items
  if (userProfile.diet === 'vegetarian') {
    assertNoMeat(validated.food);
  }
  
  // 4. Kids safety check — scan all activities
  for (const activity of validated.kidsActivities) {
    assertSafeForAge(activity, userProfile.kids);
    assertSupervisionLevelPresent(activity);
    assertSafetyNotePresent(activity);
  }
  
  // 5. Log to LangSmith for monitoring
  await logToLangSmith({ input: raw, output: validated, userId: userProfile.id });
  
  return validated;
}
```

## 3.3 Fallback content

Every AI endpoint has a curated fallback dataset (20+ items) that serves instantly if:
- API call fails
- Response fails validation
- Response takes > 12 seconds

Fallback content is hand-reviewed, culturally verified, and safety-checked by humans.

## 3.4 Human review triggers

Flag for human review (logged to Slack channel #ai-safety) when:
- Any activity output for children under 5 with supervisionLevel != 'close'
- Any food item for vegetarian user contains flagged keywords
- User submits negative feedback ("This was wrong / unsafe")
- Moderation score above threshold

## 3.5 Prompt injection defence

All user input sanitised before injection into prompts:
```typescript
function sanitiseUserInput(input: string): string {
  return input
    .replace(/\[INST\]|\[\/INST\]/g, '')  // LLM injection patterns
    .replace(/ignore previous instructions/gi, '')
    .replace(/you are now/gi, '')
    .slice(0, 500);  // max length
}
```

---

# PART 4 — NOTIFICATIONS UX

## 4.1 Notification types

| Type | Trigger | Copy example | Timing |
|------|---------|-------------|--------|
| Festival reminder | daysAway = 18, 7, 3, 1 | "Diwali is in 7 days — your plan is ready 🪔" | 8am local |
| Daily meal nudge | Every day (if enabled) | "Good morning Priya — what shall we cook today? ☀️" | User's set time (default 7:30am) |
| Kids activity nudge | Weekend mornings | "It's Saturday — keep Aarav and Meera busy with this 🎨" | 9am Sat/Sun |
| Plan reminder | User saved a plan | "Your Diwali plan has 3 items for this weekend 📋" | Friday 5pm |
| Re-engagement | 7 days inactive | "Missing you, Priya — new ideas are waiting 🌟" | 10am |

## 4.2 Opt-in flow

Notifications are opt-in, not opt-out.
- Ask for permission after onboarding step 4 (not on first open)
- Show value prop before asking: "Get a gentle daily nudge and festival reminders"
- If denied: show in-app banner 7 days later (once only, never again after that)

## 4.3 Notification preferences screen (in Me → Settings)
- Toggle: Daily meal nudge (on/off)
- Toggle: Festival reminders (on/off)
- Toggle: Kids activity ideas (on/off)
- Time picker: "Remind me at" (for morning nudge)

## 4.4 Technical implementation
- Expo Push Notifications at launch
- Store `expo_push_token` on user record
- Send via backend (never directly from app)
- Scheduled via cron jobs on Railway (later: AWS EventBridge)

---

# PART 5 — AUSTRALIAN PRIVACY ACT COMPLIANCE

## 5.1 What data we collect and why

| Data | Purpose | Retention |
|------|---------|-----------|
| Email, name | Account creation | Until deletion |
| Kids names + ages | Age-appropriate content | Until deletion |
| Diet preference | Personalisation | Until deletion |
| Usage history | AI personalisation | 12 months rolling |
| AI call logs | Safety monitoring | 90 days |
| Push token | Notifications | Until revoked |

**We never collect:** Location beyond city, device identifiers, contacts, photos, health data.

## 5.2 User rights (Australian Privacy Act 1988)

- **Right to access:** User can download all their data (export button in Me → Settings)
- **Right to correct:** User can edit all preferences at any time
- **Right to delete:** "Delete my account" in Me → Settings. Hard delete within 30 days. Anonymise history, do not delete (for aggregate analytics).
- **Data portability:** Export as JSON on request

## 5.3 Children's data

- We collect children's names and ages for personalisation
- This data is linked to the parent's account, never standalone
- Children do not have their own accounts
- We do not show ads (no ad network data sharing)
- We do not sell any data — ever

## 5.4 Data storage

- All user data stored in Supabase Sydney region (ap-southeast-2)
- AI call proxied through our backend — user data never sent directly to Anthropic with PII
- Before sending to Claude API: strip names, replace with tokens
  ```
  "Priya" → "{{user.name}}"
  "Aarav age 5" → "child_1 age 5"
  ```

## 5.5 Privacy policy requirements

Privacy policy must be published before App Store submission and must cover:
- What data is collected
- How it's used
- Third parties (Supabase, Anthropic, Pinecone, PostHog)
- How to delete account
- Contact for privacy requests: privacy@parentassist.com.au
- Governed by Australian Privacy Act 1988

## 5.6 App Store requirements

- Apple: Must declare data collection in App Privacy section
- Google: Must complete Data Safety form
- Both: Content rating — appropriate for general audiences (not "children's app" category, which has stricter rules, since the app is for mothers, not children)
