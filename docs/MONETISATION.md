# ParentAssist — Monetisation Strategy
# Version 1.0

---

## MODEL: Freemium + Subscription (Primary)

Primary revenue is a freemium subscription. Secondary revenue streams are
layered in post-launch. No banner ads. No intrusive popups. Ever.

Positioning: "Calm product, not a content app."
Headline: "Less thinking, more doing ✨"
Subtext: "Let us handle meals, kids & planning — every day."

---

## TIERS

### Free Tier
- Limited daily AI suggestions (5 queries/day)
- Basic filters (meal type, diet, time)
- Sample festival content (3 recipes, 3 activities per festival)
- Basic kids activity ideas (no age-personalisation)
- Ad-free always

### Premium — $4.99 AUD/month or $39 AUD/year (~35% saving)
- Unlimited smart AI suggestions + personalisation
- Weekly meal planner (auto-generated)
- Full festival guides + bundles (all content, all festivals)
- Expanded kids activity library (100+ activities, age-personalised)
- Smart grocery list generation
- Pantry photo upload (ingredient detection)
- "Pair recipe with kid activity" cross-linking
- Family sharing (1 account, up to 4 family members — premium only)
- Ad-free (always, even free tier)
- Priority AI response speed

### Family Plan — $12.99 AUD/month or $99 AUD/year
- Everything in Premium
- 4 separate family member profiles
- Shared festival plans
- Separate kids profiles per parent

### Trial
- 14-day full Premium access
- Auto-converts to monthly at trial end
- Annual plan offered at trial end with prominent discount badge
- No credit card required at trial start (Apple/Google IAP handles it)

---

## ONBOARDING & TRIAL FLOW

```
App Install
  │
  ▼
Sign in (Google / Apple — instant, no form filling)
  │
  ▼
Profile Setup (3 screens)
  ├── Kids ages
  ├── Diet preference (Veg / Non-veg / Eggetarian)
  └── City (Melbourne pre-selected)
  │
  ▼
"Start your 14-day free trial" screen
  ├── Show 3 benefit cards
  ├── "Start Free Trial" CTA (prominent orange)
  └── "Explore free first" (secondary, small text)
  │
  ├── If trial started → Full Premium for 14 days
  │
  └── If skipped → Free tier, generous for first 3–5 days
                   (unlimited queries days 1–3, limits kick in day 4)
```

**Day 1–3:** Unlimited usage. User feels the magic. No paywalls.
**Day 4+:** Free tier limits apply. Soft triggers start.
**Day 7–14:** Trial end reminder (in-app banner, not push unless opted in).

---

## PAYWALL TRIGGERS (smart, non-annoying)

### Trigger 1 — Usage milestone
```
Condition: user has completed 5–7 daily sessions
Timing: At session start, not mid-flow
Copy: "Loving ParentAssist? Unlock unlimited + festival bundles."
Style: Bottom sheet (not full-screen)
Dismiss: "Maybe later" always visible — never hidden
Frequency: Max once per 3 days, max 4 times total before backing off
```

### Trigger 2 — Premium feature attempt
```
Condition: Free user taps a Premium feature:
  - "Full Diwali Plan" button
  - "Generate weekly meal plan"
  - "Pair with kids activity" (cross-link from recipe)
  - Pantry photo upload
  - Smart grocery list

Behaviour: Feature preview → paywall sheet
Copy: "This is a Premium feature. Start your free trial to unlock it."
Show: Preview of what the feature produces (blurred/truncated)
```

### Trigger 3 — Festival season urgency
```
Condition: daysAway <= 21 for a major festival (Diwali, Holi)
           AND user is on free tier
           AND has NOT seen this trigger in last 7 days
Timing: On Festivals screen open
Copy: "Diwali is in 18 days — unlock your full planning toolkit."
Style: In-line card on Festivals screen (not a popup)
```

### Trigger 4 — Re-engagement / win-back
```
Condition: Previously premium, now churned > 30 days
Trigger: App open after 30+ day gap
Offer: 50% off first month back
Copy: "Welcome back, Priya 🌺 — we've kept your preferences. 50% off to restart."
Style: Full screen (only on re-engagement, not for new users)
```

### What NOT to trigger
- Never interrupt mid-recipe (voice cook mode)
- Never trigger during kids activity screen
- Never show more than once in a 24-hour period
- Never use countdown timers or fake urgency
- Never hide the "Maybe later" button

---

## PAYWALL SCREEN DESIGN

```
┌─────────────────────────────────────────┐
│                                         │
│  Less thinking, more doing ✨           │
│  Let us handle meals, kids & planning   │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ ✨ Unlimited AI suggestions       │  │
│  │    Personalised every day         │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ 🪔 Full festival toolkits         │  │
│  │    Food, crafts, decor, shopping  │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ 🎨 100+ kids activities           │  │
│  │    Age-matched, safety-checked    │  │
│  └───────────────────────────────────┘  │
│                                         │
│  ❝ ParentAssist changed my evenings.   │
│    I actually know what to cook. ❞     │
│    — Deepa, Melbourne mum of 2         │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │    Start Free Trial (14 days)     │  │  ← Orange, large
│  └───────────────────────────────────┘  │
│  $4.99/month after. Cancel anytime.     │
│                                         │
│  Maybe later                            │  ← Small, always visible
│                                         │
└─────────────────────────────────────────┘
```

Design rules:
- White background, light orange/blue accents (matches app design system)
- 3 benefit cards max — not a feature list
- 1 testimonial from Indian mum in Australia
- 1 price line (transparent, not hidden)
- "Cancel anytime" always present
- No countdown timers, no "limited offer" fake urgency

---

## SECONDARY REVENUE STREAMS

These are architectural decisions now, revenue later.
Build the infrastructure to support them. Activate post-launch.

### 1. In-App Purchases (one-time)
```
Product: Printable festival activity packs
Price: $4–9 AUD per pack
Examples:
  - "Diwali Activity Pack" (20 printable crafts, colouring sheets, rangoli templates)
  - "Holi Celebration Pack"
  - "Regional recipe bundle — South Indian"

Infrastructure needed:
  - iap_products table (see DATA_MODELS)
  - Digital asset delivery (PDF generation or S3 links)
  - Apple/Google one-time purchase flow (vs subscription)
  - RevenueCat handles both subscription + one-time purchases
```

### 2. Affiliate / Grocery Partnerships
```
Model: Commission on ingredient purchases
Partners:
  - Coles/Woolworths affiliate program (existing programs)
  - Indian grocery stores (direct partnership — Melbourne: Patel Brothers, etc.)
  - Specialty online stores (Buy Indian, Spice Tailor AU)

Implementation:
  - Affiliate links on ingredient items in grocery lists
  - "Buy ingredients" button on recipe → affiliate URL
  - Track via UTM + affiliate dashboard

Infrastructure needed:
  - affiliate_links table (item → partner → commission_rate → url)
  - Click tracking (PostHog event: 'affiliate_click')
  - Revenue attribution model
  - Disclosure text: "We may earn a small commission" (legally required in AU)
```

### 3. Family Plan Upsell
```
Already included in subscription tiers above.
Upsell trigger: After 14-day trial, show family plan if user has 2+ kids.
Price: $12.99 AUD/month or $99 AUD/year
```

### 4. Sponsored Content (Very carefully)
```
Rules (non-negotiable):
  - Clearly labelled "Sponsored" or "Partner recipe"
  - Only from brands that align with values (Indian spice brands, quality food brands)
  - Never in kids activity section
  - Never replace organic AI suggestions — additive only
  - Max 1 sponsored item per 10 organic results
  - User can toggle off in settings

Infrastructure needed:
  - sponsored_content table
  - Sponsor content flag on recipe/activity cards
  - User preference: show_sponsored (default: true)
  - Revenue tracking per impression + click
```

---

## CONVERSION TARGETS

| Metric | Target | Notes |
|--------|--------|-------|
| Trial start rate | 40–60% of signups | Value prop shown during onboarding |
| Trial → paid conversion | 20–35% | Industry average for parenting apps |
| Free → paid conversion | 8–15% | Target given niche audience |
| Annual vs monthly ratio | 30% annual | Incentivise with 35% discount |
| Churn rate (monthly) | <5%/month | Target for lifestyle apps |
| Win-back rate | 15–20% | 50% off offer |

---

## REVENUE PROJECTIONS (illustrative)

| Users | Paid % | Monthly Revenue | Annual Revenue |
|-------|--------|----------------|----------------|
| 1,000 | 10% | ~$500 | ~$6,000 |
| 5,000 | 10% | ~$2,500 | ~$30,000 |
| 20,000 | 12% | ~$12,000 | ~$144,000 |
| 50,000 | 13% | ~$32,000 | ~$385,000 |

Note: Does not include affiliate, IAP, or family plan revenue.
Assumes blended ARPU of ~$4/month (mix of monthly + annual plans).

---

## TECHNICAL IMPLEMENTATION SUMMARY

See DATA_MODELS.md for:
- `subscriptions` table (tier, status, usage counting)
- `iap_products` table (one-time purchases)
- `affiliate_links` table
- `sponsored_content` table

See ARCHITECTURE.md for:
- RevenueCat integration
- `subscriptionGate` middleware
- Paywall trigger logic
- Webhook sync from Apple/Google

See GAPS_DOCUMENTATION.md for:
- Paywall screen component spec
- Error states for failed purchases
- Free tier limit handling
