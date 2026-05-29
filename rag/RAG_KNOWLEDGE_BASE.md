# ParentAssist — RAG Knowledge Base
# What to embed in Pinecone and how to structure it
# Version 1.0

---

## WHY RAG (and why it matters for this app)

Without RAG, every LLM call relies solely on the model's training data.
That means:
- Generic festival suggestions, not culturally specific
- No knowledge of Melbourne Indian stores
- No awareness of Australian safety standards for children's crafts
- Seasonal ingredient suggestions that don't match Australian seasons
- Kids activity ideas without proper age-safety grounding

RAG grounds every response in curated, verified, culturally accurate content.
It is the difference between "try making ladoos" and
"Besan ladoos can be made this weekend — Meera (8) can roll them,
and all ingredients are at Patel Brothers on Sydney Road, Brunswick."

---

## COLLECTION STRUCTURE

Pinecone namespace: `parentassist-prod`
Embedding model: `text-embedding-3-small` (OpenAI) or `embed-english-v3.0` (Cohere)
Chunk size: 400–600 tokens with 50-token overlap
Metadata on every chunk: `category`, `subcategory`, `dietTags[]`, `ageTags[]`, `festivalTags[]`, `regionTags[]`, `safetyVerified: boolean`

---

## COLLECTION 1 — RECIPES

### What to include
- 200+ vegetarian Indian recipes with full details
- 50+ non-vegetarian recipes
- Each recipe chunked as one document

### Fields per recipe document
```json
{
  "id": "recipe_besan_ladoo_v1",
  "name": "Besan Ladoo",
  "category": "recipe",
  "subcategory": "festival_sweet",
  "description": "...",
  "ingredients": [...],
  "steps": [...],
  "timeMinutes": 40,
  "difficulty": "medium",
  "servings": 20,
  "diet": ["vegetarian", "gluten-free"],
  "allergens": ["dairy"],
  "festivals": ["Diwali", "Holi", "Navratri", "Raksha Bandhan"],
  "kidsCanHelp": true,
  "kidsHelpTask": "Rolling the mixture into balls",
  "makeAhead": true,
  "makeAheadDays": 10,
  "moodTags": ["comfort", "festive", "gifting"],
  "regionOrigin": "North India",
  "australianNotes": "Besan available at all Indian grocers. Fine chickpea flour from woolworths works too.",
  "safetyVerified": true
}
```

### Priority recipes to author first (v1 launch)
- All major Diwali sweets: Besan Ladoo, Kaju Katli, Kheer, Gulab Jamun, Halwa
- All major Holi dishes: Gujiya, Thandai, Puran Poli
- 30 everyday vegetarian meals under 30 min
- 20 breakfast options (idli, dosa, poha, upma, paratha variants)
- 15 kid-friendly snacks

---

## COLLECTION 2 — KIDS ACTIVITIES

### What to include
- 100+ age-verified, safety-checked activities
- Each activity reviewed against Australian child safety standards
- Cultural activities cross-referenced with festival calendar

### Fields per activity document
```json
{
  "id": "activity_chalk_rangoli_v1",
  "name": "Chalk Rangoli",
  "category": "kids_activity",
  "subcategory": "festival_craft",
  "description": "...",
  "ageMin": 4,
  "ageMax": 12,
  "timeMinutes": 30,
  "setting": "outdoor",
  "supervisionLevel": "light",
  "safetyNotes": [
    "Washable chalk only",
    "Outdoor surface — no slip risk",
    "No inhalation risk with chalk dust outdoors"
  ],
  "safetyVerified": true,
  "safetyReviewDate": "2025-05",
  "materialsAustralia": "Chalk sets from Kmart ($3-5), Big W, or Officeworks",
  "festivals": ["Diwali", "general"],
  "culturalNote": "Rangoli is drawn at the entrance of homes to welcome Lakshmi during Diwali",
  "learningValue": "Fine motor skills, geometry, cultural connection",
  "messLevel": "low",
  "siblingFriendly": true,
  "costAUD": "3-5"
}
```

### Safety review process
Every activity document MUST be reviewed by:
1. AI safety check (automated — flag any fire, sharp, choking hazard mentions)
2. Human review before entering production Pinecone index
3. Annual re-review date set at time of entry

### Priority activities to author first
- 20 Diwali crafts (all ages, all supervision levels)
- 20 Holi activities
- 30 general indoor activities for rainy days
- 20 outdoor activities suitable for Melbourne weather
- 15 cooking activities kids can help with

---

## COLLECTION 3 — FESTIVAL GUIDES

### What to include
- Deep cultural guides for each festival
- Spiritual meaning, traditions, regional variations
- Diaspora context (celebrating in Australia)
- Australian-specific adaptations

### Fields per festival document
```json
{
  "id": "festival_diwali_guide_v1",
  "name": "Diwali",
  "category": "festival_guide",
  "alternateNames": ["Deepavali"],
  "meaning": "Festival of lights — celebrates the victory of light over darkness, knowledge over ignorance",
  "spiritualContext": "Associated with Lakshmi puja, Rama's return to Ayodhya...",
  "duration": "5 days",
  "keyDays": ["Dhanteras", "Choti Diwali", "Diwali", "Govardhan Puja", "Bhai Dooj"],
  "traditions": [...],
  "foods": [...],
  "australianContext": "Melbourne has a large Indian community. Major Diwali events at Federation Square. Indian grocers stock full range of ingredients from October.",
  "melbourneEvents": ["Federation Square Diwali", "Docklands Diwali"],
  "melbourneStores": ["Patel Brothers Brunswick", "Bharat Grocery Preston", ...],
  "apartmentAdaptations": ["LED diyas instead of oil lamps", "Balcony rangoli with chalk", ...],
  "childSafetyNotes": ["Use LED tea lights, never real diyas near children under 10"],
  "regionalVariations": {...}
}
```

### Festivals to cover at launch
- Diwali / Deepavali (October)
- Holi (March)
- Navratri / Garba (October)
- Raksha Bandhan (August)
- Ganesh Chaturthi (August/September)
- Eid al-Fitr (variable)
- Christmas (December — for multicultural households)
- Easter (April — Australian context)

---

## COLLECTION 4 — AUSTRALIAN LOCALISATION

### What to include
- Indian grocery stores by Melbourne suburb
- Ingredient substitutions using mainstream Australian supermarkets
- Australian child safety standards reference
- Australian seasonal produce calendar

### Store database (Melbourne)
```json
{
  "id": "store_patel_brothers_brunswick",
  "name": "Patel Brothers",
  "suburb": "Brunswick",
  "postcode": "3056",
  "address": "Sydney Road, Brunswick",
  "openingHours": "Mon-Sun 9am-7pm",
  "specialties": ["Fresh curry leaves", "Festival items", "Bulk spices"],
  "onlineOrdering": false
}
```

### Ingredient substitution guide
```
"If you can't find X in Australia, use Y from Woolworths/Coles/Aldi"
Examples:
- Kasuri methi → dried fenugreek leaves (Indian grocers) or skip
- Hing (asafoetida) → available at Indian grocers, no substitute
- Chana dal → yellow split peas from any supermarket
- Curry leaves → essential, available at Indian grocers and some Harris Farms
```

### Australian seasons (opposite to India)
- Summer: December–February
- Autumn: March–May
- Winter: June–August
- Spring: September–November

This affects ingredient availability — mango season is Dec-Feb, not May-July.

---

## COLLECTION 5 — SAFETY GUIDELINES

### What to include
- Age-appropriate activity guidelines (sourced from Australian child safety standards)
- Allergen information and cross-contamination guidance
- Kitchen safety for children
- Australian poison control reference

### Safety tiers document
```json
{
  "id": "safety_kitchen_ages",
  "category": "safety",
  "subcategory": "kitchen",
  "ageGuidelines": {
    "2-3": ["Washing vegetables", "Stirring cold ingredients", "Tearing leafy greens"],
    "4-5": ["Pouring pre-measured ingredients", "Using cookie cutters", "Rolling dough"],
    "6-7": ["Peeling soft vegetables with peeler", "Grating cheese with supervision", "Using blunt-tip scissors"],
    "8-10": ["Using sharp knives with close supervision", "Operating microwave", "Simple stovetop with adult present"],
    "11+": ["Independent cooking with adult nearby"]
  },
  "neverFor": {
    "under10": ["Unsupervised stovetop", "Sharp knives alone", "Handling hot oil"],
    "under5": ["Any sharp implements", "Small beads or parts", "Hot surfaces without adult hands-on"]
  },
  "source": "Kidsafe Australia guidelines 2024",
  "safetyVerified": true
}
```

---

## INGESTION PIPELINE

```
Source documents (markdown/JSON)
  ↓
Chunking (400-600 tokens, 50 overlap)
  ↓
Safety review (automated flagging + human sign-off for kids content)
  ↓
Metadata tagging (diet, age, festival, region, safety)
  ↓
Embedding generation (text-embedding-3-small)
  ↓
Pinecone upsert (with metadata filters)
  ↓
Validation query (spot-check 10 random retrievals)
  ↓
Production index
```

## RETRIEVAL STRATEGY

### Per prompt, retrieve:
| Prompt | Collections | Top-K | Filter |
|--------|-------------|-------|--------|
| Festival planner | festival_guides + recipes + activities + localisation | 10 | festival=Diwali, diet=veg |
| Meal suggestions | recipes | 6 | diet=veg, timeMinutes<=30 |
| Kids activities | activities + safety | 8 | ageMin<=5, ageMax>=8 |
| Voice assistant | recipes (single) | 1 | id=active_recipe |
| Day flow | recipes + activities + festivals | 5 | mixed |

### Re-ranking
After vector retrieval, re-rank by:
1. Personalisation score (liked recipes boost × 1.5)
2. Recency penalty (shown in last 3 sessions × 0.5)
3. Safety verified = true required for kids content

---

## CONTENT AUTHORING PRIORITY

### Phase 1 (pre-launch, must have)
- [ ] 50 vegetarian recipes (30 everyday + 20 festival)
- [ ] 30 kids activities (15 Diwali + 15 general)
- [ ] Diwali festival guide (complete)
- [ ] Holi festival guide (complete)
- [ ] Melbourne store database (top 20 stores)
- [ ] Safety guidelines (kitchen + craft)

### Phase 2 (post-launch v1.1)
- [ ] 100 more recipes (non-veg + regional variety)
- [ ] 50 more kids activities
- [ ] 6 more festival guides
- [ ] Sydney + Brisbane store databases
- [ ] Ingredient substitution guide

### Phase 3 (scale)
- [ ] User-contributed recipes (with review pipeline)
- [ ] Personalised RAG (per-user embedding of liked content)
- [ ] Real-time ingredient availability (API integration)
