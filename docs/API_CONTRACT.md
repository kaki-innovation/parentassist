# ParentAssist — API Contract
# Version 1.0
# Base URL: https://api.parentassist.com.au/v1 (production)
#           https://api-staging.parentassist.com.au/v1 (staging)
#           http://localhost:3001/v1 (local)
#
# All endpoints require: Authorization: Bearer <supabase_access_token>
# All requests/responses: Content-Type: application/json
# All timestamps: ISO 8601 UTC (e.g. "2025-10-02T07:30:00Z")
# All prices: AUD cents as integer (e.g. 499 = $4.99)

---

## SHARED TYPES

```typescript
// Every error response
type ErrorResponse = {
  success: false
  error: ErrorCode
  message: string          // human-readable, safe to show in logs (not to users)
  requestId: string        // for support/debugging
}

type ErrorCode =
  | 'unauthorized'         // 401 — invalid or expired JWT
  | 'forbidden'            // 403 — valid JWT but no permission
  | 'not_found'            // 404
  | 'rate_limited'         // 429 — too many requests
  | 'free_tier_limit'      // 402 — daily AI quota exhausted
  | 'subscription_required'// 402 — premium feature, not subscribed
  | 'validation_error'     // 400 — request body failed schema check
  | 'ai_unavailable'       // 503 — Claude API down, fallback served
  | 'internal_error'       // 500

// Paywall trigger — included in 402 responses so app can show correct screen
type PaywallContext = {
  trigger: 'daily_limit' | 'feature_gate' | 'festival_urgency' | 'usage_milestone'
  callsUsed?: number
  callsLimit?: number
  resetsAt?: string        // ISO timestamp
  featureName?: string     // e.g. "Full festival plan"
  paywallCopy?: string     // copy to show on paywall sheet
}

// Subscription tier
type Tier = 'free' | 'trial' | 'premium' | 'family'
```

---

## ENDPOINT INDEX

| Method | Path | Auth | Tier | Description |
|--------|------|------|------|-------------|
| GET | /health | None | — | Health check |
| GET | /user/profile | JWT | Any | Get full user profile |
| PUT | /user/profile | JWT | Any | Update profile fields |
| POST | /user/history | JWT | Any | Log a user interaction |
| GET | /user/plans | JWT | Any | List saved plans |
| GET | /user/plans/:id | JWT | Any | Get a single saved plan |
| POST | /ai/meal-suggestions | JWT | Free (5/day) | Get personalised meal ideas |
| POST | /ai/day-flow | JWT | Free (limited) | Get gentle day plan |
| POST | /ai/festival-plan | JWT | Premium | Full festival plan |
| POST | /ai/kids-activities | JWT | Free (limited) | Get activity ideas |
| POST | /ai/voice | JWT | Premium | Voice assistant turn |
| GET | /subscription | JWT | Any | Get subscription state |
| POST | /webhooks/revenuecat | Secret | — | RevenueCat event webhook |

---

## 1. GET /health

No auth required. Used by Railway/uptime monitors.

### Response 200
```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2025-10-02T07:30:00Z"
}
```

---

## 2. GET /user/profile

Returns the full user profile with computed fields.

### Response 200
```typescript
{
  success: true
  user: {
    id: string                    // UUID
    name: string
    email: string
    avatarUrl: string | null
    location: {
      city: string                // "Melbourne"
      country: string             // "Australia"
      postcode: string | null
    }
    onboardingDone: boolean
    preferences: {
      diet: 'vegetarian' | 'non-vegetarian' | 'eggetarian' | 'vegan' | 'jain'
      cookingTimeMax: number      // minutes
      cookingSkill: 'beginner' | 'home_cook' | 'confident' | 'advanced'
      spiceLevel: 'mild' | 'medium' | 'hot' | 'extra_hot'
      spiceLevelKids: 'mild' | 'medium' | 'hot'
      preferredCuisines: string[]
      allergies: string[]
      dislikedIngredients: string[]
      voiceEnabled: boolean
      notificationsOn: boolean
      notificationTime: string    // "07:30" local time
    }
    kids: Array<{
      id: string
      name: string
      age: number                 // computed from birth_year
      birthYear: number
    }>
    festivals: Array<{
      key: string                 // "diwali"
      enabled: boolean
      reminderDaysBefore: number
    }>
    subscription: {
      tier: Tier
      status: 'active' | 'cancelled' | 'expired' | 'paused'
      trialEndsAt: string | null
      currentPeriodEnd: string | null
      dailyCallsUsed: number
      dailyCallsLimit: number     // 5 for free, null for premium
      gracePeriodActive: boolean  // true for first 3 days
    }
    createdAt: string
    lastActiveAt: string
  }
}
```

---

## 3. PUT /user/profile

Partial update — only send fields you want to change.
All fields optional. Nested objects are merged (not replaced).

### Request body
```typescript
{
  name?: string
  location?: {
    city?: string
    postcode?: string
  }
  preferences?: {
    diet?: string
    cookingTimeMax?: number
    spiceLevel?: string
    spiceLevelKids?: string
    preferredCuisines?: string[]
    allergies?: string[]
    dislikedIngredients?: string[]
    voiceEnabled?: boolean
    notificationsOn?: boolean
    notificationTime?: string     // "HH:MM" 24hr
  }
  // Kids: use /user/kids endpoints for add/remove/update
  // Festivals: use /user/festivals endpoints for add/remove
}
```

### Response 200
```json
{ "success": true, "updated": ["preferences.spiceLevel", "preferences.cookingTimeMax"] }
```

### Response 400
```json
{ "success": false, "error": "validation_error", "message": "spiceLevel must be one of: mild, medium, hot, extra_hot", "requestId": "req_abc123" }
```

---

## 4. POST /user/history

Log an interaction. Fire-and-forget from the app — don't await UI updates on this.

### Request body
```typescript
{
  contentType: 'recipe' | 'activity' | 'festival_plan' | 'day_flow' | 'meal_suggestion'
  contentId: string               // recipe slug, activity id, or 'ai_generated'
  contentName: string             // denormalised display name
  action: 'viewed' | 'liked' | 'disliked' | 'saved' | 'cooked' | 'refreshed_away' | 'added_to_plan' | 'shared'
  filtersUsed?: {
    mealType?: string
    mood?: string
    timeFilter?: string
    diet?: string
    spiceOverride?: string
  }
  metadata?: {
    spiceOverride?: string        // if user changed spice on this recipe
    portionOverride?: number
    sessionId?: string
    refreshCount?: number
  }
}
```

### Response 200
```json
{ "success": true, "id": "hist_uuid" }
```

---

## 5. GET /user/plans

List saved AI-generated plans. Most recent first.

### Query params
```
?type=festival|day_flow|meal_week    optional filter
?limit=10                            default 10, max 50
?offset=0                            for pagination
```

### Response 200
```typescript
{
  success: true
  plans: Array<{
    id: string
    planType: 'festival' | 'day_flow' | 'meal_week'
    planName: string              // "Diwali 2025 Plan"
    festivalKey: string | null
    planDate: string | null       // "2025-10-20"
    promptVersion: string         // "festival_planner_v1.0"
    createdAt: string
    isActive: boolean
    // NOTE: plan_data NOT included in list — fetch individual plan for full data
  }>
  total: number
  hasMore: boolean
}
```

---

## 6. GET /user/plans/:id

Get full plan including AI-generated content.

### Response 200
```typescript
{
  success: true
  plan: {
    id: string
    planType: string
    planName: string
    festivalKey: string | null
    planDate: string | null
    planData: FestivalPlan | DayFlow | MealWeek   // full AI output
    shoppingChecked: Record<string, boolean>       // {itemId: checked}
    promptVersion: string
    createdAt: string
    updatedAt: string
  }
}
```

---

## 7. POST /ai/meal-suggestions

Get personalised meal suggestions based on filters + user history.

**Free tier:** 5 calls/day (grace period: unlimited for first 3 days).
**Caching:** responses cached by `hash(userId + filters + date)`, TTL 2 hours.

### Request body
```typescript
{
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  mood?: 'lazy_evening' | 'comfort_food' | 'healthy' | 'special' | 'quick_easy'
  timeFilter?: '15min' | '30min' | 'more'          // default: user's cookingTimeMax
  spiceOverride?: 'mild' | 'medium' | 'hot' | 'extra_hot'  // session-level override
  count?: number                                    // default 4, max 8
  regenerate?: boolean                              // bypass cache
}
```

### Response 200
```typescript
{
  success: true
  fromCache: boolean
  promptVersion: string                             // "meal_suggestions_v1.0"
  suggestions: Array<{
    id: string                                      // stable slug for history logging
    name: string
    description: string                             // 1 sentence
    timeMinutes: number
    servings: number
    diet: 'veg' | 'nonveg' | 'vegan' | 'egg'
    difficulty: 'easy' | 'medium'
    kidsRating: 'loved' | 'liked' | 'neutral'
    mainIngredients: string[]
    allergyNote: string                             // empty string if none
    moodTags: string[]
    spiceNote: string                               // "Medium spicy — reduce chilli for kids"
    spiceAdjustable: boolean
    whyRecommended: string                          // personalised reason
  }>
  contextNote: string                               // "Showing quick veg breakfast ideas, lazy evening mood"
}
```

### Response 402 (free tier limit)
```typescript
{
  success: false
  error: 'free_tier_limit'
  message: 'Daily AI limit reached'
  requestId: string
  paywall: PaywallContext
  // IMPORTANT: also include fallback suggestions so app never shows empty state
  fallbackSuggestions: Array<{ name: string, description: string, timeMinutes: number }>
}
```

---

## 8. POST /ai/day-flow

Generate the gentle day plan for Today screen.

**Free tier:** 1 call/day (updates morning only, cached until midnight).
**Premium:** unlimited regeneration.

### Request body
```typescript
{
  date?: string             // "2025-10-20", default today
  regenerate?: boolean      // bypass cache
}
```

### Response 200
```typescript
{
  success: true
  fromCache: boolean
  promptVersion: string
  dayFlow: {
    greeting: string
    aiNudge: string
    morning: {
      emoji: string
      title: string
      hint: string
      mealSuggestionId: string | null     // links to a meal suggestion
    }
    afternoon: {
      emoji: string
      title: string
      hint: string
      activitySuggestionId: string | null
    }
    evening: {
      emoji: string
      title: string
      hint: string
      mealSuggestionId: string | null
    }
    festivalMoment: string | null
    tomorrowPeek: string | null
  }
  generatedAt: string
}
```

---

## 9. POST /ai/festival-plan

Generate a full personalised festival plan.

**Tier required:** Premium (or active trial).
**Caching:** TTL 4 hours. Bypass with `regenerate: true`.
**Saved automatically** to `saved_plans` after generation.

### Request body
```typescript
{
  festivalKey: 'diwali' | 'holi' | 'navratri' | 'raksha_bandhan' | 'ganesh_chaturthi' | 'eid' | 'christmas'
  regenerate?: boolean
}
```

### Response 200
```typescript
{
  success: true
  fromCache: boolean
  savedPlanId: string           // auto-saved to user's plans
  promptVersion: string
  plan: {
    greeting: string
    culturalNote: string
    food: Array<{
      name: string
      description: string
      timeMinutes: number
      kidsCanHelp: boolean
      kidsHelpNote: string
      allergyNote: string
      makeAhead: boolean
      difficulty: 'easy' | 'medium' | 'hard'
    }>
    kidsActivities: Array<{
      name: string
      description: string
      ageMin: number
      ageMax: number
      timeMinutes: number
      supervisionLevel: 'independent' | 'light' | 'close' | 'adult_only'
      safetyNote: string
      materialsNeeded: string
      culturalConnection: string
    }>
    decor: Array<{
      name: string
      description: string
      kidFriendly: boolean
      budget: string
      whereToFind: string
      apartmentFriendly: boolean
    }>
    weekPlan: string
    shoppingList: Array<{
      id: string                // stable id for checkbox state
      item: string
      quantity: string
      category: 'pantry' | 'produce' | 'decor' | 'craft'
      whereToFind: string
      affiliateLink?: string    // populated if affiliate partner exists
    }>
  }
}
```

### Response 402 (not premium)
```typescript
{
  success: false
  error: 'subscription_required'
  message: 'Full festival plans require Premium'
  requestId: string
  paywall: {
    trigger: 'feature_gate'
    featureName: 'Full festival plan'
    paywallCopy: 'Diwali is in 18 days — unlock your full planning toolkit.'
  }
  // Always include a teaser so app can show preview
  teaser: {
    greeting: string
    culturalNote: string
    food: Array<{ name: string }>           // names only, no detail
    kidsActivities: Array<{ name: string }>
    decor: Array<{ name: string }>
  }
}
```

---

## 10. POST /ai/kids-activities

Get age-safe activity suggestions.

**Free tier:** 3 calls/day.
**Premium:** unlimited.

### Request body
```typescript
{
  setting?: 'indoor' | 'outdoor' | 'either'        // default 'either'
  timeAvailable?: number                            // minutes, default 30
  festivalContext?: string                          // "diwali" — for themed activities
  ageOverride?: { min: number, max: number }        // override user's kids ages
  count?: number                                    // default 6, max 12
  regenerate?: boolean
}
```

### Response 200
```typescript
{
  success: true
  fromCache: boolean
  promptVersion: string
  activities: Array<{
    id: string
    name: string
    description: string
    ageMin: number
    ageMax: number
    timeMinutes: number
    setting: 'indoor' | 'outdoor' | 'either'
    supervisionLevel: 'independent' | 'light' | 'close' | 'adult_only'
    safetyNote: string                              // NEVER empty
    materialsNeeded: string
    learningValue: string
    culturalConnection: string | null
    messLevel: 'none' | 'low' | 'medium' | 'high'
    siblingFriendly: boolean
    costAud: string | null                          // e.g. "$3-5"
  }>
  safetyReminder: string                            // overall session safety note
}
```

---

## 11. POST /ai/voice

Single turn of the voice cooking assistant.

**Tier required:** Premium (or active trial).
**Not cached** — each turn is unique.
**Max tokens:** 200 (responses must be speakable).

### Request body
```typescript
{
  speech: string            // transcribed user speech, max 500 chars (sanitised server-side)
  recipeId: string          // active recipe slug
  currentStep: number       // 0-indexed step number
  kidsPresent?: boolean     // adjusts language tone, default false
}
```

### Response 200
```typescript
{
  success: true
  spoken: string            // text to synthesise — max 3 sentences, sensory cues, warm tone
  stepComplete: boolean     // true if user said they finished this step
  nextStepPreview: string   // 1 sentence
  timerSeconds: number | null
  safetyFlag: string | null // non-null only if step involves heat/sharp — e.g. "Hot oil — keep kids back"
}
```

### Response 400 (injection attempt detected)
```json
{
  "success": false,
  "error": "validation_error",
  "message": "Invalid input",
  "requestId": "req_abc123"
}
```

---

## 12. GET /subscription

Get current subscription state. Lightweight — no AI call.

### Response 200
```typescript
{
  success: true
  subscription: {
    tier: Tier
    status: 'active' | 'cancelled' | 'expired' | 'paused'
    billingInterval: 'monthly' | 'annual' | null
    trialEndsAt: string | null
    currentPeriodEnd: string | null
    gracePeriodActive: boolean
    gracePeriodEndsAt: string | null
    dailyCallsUsed: number
    dailyCallsLimit: number | null    // null = unlimited
    dailyCallsResetsAt: string
    paywallShownCount: number
    winBackEligible: boolean
    winBackDiscountPct: number | null
  }
}
```

---

## 13. POST /webhooks/revenuecat

Called by RevenueCat on subscription events.
Auth: `Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>` (env var, not user JWT).

### Request body (from RevenueCat — do not change shape)
```typescript
{
  event: {
    type: 'INITIAL_PURCHASE' | 'RENEWAL' | 'CANCELLATION' | 'EXPIRATION' | 'BILLING_ISSUE' | 'PRODUCT_CHANGE' | 'TRANSFER'
    app_user_id: string             // maps to users.id
    product_id: string              // e.g. "com.parentassist.premium.monthly"
    period_type: 'TRIAL' | 'NORMAL' | 'INTRO'
    purchased_at_ms: number
    expiration_at_ms: number | null
    environment: 'SANDBOX' | 'PRODUCTION'
    store: 'APP_STORE' | 'PLAY_STORE' | 'STRIPE'
    transaction_id: string
  }
}
```

### Response 200
```json
{ "received": true }
```

### Processing map
```
INITIAL_PURCHASE + TRIAL  → tier='trial', trial_started_at, trial_ends_at
INITIAL_PURCHASE + NORMAL → tier='premium'|'family', current_period_*
RENEWAL                   → current_period_* updated, status='active'
CANCELLATION              → cancelled_at set, tier stays until period_end
EXPIRATION                → tier='free', status='expired'
BILLING_ISSUE             → status='paused', trigger in-app notification
PRODUCT_CHANGE            → update tier + billing_interval
```

---

## HTTP STATUS CODE SUMMARY

| Code | Meaning | When |
|------|---------|------|
| 200 | OK | Success |
| 400 | Bad Request | Validation error in request body |
| 401 | Unauthorized | Missing or invalid JWT |
| 402 | Payment Required | Free tier exhausted or premium feature |
| 403 | Forbidden | Valid JWT but accessing another user's resource |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit hit (global: 100 req/s, per-user: 30 req/min) |
| 500 | Internal Server Error | Unexpected error — always returns requestId |
| 503 | Service Unavailable | Claude API down — fallback content served where possible |

---

## RATE LIMITS

| Scope | Limit | Window |
|-------|-------|--------|
| Global | 100 req/s | Per second |
| Per user (all endpoints) | 30 req | Per minute |
| Per user (AI endpoints) | 10 req | Per minute |
| Webhook (RevenueCat) | 500 req | Per minute |

Rate limit headers returned on every response:
```
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 28
X-RateLimit-Reset: 1727851260
```

---

## VERSIONING

API is versioned at the URL level (`/v1/`).
Breaking changes introduce `/v2/` — old version maintained for 6 months.
Non-breaking additions (new optional fields) do not bump version.
Deprecation notices: `Deprecation` and `Sunset` headers on deprecated endpoints.

---

## REQUEST IDs

Every response includes `requestId` (format: `req_<nanoid>`).
Log this in Sentry and LangSmith.
Users can quote it in support requests.
Format in logs: `[req_abc123] POST /ai/festival-plan 200 1234ms`
