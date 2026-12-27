// Overseas Bilingual (EN / 中文) + Monetization Theme Packs + Custom Gift Mode
// Configure your real Lemon Squeezy / Gumroad / Creem / Xiaohongshu checkout URLs below:
const MONETIZE_CONFIG = {
  checkoutUrlPackEn: "https://vincenttw.gumroad.com/l/cxmues",
  checkoutUrlVipEn: "https://vincenttw.gumroad.com/l/omffr",
  checkoutUrlPackZh: "https://vincenttw.gumroad.com/l/cxmues",
  checkoutUrlVipZh: "https://vincenttw.gumroad.com/l/omffr",
  gumroadPackProductId: "olRFXAEV1LcALE6qIql4BQ==",
  gumroadVipProductId: "VN_KmKpwpUpEo36XoUFQ8g==",
  maxLicenseActivations: 5
};

function fnv1a32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function verifyLicenseCode(rawCode, targetPack = "tipsy") {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return null;
  // Checksum-validated promo keys: BBVIP-XXXX-XXXX or BBPK-XXXX-XXXX
  const m = code.match(/^(BBVIP|BBPK)-([A-Z0-9]{4})-([A-F0-9]{4})$/);
  if (!m) return null;
  const expected = (fnv1a32(`${m[1]}-${m[2]}:BB2027`) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
  if (m[3] !== expected) return null;
  if (m[1] === "BBVIP") return { isVip: true, packs: ["tipsy", "makeup", "anniv", "gift"] };
  if (targetPack === "__choose__") return { isVip: false, choosePack: true, packs: [] };
  return { isVip: false, packs: [targetPack === "gift" ? "tipsy" : (targetPack || "tipsy")] };
}

async function queryGumroadLicense(productId, licenseKey) {
  const body = new URLSearchParams({
    product_id: productId,
    license_key: licenseKey,
    increment_uses_count: "true"
  });
  const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });
  const data = await res.json().catch(() => null);
  return { okHttp: res.ok, data };
}

async function verifyGumroadLicense(rawCode, targetPack = "tipsy") {
  const code = String(rawCode || "").trim();
  if (!code || code === "__license_key__") return { ok: false, reason: "invalid" };

  const offlineRes = verifyLicenseCode(code, targetPack);
  if (offlineRes) return { ok: true, ...offlineRes };

  const checks = [
    { id: MONETIZE_CONFIG.gumroadVipProductId, isVip: true, packs: ["tipsy", "makeup", "anniv", "gift"] },
    { id: MONETIZE_CONFIG.gumroadPackProductId, isVip: false, packs: targetPack === "__choose__" ? [] : [targetPack === "gift" ? "tipsy" : (targetPack || "tipsy")] }
  ];

  for (const item of checks) {
    if (!item.id) continue;
    try {
      const { okHttp, data } = await queryGumroadLicense(item.id, code);
      if (okHttp && data && data.success) {
        if (data.purchase && (data.purchase.refunded || data.purchase.chargebacked)) {
          return { ok: false, reason: "refunded" };
        }
        if ((data.uses || 1) > MONETIZE_CONFIG.maxLicenseActivations) {
          return { ok: false, reason: "limit" };
        }
        return {
          ok: true,
          isVip: item.isVip,
          choosePack: !item.isVip && targetPack === "__choose__",
          packs: item.packs
        };
      }
    } catch (_) {
      return { ok: false, reason: "network" };
    }
  }
  return { ok: false, reason: "invalid" };
}

// 54 Concrete Global / Western Couple Dishes (6 per each of 9 mode × flavor buckets)
const DISHES_EN = [
  // delivery × spicy (6)
  { id: 1001, name: "Birria Tacos + Hot Consommé", desc: "Crispy cheese-crusted beef tacos dipped in rich chili broth", mode: "delivery", flavor: "spicy", budget: "low", taboos: ["beef_mutton"], emoji: "🌮", tag: "TikTok Viral" },
  { id: 1002, name: "Nashville Hot Chicken Sandwich", desc: "Extra-crispy cayenne-glazed chicken with pickles & slaw", mode: "delivery", flavor: "spicy", budget: "low", taboos: [], emoji: "🍗", tag: "Crispy Heat" },
  { id: 1003, name: "Spicy Salmon Crispy Rice + Sriracha Mayo", desc: "Golden seared sushi rice topped with fiery tuna & salmon", mode: "delivery", flavor: "spicy", budget: "mid", taboos: ["seafood"], emoji: "🍣", tag: "Sushi Craving" },
  { id: 1004, name: "Sichuan Chili Oil Dan Dan Noodles", desc: "Savory sesame chili sauce over chewy noodles & crisp greens", mode: "delivery", flavor: "spicy", budget: "low", taboos: [], emoji: "🍜", tag: "Noodle Heaven" },
  { id: 1005, name: "Thai Red Curry Duck + Jasmine Rice", desc: "Creamy coconut chili curry with pineapple & sweet basil", mode: "delivery", flavor: "spicy", budget: "mid", taboos: [], emoji: "🍛", tag: "Aromatic" },
  { id: 1006, name: "Diavola Wood-Fired Pepperoni Pizza", desc: "Spicy soppressata, chili honey drizzle & blistered crust", mode: "delivery", flavor: "spicy", budget: "mid", taboos: [], emoji: "🍕", tag: "Spicy Pie" },

  // delivery × light (6)
  { id: 1007, name: "Ahi Tuna & Avocado Poké Bowl", desc: "Fresh sashimi-grade tuna, edamame, mango & ponzu dressing", mode: "delivery", flavor: "light", budget: "mid", taboos: ["seafood"], emoji: "🥗", tag: "Fresh & Clean" },
  { id: 1008, name: "Vietnamese Beef Pho + Fresh Lime", desc: "Slow-simmered aromatic broth, rice noodles & Thai basil", mode: "delivery", flavor: "light", budget: "low", taboos: ["beef_mutton"], emoji: "🍜", tag: "Cozy Bowl" },
  { id: 1009, name: "Mediterranean Grilled Chicken Mezze", desc: "Herb-marinated chicken, hummus, pita & crisp Greek salad", mode: "delivery", flavor: "light", budget: "mid", taboos: [], emoji: "🥙", tag: "Balanced" },
  { id: 1010, name: "Shrimp & Avocado Summer Spring Rolls", desc: "Chilled rice paper rolls with peanut hoisin dipping sauce", mode: "delivery", flavor: "light", budget: "low", taboos: ["seafood"], emoji: "🍤", tag: "Light Bite" },
  { id: 1011, name: "Miso Ramen with Soft-Boiled Egg", desc: "Umami-rich broth, bamboo shoots, sweet corn & nori", mode: "delivery", flavor: "light", budget: "low", taboos: [], emoji: "🍥", tag: "Comforting" },
  { id: 1012, name: "Harvest Kale & Roasted Salmon Salad", desc: "Honey-mustard vinaigrette, farro, walnuts & sweet potato", mode: "delivery", flavor: "light", budget: "mid", taboos: ["seafood"], emoji: "🥬", tag: "Glow Bowl" },

  // delivery × indulgent (6)
  { id: 1013, name: "Double Smash Burgers + Truffle Fries", desc: "Lacy caramelized beef patties, melted American cheese & secret sauce", mode: "delivery", flavor: "indulgent", budget: "low", taboos: ["beef_mutton"], emoji: "🍔", tag: "Cheat Night" },
  { id: 1014, name: "Korean Honey-Garlic Fried Chicken", desc: "Double-fried crunch glazed in sticky sweet soy & garlic", mode: "delivery", flavor: "indulgent", budget: "mid", taboos: [], emoji: "🍗", tag: "Movie Night" },
  { id: 1015, name: "Vodka Rigatoni + Garlic Burrata Bread", desc: "Velvety tomato cream pasta paired with melty burrata toast", mode: "delivery", flavor: "indulgent", budget: "mid", taboos: [], emoji: "🍝", tag: "Carb Heaven" },
  { id: 1016, name: "Loaded Lobster & Bacon Mac 'n' Cheese", desc: "Aged cheddar, gruyere, butter-poached lobster & herb panko", mode: "delivery", flavor: "indulgent", budget: "high", taboos: ["seafood"], emoji: "🧀", tag: "Ultra Rich" },
  { id: 1017, name: "BBQ Pulled Pork & Brisket Platter", desc: "Smoky 12-hour brisket, cornbread & creamy coleslaw", mode: "delivery", flavor: "indulgent", budget: "mid", taboos: ["beef_mutton"], emoji: "🍖", tag: "Smokehouse" },
  { id: 1018, name: "Truffle Mushroom Deep-Dish Pizza", desc: "Buttery pan crust overflowing with mozzarella & roasted shrooms", mode: "delivery", flavor: "indulgent", budget: "mid", taboos: [], emoji: "🍕", tag: "Cheese Pull" },

  // dineout × spicy (6)
  { id: 1019, name: "Korean Spicy Pork Belly & Kimchi Stew", desc: "Sizzling tabletop grill with banchan & iced soju cocktails", mode: "dineout", flavor: "spicy", budget: "mid", taboos: [], emoji: "🥓", tag: "K-BBQ Date" },
  { id: 1020, name: "Tequila-Lime Fajitas & Tableside Guac", desc: "Charred chipotle chicken & jalapeño margaritas", mode: "dineout", flavor: "spicy", budget: "mid", taboos: [], emoji: "🌶️", tag: "Fiesta Night" },
  { id: 1021, name: "Cajun Garlic-Butter Seafood Boil", desc: "Gloves on! Snow crab, jumbo shrimp & corn in spicy Cajun butter", mode: "dineout", flavor: "spicy", budget: "high", taboos: ["seafood"], emoji: "🦀", tag: "Messy Fun" },
  { id: 1022, name: "Sichuan Mala Hot Pot Date Night", desc: "Split-pot spicy & bone broth with thinly sliced beef & noodles", mode: "dineout", flavor: "spicy", budget: "high", taboos: ["beef_mutton", "offal_exotic"], emoji: "🍲", tag: "Interactive" },
  { id: 1023, name: "Spicy Tuna Hand Rolls & Crispy Gyoza", desc: "Counter-seating sushi bar with warm sake & yuzu chili", mode: "dineout", flavor: "spicy", budget: "high", taboos: ["seafood"], emoji: "🍣", tag: "Bar Seating" },
  { id: 1024, name: "Peri-Peri Flame-Grilled Chicken + Fries", desc: "Fiery Portuguese chili glaze with garlic rice & grilled corn", mode: "dineout", flavor: "spicy", budget: "low", taboos: [], emoji: "🔥", tag: "Bold Flavor" },

  // dineout × light (6)
  { id: 1025, name: "Omakase Sushi Bar + Warm Matcha", desc: "Chef's choice nigiri flight, toro & sweet Hokkaido uni", mode: "dineout", flavor: "light", budget: "high", taboos: ["seafood"], emoji: "🍣", tag: "Dream Date" },
  { id: 1026, name: "Tapas & Sangria Night (Patatas + Gambas)", desc: "Shareable Spanish small plates, olives & garlic shrimp", mode: "dineout", flavor: "light", budget: "high", taboos: ["seafood"], emoji: "🍷", tag: "Wine & Share" },
  { id: 1027, name: "Dim Sum Carts (Har Gow + Soup Dumplings)", desc: "Steaming bamboo baskets of shrimp dumplings & jasmine tea", mode: "dineout", flavor: "light", budget: "mid", taboos: ["seafood"], emoji: "🥟", tag: "Cozy Classic" },
  { id: 1028, name: "Seared Scallops + Lemon Herb Risotto", desc: "Golden-crust sea scallops over bright citrus parmesan risotto", mode: "dineout", flavor: "light", budget: "high", taboos: ["seafood"], emoji: "🐚", tag: "Romantic" },
  { id: 1029, name: "Artisan Neapolitan Margherita + Burrata", desc: "San Marzano tomatoes, fresh basil & creamy Pugliese burrata", mode: "dineout", flavor: "light", budget: "mid", taboos: [], emoji: "🍅", tag: "Italian Vibe" },
  { id: 1030, name: "Greek Mezze & Grilled Branzino", desc: "Whole herb-roasted Mediterranean sea bass with lemon potatoes", mode: "dineout", flavor: "light", budget: "high", taboos: ["seafood"], emoji: "🐟", tag: "Coastal" },

  // dineout × indulgent (6)
  { id: 1031, name: "Dry-Aged Ribeye Steak + Truffle Mash", desc: "28-day aged ribeye basted in rosemary butter + red wine jus", mode: "dineout", flavor: "indulgent", budget: "high", taboos: ["beef_mutton"], emoji: "🥩", tag: "Anniversary" },
  { id: 1032, name: "All-You-Can-Eat Wagyu Yakiniku", desc: "Marbled beef tongue, ribeye & dipping sauces over charcoal", mode: "dineout", flavor: "indulgent", budget: "high", taboos: ["beef_mutton", "offal_exotic"], emoji: "🍖", tag: "Meat Lovers" },
  { id: 1033, name: "French Bistro Steak Frites + Crème Brûlée", desc: "Peppercorn au poivre sauce, crispy frites & caramelized custard", mode: "dineout", flavor: "indulgent", budget: "high", taboos: ["beef_mutton"], emoji: "🥂", tag: "Parisian" },
  { id: 1034, name: "Night Market Street Food Crawl", desc: "Share corn dogs, boba tea, bao buns & churros together", mode: "dineout", flavor: "indulgent", budget: "low", taboos: [], emoji: "🧋", tag: "Fun Walk" },
  { id: 1035, name: "Cacio e Pepe + Tiramisu for Two", desc: "Twirled tableside in a parmesan wheel, ending with espresso tiramisu", mode: "dineout", flavor: "indulgent", budget: "mid", taboos: [], emoji: "🍝", tag: "Pasta Night" },
  { id: 1036, name: "Oysters on Ice + Champagne Coupe", desc: "Half dozen cold-water oysters with mignonette & crispy brioche", mode: "dineout", flavor: "indulgent", budget: "high", taboos: ["seafood"], emoji: "🦪", tag: "Boujee Date" },

  // cook × spicy (6)
  { id: 1037, name: "Creamy Gochujang Vodka Rigatoni", desc: "15-minute spicy Korean-Italian fusion pasta with parmesan", mode: "cook", flavor: "spicy", budget: "low", taboos: [], emoji: "🍝", tag: "15-Min Viral" },
  { id: 1038, name: "Cheesy Buldak Ramen + Soft-Boiled Eggs", desc: "Fire noodles tamed with melted mozzarella & toasted sesame", mode: "cook", flavor: "spicy", budget: "low", taboos: [], emoji: "🍜", tag: "Late Night" },
  { id: 1039, name: "Sizzling Chili-Garlic Shrimp Scampi", desc: "Calabrian chili flakes, white wine & crusty bread for dipping", mode: "cook", flavor: "spicy", budget: "mid", taboos: ["seafood"], emoji: "🦐", tag: "20-Min Pan" },
  { id: 1040, name: "Sheet-Pan Spicy Honey Harissa Chicken", desc: "Zero-mess oven roast with sweet potatoes & whipped feta", mode: "cook", flavor: "spicy", budget: "low", taboos: [], emoji: "🍗", tag: "Easy Cleanup" },
  { id: 1041, name: "Homemade Spicy Beef & Cheese Quesadillas", desc: "Crispy flour tortillas stuffed with jalapeños & pico de gallo", mode: "cook", flavor: "spicy", budget: "low", taboos: ["beef_mutton"], emoji: "🌮", tag: "10-Min Snack" },
  { id: 1042, name: "Mapo Tofu & Steamed Jasmine Rice", desc: "Silky tofu simmered in savory chili-bean sauce & scallions", mode: "cook", flavor: "spicy", budget: "low", taboos: [], emoji: "🥢", tag: "Home Classic" },

  // cook × light (6)
  { id: 1043, name: "Lemon Garlic Butter Salmon + Asparagus", desc: "Crispy-skin pan-seared salmon in one skillet under 18 minutes", mode: "cook", flavor: "light", budget: "mid", taboos: ["seafood"], emoji: "🐟", tag: "One-Pan" },
  { id: 1044, name: "Caprese Pesto Chicken + Roasted Cherry Tomatoes", desc: "Fresh basil pesto, melted mozzarella & balsamic glaze", mode: "cook", flavor: "light", budget: "low", taboos: [], emoji: "🍅", tag: "Fresh & Fast" },
  { id: 1045, name: "Homemade Salmon Onigiri & Miso Soup", desc: "Shape warm rice triangles together like a Midnight Diner episode", mode: "cook", flavor: "light", budget: "low", taboos: ["seafood"], emoji: "🍙", tag: "Cute Activity" },
  { id: 1046, name: "Garlic Zucchini Noodles + Lemon Herb Shrimp", desc: "Light, bright & garlicky with zero post-dinner food coma", mode: "cook", flavor: "light", budget: "mid", taboos: ["seafood"], emoji: "🍤", tag: "Healthy" },
  { id: 1047, name: "Roasted Tomato Basil Soup + Sourdough Toast", desc: "Velvety oven-roasted tomatoes paired with crispy herb croutons", mode: "cook", flavor: "light", budget: "low", taboos: [], emoji: "🥣", tag: "Rainy Day" },
  { id: 1048, name: "Teriyaki Chicken Rice Bowls + Edamame", desc: "Sweet-savory glazed chicken thighs with steamed broccoli", mode: "cook", flavor: "light", budget: "low", taboos: [], emoji: "🍚", tag: "Meal Prep" },

  // cook × indulgent (6)
  { id: 1049, name: "Cast-Iron Butter-Basted Steak + Garlic Mash", desc: "Searing ribeye with thyme, garlic cloves & creamy mashed potatoes", mode: "cook", flavor: "indulgent", budget: "high", taboos: ["beef_mutton"], emoji: "🥩", tag: "Chef Mode" },
  { id: 1050, name: "Creamy Tuscan Sun-Dried Tomato Pasta", desc: "Heavy cream, spinach, crispy bacon & parmesan heaven", mode: "cook", flavor: "indulgent", budget: "low", taboos: [], emoji: "🍝", tag: "Date Night" },
  { id: 1051, name: "Crispy Pan-Fried Pork Katsu + Curry Rice", desc: "Golden panko cutlet drizzled with rich Japanese curry sauce", mode: "cook", flavor: "indulgent", budget: "low", taboos: [], emoji: "🍛", tag: "Ultra Crispy" },
  { id: 1052, name: "Loaded Baked Potato Soup + Bacon Bits", desc: "Sharp cheddar, sour cream, chives & warm crusty bread", mode: "cook", flavor: "indulgent", budget: "low", taboos: [], emoji: "🥔", tag: "Cozy AF" },
  { id: 1053, name: "Homemade Pepperoni & Hot Honey Cast-Iron Pizza", desc: "Make your own dough together and fight over the crispy edge slices", mode: "cook", flavor: "indulgent", budget: "low", taboos: [], emoji: "🍕", tag: "Fun Together" },
  { id: 1054, name: "Brown-Butter Lobster & Garlic Brioche Rolls", desc: "Warm toasted brioche stuffed with sweet buttered lobster", mode: "cook", flavor: "indulgent", budget: "high", taboos: ["seafood"], emoji: "🦞", tag: "Splurge Night" }
];

const EGGS_EN = [
  { id: 201, text: "Partner pays 100% — your job is to hype them up nonstop for 2 full minutes", rarity: "SSR", badge: "✨ SSR Spoil Card" },
  { id: 202, text: "First person to check their phone for >10 seconds does ALL the dishes tonight", rarity: "CHAOS", badge: "😈 Chaos Rule" },
  { id: 203, text: "Best 2-of-3 Rock-Paper-Scissors: loser walks down to grab the delivery/order", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 204, text: "First bite AND last bite of tonight's meal must be fed directly to your partner", rarity: "SSR", badge: "✨ SSR Sweet Card" },
  { id: 205, text: "No splitting! Winner of a quick coin flip treats tonight (no complaints allowed)", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 206, text: "Name one thing you genuinely adore about your partner today before eating", rarity: "SSR", badge: "✨ SSR Heart Card" },
  { id: 207, text: "Your partner picks your drink/dessert order tonight — zero judgment!", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 208, text: "Whoever used FEWER vetoes decides tonight's post-dinner show or movie", rarity: "CHAOS", badge: "😈 Chaos Rule" },
  { id: 209, text: "20-minute hand-in-hand evening walk after dinner + ice cream on the way home", rarity: "SSR", badge: "✨ SSR Romance" },
  { id: 210, text: "First one to say 'I'm stuffed' makes tomorrow morning's coffee or breakfast", rarity: "CHAOS", badge: "😈 Chaos Rule" },
  { id: 211, text: "Take a cute cheers photo of this meal — your partner writes the caption!", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 212, text: "5-second eye contact before the first bite — first one to laugh buys dessert", rarity: "SSR", badge: "✨ SSR Challenge" },
  { id: 213, text: "Free Dish-Duty Pass goes to whoever initiated the last hug today", rarity: "SSR", badge: "✨ SSR VIP Pass" },
  { id: 214, text: "No work talk or complaining at the table — penalty is a cheek kiss", rarity: "SSR", badge: "✨ SSR Cozy Rule" },
  { id: 215, text: "Whoever finishes last wipes down the table and puts leftovers away", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 216, text: "Odd total bill = You pay. Even total bill = Partner pays!", rarity: "CHAOS", badge: "😈 Bill Roulette" },
  { id: 217, text: "5-minute shoulder massage after dinner — every minute skipped = 1 extra hug", rarity: "SSR", badge: "✨ SSR Pamper" },
  { id: 218, text: "Order that extra side or dessert you normally skip — celebrate surviving today!", rarity: "SSR", badge: "✨ SSR Treat" },
  { id: 219, text: "Both phones on Airplane Mode for 30 minutes — turn dinner into a real date", rarity: "NORMAL", badge: "🎟️ Date Rule" },
  { id: 220, text: "30-second staring contest: loser handles every snack & water refill tonight", rarity: "CHAOS", badge: "😈 Chaos Rule" },
  { id: 221, text: "Long-distance bonus: both order the same dish and clink glasses on FaceTime!", rarity: "SSR", badge: "✨ SSR LDR Card" },
  { id: 222, text: "Whoever has fewer steps today is officially on drink & napkin duty tonight", rarity: "CHAOS", badge: "😈 Chaos Rule" },
  { id: 223, text: "Bill round-up rule: partner pays the whole dollars, you cover the tip/cents", rarity: "CHAOS", badge: "😈 Bill Split" },
  { id: 224, text: "Secretly type a sweet 1-line note in your partner's Notes app before bed", rarity: "SSR", badge: "✨ SSR Love Note" }
];

const VETO_ROASTS_EN = [
  "No more vetoes! Pick again and you're eating air for dinner! 💨",
  "Your veto card is officially ashes — pay double if you keep complaining! 💸",
  "Stop pretending you're picky, you're gonna devour this in 10 minutes 😏",
  "Veto DENIED! Fate has locked this meal in. Grab a fork! 🥢",
  "You used your 1 daily pass already! No refunds on destiny ✨",
  "Even the delivery driver is tired of waiting — it's decided! 🛵",
  "ALERT: Severe indecisiveness detected. Meal forcibly locked! 🚨",
  "Your partner is watching... complain again and you're on dish duty all week 🧽",
  "Veto balance: $0.00. Only alternative left is plain tap water 🫧",
  "The Dinner Gods rejected your complaint. Eat up! 🍽️"
];

// 3 Paid Theme Packs ($3.99 / ¥9.9) + Free Daily Pool
const THEME_PACKS = {
  free: {
    id: "free",
    priceEn: "Free",
    priceZh: "免费",
    nameEn: "🍓 Daily Pool",
    nameZh: "🍓 日常免费",
    descEn: "Standard daily couple dinner rules & challenges",
    descZh: "日常买单、跑腿、洗碗与甜宠互动签"
  },
  tipsy: {
    id: "tipsy",
    priceEn: "$3.99",
    priceZh: "¥9.9",
    nameEn: "🍷 Tipsy Date",
    nameZh: "🍷 微醺升温",
    descEn: "10 flirty late-night drinking prompts & truth-or-dare date cards",
    descZh: "10 张周末微醺暧昧真心话与升温互动签，专治老夫老妻缺火花",
    previewEn: [
      { badge: "🍷 Tipsy Truth", text: "Take a sip and confess the exact moment you realized you had a crush on me." },
      { badge: "🔥 Flirty Dare", text: "Whisper one thing you want to do after dinner, or finish half your glass." }
    ],
    previewZh: [
      { badge: "🍷 微醺真心话", text: "喝一口酒，坦白你当初到底是什么瞬间对我心动的（不许敷衍）" },
      { badge: "🔥 暧昧挑战", text: "贴在耳边说一句今晚吃完饭后最想做的事，说不出口就罚喝半杯" }
    ],
    eggsEn: [
      { id: 301, badge: "🍷 Tipsy Truth", rarity: "SSR", text: "Take a sip and confess the exact moment you realized you had a crush on me." },
      { id: 302, badge: "🔥 Flirty Dare", rarity: "CHAOS", text: "Whisper one thing you want to do after dinner, or finish half your glass." },
      { id: 303, badge: "🍷 Drink Rule", rarity: "NORMAL", text: "Clink glasses and lock eyes for 5 seconds — first one to blink takes two sips." },
      { id: 304, badge: "🔥 Heat Check", rarity: "SSR", text: "Rate your partner's outfit tonight 1–10 and kiss them once for every point over 8." },
      { id: 305, badge: "🍷 Confession", rarity: "CHAOS", text: "Share a saved photo of us you secretly look at when we're apart — or take a sip!" },
      { id: 306, badge: "🔥 Dare Card", rarity: "SSR", text: "Let your partner post a 1-word cryptic story on your IG Story, or finish half your drink." },
      { id: 307, badge: "🍷 Wild Card", rarity: "NORMAL", text: "Switch drinks for the rest of dinner — if you refuse, you cover the bar tab." },
      { id: 308, badge: "🔥 Slow Burn", rarity: "SSR", text: "Hold hands across the table for the next 10 minutes without letting go once." },
      { id: 309, badge: "🔥 Lip Read", rarity: "SSR", text: "Phones down: mouth a secret 3-word compliment with no sound — wrong guess takes a sip!" },
      { id: 310, badge: "🍷 Dessert Bet", rarity: "CHAOS", text: "Guess what your partner wants for dessert — nail it and they feed you, miss it and you're buying." }
    ],
    eggsZh: [
      { id: 301, badge: "🍷 微醺真心话", rarity: "SSR", text: "喝一口酒，坦白你当初到底是什么瞬间对我心动的（不许敷衍）" },
      { id: 302, badge: "🔥 暧昧挑战", rarity: "CHAOS", text: "贴在耳边说一句今晚吃完饭后最想做的事，说不出口就罚喝半杯" },
      { id: 303, badge: "🍷 碰杯局", rarity: "NORMAL", text: "碰杯后深情对视 5 秒，先眨眼或先笑场的人自罚两口" },
      { id: 304, badge: "🔥 心跳打分", rarity: "SSR", text: "给对象今晚的穿搭打分（1–10），超过 8 分每多 1 分就亲一口" },
      { id: 305, badge: "🍷 相册秘密", rarity: "CHAOS", text: "翻出手机里一张偷偷保存的对方照片，不给看就罚喝一杯" },
      { id: 306, badge: "🔥 社死免死", rarity: "SSR", text: "让对方在你的朋友圈/IG发一条神秘表情，不然今晚甜品和酒归你买单" },
      { id: 307, badge: "🍷 交杯酒", rarity: "NORMAL", text: "剩下的饮料/酒交换喝完，拒绝的话直接加点一份下酒菜请客" },
      { id: 308, badge: "🔥 牵手令", rarity: "SSR", text: "接下来 10 分钟餐桌下必须一直十指紧扣，松开一次亲一下" },
      { id: 309, badge: "🔥 无声唇语", rarity: "SSR", text: "放下手机无声对口型说一句情话，对方没猜中就一起抿一口酒" },
      { id: 310, badge: "🍷 甜品赌局", rarity: "CHAOS", text: "盲猜对方今晚最想点哪道甜品，猜中让 TA 喂你第一口，猜错归你买单" }
    ]
  },
  makeup: {
    id: "makeup",
    priceEn: "$3.99",
    priceZh: "¥9.9",
    nameEn: "🥺 Peace & Make-Up",
    nameZh: "🥺 吵架破冰",
    descEn: "10 zero-ego truce & hug-it-out cards to melt away any tiff over dinner",
    descZh: "10 张不丢面子的给台阶和好签，吃顿饭就把冷战哄好",
    previewEn: [
      { badge: "🏳️ Instant Truce", text: "Whoever pulled this card gets a 10-second silent hug — no arguing allowed during the hug." },
      { badge: "🍦 Peace Offering", text: "Both name 1 tiny thing we actually agree on right now, then order shared ice cream." }
    ],
    previewZh: [
      { badge: "🏳️ 停战抱抱券", text: "抽到这张立刻无条件抱对方 10 秒，期间不准翻旧账、不准说“但是”" },
      { badge: "🍦 休战甜品", text: "各自夸对方今天一个没被注意到的细节，然后一起点份甜品彻底翻篇" }
    ],
    eggsEn: [
      { id: 401, badge: "🏳️ Instant Truce", rarity: "SSR", text: "10-second silent hug right now — no arguing or saying 'but' until the timer ends." },
      { id: 402, badge: "🍦 Peace Offering", rarity: "SSR", text: "Partner orders a comfort dessert for you both; whoever eats faster forgives first!" },
      { id: 403, badge: "🥺 Ego Shield", rarity: "NORMAL", text: "You don't have to say 'I was wrong' — just say 'I missed you today' and clink forks." },
      { id: 404, badge: "🫶 Reset Button", rarity: "SSR", text: "Both delete the last grumpy thought. Trade one funny meme before the food arrives." },
      { id: 405, badge: "🧋 Sweetener", rarity: "NORMAL", text: "Full-sugar boba or milkshake duty tonight goes to whoever frowned first today." },
      { id: 406, badge: "💗 Safe Word", rarity: "SSR", text: "Say 'Dinner Truce!' — all cold-war rules pause until tomorrow morning." },
      { id: 407, badge: "🎧 Cooldown", rarity: "NORMAL", text: "Pick one nostalgic song from your early dating days and listen together while eating." },
      { id: 408, badge: "🧸 Soft Landing", rarity: "SSR", text: "Trade a pinky promise: no going to sleep mad tonight, feed each other the last bite." },
      { id: 409, badge: "🏳️ Blame Hangry", rarity: "SSR", text: "Officially blame earlier tension on 'being hangry' — clink forks and start the evening fresh." },
      { id: 410, badge: "🫶 Tiny Appreciation", rarity: "NORMAL", text: "Each share 1 small thing your partner did this week that you appreciated." }
    ],
    eggsZh: [
      { id: 401, badge: "🏳️ 停战抱抱券", rarity: "SSR", text: "抽到这张立刻无条件抱对方 10 秒，期间不准翻旧账、不准说“但是”" },
      { id: 402, badge: "🍦 休战甜品", rarity: "SSR", text: "各自夸对方今天一个没被注意到的细节，然后一起点份甜品彻底翻篇" },
      { id: 403, badge: "🥺 嘴硬台阶", rarity: "NORMAL", text: "不用低头说“我错了”，只要对着干杯说一句“好啦，吃饭最重要”就过关" },
      { id: 404, badge: "🫶 一键清零", rarity: "SSR", text: "上菜前各自给对方发一个搞笑表情包，谁先笑出来谁就先夹菜示好" },
      { id: 405, badge: "🧋 甜度补给", rarity: "NORMAL", text: "今天谁先冷战/生闷气超过 1 小时，谁负责点两杯全糖奶茶顺顺毛" },
      { id: 406, badge: "💗 和好暗号", rarity: "SSR", text: "喊出暗号「干饭休战！」——今晚一切不开心全部暂停到明天再说" },
      { id: 407, badge: "🎧 共同回忆", rarity: "NORMAL", text: "边吃边放一首刚谈恋爱时常听的歌，回想一下当初有多喜欢彼此" },
      { id: 408, badge: "🧸 睡前约定", rarity: "SSR", text: "拉钩盖章：今晚绝不带着气睡觉，最后一口美食必须喂给对方吃" },
      { id: 409, badge: "🏳️ 全怪肚子饿", rarity: "SSR", text: "正式宣布刚才的不开心全怪“饿迷糊了”——碰个杯今晚重新开局" },
      { id: 410, badge: "🫶 小事夸夸", rarity: "NORMAL", text: "轮流说出这周对方做过的一件让你心里暖了一下但没说出口的小事" }
    ]
  },
  anniv: {
    id: "anniv",
    priceEn: "$3.99",
    priceZh: "¥9.9",
    nameEn: "🥂 Anniversary",
    nameZh: "🥂 纪念日高甜",
    descEn: "10 romantic milestone toasts, bucket-list wishes & date-night rituals",
    descZh: "10 张高甜仪式感约会签：年度回顾、许愿清单与纪念日碰杯",
    previewEn: [
      { badge: "🥂 Milestone Toast", text: "Name your favorite memory of us from this past year before taking the first sip." },
      { badge: "✨ Bucket List", text: "Pick one city or restaurant we MUST visit together in the next 12 months." }
    ],
    previewZh: [
      { badge: "🥂 年度碰杯", text: "喝第一口前，各自说出过去一年里和对方最难忘的一个瞬间" },
      { badge: "✨ 愿望清单", text: "趁着今天纪念日，一起约定未来 12 个月必须去打卡的一座城市或一家店" }
    ],
    eggsEn: [
      { id: 501, badge: "🥂 Milestone Toast", rarity: "SSR", text: "Name your favorite memory of us from this past year before taking your first sip." },
      { id: 502, badge: "✨ Bucket List", rarity: "SSR", text: "Pick one city or dream restaurant we MUST visit together in the next 12 months." },
      { id: 503, badge: "📸 Time Capsule", rarity: "NORMAL", text: "Snap a cute date-night selfie right now and tap 'Save Date Receipt' as tonight's keepsake." },
      { id: 504, badge: "💌 Future Letter", rarity: "SSR", text: "Tell each other one thing you're excited to experience together next year." },
      { id: 505, badge: "💐 Extra Treat", rarity: "SSR", text: "Upgrade tonight with dessert or flowers — zero budget guilt on milestone nights!" },
      { id: 506, badge: "🌙 Slow Walk", rarity: "NORMAL", text: "No rushing home: take the scenic route and hold hands the entire walk back." },
      { id: 507, badge: "🎁 Surprise Wish", rarity: "SSR", text: "Grant your partner 1 small wish they can redeem anytime this month." },
      { id: 508, badge: "🎆 Forever Stamp", rarity: "SSR", text: "Clink glasses for surviving another chapter together — here's to 100 more!" },
      { id: 509, badge: "🥂 First-Date Rewind", rarity: "SSR", text: "Confess what you secretly thought during our very first date — no editing allowed!" },
      { id: 510, badge: "💫 5-Year Snapshot", rarity: "SSR", text: "Describe our dream Sunday dinner 5 years from now — down to the city and what's cooking." }
    ],
    eggsZh: [
      { id: 501, badge: "🥂 年度碰杯", rarity: "SSR", text: "喝第一口前，各自说出过去一年里和对方最难忘的一个瞬间" },
      { id: 502, badge: "✨ 愿望清单", rarity: "SSR", text: "趁着今天纪念日，一起约定未来 12 个月必须去打卡的一座城市或一家店" },
      { id: 503, badge: "📸 时光胶囊", rarity: "NORMAL", text: "立刻自拍一张纪念合照，并把今晚的盲盒晒图卡存进相册" },
      { id: 504, badge: "💌 明年之约", rarity: "SSR", text: "认真对对方说一句：明年最想和你一起完成的一件小事" },
      { id: 505, badge: "💐 仪式加码", rarity: "SSR", text: "纪念日豁免预算！今晚必须加一份平时舍不得点的甜品或小束鲜花" },
      { id: 506, badge: "🌙 慢步约会", rarity: "NORMAL", text: "吃完不急着回家打车，绕远路牵手散步 20 分钟聊聊心里话" },
      { id: 507, badge: "🎁 愿望特权", rarity: "SSR", text: "当场送给对方 1 个「本月无条件兑现的小愿望」特权名额" },
      { id: 508, badge: "🎆 跨年锁死", rarity: "SSR", text: "为又好好相爱的一年碰杯！下一个纪念日也要坐在一起吃大餐" },
      { id: 509, badge: "🥂 初见回忆杀", rarity: "SSR", text: "老实交代我们第一次约会那天，你心里是怎么偷偷评价我的？" },
      { id: 510, badge: "💫 五年之后", rarity: "SSR", text: "一起描绘 5 年后的某个周日傍晚：我们在哪座城市、吃着什么晚餐？" }
    ]
  }
};

const GIFT_COUPON_PRESETS = [
  { id: "c1", badgeEn: "💆 15-Min Massage Pass", badgeZh: "💆 15分钟专属按摩券", textEn: "Redeemable anytime for a 15-min shoulder & neck massage with zero complaints!", textZh: "随时可兑换 15 分钟肩颈按摩，全程不许喊累偷懒！" },
  { id: "c2", badgeEn: "💸 Dinner 100% On Me", badgeZh: "💸 跨年大餐全额买单券", textEn: "Tonight's entire bill (plus dessert!) is 100% on me — order whatever you crave.", textZh: "今晚这顿（含甜品饮料）全额由我买单，想吃啥尽管点！" },
  { id: "c3", badgeEn: "🏳️ No-Mad Truce Pass", badgeZh: "🏳️ 无条件免生气金牌", textEn: "Instant truce card! Show this anytime and I have to hug you & stop being grumpy.", textZh: "吵架或惹你不开心时亮出此券，我立刻无条件抱抱哄好！" },
  { id: "c4", badgeEn: "🧋 Midnight Boba Run", badgeZh: "🧋 深夜甜品奶茶跑腿券", textEn: "Craving boba or ice cream at midnight? I'm grabbing it for you, rain or shine!", textZh: "无论多晚只要你想喝奶茶吃夜宵，我立刻出门/下单送到你手边！" },
  { id: "c5", badgeEn: "🎬 Movie Veto Pass", badgeZh: "🎬 电影/追剧绝对霸权券", textEn: "You pick tonight's movie or show and I have to watch it with zero phone scrolling.", textZh: "今晚看什么电影你说了算，我全程陪看不许低头刷手机！" },
  { id: "c6", badgeEn: "🥞 Breakfast in Bed", badgeZh: "🥞 爱心懒觉早餐券", textEn: "Sleep in! I'm bringing warm coffee and breakfast straight to your bed.", textZh: "周末睡到自然醒，热咖啡和早餐直接端到你床头！" }
];

const UI_I18N = {
  zh: {
    pageTitle: "今晚吃啥呀 🍓 少女心情侣盲盒",
    langBtn: "🌐 EN",
    sidebarGiftBtn: "🎁 定制跨年/纪念日盲盒",
    sidebarLangBtn: "🌐 English / 中文",
    navDraw: "拆盲盒",
    navEggs: "买单彩蛋",
    navDiary: "干饭日记",
    navProfile: "情侣设置",
    btDraw: "拆盒",
    btEggs: "彩蛋",
    btDiary: "日记",
    btProfile: "我们",
    coverEyebrow: "Tonight's Couple Mystery",
    coverTitlePre: "今晚吃什么",
    coverTitleMark: "盲盒",
    coverSub: "别再问“随便”了 · 3 秒开盒顺便定谁买单",
    charmDishDesc: "点我看全部菜单 ›",
    charmEggDesc: "点我看买单规则 ›",
    charmVetoVal: "每天 1 次反悔",
    charmVetoDesc: "再挑喝西北风",
    startQuizBtn: "🎀 开启今晚盲盒 →",
    coverGiftBtn: "🎁 定制送 TA 的跨年/纪念日专属盲盒 ✨",
    quickSkipBtn: "不想做选择？直接手气盲抽 →",
    q1Eyebrow: "STEP 01 · 干饭方式",
    q1Title: "今晚想怎么吃这顿饭呀？",
    q1Sub: "选一个最舒服的方式，点卡片就进入下一题~",
    q2Eyebrow: "STEP 02 · 今日嘴馋",
    q2Title: "今天嘴巴最馋哪一口？",
    q2Sub: "选完立刻锁定你的专属盲盒池 🎀",
    step1Progress: "第 1 / 3 步",
    step2Progress: "第 2 / 3 步",
    step3Progress: "第 3 / 3 步",
    resProgress: "✨ 今日盲盒已开启",
    backBtn: "← 返回",
    prevBtn: "← 上一题",
    editCondBtn: "← 改条件",
    homeCoverBtn: "🏠 回封面",
    shakeHint: "点一下礼盒或下方按钮直接开抽 ✨",
    drawBtn: "🎀 点我揭晓今晚吃啥",
    ticketDiv: "· 趣味彩蛋签 ·",
    vetoTitle: "🙅 达咩反悔权（每人每天限 1 次）",
    shareCardBtn: "📸 生成 3:4 晒图卡",
    redrawBtn: "🔄 再来一局",
    copyOrderBtn: "🛵 复制菜名点外卖",
    eggsHeadTitle: "🎟️ 买单 & 整活彩蛋签",
    eggsHeadSub: "不知道谁洗碗、谁下楼拿外卖？切换卡包直接抽一张！",
    drawSingleEggBtn: "🎲 单抽一条彩蛋签",
    addEggTitle: "➕ 添加你们的专属彩蛋",
    addEggPlaceholder: "例如：输的人给对方捏肩 10 分钟",
    addEggBtn: "添加",
    diaryHeadTitle: "📖 我们的干饭日记",
    diaryHeadSub: "记录每次拆盒与打卡的心动，随时重出 3:4 晒图卡",
    openAddDiaryBtn: "＋ 记一顿",
    profileHeadTitle: "💗 情侣空间设置",
    profileHeadSub: "支持上传真人头像，会直接印在封面与 3:4 戳章上",
    profileCardTitle: "👩‍❤️‍👨 情侣昵称与头像",
    labelPlayerA: "玩家 A 昵称与头像",
    labelPlayerB: "玩家 B 昵称与头像",
    saveProfileBtn: "保存情侣名片",
    tabooCardTitle: "🚫 我们的永久忌口档案",
    tabooCardSub: "勾上后盲盒会自动避雷，再也不会抽到不吃的菜",
    addDishTitle: "🍲 往盲盒里加菜",
    addDishPlaceholder: "想吃的菜或店名，如：楼下脆皮烤鸭",
    addDishBtn: "加入盲盒池",
    menuSearchPlaceholder: "🔍 搜菜名或口味，如：火锅、芝士、小龙虾...",
    roastTitle: "反悔权已用完！",
    closeRoastBtn: "好吧我乖乖吃 😭",
    roastResetBtn: "🥺 撒娇求对象再给 1 次（重置今日反悔卡）",
    shareTitle: "✨ 3:4 晒图结果卡已生成",
    shareTip: "iPhone 可长按图片存相册，或点下方按钮一键分享/下载~",
    systemShareBtn: "📲 系统分享 / 存手机相册",
    downloadCardBtn: "⬇️ 下载高清 3:4 卡片",
    copyCaptionBtn: "📋 复制小红书配文"
  },
  en: {
    pageTitle: "Tonight's Dinner Roulette 🍓 Date-Night Game",
    langBtn: "🌐 中文",
    sidebarGiftBtn: "🎁 Send Custom Surprise Link",
    sidebarLangBtn: "🌐 中文 / English",
    navDraw: "Spin",
    navEggs: "Table Rules",
    navDiary: "History",
    navProfile: "Couple",
    btDraw: "Spin",
    btEggs: "Rules",
    btDiary: "History",
    btProfile: "Us",
    coverEyebrow: "The 10-Second Date-Night Game",
    coverTitlePre: "Dinner ",
    coverTitleMark: "Roulette",
    coverSub: "End the 'Idk, you pick' loop · Reveal dinner + a cheeky rule",
    charmDishDesc: "Browse full menu ›",
    charmEggDesc: "See table rules ›",
    charmVetoVal: "1 Daily Veto",
    charmVetoDesc: "Pick twice = roasted!",
    startQuizBtn: "🎀 Spin Tonight's Dinner →",
    coverGiftBtn: "🎁 Text Partner a Custom Surprise Link ✨",
    quickSkipBtn: "Feeling lucky? Instant 1-tap spin →",
    q1Eyebrow: "STEP 01 · DINING MOOD",
    q1Title: "How are we eating tonight?",
    q1Sub: "Tap your vibe to jump straight to step two~",
    q2Eyebrow: "STEP 02 · CRAVING CHECK",
    q2Title: "What flavor sounds amazing right now?",
    q2Sub: "Lock in tonight's dinner roulette pool 🎀",
    step1Progress: "Step 1 / 3",
    step2Progress: "Step 2 / 3",
    step3Progress: "Step 3 / 3",
    resProgress: "✨ Tonight Is Decided",
    backBtn: "← Back",
    prevBtn: "← Prev",
    editCondBtn: "← Filters",
    homeCoverBtn: "🏠 Cover",
    shakeHint: "Tap the gift box or button below to reveal tonight's pick ✨",
    drawBtn: "🎀 Reveal Tonight's Dinner",
    ticketDiv: "· Tonight's Table Rule ·",
    vetoTitle: "🙅 Daily Veto Pass (1 per person / day)",
    shareCardBtn: "📸 Save Date Receipt",
    redrawBtn: "🔄 Spin Again",
    copyOrderBtn: "🛵 Copy for Uber Eats",
    eggsHeadTitle: "🎟️ Who Pays & Table Rules",
    eggsHeadSub: "Switch date-night decks or pull a cheeky challenge anytime!",
    drawSingleEggBtn: "🎲 Pull a Random Rule",
    addEggTitle: "➕ Add Your Own Inside Joke",
    addEggPlaceholder: "e.g. Loser gives a 10-min back rub",
    addEggBtn: "Add",
    diaryHeadTitle: "📖 Date-Night History",
    diaryHeadSub: "Recent spins saved right in your browser",
    openAddDiaryBtn: "＋ Log Meal",
    profileHeadTitle: "💗 Couple Profile",
    profileHeadSub: "Add your names & photos for your date-night receipt stamp",
    profileCardTitle: "👩‍❤️‍👨 Names & Avatars",
    labelPlayerA: "Partner A Name & Avatar",
    labelPlayerB: "Partner B Name & Avatar",
    saveProfileBtn: "Save Couple Profile",
    tabooCardTitle: "🚫 Food No-Gos & Allergies",
    tabooCardSub: "Checked items are automatically skipped on every spin",
    addDishTitle: "🍲 Add Your Go-To Spot or Dish",
    addDishPlaceholder: "e.g. That Thai spot on 5th St",
    addDishBtn: "Add to Our Pool",
    menuSearchPlaceholder: "🔍 Search meals, e.g. Tacos, Sushi, Steak...",
    roastTitle: "Out of Vetoes!",
    closeRoastBtn: "Fine, I'll eat it 😭",
    roastResetBtn: "🥺 Beg partner for 1 more try (Reset Today's Vetoes)",
    shareTitle: "✨ Tonight's Date-Night Receipt",
    shareTip: "Long-press image to save, or download below to text your partner~",
    systemShareBtn: "📲 Share Image",
    downloadCardBtn: "⬇️ Download Date Receipt",
    copyCaptionBtn: "📋 Copy Text for Partner"
  }
};

function encodeGiftPayload(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeGiftPayload(str) {
  try {
    let b64 = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || !parsed.from || !parsed.to || !Array.isArray(parsed.dishes)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    MONETIZE_CONFIG,
    verifyLicenseCode,
    verifyGumroadLicense,
    DISHES_EN,
    EGGS_EN,
    VETO_ROASTS_EN,
    THEME_PACKS,
    GIFT_COUPON_PRESETS,
    UI_I18N,
    encodeGiftPayload,
    decodeGiftPayload
  };
}
