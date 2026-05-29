# ParentAssist — Image Generation Prompts
# For Midjourney, DALL-E 3, or Adobe Firefly
# Version 1.0
#
# PALETTE REFERENCE (inject into every food prompt):
#   Warm overhead lighting, saffron orange tones, cream/ivory background,
#   earthy terracotta props, shallow depth of field
#
# STYLE ANCHOR (add to every prompt):
#   --style raw --ar 4:3 --v 6   (Midjourney)
#   Aspect: 4:3 for card images, 16:9 for hero/banner images

---

## BASE STYLE STRING
Paste this at the end of every food prompt:

```
overhead food photography, warm saffron orange tones, soft natural light,
cream linen background, terracotta and copper props, shallow depth of field,
Indian home kitchen aesthetic, editorial food styling, no text --ar 4:3 --v 6
```

---

## MEAL IMAGES

### Dal Tadka
```
dal tadka in a copper karahi, tempered with ghee and red chillies,
garnished with fresh coriander, overhead food photography, warm saffron orange tones,
soft natural light, cream linen background, terracotta and copper props,
shallow depth of field, Indian home kitchen aesthetic, no text --ar 4:3 --v 6
```

### Paneer Butter Masala
```
paneer butter masala in a clay pot, rich creamy orange sauce,
chunks of white paneer, garnished with cream swirl and coriander,
overhead food photography, warm saffron orange tones, soft natural light,
cream linen background, terracotta props, no text --ar 4:3 --v 6
```

### Poha
```
flattened rice poha in a steel katori, topped with mustard seeds,
curry leaves, turmeric yellow, fresh coriander, lemon wedge on side,
overhead food photography, warm golden tones, soft natural light,
cream background, Indian breakfast aesthetic, no text --ar 4:3 --v 6
```

### Aloo Paratha
```
golden aloo paratha stack on a wooden board, pat of white butter melting,
accompanied by green chutney and curd, overhead food photography,
warm amber tones, soft morning light, cream linen background,
rustic Indian kitchen aesthetic, no text --ar 4:3 --v 6
```

### Idli Sambar
```
three white fluffy idlis on a banana leaf, small bowls of sambar
and coconut chutney alongside, overhead food photography, warm natural light,
cream and terracotta tones, South Indian breakfast aesthetic, no text --ar 4:3 --v 6
```

### Jeera Rice
```
fragrant jeera rice in a copper bowl, cumin seeds and ghee glistening,
overhead food photography, warm golden tones, cream linen background,
soft natural light, Indian home aesthetic, no text --ar 4:3 --v 6
```

### Khichdi
```
comforting yellow khichdi in a clay pot, garnished with ghee and cumin,
steam rising gently, overhead food photography, warm amber tones,
cream linen background, terracotta props, cosy Indian home aesthetic,
no text --ar 4:3 --v 6
```

### Chole Bhature
```
golden crispy bhature on a plate with spiced chickpea chole,
sliced onions and green chutney, overhead food photography,
warm saffron tones, cream background, Indian street food aesthetic,
no text --ar 4:3 --v 6
```

### Rajma Chawal
```
rajma kidney bean curry in a copper bowl with white rice,
rich dark red sauce, topped with cream and coriander, overhead food photography,
warm amber tones, cream linen, terracotta props, no text --ar 4:3 --v 6
```

---

## FESTIVAL SWEET IMAGES

### Besan Ladoo
```
besan ladoo arranged on a copper plate, golden orange spheres dusted
with cardamom, diwali marigold flowers scattered, warm candlelight tones,
overhead photography, rich amber background, festive Indian aesthetic,
no text --ar 4:3 --v 6
```

### Kaju Katli
```
kaju katli diamond shapes on a silver plate, silver vark topping,
diwali diya in soft bokeh background, warm golden tones,
overhead photography, festive Indian aesthetic, no text --ar 4:3 --v 6
```

### Kheer
```
creamy rice kheer in a clay pot, garnished with pistachios and rose petals,
saffron swirl on top, overhead food photography, warm cream and gold tones,
soft candlelight, Indian festival aesthetic, no text --ar 4:3 --v 6
```

### Gulab Jamun
```
dark brown gulab jamun in rose syrup in a copper bowl,
garnished with pistachios and rose petals, overhead food photography,
warm amber tones, cream linen background, festive Indian aesthetic,
no text --ar 4:3 --v 6
```

---

## KIDS ACTIVITY IMAGES

### Chalk Rangoli
```
young Indian girl drawing colourful chalk rangoli on a balcony,
warm afternoon light, saffron and pink chalk patterns,
overhead perspective, candid lifestyle photography,
Melbourne suburban home, no text --ar 4:3 --v 6
```

### Decorating Diyas
```
two Indian children painting clay diyas with acrylic paints,
orange and gold colours, warm home lighting, kitchen table setting,
candid lifestyle photography, Indian Australian family home,
no text --ar 4:3 --v 6
```

### Baking Together
```
Indian mother and child baking together in a bright kitchen,
floury hands, warm natural light, cream and terracotta kitchen tones,
candid lifestyle photography, Australian home, no text --ar 4:3 --v 6
```

---

## FESTIVAL / DIWALI ATMOSPHERE IMAGES

### Diwali Banner
```
beautiful diwali scene, oil diyas arranged in a rangoli pattern,
warm golden bokeh lights, marigold flowers, deep warm amber tones,
cinematic wide shot, Indian festival atmosphere, no text --ar 16:9 --v 6
```

### Marigold Decor
```
marigold flower toran doorway decoration, warm orange and yellow flowers,
Indian home entrance, soft evening light, terracotta wall,
lifestyle photography, no text --ar 4:3 --v 6
```

---

## LIFESTYLE / APP STORE SCREENSHOTS

### Hero — Mum Using App
```
Indian Australian mother in modern Melbourne kitchen, looking at smartphone,
warm morning light, cream and timber kitchen, relaxed lifestyle photography,
saffron tones, candid, no text --ar 9:16 --v 6
```

### Hero — Family Cooking
```
Indian Australian family cooking together in bright kitchen,
mother and two children, warm golden hour light, timber and cream tones,
candid lifestyle photography, Melbourne home, no text --ar 9:16 --v 6
```

---

## COLOUR TUNING TIPS

If images are coming out too dark/moody:
Add: "bright, airy, light-filled, soft shadows"

If images are coming out too cold/blue:
Add: "warm colour temperature, golden hour tones, 3200K lighting"

If food looks too generic (not Indian enough):
Add specific garnishes: "garnished with fresh coriander, curry leaves,
mustard seeds, turmeric, fresh green chillies"

If you want more consistency across all images:
Use Midjourney's --sref (style reference) by generating one perfect image first,
then use its URL as --sref for all subsequent images.
This locks in your visual style across the entire app.

---

## UNSPLASH SEARCH STRINGS (for free dev placeholders)

Copy-paste these directly into unsplash.com search:

Food:
- "dal tadka Indian" → filter: Warm / Orange
- "paneer curry" → filter: Warm / Orange  
- "Indian breakfast" → filter: Yellow / Orange
- "idli sambar" → filter: Yellow
- "Indian festival food" → filter: Orange
- "diwali sweets" → filter: Orange / Yellow
- "ladoo Indian sweet" → filter: Orange

Lifestyle:
- "Indian family cooking" → filter: Warm
- "mother child cooking" → filter: Warm / Orange
- "diwali celebration" → filter: Orange / Yellow
- "rangoli" → filter: Multicolor

Kids activities:
- "children craft" → filter: Warm
- "kids painting" → filter: Warm

---

## IMAGE SPECS FOR APP

| Usage | Size | Format | Notes |
|-------|------|--------|-------|
| Horizontal scroll card | 260×310 px @2x | WebP | Meal, activity cards |
| Hero/banner | 320×175 px @2x | WebP | Festival banner |
| Recipe hero | 320×220 px @2x | WebP | Recipe detail screen |
| Flow card (Today) | 284×130 px @2x | WebP | Morning/afternoon/evening |
| App Store screenshot | 1290×2796 px | PNG | iPhone 6.7" required |
| App icon | 1024×1024 px | PNG | No rounded corners — Apple adds them |

Always export as WebP for in-app use — ~30% smaller than JPEG at same quality.
Claude Code will handle the optimisation pipeline using expo-image.
