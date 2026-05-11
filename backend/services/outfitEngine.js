// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: outfitEngine.js

const db = require('../db');

// Basic color compatibility matrix - which colors pair well
const COLOR_HARMONY = {
  black: ['white', 'gray', 'red', 'blue', 'green', 'beige', 'brown', 'pink', 'yellow'],
  white: ['black', 'blue', 'red', 'gray', 'navy', 'green', 'pink', 'brown'],
  gray: ['black', 'white', 'blue', 'pink', 'red', 'navy'],
  navy: ['white', 'beige', 'gray', 'red', 'tan', 'pink'],
  blue: ['white', 'gray', 'beige', 'black', 'navy', 'tan'],
  red: ['black', 'white', 'navy', 'gray', 'beige'],
  green: ['black', 'white', 'beige', 'tan', 'brown'],
  beige: ['navy', 'black', 'white', 'brown', 'green', 'blue'],
  brown: ['white', 'beige', 'green', 'blue'],
  tan: ['navy', 'white', 'blue', 'green'],
  pink: ['white', 'gray', 'navy', 'black'],
  yellow: ['black', 'navy', 'white', 'gray'],
  purple: ['black', 'white', 'gray'],
  orange: ['navy', 'white', 'blue'],
};

const ALL_COLORS = Object.keys(COLOR_HARMONY);

// Returns a 0–1 score for how well two colors pair
function colorMatchScore(c1, c2) {
  if (!c1 || !c2) return 0.5;
  const a = c1.toLowerCase();
  const b = c2.toLowerCase();
  if (a === b) return 0.7; // monochrome - decent but not best
  const aMatches = COLOR_HARMONY[a] || [];
  if (aMatches.includes(b)) return 1.0;
  const bMatches = COLOR_HARMONY[b] || [];
  if (bMatches.includes(a)) return 1.0;
  return 0.4;
}

// Returns a 0–1 score for how well two formality levels match
function formalityMatchScore(f1, f2) {
  if (!f1 || !f2) return 0.5;
  if (f1 === f2) return 1.0;
  // Adjacent formality levels are okay
  const order = ['casual', 'business-casual', 'formal'];
  const i1 = order.indexOf(f1);
  const i2 = order.indexOf(f2);
  if (i1 < 0 || i2 < 0) return 0.5;
  return Math.abs(i1 - i2) === 1 ? 0.6 : 0.2;
}

// Load and parse the user's style profile from the database
function getStyleProfile(userId) {
  const row = db.prepare('SELECT * FROM style_profile WHERE user_id = ?').get(userId);
  if (!row) return { color_prefs: {}, category_prefs: {}, formality_prefs: {}, pattern_prefs: {} };
  return {
    color_prefs: JSON.parse(row.color_prefs || '{}'),
    category_prefs: JSON.parse(row.category_prefs || '{}'),
    formality_prefs: JSON.parse(row.formality_prefs || '{}'),
    pattern_prefs: JSON.parse(row.pattern_prefs || '{}'),
  };
}

// Calculate a score adjustment based on user's learned preferences
function preferenceBoost(item, profile) {
  let boost = 0;
  if (item.color && profile.color_prefs[item.color]) {
    boost += profile.color_prefs[item.color] * 0.05;
  }
  if (item.formality && profile.formality_prefs[item.formality]) {
    boost += profile.formality_prefs[item.formality] * 0.05;
  }
  if (item.pattern && profile.pattern_prefs[item.pattern]) {
    boost += profile.pattern_prefs[item.pattern] * 0.05;
  }
  return Math.max(-0.5, Math.min(0.5, boost));
}

// Score an outfit combination using color, formality, and preferences
function scoreOutfit(items, profile, occasion) {
  let totalScore = 0;
  let pairs = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const colorScore = colorMatchScore(items[i].color, items[j].color);
      const formalityScore = formalityMatchScore(items[i].formality, items[j].formality);
      totalScore += colorScore * 0.6 + formalityScore * 0.4;
      pairs++;
    }
  }
  let avgScore = pairs > 0 ? totalScore / pairs : 0.5;

  // Apply preference boosts
  items.forEach((item) => {
    avgScore += preferenceBoost(item, profile) / items.length;
  });

  // Occasion match
  if (occasion) {
    const allMatch = items.every((it) => !it.formality || it.formality === occasion || occasion === 'any');
    if (allMatch) avgScore += 0.1;
  }

  return Math.max(0, Math.min(1, avgScore));
}

// Generate and rank outfit combinations from the user's closet
function generateOutfits(userId, options = {}) {
  const { occasion = 'any', season, count = 5 } = options;
  const profile = getStyleProfile(userId);

  // Fetch all clothes, optionally filtered by season
  let sql = 'SELECT * FROM clothes WHERE user_id = ?';
  const params = [userId];
  if (season && season !== 'any') {
    sql += " AND (season = ? OR season = 'all')";
    params.push(season);
  }
  const allItems = db.prepare(sql).all(...params);
  allItems.forEach((it) => {
    try { it.tags = JSON.parse(it.tags || '[]'); } catch { it.tags = []; }
  });

  // Group by category
  const byCategory = {
    top: allItems.filter((i) => i.category === 'top'),
    bottom: allItems.filter((i) => i.category === 'bottom'),
    outerwear: allItems.filter((i) => i.category === 'outerwear'),
    shoes: allItems.filter((i) => i.category === 'shoes'),
    accessory: allItems.filter((i) => i.category === 'accessory'),
    dress: allItems.filter((i) => i.category === 'dress'),
  };

  // Generate combinations
  const outfits = [];
  const seen = new Set();
  const maxAttempts = count * 30;

  for (let attempt = 0; attempt < maxAttempts && outfits.length < count; attempt++) {
    let items = [];
    // Decide structure: dress-based or top+bottom
    const useDress = byCategory.dress.length > 0 && Math.random() < 0.3;
    if (useDress) {
      items.push(byCategory.dress[Math.floor(Math.random() * byCategory.dress.length)]);
    } else {
      if (byCategory.top.length === 0 || byCategory.bottom.length === 0) continue;
      items.push(byCategory.top[Math.floor(Math.random() * byCategory.top.length)]);
      items.push(byCategory.bottom[Math.floor(Math.random() * byCategory.bottom.length)]);
    }
    if (byCategory.shoes.length > 0) {
      items.push(byCategory.shoes[Math.floor(Math.random() * byCategory.shoes.length)]);
    }
    // 50% chance to add outerwear
    if (byCategory.outerwear.length > 0 && Math.random() < 0.5) {
      items.push(byCategory.outerwear[Math.floor(Math.random() * byCategory.outerwear.length)]);
    }
    // 30% chance to add accessory
    if (byCategory.accessory.length > 0 && Math.random() < 0.3) {
      items.push(byCategory.accessory[Math.floor(Math.random() * byCategory.accessory.length)]);
    }

    const key = items.map((i) => i.id).sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);

    const score = scoreOutfit(items, profile, occasion);
    outfits.push({
      id: `gen-${Date.now()}-${attempt}`,
      items,
      score,
      occasion,
      reason: explainOutfit(items, score),
    });
  }

  outfits.sort((a, b) => b.score - a.score);
  return outfits.slice(0, count);
}

// Build a human-readable reason string for an outfit
function explainOutfit(items, score) {
  const colors = [...new Set(items.map((i) => i.color).filter(Boolean))];
  const formality = items[0]?.formality || 'casual';
  if (score > 0.8) {
    return `${colors.slice(0, 3).join(', ')} - polished ${formality} combination`;
  } else if (score > 0.6) {
    return `${formality} look featuring ${colors.slice(0, 2).join(' and ')}`;
  } else {
    return `Bold combo - ${colors.slice(0, 2).join(' / ')}`;
  }
}

// Update style profile scores based on user feedback
function updateProfileFromFeedback(userId, items, rating) {
  const profile = getStyleProfile(userId);
  const delta = rating; // 1 or -1

  items.forEach((item) => {
    if (item.color) {
      profile.color_prefs[item.color] = (profile.color_prefs[item.color] || 0) + delta;
    }
    if (item.formality) {
      profile.formality_prefs[item.formality] = (profile.formality_prefs[item.formality] || 0) + delta;
    }
    if (item.pattern) {
      profile.pattern_prefs[item.pattern] = (profile.pattern_prefs[item.pattern] || 0) + delta;
    }
    if (item.category) {
      profile.category_prefs[item.category] = (profile.category_prefs[item.category] || 0) + delta;
    }
  });

  db.prepare(
    `UPDATE style_profile SET
      color_prefs = ?,
      category_prefs = ?,
      formality_prefs = ?,
      pattern_prefs = ?,
      updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`
  ).run(
    JSON.stringify(profile.color_prefs),
    JSON.stringify(profile.category_prefs),
    JSON.stringify(profile.formality_prefs),
    JSON.stringify(profile.pattern_prefs),
    userId
  );
}

// Sub-category options per clothing category
const SUB_CATEGORY_BY = {
  top: ['t-shirt', 'oxford shirt', 'sweater', 'polo shirt', 'henley', 'tank top', 'turtleneck', 'cardigan', 'blouse'],
  bottom: ['jeans', 'chinos', 'trousers', 'shorts', 'cargos', 'joggers', 'pleated trousers', 'skirt'],
  outerwear: ['jacket', 'blazer', 'trench coat', 'denim jacket', 'bomber jacket', 'puffer', 'overcoat'],
  shoes: ['sneakers', 'loafers', 'boots', 'oxfords', 'derby shoes', 'mules', 'sandals'],
  accessory: ['belt', 'watch', 'scarf', 'hat', 'sunglasses', 'tie', 'bag'],
  dress: ['midi dress', 'shirt dress', 'wrap dress', 'sundress'],
};

// Pick a sub-category suggestion biased by user's formality preference
function pickSubCategory(category, color, ownedSubs, profile) {
  const options = SUB_CATEGORY_BY[category] || ['piece'];
  // Avoid suggesting a sub-category they already own in this color.
  const fresh = options.filter((s) => !ownedSubs.has(`${s}|${color}`));
  const list = fresh.length ? fresh : options;
  // Lightly bias by formality preference
  const favoredFormality = Object.entries(profile.formality_prefs || {})
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  if (favoredFormality === 'formal') {
    const formalish = list.filter((s) => /(oxford|loafer|trouser|blazer|overcoat|derby|tie|midi)/i.test(s));
    if (formalish.length) return formalish[Math.floor(Math.random() * formalish.length)];
  }
  if (favoredFormality === 'casual') {
    const casualish = list.filter((s) => /(t-shirt|jean|sneaker|hoodie|tank|short|cargo|jogger|denim)/i.test(s));
    if (casualish.length) return casualish[Math.floor(Math.random() * casualish.length)];
  }
  return list[Math.floor(Math.random() * list.length)];
}

// Build a reason string explaining why this purchase is recommended
function reasonFor(category, color, unlocked, ownedColors, profile) {
  if (unlocked >= 8) {
    return `A ${color} ${category} would pair with ${unlocked} of your existing items — one of the highest-impact additions for your closet.`;
  }
  if (unlocked >= 4) {
    return `Adds ${unlocked} new outfit combinations with what you already own.`;
  }
  // Rarer-color pitch
  const isNeutral = ['black', 'white', 'gray', 'navy', 'beige'].includes(color);
  if (isNeutral && !ownedColors.has(color)) {
    return `You don't own anything in ${color} yet — a versatile neutral that pairs with most of your closet.`;
  }
  if (profile.color_prefs && profile.color_prefs[color] > 0) {
    return `You've liked outfits with ${color} before. This would extend that part of your wardrobe.`;
  }
  return `Adds variety to your ${category} options and would unlock ${unlocked} fresh combinations.`;
}

// Count how many good outfits a hypothetical new item would unlock
function countUnlockedOutfits(virtual, byCategory) {
  // Pair the virtual item with every reasonable counterpart and count high-score pairings.
  const partnersByVirtualCat = {
    top: ['bottom', 'shoes', 'outerwear'],
    bottom: ['top', 'shoes', 'outerwear'],
    outerwear: ['top', 'bottom', 'shoes'],
    shoes: ['top', 'bottom'],
    accessory: ['top', 'bottom'],
    dress: ['shoes', 'outerwear'],
  };
  const cats = partnersByVirtualCat[virtual.category] || [];
  let unlocked = 0;
  cats.forEach((cat) => {
    (byCategory[cat] || []).forEach((real) => {
      const score = colorMatchScore(virtual.color, real.color);
      if (score >= 0.7) unlocked++;
    });
  });
  return unlocked;
}

// Suggest items to buy that would unlock the most new outfits
function suggestPurchases(userId, options = {}) {
  const limit = options.limit || 6;
  const profile = getStyleProfile(userId);
  const allItems = db.prepare('SELECT * FROM clothes WHERE user_id = ?').all(userId);

  // Onboarding: empty closet
  if (allItems.length === 0) {
    return [
      { category: 'top', sub_category: 't-shirt', color: 'white', reason: 'Start with versatile basics — white tees go with anything.', potential_outfits: 0 },
      { category: 'bottom', sub_category: 'jeans', color: 'blue', reason: 'A reliable foundation piece for casual outfits.', potential_outfits: 0 },
      { category: 'shoes', sub_category: 'sneakers', color: 'white', reason: 'White sneakers pair with virtually everything.', potential_outfits: 0 },
      { category: 'outerwear', sub_category: 'jacket', color: 'navy', reason: 'A neutral jacket layers over almost any outfit.', potential_outfits: 0 },
    ];
  }

  // Build context
  const byCategory = {
    top: allItems.filter((i) => i.category === 'top'),
    bottom: allItems.filter((i) => i.category === 'bottom'),
    outerwear: allItems.filter((i) => i.category === 'outerwear'),
    shoes: allItems.filter((i) => i.category === 'shoes'),
    accessory: allItems.filter((i) => i.category === 'accessory'),
    dress: allItems.filter((i) => i.category === 'dress'),
  };
  const ownedColors = new Set(allItems.map((i) => i.color).filter(Boolean));
  const ownedSubs = new Set(
    allItems.map((i) => `${(i.sub_category || '').toLowerCase()}|${(i.color || '').toLowerCase()}`)
  );

  // Generate every (category, color) candidate and score it
  const categories = Object.keys(byCategory);
  const candidates = [];
  for (const cat of categories) {
    for (const color of ALL_COLORS) {
      const virtual = { category: cat, color };
      const unlocked = countUnlockedOutfits(virtual, byCategory);

      // Score combines: outfits unlocked, category gap, neutral-color preference,
      // and learned color preference.
      let score = unlocked;

      // Bonus if user has zero or one of this category
      if (byCategory[cat].length === 0) score += 6;
      else if (byCategory[cat].length === 1) score += 2;

      // Bonus for owning no item in this color yet
      if (!ownedColors.has(color)) score += 1.5;

      // Strong bonus for missing neutrals
      if (['black', 'white', 'gray', 'navy', 'beige'].includes(color) && !ownedColors.has(color)) {
        score += 3;
      }

      // Color preference learned from feedback
      const colorPref = profile.color_prefs?.[color] || 0;
      score += Math.max(-3, Math.min(3, colorPref * 0.5));

      // Penalize categories the user dislikes (negative pref)
      const catPref = profile.category_prefs?.[cat] || 0;
      score += Math.max(-3, Math.min(3, catPref * 0.3));

      // Slight penalty for accessories (less essential)
      if (cat === 'accessory') score -= 1;
      // Slight penalty for dress since not everyone wears them
      if (cat === 'dress' && byCategory.dress.length === 0) score -= 2;

      // Tiny tiebreaker so suggestions feel fresh between calls
      score += Math.random() * 0.4;

      candidates.push({
        category: cat,
        color,
        score,
        unlocked,
      });
    }
  }

  // Take the top N, but enforce some category diversity so we don't return
  // 6 different "tops" — at most 2 per category.
  candidates.sort((a, b) => b.score - a.score);
  const used = {};
  const picks = [];
  for (const c of candidates) {
    used[c.category] = used[c.category] || 0;
    if (used[c.category] >= 2) continue;
    picks.push(c);
    used[c.category]++;
    if (picks.length >= limit) break;
  }

  // Fill out with details
  return picks.map((p) => ({
    category: p.category,
    color: p.color,
    sub_category: pickSubCategory(p.category, p.color, ownedSubs, profile),
    potential_outfits: p.unlocked,
    reason: reasonFor(p.category, p.color, p.unlocked, ownedColors, profile),
  }));
}

module.exports = { generateOutfits, updateProfileFromFeedback, suggestPurchases, getStyleProfile };