# ParentAssist — Data Models
# Database: PostgreSQL via Supabase
# Version 1.0

---

## OVERVIEW

```
users
  └── user_preferences (1:1)
  └── user_kids[] (1:many)
  └── user_festivals[] (1:many)
  └── user_history[] (1:many)
  └── saved_plans[] (1:many)
  └── subscriptions (1:1)

recipes (global, not per-user)
activities (global, not per-user)
festivals (global, not per-user)

user_history → references recipes + activities
saved_plans → stores AI-generated plan JSON
```

---

## TABLE 1 — users

```sql
CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             TEXT UNIQUE NOT NULL,
  name              TEXT NOT NULL,
  avatar_url        TEXT,
  location_city     TEXT DEFAULT 'Melbourne',
  location_country  TEXT DEFAULT 'Australia',
  location_postcode TEXT,
  onboarding_done   BOOLEAN DEFAULT FALSE,
  onboarding_step   INTEGER DEFAULT 0,  -- 0-4, tracks where they left off
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  last_active_at    TIMESTAMPTZ DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ  -- soft delete, never hard delete
);

-- RLS: users can only read/write their own row
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_row" ON users
  USING (auth.uid() = id);
```

---

## TABLE 2 — user_preferences

```sql
CREATE TABLE user_preferences (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,

  -- Diet (set during onboarding, editable in Me screen)
  diet                TEXT NOT NULL DEFAULT 'vegetarian'
                      CHECK (diet IN ('vegetarian','non-vegetarian','eggetarian','vegan','jain')),

  -- Cooking
  cuisine_preferences TEXT[] DEFAULT ARRAY['indian'],
  -- Multi-select cuisines from onboarding
  -- Valid: indian, chinese, italian, greek, middle_eastern,
  --        mexican, vietnamese, australian
  cooking_time_max    INTEGER DEFAULT 30,  -- minutes
  cooking_skill       TEXT DEFAULT 'home_cook'
                      CHECK (cooking_skill IN ('beginner','home_cook','confident','advanced')),

  -- Spice level (global default set in onboarding, overridable per-recipe)
  spice_level         TEXT NOT NULL DEFAULT 'medium'
                      CHECK (spice_level IN ('mild','medium','hot','extra_hot')),
  spice_level_kids    TEXT NOT NULL DEFAULT 'mild'
                      CHECK (spice_level_kids IN ('mild','medium','hot')),
  -- adult meals use spice_level; recipes flagged kidsCanHelp use spice_level_kids
  -- per-recipe overrides stored in user_history.metadata JSONB

  -- Preferences learned over time (AI updates these)
  preferred_cuisines  TEXT[] DEFAULT ARRAY['North Indian','South Indian'],
  disliked_ingredients TEXT[] DEFAULT ARRAY[]::TEXT[],
  allergies           TEXT[] DEFAULT ARRAY[]::TEXT[],  -- e.g. ['nuts','dairy']

  -- App behaviour
  voice_enabled       BOOLEAN DEFAULT TRUE,
  notifications_on    BOOLEAN DEFAULT TRUE,
  notification_time   TIME DEFAULT '07:30',  -- morning nudge time

  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prefs_own_row" ON user_preferences
  USING (auth.uid() = user_id);
```

---

## TABLE 3 — user_kids

```sql
CREATE TABLE user_kids (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name        TEXT NOT NULL,
  birth_year  INTEGER NOT NULL,  -- used to calculate age dynamically
  birth_month INTEGER,           -- optional, for birthday reminders
  gender      TEXT CHECK (gender IN ('girl','boy','prefer_not_to_say','other')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Computed age (use in queries):
-- DATE_PART('year', AGE(NOW(), MAKE_DATE(birth_year, COALESCE(birth_month,1), 1)))

ALTER TABLE user_kids ENABLE ROW LEVEL SECURITY;
CREATE POLICY "kids_own_rows" ON user_kids
  USING (auth.uid() = user_id);
```

---

## TABLE 4 — user_festivals

```sql
CREATE TABLE user_festivals (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  festival_key TEXT NOT NULL,  -- e.g. 'diwali', 'holi', 'eid'
  enabled      BOOLEAN DEFAULT TRUE,
  reminder_days_before INTEGER DEFAULT 18,  -- how early to start showing reminders
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_festivals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "festivals_own_rows" ON user_festivals
  USING (auth.uid() = user_id);
```

---

## TABLE 5 — user_history

The heart of personalisation. Every interaction logged here.

```sql
CREATE TABLE user_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,

  -- What was interacted with
  content_type    TEXT NOT NULL
                  CHECK (content_type IN ('recipe','activity','festival_plan','day_flow','meal_suggestion')),
  content_id      TEXT NOT NULL,  -- recipe slug or activity id or 'ai_generated'
  content_name    TEXT NOT NULL,  -- denormalised for quick display

  -- How they interacted
  action          TEXT NOT NULL
                  CHECK (action IN ('viewed','liked','disliked','saved','cooked','refreshed_away','added_to_plan','shared')),

  -- Context at time of interaction
  filters_used    JSONB,   -- {mealType, mood, timeFilter, diet}
  metadata        JSONB,   -- per-recipe overrides e.g. {spiceOverride: 'mild'|'medium'|'hot'|'extra_hot'}
  session_id      TEXT,    -- group interactions by session
  refresh_count   INTEGER DEFAULT 0,  -- how many refreshes before this was clicked

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast personalisation queries
CREATE INDEX idx_history_user_action ON user_history(user_id, action, content_type);
CREATE INDEX idx_history_user_recent ON user_history(user_id, created_at DESC);

ALTER TABLE user_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "history_own_rows" ON user_history
  USING (auth.uid() = user_id);
```

---

## TABLE 6 — saved_plans

Stores AI-generated plans so they don't need to be regenerated.

```sql
CREATE TABLE saved_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,

  plan_type       TEXT NOT NULL
                  CHECK (plan_type IN ('festival','day_flow','meal_week')),
  plan_name       TEXT NOT NULL,     -- e.g. "Diwali 2025 Plan"
  festival_key    TEXT,              -- 'diwali' | 'holi' etc, null for day_flow
  plan_date       DATE,              -- the day this plan is for

  -- The full AI output, stored as JSON
  plan_data       JSONB NOT NULL,

  -- Prompt context used to generate (for regeneration + debugging)
  prompt_version  TEXT NOT NULL,     -- e.g. "festival_planner_v1.0"
  user_context_snapshot JSONB,       -- snapshot of user profile at generation time

  -- State
  is_active       BOOLEAN DEFAULT TRUE,
  shopping_checked JSONB DEFAULT '{}',  -- {itemId: boolean} for shopping list checkboxes

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_plans_user_type ON saved_plans(user_id, plan_type, is_active);

ALTER TABLE saved_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plans_own_rows" ON saved_plans
  USING (auth.uid() = user_id);
```

---

## TABLE 7 — subscriptions

```sql
CREATE TABLE subscriptions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,

  -- Tier: free | trial | premium | family
  tier                    TEXT NOT NULL DEFAULT 'free'
                          CHECK (tier IN ('free','trial','premium','family')),
  billing_interval        TEXT CHECK (billing_interval IN ('monthly','annual')),
  status                  TEXT NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active','cancelled','expired','paused','win_back')),

  -- Trial logic
  trial_started_at        TIMESTAMPTZ,
  trial_ends_at           TIMESTAMPTZ,
  trial_converted         BOOLEAN DEFAULT FALSE,

  -- Billing period
  current_period_start    TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  cancelled_at            TIMESTAMPTZ,
  cancellation_reason     TEXT,

  -- Store-specific IDs (managed via RevenueCat)
  revenuecat_user_id      TEXT UNIQUE,
  apple_subscription_id   TEXT UNIQUE,
  google_subscription_id  TEXT UNIQUE,
  stripe_subscription_id  TEXT UNIQUE,

  -- Win-back offer tracking
  win_back_offered_at     TIMESTAMPTZ,
  win_back_accepted       BOOLEAN DEFAULT FALSE,
  win_back_discount_pct   INTEGER,  -- e.g. 50

  -- Free tier usage counting (resets monthly)
  daily_ai_calls_used     INTEGER DEFAULT 0,
  daily_ai_calls_reset_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 day',
  -- Free tier: 5 queries/day
  -- Days 1-3 after signup: unlimited (grace_period_ends_at)
  grace_period_ends_at    TIMESTAMPTZ DEFAULT NOW() + INTERVAL '3 days',

  -- Paywall trigger tracking
  sessions_since_signup   INTEGER DEFAULT 0,
  paywall_shown_count     INTEGER DEFAULT 0,
  paywall_last_shown_at   TIMESTAMPTZ,

  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subs_own_row" ON subscriptions
  USING (auth.uid() = user_id);
```

---

## TABLE 7b — iap_products (one-time purchases)

```sql
CREATE TABLE iap_products (
  id              TEXT PRIMARY KEY,  -- 'diwali_activity_pack_v1'
  name            TEXT NOT NULL,     -- "Diwali Activity Pack"
  description     TEXT,
  price_aud       DECIMAL NOT NULL,
  product_type    TEXT NOT NULL CHECK (product_type IN ('activity_pack','recipe_bundle','other')),
  festival_key    TEXT,              -- 'diwali' | 'holi' | null
  asset_url       TEXT,              -- S3 URL for PDF/zip delivery
  apple_product_id TEXT,             -- com.parentassist.diwali_pack
  google_product_id TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- User purchases join table
CREATE TABLE user_iap_purchases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  product_id      TEXT REFERENCES iap_products(id),
  transaction_id  TEXT UNIQUE,
  amount_paid_aud DECIMAL,
  store           TEXT CHECK (store IN ('apple','google','stripe')),
  purchased_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_iap_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "iap_own_rows" ON user_iap_purchases
  USING (auth.uid() = user_id);
```

---

## TABLE 7c — affiliate_links

```sql
CREATE TABLE affiliate_links (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_name TEXT NOT NULL,      -- "Besan (chickpea flour)"
  ingredient_key  TEXT,               -- normalized: 'besan'
  partner_name    TEXT NOT NULL,      -- "Woolworths", "Patel Brothers Online"
  partner_type    TEXT CHECK (partner_type IN ('supermarket','indian_grocery','specialty','online')),
  affiliate_url   TEXT NOT NULL,
  commission_rate DECIMAL,            -- e.g. 0.04 = 4%
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Click tracking
CREATE TABLE affiliate_clicks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  link_id         UUID REFERENCES affiliate_links(id),
  recipe_id       TEXT,               -- which recipe triggered the click
  clicked_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## TABLE 7d — sponsored_content

```sql
CREATE TABLE sponsored_content (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_name    TEXT NOT NULL,      -- "MDH Spices"
  content_type    TEXT CHECK (content_type IN ('recipe','activity','festival_tip')),
  content_data    JSONB NOT NULL,     -- same schema as recipe/activity
  festival_tags   TEXT[],
  diet_tags       TEXT[],
  display_label   TEXT DEFAULT 'Sponsored',  -- always shown to user
  -- Rules
  max_per_session INTEGER DEFAULT 1,  -- max 1 sponsored per session
  min_organic_before INTEGER DEFAULT 10, -- must show 10 organic first
  show_in_kids_section BOOLEAN DEFAULT FALSE,  -- NEVER in kids section
  is_active       BOOLEAN DEFAULT TRUE,
  starts_at       TIMESTAMPTZ,
  ends_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## TABLE 8 — recipes (global content)

```sql
CREATE TABLE recipes (
  id              TEXT PRIMARY KEY,   -- slug: 'besan_ladoo_v1'
  name            TEXT NOT NULL,
  description     TEXT,
  time_minutes    INTEGER,
  servings        INTEGER,
  difficulty      TEXT CHECK (difficulty IN ('easy','medium','hard')),

  diet_tags       TEXT[],     -- ['vegetarian','gluten-free']
  allergens       TEXT[],     -- ['dairy','nuts']
  festival_tags   TEXT[],     -- ['diwali','holi']
  mood_tags       TEXT[],     -- ['comfort','festive','healthy']
  meal_type       TEXT[],     -- ['breakfast','lunch','dinner','snack']

  kids_can_help   BOOLEAN DEFAULT FALSE,
  kids_help_task  TEXT,
  make_ahead      BOOLEAN DEFAULT FALSE,
  make_ahead_days INTEGER,

  ingredients     JSONB,      -- [{name, quantity, unit, notes}]
  steps           JSONB,      -- [{stepNum, instruction, timeMinutes, tip}]

  australian_notes TEXT,
  region_origin   TEXT,

  -- Image fields (provider-agnostic)
  image_url       TEXT,              -- populated URL (Supabase Storage or external)
  unsplash_id     TEXT,              -- Unsplash photo ID for Phase 1 (e.g. 'abc123xyz')
  unsplash_credit TEXT,              -- "Photo by Name on Unsplash" — required by license
  image_blurhash  TEXT,              -- blurhash string for placeholder while loading
  image_generated BOOLEAN DEFAULT FALSE, -- true when AI-generated (Phase 3)

  -- RAG
  embedding_id    TEXT,       -- Pinecone vector ID
  rag_version     INTEGER DEFAULT 1,

  safety_verified BOOLEAN DEFAULT FALSE,
  is_published    BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- No RLS — global content, readable by all authenticated users
```

---

## TABLE 9 — activities (global content)

```sql
CREATE TABLE activities (
  id                TEXT PRIMARY KEY,   -- slug: 'chalk_rangoli_v1'
  name              TEXT NOT NULL,
  description       TEXT,
  age_min           INTEGER NOT NULL,
  age_max           INTEGER NOT NULL,
  time_minutes      INTEGER,
  setting           TEXT CHECK (setting IN ('indoor','outdoor','either')),
  supervision_level TEXT CHECK (supervision_level IN ('independent','light','close','adult_only')),

  safety_notes      TEXT[],
  safety_verified   BOOLEAN DEFAULT FALSE,
  safety_review_date DATE,

  materials_needed  TEXT,
  materials_australia TEXT,   -- where to buy in AU
  cost_aud_min      DECIMAL,
  cost_aud_max      DECIMAL,
  mess_level        TEXT CHECK (mess_level IN ('none','low','medium','high')),
  sibling_friendly  BOOLEAN DEFAULT FALSE,

  festival_tags     TEXT[],
  age_tags          TEXT[],   -- ['toddler','early-primary','upper-primary']
  learning_value    TEXT,
  cultural_note     TEXT,

  embedding_id      TEXT,
  is_published      BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);
```

---

## TABLE 10 — festivals (global content)

```sql
CREATE TABLE festivals (
  key               TEXT PRIMARY KEY,   -- 'diwali', 'holi'
  name              TEXT NOT NULL,
  alternate_names   TEXT[],
  description       TEXT,
  meaning           TEXT,
  spiritual_context TEXT,
  duration_days     INTEGER,

  -- Australian calendar
  typical_month     INTEGER,   -- month number (approximate)
  melbourne_events  TEXT[],
  melbourne_stores  TEXT[],

  -- Content
  key_traditions    TEXT[],
  typical_foods     TEXT[],
  typical_activities TEXT[],
  apartment_adaptations TEXT[],
  child_safety_notes TEXT[],

  embedding_id      TEXT,
  is_published      BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
```

---

## VIEWS (for common queries)

```sql
-- User profile with computed kids ages
CREATE VIEW user_profile_full AS
SELECT
  u.*,
  up.diet,
  up.cooking_time_max,
  up.allergies,
  up.preferred_cuisines,
  up.voice_enabled,
  up.notifications_on,
  json_agg(json_build_object(
    'id', uk.id,
    'name', uk.name,
    'age', DATE_PART('year', AGE(NOW(), MAKE_DATE(uk.birth_year, COALESCE(uk.birth_month,1), 1)))
  )) as kids,
  s.tier as subscription_tier,
  s.status as subscription_status,
  s.ai_calls_this_month
FROM users u
LEFT JOIN user_preferences up ON up.user_id = u.id
LEFT JOIN user_kids uk ON uk.user_id = u.id
LEFT JOIN subscriptions s ON s.user_id = u.id
GROUP BY u.id, up.diet, up.cooking_time_max, up.allergies,
         up.preferred_cuisines, up.voice_enabled, up.notifications_on,
         s.tier, s.status, s.ai_calls_this_month;

-- User's liked recipes (for personalisation)
CREATE VIEW user_liked_recipes AS
SELECT
  uh.user_id,
  uh.content_id as recipe_id,
  uh.content_name as recipe_name,
  COUNT(*) as interaction_count,
  MAX(uh.created_at) as last_seen
FROM user_history uh
WHERE uh.content_type = 'recipe'
  AND uh.action IN ('liked','cooked','saved')
GROUP BY uh.user_id, uh.content_id, uh.content_name;

-- Recent meals (to avoid repetition in AI prompts)
CREATE VIEW user_recent_meals AS
SELECT
  user_id,
  content_name,
  created_at
FROM user_history
WHERE content_type = 'recipe'
  AND action NOT IN ('disliked','refreshed_away')
  AND created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
```

---

## SEED DATA (required before launch)

```sql
-- Insert default subscription for every new user (via trigger)
CREATE OR REPLACE FUNCTION create_default_subscription()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO subscriptions (
    user_id, tier, status,
    grace_period_ends_at,         -- days 1-3 unlimited
    daily_ai_calls_reset_at
  )
  VALUES (
    NEW.id, 'free', 'active',
    NOW() + INTERVAL '3 days',
    NOW() + INTERVAL '1 day'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_created
  AFTER INSERT ON users
  FOR EACH ROW EXECUTE FUNCTION create_default_subscription();

-- Insert default preferences for every new user
CREATE OR REPLACE FUNCTION create_default_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_preferences (user_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_created_prefs
  AFTER INSERT ON users
  FOR EACH ROW EXECUTE FUNCTION create_default_preferences();
```

---

## MIGRATION NOTES

1. Run migrations in order: users → preferences → kids → festivals → history → plans → subscriptions
2. Never drop columns — add nullable columns and migrate data
3. All schema changes via Supabase migrations (tracked in `/api/supabase/migrations/`)
4. Before any migration on production: snapshot + test on staging first
