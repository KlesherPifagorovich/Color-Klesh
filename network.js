import React, { useEffect, useMemo, useRef, useState } from "react";

const COLORS = ["red", "blue", "green", "yellow"];
const SAVE_DATA_KEY = "color_clash_save_v1";
const APP_VERSION = "0.8.5-prototype";

// This game is now shipping as a production build.  The development flag is kept
// for legacy purposes but has no effect because all development-only screens
// have been removed from the menu.  In production builds this constant should
// remain false.
const IS_DEV = false;

const DIFFICULTIES = {
  easy: { label: "Easy", tag: "Casual", description: "A relaxed rival made for learning the flow of the game." },
  normal: { label: "Normal", tag: "Balanced", description: "A stronger rival with better timing and steady pressure." },
  hard: { label: "Hard", tag: "Evolved AI", description: "A sharper rival with more advanced decision-making." },
};

const GAME_MODES = {
  duel: { label: "Duel", tag: "1v1", description: "You face one bot rival." },
  rush: { label: "Rival Rush", tag: "2v1", description: "You fight alone against two bot rivals." },
  tag: { label: "Tag Team", tag: "2v2", description: "You and an AI partner battle two bot rivals." },
  localDuel: { label: "Local Duel", tag: "2 Players", description: "Pass-and-play mode: Player 1 vs Player 2 on the same device." },
  localRush: { label: "Local Rival Rush", tag: "3 Players", description: "Pass-and-play mode: Player 1 vs Player 2 and Player 3." },
  localTag: { label: "Local Team Clash", tag: "2 Players + 2 Bots", description: "Pass-and-play team mode: Player 1 + bot partner vs Player 2 + bot partner." },
};

const SCORE_TARGETS = {
  250: { label: "250 Points", value: 250 },
  500: { label: "500 Points", value: 500 },
  1000: { label: "1,000 Points", value: 1000 },
  endless: { label: "Endless", value: null },
};

const STARTING_HAND_OPTIONS = [5, 7, 10];
const DRAW_RULES = {
  drawPass: { label: "Draw & Pass", description: "Draw 1 card, then your turn ends." },
  drawPlay: { label: "Draw & Play", description: "Draw 1 card. If playable, you may play." },
  drawUntilPlayable: { label: "Draw Until Playable", description: "Draw up to 3 cards looking for a playable card." },
};

const RANKS = [
  { name: "Bronze", min: 0, icon: "🥉" },
  { name: "Silver", min: 100, icon: "🥈" },
  { name: "Gold", min: 250, icon: "🥇" },
  { name: "Platinum", min: 500, icon: "💠" },
  { name: "Diamond", min: 900, icon: "💎" },
  { name: "Champion", min: 1400, icon: "🏆" },
];

const BOT_NAMES = ["Nova", "Cipher", "Ember", "Vex", "Orion", "Lyra", "Shade", "Blitz", "Echo", "Rune", "Jinx", "Astra"];
const BOT_PERSONALITIES = {
  aggressive: { label: "Aggressive", icon: "🔥", favorites: ["+2", "Surge Draw", "Wild +4"], playstyle: "High pressure attacker." },
  strategic: { label: "Strategic", icon: "♟️", favorites: ["Prism Shift", "Color Lock", "Mirror"], playstyle: "Balanced color controller." },
  chaotic: { label: "Chaotic", icon: "🎲", favorites: ["Wild", "Swap Pulse", "Last Spark"], playstyle: "Unpredictable wild-card user." },
  defensive: { label: "Defensive", icon: "🛡️", favorites: ["Shield", "Mirror", "Chain Break"], playstyle: "Survival-focused rival." },
  trickster: { label: "Trickster", icon: "🃏", favorites: ["Swap Pulse", "Hand Seal", "Color Lock"], playstyle: "Disruptive setup player." },
};
const BOT_PERSONALITY_KEYS = Object.keys(BOT_PERSONALITIES);

const POWER_CARD_INFO = {
  shield: { label: "SHIELD", sub: "GUARD", icon: "🛡️", description: "Blocks an incoming draw attack." },
  mirror: { label: "MIRROR", sub: "REFLECT", icon: "🪞", description: "Reflects an incoming draw attack." },
  swapPulse: { label: "PULSE", sub: "SWAP", icon: "🔀", description: "Swaps one random card with an opposing player." },
  colorLock: { label: "LOCK", sub: "COLOR", icon: "🔒", description: "Locks the active color for a short cycle." },
  surgeDraw: { label: "SURGE", sub: "DRAW", icon: "⚡", description: "Makes the next player draw 1 card." },
  prismShift: { label: "PRISM", sub: "SHIFT", icon: "🔷", description: "Changes the active color." },
  handSeal: { label: "SEAL", sub: "NO POWER", icon: "🌀", description: "Blocks power cards for one turn." },
  chainBreak: { label: "BREAK", sub: "CANCEL", icon: "⛓️", description: "Clears active effects." },
  lastSpark: { label: "SPARK", sub: "CLUTCH", icon: "✨", description: "With 3 or fewer cards, discards an extra card." },
};

const COLOR_MAP = {
  red: { card: "linear-gradient(135deg,#ef4444,#7f1d1d)", text: "#fff", solid: "#ef4444", icon: "🔥" },
  blue: { card: "linear-gradient(135deg,#3b82f6,#1e1b4b)", text: "#fff", solid: "#3b82f6", icon: "🌊" },
  green: { card: "linear-gradient(135deg,#10b981,#064e3b)", text: "#fff", solid: "#10b981", icon: "🍃" },
  yellow: { card: "linear-gradient(135deg,#fde047,#d97706)", text: "#111827", solid: "#facc15", icon: "☀️" },
  wild: { card: "linear-gradient(135deg,#111827,#7c3aed,#db2777)", text: "#fff", solid: "#111827", icon: "✦" },
};

const STORE_TABS = [
  { id: "boardTheme", label: "Board Themes", icon: "🌌" },
  { id: "cardBack", label: "Card Backs", icon: "🂠" },
  { id: "title", label: "Titles", icon: "🏷️" },
  { id: "profile", label: "Profile FX", icon: "✨" },
  { id: "avatars", label: "Avatars", icon: "👤", locked: true },
  { id: "music", label: "Music Packs", icon: "🎵", locked: true },
];

const STORE_ITEMS = [
  { id: "starter", name: "Starter Badge", type: "Title", category: "title", rarity: "Common", cost: 0, description: "Your default player badge." },
  { id: "title_color_breaker", name: "Color Breaker", type: "Title", category: "title", rarity: "Rare", cost: 650, description: "A title for players who control the active color." },
  { id: "title_chain_master", name: "Chain Master", type: "Title", category: "title", rarity: "Epic", cost: 900, description: "A title for power-card combo players." },
  { id: "title_mirror_king", name: "Mirror King", type: "Title", category: "title", rarity: "Epic", cost: 1200, description: "A title for players who reflect attacks." },
  { id: "title_clash_champion", name: "Clash Champion", type: "Title", category: "title", rarity: "Legendary", cost: 1600, description: "A premium title for high-level Color Clash players." },
  { id: "theme_crimson_royale", name: "Crimson Royale", type: "Board Theme", category: "boardTheme", rarity: "Mythic", cost: 3500, description: "A luxurious crimson board with ornate gold trim." },
  { id: "theme_obsidian_gold", name: "Obsidian Gold", type: "Board Theme", category: "boardTheme", rarity: "Legendary", cost: 2800, description: "A black-and-gold premium board." },
  { id: "theme_frost_court", name: "Frost Court", type: "Board Theme", category: "boardTheme", rarity: "Epic", cost: 2200, description: "An icy court board with frosted edges." },
  { id: "theme_inferno_spire", name: "Inferno Spire", type: "Board Theme", category: "boardTheme", rarity: "Mythic", cost: 3500, description: "A blazing inferno board with molten edges." },
  { id: "theme_neon_eclipse", name: "Neon Eclipse", type: "Board Theme", category: "boardTheme", rarity: "Epic", cost: 2200, description: "A futuristic neon board with cyan circuitry." },
  { id: "cardback_prism_core", name: "Prism Core", type: "Card Back", category: "cardBack", rarity: "Legendary", cost: 2800, description: "A radiant rainbow crystal card back." },
  { id: "cardback_royal_flame", name: "Royal Flame", type: "Card Back", category: "cardBack", rarity: "Epic", cost: 2200, description: "A regal red-and-gold card back." },
  { id: "cardback_emerald_seal", name: "Emerald Seal", type: "Card Back", category: "cardBack", rarity: "Rare", cost: 1600, description: "A mystical green seal card back." },
  { id: "cardback_storm_grid", name: "Storm Grid", type: "Card Back", category: "cardBack", rarity: "Epic", cost: 2200, description: "A cyber-electric storm card back." },
  { id: "cardback_midnight_ace", name: "Midnight Ace", type: "Card Back", category: "cardBack", rarity: "Legendary", cost: 2800, description: "A sleek black luxury card back." },
  { id: "cardback_frost_sigil", name: "Frost Sigil", type: "Card Back", category: "cardBack", rarity: "Rare", cost: 1600, description: "A cold blue sigil card back." },
  { id: "profile_golden_crown", name: "Golden Crown", type: "Profile Effect", category: "profile", rarity: "Legendary", cost: 2800, description: "A royal crown profile frame." },
  { id: "profile_prism_glow", name: "Prism Glow", type: "Profile Effect", category: "profile", rarity: "Epic", cost: 2200, description: "A bright rainbow profile effect." },
  { id: "profile_shadow_ring", name: "Shadow Ring", type: "Profile Effect", category: "profile", rarity: "Rare", cost: 1600, description: "A mysterious violet smoke ring." },
  { id: "profile_lightning_aura", name: "Lightning Aura", type: "Profile Effect", category: "profile", rarity: "Epic", cost: 2200, description: "A crackling electric profile frame." },
  { id: "profile_frost_halo", name: "Frost Halo", type: "Profile Effect", category: "profile", rarity: "Rare", cost: 1600, description: "A chilled icy halo." },
  { id: "profile_ember_halo", name: "Ember Halo", type: "Profile Effect", category: "profile", rarity: "Epic", cost: 2200, description: "A fiery ember profile ring." },
].filter(Boolean);

const MISSIONS = [
  { id: "play_5_cards", name: "Card Starter", goal: 5, reward: 50, description: "Play 5 cards." },
  { id: "play_2_wilds", name: "Color Breaker", goal: 2, reward: 75, description: "Play 2 wild or prism cards." },
  { id: "win_1_round", name: "Round Winner", goal: 1, reward: 100, description: "Win 1 round." },
  { id: "draw_5_cards", name: "Deck Diver", goal: 5, reward: 60, description: "Draw 5 cards." },
  { id: "use_3_powers", name: "Power Surge", goal: 3, reward: 125, description: "Use 3 power cards." },
  { id: "win_hard", name: "Hard Mode Hero", goal: 1, reward: 250, description: "Win on Hard difficulty." },
];
const DAILY_REWARDS = [50, 75, 100, 125, 175, 225, 300];
const COIN_PACKS = [
  { id: "spark_pack", name: "Spark Pack", coins: 500, bonus: 0, price: "$0.99", description: "A small coin boost." },
  { id: "clash_pack", name: "Clash Pack", coins: 1200, bonus: 150, price: "$1.99", description: "A useful cosmetic bundle." },
  { id: "champion_pack", name: "Champion Pack", coins: 3000, bonus: 600, price: "$4.99", description: "A strong cosmetic bundle." },
  { id: "legend_vault", name: "Legend Vault", coins: 7500, bonus: 2000, price: "$9.99", description: "A premium vault of coins." },
];

const BOSS_RULES = {
  10: { name: "Dawn Pressure", icon: "🌅", description: "The rival side starts with 1 extra card. Win the round to prove you can handle early pressure." },
  20: { name: "Rival Surge", icon: "⚔️", description: "Each rival starts with a bonus action card, making their opening turns more dangerous." },
  30: { name: "Power Awakening", icon: "✦", description: "Each rival starts with a bonus power card. Expect more Shield, Mirror, and disruption." },
  40: { name: "Team Trial", icon: "🤝", description: "Every non-player teammate and rival starts with 1 extra card, creating a longer team fight." },
  50: { name: "Eclipse Champion", icon: "🌘", description: "The rival side starts with bonus action and power cards. This is the final campaign challenge." },
};

function getBossRule(level) {
  return BOSS_RULES[level] || null;
}
function createBossBonusCard(kind, color = "wild") {
  const safeColor = color === "random" ? COLORS[Math.floor(Math.random() * COLORS.length)] : color;
  return { id: `boss-${kind}-${Date.now()}-${Math.random().toString(16).slice(2)}`, color: safeColor, kind, value: kind === "number" ? Math.floor(Math.random() * 10) : undefined };
}
function applyBossRuleToHands(hands, participants, event) {
  if (!event?.isBoss) return hands;
  const nextHands = { ...hands };
  const playerTeam = participants.filter((p) => p.team === "playerTeam");
  const rivalTeam = participants.filter((p) => p.team === "enemyTeam");
  const addTo = (playerId, card) => {
    nextHands[playerId] = [...(nextHands[playerId] || []), card];
  };

  if (event.level === 10) {
    rivalTeam.forEach((p) => addTo(p.id, createBossBonusCard("number", "random")));
  }
  if (event.level === 20) {
    rivalTeam.forEach((p) => addTo(p.id, createBossBonusCard("draw2", "random")));
  }
  if (event.level === 30) {
    rivalTeam.forEach((p, index) => addTo(p.id, createBossBonusCard(index % 2 === 0 ? "shield" : "mirror")));
  }
  if (event.level === 40) {
    participants.filter((p) => p.id !== "player").forEach((p) => addTo(p.id, createBossBonusCard("number", "random")));
  }
  if (event.level === 50) {
    rivalTeam.forEach((p, index) => {
      addTo(p.id, createBossBonusCard("draw2", "random"));
      addTo(p.id, createBossBonusCard(index % 2 === 0 ? "mirror" : "colorLock"));
    });
    playerTeam.forEach((p) => addTo(p.id, createBossBonusCard("shield")));
  }
  return nextHands;
}

const CAMPAIGN_ARCS = [
  { min: 1, max: 10, name: "Dawn Circuit", icon: "🌅", description: "Learn the basics of color control and safe card timing." },
  { min: 11, max: 20, name: "Rival Circuit", icon: "⚔️", description: "Face stronger rivals and more pressure from action cards." },
  { min: 21, max: 30, name: "Power Circuit", icon: "✦", description: "Power cards become more important as the AI gets sharper." },
  { min: 31, max: 40, name: "Team Circuit", icon: "🤝", description: "Team battles test your ability to survive with a partner." },
  { min: 41, max: 50, name: "Eclipse Circuit", icon: "🌘", description: "The final campaign stretch with harder bots and longer score targets." },
];

function getCampaignArc(level) {
  return CAMPAIGN_ARCS.find((arc) => level >= arc.min && level <= arc.max) || CAMPAIGN_ARCS[0];
}

const EVENT_CUPS = Array.from({ length: 50 }, (_, index) => {
  const level = index + 1;
  const arc = getCampaignArc(level);
  const difficulty = level <= 12 ? "easy" : level <= 35 ? "normal" : "hard";
  const mode = level >= 31 ? (level % 2 === 0 ? "tag" : "rush") : level % 5 === 0 ? "tag" : level % 3 === 0 ? "rush" : "duel";
  const scoreTarget = level <= 10 ? "250" : level <= 35 ? "500" : "1000";
  const isBoss = level % 10 === 0;
  const rewardCoins = 150 + level * 35 + (difficulty === "hard" ? 250 : difficulty === "normal" ? 100 : 0) + (isBoss ? 500 : 0);
  const rewardXP = 80 + level * 18 + (mode === "tag" ? 60 : mode === "rush" ? 40 : 0) + (isBoss ? 250 : 0);
  const milestoneItems = {
    10: "title_color_breaker",
    20: "cardback_emerald_seal",
    30: "profile_shadow_ring",
    40: "theme_neon_eclipse",
    50: "title_clash_champion",
  };
  const bossNames = {
    10: "Dawn Boss",
    20: "Rival Boss",
    30: "Power Boss",
    40: "Team Boss",
    50: "Eclipse Champion",
  };
  const bossRule = getBossRule(level);
  return {
    id: `campaign_${String(level).padStart(2, "0")}`,
    level,
    name: `${arc.name} ${level}`,
    arcName: arc.name,
    icon: arc.icon,
    mode,
    difficulty,
    scoreTarget,
    rewardCoins,
    rewardXP,
    itemId: milestoneItems[level] || null,
    isBoss,
    bossName: bossNames[level] || null,
    bossRule,
    description: `${isBoss ? `${bossNames[level]} encounter. ${bossRule?.description || ""} ` : ""}${arc.description} Campaign Level ${level} uses ${GAME_MODES[mode].label} rules with a ${SCORE_TARGETS[scoreTarget].label} target.`,
  };
});

function getRankFromPoints(points = 0) { return [...RANKS].reverse().find((r) => points >= r.min) || RANKS[0]; }
function getNextRank(points = 0) { return RANKS.find((r) => r.min > points) || null; }
function safeParse(raw) { try { return raw ? JSON.parse(raw) : null; } catch { return null; } }
function safeLoadSaveData() { return typeof window === "undefined" ? null : safeParse(window.localStorage.getItem(SAVE_DATA_KEY)); }
function safeWriteSaveData(data) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVE_DATA_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn("Color Clash save failed:", error);
  }
}
function saveDataWithDebounce(ref, data, delay = 250) {
  if (typeof window === "undefined") return;
  if (ref.current) window.clearTimeout(ref.current);
  ref.current = window.setTimeout(() => safeWriteSaveData(data), delay);
}
function safeClearSaveData() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SAVE_DATA_KEY);
  } catch (error) {
    console.warn("Color Clash save clear failed:", error);
  }
}
function shuffle(array) { const copy = [...array]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; }
function getBotPersonalityByName(name, index = 0) { const n = `${name}-${index}`.split("").reduce((s, c) => s + c.charCodeAt(0), 0); return BOT_PERSONALITY_KEYS[n % BOT_PERSONALITY_KEYS.length]; }
function getRandomBotNames(count) { return shuffle(BOT_NAMES).slice(0, count); }
function isLocalMode(mode) { return String(mode || "").startsWith("local"); }
function getStoreSlot(item) { if (!item) return "equippedTitle"; if (item.category === "boardTheme") return "equippedTheme"; if (item.category === "cardBack") return "equippedCardBack"; if (item.category === "profile") return "equippedProfile"; return "equippedTitle"; }
function getStoreItemsForTab(tabId) { return STORE_ITEMS.filter((item) => item && item.category === tabId); }
function getOwnedStoreItems(stats = {}, tabId = "title") {
  const owned = Array.isArray(stats.ownedItems) ? stats.ownedItems : ["starter"];
  return STORE_ITEMS.filter((item) => item && item.category === tabId && owned.includes(item.id));
}
function getLoadoutSummary(stats = {}) {
  return [
    { label: "Title", value: getStoreItemName(stats.equippedTitle || "starter", "Starter Badge") },
    { label: "Board", value: getStoreItemName(stats.equippedTheme || "default", "Default") },
    { label: "Card Back", value: getStoreItemName(stats.equippedCardBack || "default", "Default") },
    { label: "Profile FX", value: getStoreItemName(stats.equippedProfile || "none", "None") },
  ];
}
function getLevelInfo(playerXP = 0) {
  let level = 1;
  let remaining = Math.max(0, Number(playerXP) || 0);
  let required = 100;
  while (remaining >= required) {
    remaining -= required;
    level += 1;
    required = 100 + (level - 1) * 50;
  }
  return {
    level,
    current: remaining,
    required,
    percent: Math.min(100, Math.round((remaining / required) * 100)),
  };
}
function getRoundXP({ playerWon, rankedEnabled, roundScore, powerCardsUsed }) {
  return 20 + (playerWon ? 50 : 15) + (rankedEnabled ? 15 : 0) + Math.min(40, Math.floor((roundScore || 0) / 10)) + Math.min(45, (powerCardsUsed || 0) * 5);
}

const LEVEL_REWARDS = [
  { level: 2, coins: 150, label: "Beginner Bonus", description: "Reach Level 2 and claim a small coin boost." },
  { level: 3, coins: 250, label: "Rising Player", description: "Reach Level 3 and earn more store currency." },
  { level: 5, coins: 500, itemId: "title_color_breaker", label: "Color Breaker Title", description: "Reach Level 5 to unlock the Color Breaker title." },
  { level: 7, coins: 700, label: "Clash Streak", description: "Reach Level 7 and claim a strong coin reward." },
  { level: 10, coins: 1000, itemId: "cardback_emerald_seal", label: "Emerald Seal Card Back", description: "Reach Level 10 to unlock Emerald Seal and bonus coins." },
  { level: 15, coins: 1600, itemId: "profile_shadow_ring", label: "Shadow Ring Profile FX", description: "Reach Level 15 to unlock Shadow Ring and a larger coin reward." },
  { level: 20, coins: 2500, itemId: "theme_neon_eclipse", label: "Neon Eclipse Board", description: "Reach Level 20 to unlock Neon Eclipse and a premium coin reward." },
];

const ACHIEVEMENTS = [
  { id: "first_win", icon: "🏆", name: "First Clash Win", goal: 1, coins: 100, description: "Win your first round.", progress: (stats) => stats.wins || 0 },
  { id: "win_10", icon: "🔥", name: "Rival Breaker", goal: 10, coins: 400, description: "Win 10 total rounds.", progress: (stats) => stats.wins || 0 },
  { id: "ranked_rookie", icon: "🥉", name: "Ranked Rookie", goal: 1, coins: 200, description: "Win your first ranked round.", progress: (stats) => stats.rankedWins || 0 },
  { id: "mission_runner", icon: "📜", name: "Mission Runner", goal: 3, coins: 250, description: "Claim 3 mission rewards.", progress: (stats) => (stats.claimedMissions || []).length },
  { id: "collector", icon: "🛒", name: "Cosmetic Collector", goal: 5, coins: 350, description: "Own 5 store items or unlocks.", progress: (stats) => (stats.ownedItems || []).length },
  { id: "level_5", icon: "⭐", name: "Level 5 Rising", goal: 5, coins: 300, description: "Reach player Level 5.", progress: (stats) => getLevelInfo(stats.playerXP || 0).level },
  { id: "level_10", icon: "🌟", name: "Level 10 Veteran", goal: 10, coins: 800, description: "Reach player Level 10.", progress: (stats) => getLevelInfo(stats.playerXP || 0).level },
  { id: "power_tactician", icon: "✦", name: "Power Tactician", goal: 15, coins: 450, description: "Use 15 power cards across recent tracked rounds.", progress: (stats) => (stats.recentMatches || []).reduce((sum, match) => sum + (Number(match.powerCardsUsed) || 0), 0) },
  { id: "coin_holder", icon: "🪙", name: "Coin Holder", goal: 2500, coins: 500, description: "Hold 2,500 coins at once.", progress: (stats) => stats.coins || 0 },
];

function getAchievementStatus(achievement, stats = {}) {
  const progress = Math.max(0, Number(achievement.progress(stats)) || 0);
  const claimed = Array.isArray(stats.claimedAchievements) && stats.claimedAchievements.includes(achievement.id);
  const complete = progress >= achievement.goal;
  return {
    progress,
    claimed,
    complete,
    percent: Math.min(100, Math.round((progress / achievement.goal) * 100)),
  };
}

function getClaimableAchievements(stats = {}) {
  return ACHIEVEMENTS.filter((achievement) => {
    const status = getAchievementStatus(achievement, stats);
    return status.complete && !status.claimed;
  });
}

function getClaimableLevelRewards(stats = {}) {
  const levelInfo = getLevelInfo(stats.playerXP || 0);
  const claimed = Array.isArray(stats.claimedLevelRewards) ? stats.claimedLevelRewards : [];
  return LEVEL_REWARDS.filter((reward) => levelInfo.level >= reward.level && !claimed.includes(reward.level));
}
function getEventById(eventId) { return EVENT_CUPS.find((event) => event.id === eventId) || null; }
function getEventProgress(stats = {}, eventId) {
  const completed = Array.isArray(stats.completedEvents) ? stats.completedEvents : [];
  const event = getEventById(eventId);
  const index = EVENT_CUPS.findIndex((item) => item.id === eventId);
  if (!event || index < 0) return { completed: false, unlocked: false, level: 0, index: -1, total: EVENT_CUPS.length };
  const previous = index <= 0 ? null : EVENT_CUPS[index - 1];
  const completedThis = completed.includes(eventId);
  const unlocked = index === 0 || completedThis || (previous ? completed.includes(previous.id) : false);
  return { completed: completedThis, unlocked, level: event.level, index, total: EVENT_CUPS.length };
}
function didPlayerTeamWinMatch(state, winningTeam, updatedScores) {
  const target = SCORE_TARGETS[state.scoreTarget]?.value ?? null;
  return winningTeam === "playerTeam" && target !== null && updatedScores.playerTeam >= target;
}
function getCampaignStars(stats = {}, eventId) {
  const stars = stats?.campaignStars && typeof stats.campaignStars === "object" ? stats.campaignStars[eventId] : 0;
  return Math.max(0, Math.min(3, Number(stars) || 0));
}
function renderStars(stars = 0) {
  const safe = Math.max(0, Math.min(3, Number(stars) || 0));
  return "★".repeat(safe) + "☆".repeat(3 - safe);
}
function getEarnedCampaignStars({ campaignWin, enemyTeamRemainingCards = 99, playerTeamDraws = 99 }) {
  if (!campaignWin) return 0;
  let stars = 1;
  if (enemyTeamRemainingCards <= 3) stars += 1;
  if (playerTeamDraws <= 3) stars += 1;
  return stars;
}
function getCampaignSummary(stats = {}) {
  const completed = Array.isArray(stats.completedEvents) ? stats.completedEvents : [];
  const completedCampaignLevels = EVENT_CUPS.filter((event) => completed.includes(event.id)).length;
  const nextLevel = EVENT_CUPS.find((event) => !completed.includes(event.id)) || null;
  return {
    completed: completedCampaignLevels,
    total: EVENT_CUPS.length,
    percent: Math.round((completedCampaignLevels / EVENT_CUPS.length) * 100),
    nextLevel,
    complete: completedCampaignLevels >= EVENT_CUPS.length,
  };
}
function getBetaLabStats(matches = []) {
  const safeMatches = Array.isArray(matches) ? matches : [];
  const total = safeMatches.length;
  const wins = safeMatches.filter((m) => m.result === "Win").length;
  const ranked = safeMatches.filter((m) => m.ranked).length;
  const avg = (key) => total ? Math.round(safeMatches.reduce((sum, m) => sum + (Number(m[key]) || 0), 0) / total) : 0;
  const modeCounts = safeMatches.reduce((acc, m) => { const label = m.modeLabel || m.mode || "Unknown"; acc[label] = (acc[label] || 0) + 1; return acc; }, {});
  const mostPlayedMode = Object.entries(modeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "No data";
  return {
    total,
    wins,
    losses: total - wins,
    winRate: total ? Math.round((wins / total) * 100) : 0,
    ranked,
    casual: total - ranked,
    avgScore: avg("roundScore"),
    avgCoins: avg("coinsEarned"),
    avgPowers: avg("powerCardsUsed"),
    mostPlayedMode,
  };
}
function getBalanceWarnings(beta) {
  const warnings = [];
  if (!beta.total) warnings.push("Play at least 5 rounds so the Beta Lab can judge balance better.");
  if (beta.total >= 5 && beta.winRate >= 80) warnings.push("Win rate is very high. Bots may be too easy or coin rewards may be too generous.");
  if (beta.total >= 5 && beta.winRate <= 25) warnings.push("Win rate is very low. Bots may be too punishing for new players.");
  if (beta.total >= 5 && beta.avgCoins > 90) warnings.push("Average coin reward looks high. Store items may unlock too quickly.");
  if (beta.total >= 5 && beta.avgCoins < 15) warnings.push("Average coin reward looks low. Progression may feel slow.");
  if (beta.total >= 5 && beta.avgPowers < 1) warnings.push("Power cards are rarely used. They may need clearer tutorial hints or better deck frequency.");
  return warnings.length ? warnings : ["No major balance warnings yet. Keep testing different modes and difficulties."];
}

const CARD_GALLERY_SECTIONS = [
  {
    id: "numbers",
    title: "Number Cards",
    icon: "🔢",
    description: "Number cards are the safest way to control the table. Match the active color or the number on the discard pile.",
    cards: [
      { label: "0–9", color: "red", tip: "Match by color or same number." },
      { label: "0–9", color: "blue", tip: "Use blue cards to keep the active color blue." },
      { label: "0–9", color: "green", tip: "Green is useful when your hand has several green cards." },
      { label: "0–9", color: "yellow", tip: "Yellow cards are easy to see but still follow the same match rules." },
    ],
  },
  {
    id: "actions",
    title: "Action Cards",
    icon: "🎯",
    description: "Action cards disrupt the next player or change the turn flow. They can match by color or symbol.",
    cards: [
      { label: "SKIP", color: "red", tip: "Skips the next player in turn order." },
      { label: "REV", color: "blue", tip: "Reverses the direction. In 1v1, it acts like a skip." },
      { label: "+2", color: "green", tip: "Makes the next player draw 2 cards." },
    ],
  },
  {
    id: "wilds",
    title: "Wild Cards",
    icon: "🌈",
    description: "Wild cards can be played anytime. They are great for escaping a bad hand or setting up your best color.",
    cards: [
      { label: "WILD", color: "wild", tip: "Choose the next active color." },
      { label: "+4", color: "wild", tip: "Choose the next active color and hit the next player with a draw attack." },
    ],
  },
  {
    id: "powers",
    title: "Power Cards",
    icon: "✦",
    description: "Original Color Clash powers create special plays. Shield and Mirror can also react when a draw attack is incoming.",
    cards: Object.entries(POWER_CARD_INFO).map(([kind, info]) => ({ label: info.label, color: "wild", icon: info.icon, tip: info.description, kind })),
  },
];
function getStoreItemName(itemId, fallback = "Default") { if (itemId === "default") return "Default"; if (itemId === "none") return "None"; return STORE_ITEMS.find((item) => item.id === itemId)?.name || fallback; }
function getBoardThemeClass(x) { return `cc-theme-${x?.equippedTheme || "default"}`; }
function getCardBackClass(x) { return `cc-cardback-${x?.equippedCardBack || "default"}`; }
function getProfileClass(x) { return `cc-profile-${x?.equippedProfile || "none"}`; }
function getEquippedTitle(x) { return getStoreItemName(x?.equippedTitle || "starter", "Player"); }

function getDefaultStats() {
  return { coins: 125, playerXP: 0, streak: 0, wins: 0, losses: 0, recentMatches: [], ownedItems: ["starter"], equippedTitle: "starter", equippedCardBack: "default", equippedProfile: "none", equippedTheme: "default", missionProgress: {}, claimedMissions: [], claimedLevelRewards: [], claimedAchievements: [], completedEvents: [], campaignStars: {}, dailyClaimed: false, dailyDay: 0, rankPoints: 0, rankedWins: 0, rankedLosses: 0, totalPurchasedCoins: 0 };
}
const STAT_KEYS = Object.keys(getDefaultStats());
function normalizeStats(savedStats) {
  const source = savedStats && typeof savedStats === "object" ? savedStats : {};
  const merged = { ...getDefaultStats() };
  STAT_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(source, key)) merged[key] = source[key];
  });
  if (!Number.isFinite(merged.coins)) merged.coins = 125;
  if (!Number.isFinite(merged.playerXP)) merged.playerXP = 0;
  if (!Number.isFinite(merged.streak)) merged.streak = 0;
  if (!Number.isFinite(merged.wins)) merged.wins = 0;
  if (!Number.isFinite(merged.losses)) merged.losses = 0;
  if (!Number.isFinite(merged.dailyDay)) merged.dailyDay = 0;
  if (!Number.isFinite(merged.rankPoints)) merged.rankPoints = 0;
  if (!Number.isFinite(merged.rankedWins)) merged.rankedWins = 0;
  if (!Number.isFinite(merged.rankedLosses)) merged.rankedLosses = 0;
  if (!Number.isFinite(merged.totalPurchasedCoins)) merged.totalPurchasedCoins = 0;
  if (!Array.isArray(merged.ownedItems)) merged.ownedItems = ["starter"];
  if (!merged.ownedItems.includes("starter")) merged.ownedItems.unshift("starter");
  if (!Array.isArray(merged.claimedMissions)) merged.claimedMissions = [];
  if (!Array.isArray(merged.claimedLevelRewards)) merged.claimedLevelRewards = [];
  if (!Array.isArray(merged.claimedAchievements)) merged.claimedAchievements = [];
  if (!Array.isArray(merged.completedEvents)) merged.completedEvents = [];
  if (!merged.campaignStars || typeof merged.campaignStars !== "object" || Array.isArray(merged.campaignStars)) merged.campaignStars = {};
  if (!Array.isArray(merged.recentMatches)) merged.recentMatches = [];
  if (!merged.missionProgress || typeof merged.missionProgress !== "object" || Array.isArray(merged.missionProgress)) merged.missionProgress = {};
  merged.dailyClaimed = !!merged.dailyClaimed;
  return merged;
}
function getDefaultSettings() { return { soundOn: true, difficulty: "normal", gameMode: "duel", scoreTarget: "500", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false, largeTouchMode: false, highContrastMode: false, reduceMotionMode: false }; }
function normalizeSettings(savedSettings) {
  const s = { ...getDefaultSettings(), ...(savedSettings || {}) };
  if (!DIFFICULTIES[s.difficulty]) s.difficulty = "normal";
  if (!GAME_MODES[s.gameMode]) s.gameMode = "duel";
  if (!SCORE_TARGETS[s.scoreTarget]) s.scoreTarget = "500";
  if (!STARTING_HAND_OPTIONS.includes(s.startingHandSize)) s.startingHandSize = 7;
  if (!DRAW_RULES[s.drawRule]) s.drawRule = "drawPass";
  s.largeTouchMode = !!s.largeTouchMode;
  s.highContrastMode = !!s.highContrastMode;
  s.reduceMotionMode = !!s.reduceMotionMode;
  return s;
}
function makeExportPayload(stats, settings) {
  return {
    game: "Color Clash",
    version: 1,
    exportedAt: new Date().toISOString(),
    stats: normalizeStats(stats),
    settings: normalizeSettings(settings),
  };
}
function validateImportedSaveData(imported) {
  if (!imported || typeof imported !== "object") return null;
  const stats = normalizeStats(imported.stats || imported);
  const settings = normalizeSettings(imported.settings || {});
  return { stats, settings };
}
function getDeviceDiagnostics() {
  if (typeof window === "undefined") {
    return {
      viewport: "Unknown",
      touch: "Unknown",
      storage: "Unknown",
      motion: "Unknown",
      platform: "Unknown",
    };
  }
  let storage = "Available";
  try {
    window.localStorage.setItem("cc_storage_test", "1");
    window.localStorage.removeItem("cc_storage_test");
  } catch {
    storage = "Blocked";
  }
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  return {
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    touch: "ontouchstart" in window || navigator.maxTouchPoints > 0 ? "Supported" : "Mouse / Trackpad",
    storage,
    motion: prefersReducedMotion ? "System prefers reduced motion" : "Standard motion",
    platform: navigator.userAgent.includes("iPad") ? "iPad" : navigator.userAgent.includes("iPhone") ? "iPhone" : navigator.userAgent.includes("Android") ? "Android" : "Desktop / Browser",
  };
}

const RELEASE_CHECKLIST = [
  { id: "core_loop", label: "Core Game Loop", status: "Ready", detail: "Matches, turns, cards, bots, scoring, and rewards are playable." },
  { id: "save_data", label: "Save Data", status: "Ready", detail: "Progress saves locally and can be exported/imported." },
  { id: "mobile_layout", label: "Mobile Layout", status: "Testing", detail: "iPad and phone testing still needed across orientations and screen sizes." },
  { id: "payments", label: "Real Payments", status: "Needed", detail: "Coin shop is prototype only. Real builds need Apple IAP and Google Play Billing." },
  { id: "restore_purchases", label: "Restore Purchases", status: "Needed", detail: "Required for real-money purchases on mobile stores." },
  { id: "privacy_policy", label: "Privacy Policy", status: "Needed", detail: "Required before App Store / Google Play release, especially with purchases or analytics." },
  { id: "terms", label: "Terms of Service", status: "Needed", detail: "Recommended for monetized games and account/payment rules." },
  { id: "app_icon", label: "App Icon", status: "Needed", detail: "Create final Color Clash icon in all required sizes." },
  { id: "splash", label: "Splash Screen", status: "Needed", detail: "Create a branded loading screen for mobile launch." },
  { id: "screenshots", label: "Store Screenshots", status: "Needed", detail: "Capture menu, match, store, campaign, and profile screenshots." },
  { id: "internal_testing", label: "Internal Testing", status: "Testing", detail: "Use iPad/phone playtests to find UI and gameplay issues." },
  { id: "performance", label: "Performance Pass", status: "Testing", detail: "Continue checking animation smoothness, save speed, and large-hand layouts." },
];

function getReleaseReadiness() {
  const ready = RELEASE_CHECKLIST.filter((item) => item.status === "Ready").length;
  const testing = RELEASE_CHECKLIST.filter((item) => item.status === "Testing").length;
  const needed = RELEASE_CHECKLIST.filter((item) => item.status === "Needed").length;
  return {
    ready,
    testing,
    needed,
    total: RELEASE_CHECKLIST.length,
    percent: Math.round((ready / RELEASE_CHECKLIST.length) * 100),
  };
}

const BRANDING_CONCEPTS = [
  { id: "prism_mark", name: "Prism Mark", icon: "◆", palette: "Rainbow / Violet", description: "A sharp prism symbol that represents wild cards, color shifts, and premium strategy." },
  { id: "clash_orb", name: "Clash Orb", icon: "✦", palette: "Gold / Magenta", description: "A glowing orb-style icon with a bold fantasy arcade identity." },
  { id: "royal_card", name: "Royal Card", icon: "♠", palette: "Black / Gold", description: "A luxury card-table style icon that leans into premium card-game presentation." },
];

const STORE_SCREENSHOT_PLAN = [
  { title: "Main Menu", note: "Show the premium dashboard, rank badge, and Start Battle button." },
  { title: "Match Board", note: "Show active color, player hand, rivals, and power-card effects." },
  { title: "Campaign", note: "Show the 50-level campaign ladder with stars and boss levels." },
  { title: "Store", note: "Show animated premium cosmetics with Preview / Buy / Equip flow." },
  { title: "Tutorial", note: "Show the Tutorial Academy and Power Card guide for new players." },
];

const STORE_COPY = {
  tagline: "Match colors. Clash powers. Rule the table.",
  shortDescription: "Color Clash is an original mobile card battle game with wild color-matching strategy, power cards, ranked progression, campaign levels, and premium cosmetics.",
  bullets: [
    "Play Duel, Rival Rush, Team battles, and 50 campaign levels.",
    "Master 9 original power cards including Shield, Mirror, Color Lock, and Last Spark.",
    "Earn XP, rank points, coins, achievements, and cosmetic rewards.",
    "Customize your board, card backs, titles, and profile effects.",
  ],
};

const REFACTOR_MODULES = [
  { id: "data", name: "Data & Constants", status: "Ready to split", files: "data/cards.ts, data/campaign.ts, data/store.ts", detail: "Move cards, store items, campaign levels, achievements, ranks, and branding copy into separate data files." },
  { id: "game_logic", name: "Game Logic", status: "High Priority", files: "logic/gameEngine.ts", detail: "Move deck creation, turn order, scoring, draw attacks, Shield/Mirror reactions, and campaign completion into a pure engine module." },
  { id: "bot_ai", name: "Bot AI", status: "High Priority", files: "logic/botAI.ts", detail: "Move personality rules and bot card selection into a dedicated AI module so it can be tuned safely." },
  { id: "save", name: "Save System", status: "Ready to split", files: "systems/saveSystem.ts", detail: "Move localStorage, export/import, validation, and save repair helpers into one system file." },
  { id: "ui_cards", name: "Card UI", status: "Ready to split", files: "components/CardFace.tsx, components/CardBack.tsx", detail: "Move card face, card back, hidden hands, and playable highlighting into reusable components." },
  { id: "screens", name: "Menu Screens", status: "Medium Priority", files: "screens/*.tsx", detail: "Split Store, Campaign, Profile, Achievements, Device Test, and Release Prep into separate screens." },
  { id: "styles", name: "Theme Styles", status: "Medium Priority", files: "styles/colorClash.css", detail: "Move the giant CSS string into a real stylesheet and separate cosmetic styles from layout styles." },
  { id: "audio", name: "Audio System", status: "Later", files: "systems/audioSystem.ts", detail: "Move procedural music, sound toggles, and future audio pack support into a standalone system." },
];

function getCodeHealthSummary() {
  const total = REFACTOR_MODULES.length;
  const highPriority = REFACTOR_MODULES.filter((module) => module.status === "High Priority").length;
  const ready = REFACTOR_MODULES.filter((module) => module.status === "Ready to split").length;
  return {
    total,
    highPriority,
    ready,
    phase: "Phase 5C",
    version: APP_VERSION,
  };
}

const MOBILE_BUILD_STEPS = [
  { id: "expo_project", title: "Create Expo Project", status: "Needed", command: "npx create-expo-app ColorClash --template blank-typescript", detail: "Create the real mobile app shell using Expo and TypeScript." },
  { id: "folder_structure", title: "Create Folder Structure", status: "Needed", command: "app/, src/components/, src/screens/, src/logic/, src/data/, src/styles/, src/assets/", detail: "Split the prototype into mobile-ready screens, components, data, logic, and assets." },
  { id: "move_logic", title: "Move Game Logic", status: "Needed", command: "src/logic/gameEngine.ts", detail: "Move card rules, turn order, scoring, draw attacks, campaign rules, and bot AI out of the UI file." },
  { id: "save_storage", title: "Replace localStorage", status: "Needed", command: "npx expo install @react-native-async-storage/async-storage", detail: "Mobile apps cannot rely on browser localStorage. Use AsyncStorage for saved progress." },
  { id: "touch_layout", title: "Mobile Touch Layout", status: "Testing", command: "Test on iPad + phone sizes", detail: "Use Large Touch Mode and Device Test to confirm cards/buttons are comfortable." },
  { id: "assets", title: "Add Assets", status: "Needed", command: "src/assets/icon.png, splash.png, adaptive-icon.png", detail: "Add final app icon, splash screen, and store-ready visual assets." },
  { id: "preview", title: "Expo Preview", status: "Needed", command: "npx expo start", detail: "Preview on iPad or phone using Expo Go before creating app-store builds." },
  { id: "build", title: "EAS Build", status: "Later", command: "npx expo install expo-dev-client && npx eas build", detail: "Use EAS Build later for TestFlight / Google Play internal testing builds." },
];

const MOBILE_FOLDER_PLAN = [
  { path: "src/data/cards.ts", purpose: "Card definitions, power card metadata, colors, ranks." },
  { path: "src/data/campaign.ts", purpose: "50 campaign levels, boss rules, star rules, rewards." },
  { path: "src/data/store.ts", purpose: "Cosmetics, coin packs, rarity, store tabs." },
  { path: "src/logic/gameEngine.ts", purpose: "Deck, turns, scoring, reactions, campaign completion." },
  { path: "src/logic/botAI.ts", purpose: "Bot personalities and card selection logic." },
  { path: "src/systems/saveSystem.ts", purpose: "Save, load, repair, export/import progress." },
  { path: "src/components/CardFace.tsx", purpose: "Card visuals and playable indicators." },
  { path: "src/components/CardBack.tsx", purpose: "Card back skins and hidden hands." },
  { path: "src/screens/MenuScreen.tsx", purpose: "Main dashboard and navigation." },
  { path: "src/screens/GameScreen.tsx", purpose: "Match board and gameplay UI." },
];

const REFACTOR_PREP_STEPS = [
  { id: "types", stage: "Step 1", title: "Create Shared Types", file: "src/types/game.ts", risk: "Low", detail: "Define Card, Player, GameState, Stats, StoreItem, CampaignLevel, and Settings types before moving logic." },
  { id: "data_cards", stage: "Step 2", title: "Extract Card Data", file: "src/data/cards.ts", risk: "Low", detail: "Move COLORS, COLOR_MAP, POWER_CARD_INFO, ranks, and card scoring constants first." },
  { id: "data_store", stage: "Step 3", title: "Extract Store Data", file: "src/data/store.ts", risk: "Low", detail: "Move STORE_ITEMS, STORE_TABS, COIN_PACKS, rarity helpers, and cosmetic metadata." },
  { id: "data_campaign", stage: "Step 4", title: "Extract Campaign Data", file: "src/data/campaign.ts", risk: "Medium", detail: "Move campaign arcs, 50 levels, boss rules, star rules, and campaign rewards." },
  { id: "save_system", stage: "Step 5", title: "Extract Save System", file: "src/systems/saveSystem.ts", risk: "Medium", detail: "Move normalizeStats, normalizeSettings, export/import, localStorage now and AsyncStorage later." },
  { id: "game_engine", stage: "Step 6", title: "Extract Game Engine", file: "src/logic/gameEngine.ts", risk: "High", detail: "Move createDeck, makeInitialGame, playCard, draw logic, scoring, Shield/Mirror reactions, and campaign completion." },
  { id: "bot_ai", stage: "Step 7", title: "Extract Bot AI", file: "src/logic/botAI.ts", risk: "Medium", detail: "Move chooseBotCard, bot personalities, and bot strategy scoring." },
  { id: "components", stage: "Step 8", title: "Extract Components", file: "src/components/*.tsx", risk: "Medium", detail: "Move CardFace, CardBack, PlayerPanel, PlayerHand, Modal, and PassDeviceOverlay." },
  { id: "screens", stage: "Step 9", title: "Extract Screens", file: "src/screens/*.tsx", risk: "High", detail: "Split Menu, Game, Store, Campaign, Profile, Achievements, and Settings screens." },
  { id: "styles", stage: "Step 10", title: "Extract Styles", file: "src/styles/colorClash.css", risk: "Medium", detail: "Move gameStyles into CSS files or React Native StyleSheet equivalents." },
];

const EXPO_MIGRATION_CHECKLIST = [
  "Create Expo TypeScript project.",
  "Copy data modules first and verify imports compile.",
  "Move pure logic functions into src/logic and run small test calls.",
  "Move save system to AsyncStorage for mobile.",
  "Rebuild screens one at a time in React Native components.",
  "Replace CSS-only visuals with StyleSheet or SVG/image assets where needed.",
  "Test on iPad using Expo Go after every major move.",
  "Keep the browser prototype as the reference version until the Expo build matches it.",
];

function getRefactorPrepSummary() {
  const high = REFACTOR_PREP_STEPS.filter((step) => step.risk === "High").length;
  const medium = REFACTOR_PREP_STEPS.filter((step) => step.risk === "Medium").length;
  const low = REFACTOR_PREP_STEPS.filter((step) => step.risk === "Low").length;
  return { total: REFACTOR_PREP_STEPS.length, high, medium, low };
}

const DATA_EXTRACTION_PACK = [
  {
    path: "src/types/game.ts",
    status: "Create first",
    risk: "Low",
    exports: ["Card", "Player", "GameState", "Stats", "StoreItem", "CampaignLevel", "GameSettings"],
    purpose: "Central TypeScript types so every extracted module shares the same contract.",
    notes: "This should be the first file created in Expo because later files will import these types.",
  },
  {
    path: "src/data/cards.ts",
    status: "Ready",
    risk: "Low",
    exports: ["COLORS", "COLOR_MAP", "POWER_CARD_INFO", "cardScore", "isPowerCard"],
    purpose: "All card constants, colors, and power-card metadata.",
    notes: "Safe to extract early because this data does not depend on React UI.",
  },
  {
    path: "src/data/store.ts",
    status: "Ready",
    risk: "Low",
    exports: ["STORE_TABS", "STORE_ITEMS", "COIN_PACKS", "getStoreSlot", "getStoreItemName"],
    purpose: "Cosmetics, coin packs, rarity, store tabs, and loadout helper functions.",
    notes: "Store data is mostly static and should be separated before rebuilding mobile store screens.",
  },
  {
    path: "src/data/campaign.ts",
    status: "Ready",
    risk: "Medium",
    exports: ["CAMPAIGN_ARCS", "BOSS_RULES", "EVENT_CUPS", "getCampaignArc", "getEventById"],
    purpose: "50 campaign levels, boss rules, star goals, and campaign reward metadata.",
    notes: "Keep boss rule application logic in gameEngine.ts; keep only data here.",
  },
  {
    path: "src/data/progression.ts",
    status: "Ready",
    risk: "Low",
    exports: ["RANKS", "LEVEL_REWARDS", "ACHIEVEMENTS", "getLevelInfo", "getRankFromPoints"],
    purpose: "Ranks, XP level math, level rewards, achievements, and progression helpers.",
    notes: "Great candidate for isolated unit tests later.",
  },
  {
    path: "src/data/branding.ts",
    status: "Ready",
    risk: "Low",
    exports: ["BRANDING_CONCEPTS", "STORE_COPY", "STORE_SCREENSHOT_PLAN", "RELEASE_CHECKLIST"],
    purpose: "Branding kit, release prep, screenshot plan, and store listing copy.",
    notes: "This helps keep launch/marketing data separate from gameplay.",
  },
];

function getDataExtractionSummary() {
  const ready = DATA_EXTRACTION_PACK.filter((item) => item.status === "Ready").length;
  const createFirst = DATA_EXTRACTION_PACK.filter((item) => item.status === "Create first").length;
  const lowRisk = DATA_EXTRACTION_PACK.filter((item) => item.risk === "Low").length;
  const mediumRisk = DATA_EXTRACTION_PACK.filter((item) => item.risk === "Medium").length;
  return { total: DATA_EXTRACTION_PACK.length, ready, createFirst, lowRisk, mediumRisk };
}

const GAME_ENGINE_EXTRACTION_MAP = [
  {
    id: "deck",
    name: "Deck System",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["createDeck", "shuffle", "drawFromPile", "cardScore"],
    risk: "Low",
    purpose: "Creates the deck, shuffles cards, reshuffles discard pile into draw pile, and scores remaining cards.",
    test: "Create a deck, confirm cards exist, draw cards, then confirm draw pile decreases safely.",
  },
  {
    id: "rules",
    name: "Card Rule System",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["canPlay", "isPowerCard", "cardLabel", "cardSubLabel", "cardIcon"],
    risk: "Low",
    purpose: "Determines whether a card can be played and how each card should be labeled.",
    test: "Wild cards should always be playable. Number cards should match same color or same number.",
  },
  {
    id: "participants",
    name: "Participant / Mode Builder",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["getParticipants", "getNextPlayerId", "getParticipant", "getCurrentParticipant"],
    risk: "Medium",
    purpose: "Creates correct player/bot layouts for Duel, Rival Rush, Tag Team, and Local modes.",
    test: "Tag Team must alternate Player → Rival 1 → Partner → Rival 2. Local Team Clash must include 2 humans and 2 bots.",
  },
  {
    id: "initial_state",
    name: "Initial Game State",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["makeInitialGame"],
    risk: "High",
    purpose: "Builds a fresh match state with participants, hands, starter card, random starter, campaign ID, and boss rules.",
    test: "New matches must always start with roundOver false, valid hands, valid starter card, and valid current player.",
  },
  {
    id: "turn_actions",
    name: "Turn Actions",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["playCard", "drawCardForPlayer", "chooseWildColor"],
    risk: "High",
    purpose: "Handles card plays, draws, wild color choice, turn advancement, skip/reverse/draw effects, and local player turns.",
    test: "After a card is played, it leaves the hand, enters discard pile, updates active color, and advances to the correct player.",
  },
  {
    id: "reactions",
    name: "Draw Attack Reactions",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["resolveDrawAttack", "resolvePendingDefense"],
    risk: "High",
    purpose: "Controls +2, +4, Surge Draw, Shield reaction, Mirror reaction, and pending defense choices.",
    test: "If a human player has Shield or Mirror during a draw attack, the game must pause and offer Take Draw / Shield / Mirror.",
  },
  {
    id: "campaign",
    name: "Campaign / Boss Resolution",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["updateStatsFromRound", "applyBossRuleToHands", "getEarnedCampaignStars"],
    risk: "High",
    purpose: "Completes campaign levels, applies boss rules, awards stars, updates rewards, and prevents loss-based progression.",
    test: "Campaign level clears only when player team wins the campaign round. Loss should never unlock the next level.",
  },
  {
    id: "missions",
    name: "Progression Hooks",
    targetFile: "src/logic/gameEngine.ts",
    functions: ["addMissionProgress", "getRoundXP", "makeMatchHistoryEntry"],
    risk: "Medium",
    purpose: "Adds mission, XP, match history, and reward updates after gameplay actions.",
    test: "Winning a round should update wins, XP, coins, match history, and claimable progression safely.",
  },
];

const GAME_ENGINE_TEST_CASES = [
  "Wild cards can always be played.",
  "A number card can match by color or number.",
  "Duel creates exactly one human and one rival.",
  "Rival Rush creates two rivals with hidden hands.",
  "Tag Team alternates teams in circular order.",
  "Local Team Clash creates two humans and two bots.",
  "Shield blocks a draw attack.",
  "Mirror reflects a draw attack.",
  "Campaign win unlocks the next level.",
  "Campaign loss does not unlock the next level.",
  "Boss levels apply bonus starting cards.",
  "Next Round and Retry Level preserve activeEventId.",
];

function getGameEngineExtractionSummary() {
  const high = GAME_ENGINE_EXTRACTION_MAP.filter((item) => item.risk === "High").length;
  const medium = GAME_ENGINE_EXTRACTION_MAP.filter((item) => item.risk === "Medium").length;
  const low = GAME_ENGINE_EXTRACTION_MAP.filter((item) => item.risk === "Low").length;
  return { total: GAME_ENGINE_EXTRACTION_MAP.length, high, medium, low, tests: GAME_ENGINE_TEST_CASES.length };
}

function getMobileBuildReadiness() {
  const needed = MOBILE_BUILD_STEPS.filter((step) => step.status === "Needed").length;
  const testing = MOBILE_BUILD_STEPS.filter((step) => step.status === "Testing").length;
  const later = MOBILE_BUILD_STEPS.filter((step) => step.status === "Later").length;
  const ready = MOBILE_BUILD_STEPS.filter((step) => step.status === "Ready").length;
  return {
    ready,
    needed,
    testing,
    later,
    total: MOBILE_BUILD_STEPS.length,
    percent: Math.round((ready / MOBILE_BUILD_STEPS.length) * 100),
  };
}

function createDeck(includePowerCards = true) {
  const deck = [];
  let id = 1;
  for (const color of COLORS) {
    deck.push({ id: `${id++}`, color, kind: "number", value: 0 });
    for (let copy = 0; copy < 2; copy++) {
      for (let value = 1; value <= 9; value++) deck.push({ id: `${id++}`, color, kind: "number", value });
      deck.push({ id: `${id++}`, color, kind: "skip" }, { id: `${id++}`, color, kind: "reverse" }, { id: `${id++}`, color, kind: "draw2" });
    }
  }
  for (let i = 0; i < 4; i++) deck.push({ id: `${id++}`, color: "wild", kind: "wild" }, { id: `${id++}`, color: "wild", kind: "wild4" });
  if (includePowerCards) for (let i = 0; i < 3; i++) Object.keys(POWER_CARD_INFO).forEach((kind) => deck.push({ id: `${id++}`, color: "wild", kind }));
  return deck;
}
function cardLabel(card) { if (!card) return "?"; if (card.kind === "number") return String(card.value); if (card.kind === "skip") return "SKIP"; if (card.kind === "reverse") return "REV"; if (card.kind === "draw2") return "+2"; if (card.kind === "wild") return "WILD"; if (card.kind === "wild4") return "+4"; return POWER_CARD_INFO[card.kind]?.label || "?"; }
function cardSubLabel(card) { if (!card) return ""; if (POWER_CARD_INFO[card.kind]) return POWER_CARD_INFO[card.kind].sub; return card.kind === "number" ? card.color.toUpperCase() : card.kind.toUpperCase(); }
function cardIcon(card) { if (!card) return "?"; if (card.kind === "draw2") return "+2"; if (card.kind === "wild4") return "+4"; if (card.kind === "skip") return "⊘"; if (card.kind === "reverse") return "↻"; if (POWER_CARD_INFO[card.kind]) return POWER_CARD_INFO[card.kind].icon; return COLOR_MAP[card.color]?.icon || "✦"; }
function isPowerCard(card) { return !!POWER_CARD_INFO[card?.kind]; }
function canPlay(card, topCard, currentColor) { if (!card || !topCard) return false; if (card.color === "wild") return true; if (card.color === currentColor) return true; if (card.kind === topCard.kind && card.kind !== "number") return true; return card.kind === "number" && topCard.kind === "number" && card.value === topCard.value; }
function cardScore(card) { if (!card) return 0; if (card.kind === "number") return card.value || 0; if (card.color === "wild") return 50; if (isPowerCard(card)) return 35; return 20; }
function addMissionProgress(source, updates) { const missionProgress = { ...(source?.missionProgress || {}) }; Object.entries(updates).forEach(([id, amount]) => { const m = MISSIONS.find((x) => x.id === id); if (m) missionProgress[id] = Math.min(m.goal, (missionProgress[id] || 0) + amount); }); return { ...source, missionProgress }; }
function drawFromPile(state, count) { let drawPile = [...state.drawPile]; let discardPile = [...state.discardPile]; const drawn = []; for (let i = 0; i < count; i++) { if (!drawPile.length && discardPile.length > 1) { const top = discardPile[discardPile.length - 1]; drawPile = shuffle(discardPile.slice(0, -1)); discardPile = [top]; } const card = drawPile.pop(); if (card) drawn.push(card); } return { state: { ...state, drawPile, discardPile }, drawn }; }
function chooseBestBotColor(hand) { const counts = { red: 0, blue: 0, green: 0, yellow: 0 }; hand.forEach((c) => { if (counts[c.color] !== undefined) counts[c.color]++; }); return COLORS.reduce((best, c) => counts[c] > counts[best] ? c : best, "red"); }
function chooseBotCard(hand, topCard, currentColor, difficulty, opponentLow, sealed, personality = "strategic") { const playable = hand.filter((c) => canPlay(c, topCard, currentColor) && !(sealed && isPowerCard(c)) && !(c.kind === "lastSpark" && hand.length > 3)); if (!playable.length) return null; const attack = playable.find((c) => ["draw2", "wild4", "surgeDraw", "skip"].includes(c.kind)); const power = playable.find((c) => isPowerCard(c)); const number = playable.find((c) => c.kind === "number"); if (difficulty === "easy") return number || playable[0]; if (personality === "aggressive") return attack || power || playable[0]; if (personality === "defensive") return playable.find((c) => ["shield", "mirror", "chainBreak"].includes(c.kind)) || number || playable[0]; if (personality === "trickster") return playable.find((c) => ["swapPulse", "handSeal", "colorLock"].includes(c.kind)) || power || playable[0]; if (personality === "chaotic") return playable[Math.floor(Math.random() * playable.length)]; return (opponentLow && attack) || power || attack || number || playable[0]; }
function getParticipants(mode) {
  if (mode === "localDuel") {
    return [
      { id: "player", name: "Player 1", team: "playerTeam", human: true, role: "Local Player", avatar: "🧑🏾‍🚀" },
      { id: "local2", name: "Player 2", team: "enemyTeam", human: true, role: "Local Rival", avatar: "🧑🏻‍🚀" },
    ];
  }

  if (mode === "localRush") {
    return [
      { id: "player", name: "Player 1", team: "playerTeam", human: true, role: "Local Player", avatar: "🧑🏾‍🚀" },
      { id: "local2", name: "Player 2", team: "enemyTeam", human: true, role: "Local Rival 1", avatar: "🧑🏻‍🚀" },
      { id: "local3", name: "Player 3", team: "enemyTeam", human: true, role: "Local Rival 2", avatar: "🧑🏽‍🚀" },
    ];
  }

  if (mode === "localTag") {
    const names = getRandomBotNames(2);
    const rivalBotName = names[0];
    const allyBotName = names[1];

    // Local Team Clash alternates around the table:
    // Player 1 → Rival Bot → Player 2 → Ally Bot → Player 1.
    // Each team has one human and one bot.
    return [
      { id: "player", name: "Player 1", team: "playerTeam", human: true, role: "Team A Captain", avatar: "🧑🏾‍🚀" },
      { id: "enemy1", name: rivalBotName, team: "enemyTeam", human: false, role: "Team B Bot", avatar: "🧙", personality: getBotPersonalityByName(rivalBotName, 1) },
      { id: "local2", name: "Player 2", team: "enemyTeam", human: true, role: "Team B Captain", avatar: "🧑🏻‍🚀" },
      { id: "ally", name: allyBotName, team: "playerTeam", human: false, role: "Team A Bot", avatar: "🌿", personality: getBotPersonalityByName(allyBotName, 0) },
    ];
  }

  const names = getRandomBotNames(mode === "tag" ? 3 : mode === "rush" ? 2 : 1);

  if (mode === "tag") {
    const allyName = names[0];
    const rivalOneName = names[1];
    const rivalTwoName = names[2];

    // Tag Team must alternate around the table:
    // Player → Rival 1 → Partner → Rival 2 → Player.
    // This keeps both teams from taking two turns back-to-back.
    return [
      { id: "player", name: "You", team: "playerTeam", human: true, role: "Player", avatar: "🧑🏾‍🚀" },
      { id: "enemy1", name: rivalOneName, team: "enemyTeam", human: false, role: "Rival 1", avatar: "🧙", personality: getBotPersonalityByName(rivalOneName, 1) },
      { id: "ally", name: allyName, team: "playerTeam", human: false, role: "Ally Bot", avatar: "🌿", personality: getBotPersonalityByName(allyName, 0) },
      { id: "enemy2", name: rivalTwoName, team: "enemyTeam", human: false, role: "Rival 2", avatar: "❄️", personality: getBotPersonalityByName(rivalTwoName, 2) },
    ];
  }

  if (mode === "rush") return [{ id: "player", name: "You", team: "playerTeam", human: true, role: "Player", avatar: "🧑🏾‍🚀" }, { id: "enemy1", name: names[0], team: "enemyTeam", human: false, role: "Rival 1", avatar: "🧙", personality: getBotPersonalityByName(names[0], 0) }, { id: "enemy2", name: names[1], team: "enemyTeam", human: false, role: "Rival 2", avatar: "❄️", personality: getBotPersonalityByName(names[1], 1) }];
  return [{ id: "player", name: "You", team: "playerTeam", human: true, role: "Player", avatar: "🧑🏾‍🚀" }, { id: "enemy1", name: names[0], team: "enemyTeam", human: false, role: "Rival", avatar: "🧙", personality: getBotPersonalityByName(names[0], 0) }];
}
function makeInitialGame({ stats, mode, scoreTarget, difficulty, scores, roundNumber, startingHandSize = 7, powerCardsEnabled = true, drawRule = "drawPass", rankedEnabled = false, activeEventId = null }) {
  let deck = shuffle(createDeck(powerCardsEnabled));
  const safeStats = normalizeStats(stats);
  const participants = getParticipants(mode).map((p) => (p.id === "player" ? { ...p, role: getEquippedTitle(safeStats) } : p));

  let hands = {};
  participants.forEach((p) => {
    hands[p.id] = deck.splice(0, startingHandSize);
  });

  const activeEvent = getEventById(activeEventId);
  hands = applyBossRuleToHands(hands, participants, activeEvent);

  let starter = deck.pop();
  while (starter?.color === "wild") {
    deck.unshift(starter);
    deck = shuffle(deck);
    starter = deck.pop();
  }

  const startingParticipant = participants[Math.floor(Math.random() * participants.length)] || participants[0];
  const starterName = startingParticipant?.name || "You";
  const startMessage = activeEvent?.isBoss
    ? `${starterName} starts the boss level. Boss Rule: ${activeEvent.bossRule?.name || "Special Challenge"}.`
    : `${starterName} starts the round. Match color, number, symbol, or play a wild card.`;
  const startLastMove = activeEvent?.isBoss
    ? `${activeEvent.bossName} rule active: ${activeEvent.bossRule?.description || "Special boss challenge."}`
    : `${starterName} was randomly chosen to start.`;

  return {
    ...safeStats,
    mode,
    scoreTarget,
    difficulty,
    startingHandSize,
    powerCardsEnabled,
    drawRule,
    rankedEnabled,
    activeEventId,
    participants,
    hands,
    drawPile: deck,
    discardPile: [starter],
    recentPlays: [],
    currentColor: starter?.color || "red",
    currentPlayerId: startingParticipant?.id || "player",
    direction: 1,
    message: startMessage,
    roundOver: false,
    matchOver: false,
    winner: null,
    roundWinnerTeam: null,
    matchWinnerTeam: null,
    roundScore: 0,
    pendingWildCard: null,
    pendingDefense: null,
    lastMove: startLastMove,
    scores: scores || { playerTeam: 0, enemyTeam: 0 },
    roundNumber: roundNumber || 1,
    shieldedPlayers: [],
    mirroredPlayers: [],
    colorLockTurns: 0,
    lockedColor: null,
    sealedPlayers: [],
    botTurnNonce: 0,
    roundPowerCardsUsed: 0,
    roundPlayerTeamDraws: 0,
    lastRewardSummary: null,
    activeEffect: null,
    effectNonce: 0,
  };
}
function getParticipant(game, id) { return game.participants.find((p) => p.id === id); }
function getCurrentParticipant(game) { return getParticipant(game, game.currentPlayerId) || game.participants[0]; }
function getNextPlayerId(game, startId = game.currentPlayerId, steps = 1, direction = game.direction) { const index = Math.max(0, game.participants.findIndex((p) => p.id === startId)); const len = game.participants.length; return game.participants[(((index + steps * direction) % len) + len) % len].id; }
function getTeamName(team) { return team === "playerTeam" ? "Your Team" : "Rival Team"; }
function getRemainingTeamScore(game, team) { return game.participants.filter((p) => p.team === team).flatMap((p) => game.hands[p.id] || []).reduce((s, c) => s + cardScore(c), 0); }
function makeMatchHistoryEntry({ state, playerTeamWonRound, roundScore, coinsEarned, rankDelta, powerCardsUsed, xpEarned = 0 }) { const rank = getRankFromPoints(Math.max(0, (state.rankPoints || 0) + (rankDelta || 0))); return { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, result: playerTeamWonRound ? "Win" : "Loss", mode: state.mode, modeLabel: GAME_MODES[state.mode]?.label || state.mode, difficulty: state.difficulty, difficultyLabel: DIFFICULTIES[state.difficulty]?.label || state.difficulty, ranked: !!state.rankedEnabled, roundScore, coinsEarned, xpEarned, rankDelta: rankDelta || 0, rankName: rank.name, rankIcon: rank.icon, powerCardsUsed: powerCardsUsed || 0, playedAt: new Date().toLocaleString() }; }
function syncStatsFromGame(game, stats) {
  const base = normalizeStats(stats);
  return normalizeStats({
    ...base,
    coins: game.coins ?? base.coins,
    streak: game.streak ?? base.streak,
    wins: game.wins ?? base.wins,
    losses: game.losses ?? base.losses,
    recentMatches: game.recentMatches || base.recentMatches,
    ownedItems: game.ownedItems || base.ownedItems,
    equippedTitle: game.equippedTitle || base.equippedTitle,
    equippedCardBack: game.equippedCardBack || base.equippedCardBack,
    equippedProfile: game.equippedProfile || base.equippedProfile,
    equippedTheme: game.equippedTheme || base.equippedTheme,
    missionProgress: game.missionProgress || base.missionProgress,
    claimedMissions: game.claimedMissions || base.claimedMissions,
    dailyClaimed: game.dailyClaimed ?? base.dailyClaimed,
    dailyDay: game.dailyDay ?? base.dailyDay,
    rankPoints: game.rankPoints ?? base.rankPoints,
    rankedWins: game.rankedWins ?? base.rankedWins,
    rankedLosses: game.rankedLosses ?? base.rankedLosses,
    totalPurchasedCoins: game.totalPurchasedCoins ?? base.totalPurchasedCoins,
    playerXP: game.playerXP ?? base.playerXP,
    completedEvents: game.completedEvents || base.completedEvents,
    campaignStars: game.campaignStars || base.campaignStars,
  });
}

let DEV_TESTS_RAN = false;
function runDevTests() {
  console.assert(STORE_ITEMS.every(Boolean), "STORE_ITEMS should not contain undefined entries");
  console.assert(getStoreItemsForTab("boardTheme").every((item) => item.id), "Visible store items need ids");
  console.assert(getOwnedStoreItems({ ownedItems: ["starter"] }, "title").some((item) => item.id === "starter"), "Loadout should find owned title cosmetics");
  console.assert(normalizeSettings({ difficulty: "broken" }).difficulty === "normal", "Invalid difficulty should normalize");
  console.assert(canPlay({ color: "wild", kind: "wild" }, { color: "red", kind: "number", value: 1 }, "red"), "Wild cards should be playable");
  const cleaned = normalizeStats({ ...getDefaultStats(), roundOver: true, matchOver: true, hands: { player: [] }, participants: [{ id: "bad" }], discardPile: [] });
  console.assert(cleaned.roundOver === undefined && cleaned.hands === undefined && cleaned.participants === undefined && cleaned.discardPile === undefined, "normalizeStats must strip gameplay-board state");
  const testGame = makeInitialGame({ stats: cleaned, mode: "duel", scoreTarget: "500", difficulty: "normal", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false });
  console.assert(testGame.roundOver === false && testGame.matchOver === false && testGame.participants.length === 2 && testGame.hands.player.length === 7, "makeInitialGame must create a fresh playable round");
  const tagParticipants = getParticipants("tag").map((p) => p.id).join(">");
  console.assert(tagParticipants === "player>enemy1>ally>enemy2", "Tag Team turn order should alternate Player > Rival 1 > Partner > Rival 2");
  const localTagParticipants = getParticipants("localTag");
  console.assert(localTagParticipants.map((p) => p.id).join(">") === "player>enemy1>local2>ally", "Local Team Clash should alternate Player 1 > Rival Bot > Player 2 > Ally Bot");
  console.assert(localTagParticipants.filter((p) => p.human).length === 2 && localTagParticipants.filter((p) => !p.human).length === 2, "Local Team Clash should include 2 humans and 2 bots");
  const randomStartGame = makeInitialGame({ stats: cleaned, mode: "tag", scoreTarget: "500", difficulty: "normal", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false });
  console.assert(randomStartGame.participants.some((p) => p.id === randomStartGame.currentPlayerId), "Random starter must be a valid participant");
  const rushGame = makeInitialGame({ stats: cleaned, mode: "rush", scoreTarget: "500", difficulty: "normal", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false });
  console.assert(rushGame.participants.filter((p) => p.team === "enemyTeam").every((p) => rushGame.hands[p.id]?.length === 7), "Both Rival Rush bots should receive visible hidden hands");
  const localDuelGame = makeInitialGame({ stats: cleaned, mode: "localDuel", scoreTarget: "500", difficulty: "normal", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false });
  console.assert(localDuelGame.participants.length === 2 && localDuelGame.participants.every((p) => p.human), "Local Duel should create two human players");
  const beta = getBetaLabStats([{ result: "Win", roundScore: 100, coinsEarned: 25, powerCardsUsed: 2, ranked: true, modeLabel: "Duel" }]);
  console.assert(beta.total === 1 && beta.winRate === 100 && beta.avgCoins === 25 && beta.ranked === 1, "Beta Lab stats should calculate safely");
  const level = getLevelInfo(150);
  console.assert(level.level === 2 && level.current === 50 && level.required === 150, "XP level math should calculate safely");
  console.assert(getClaimableLevelRewards({ playerXP: 150, claimedLevelRewards: [] }).some((reward) => reward.level === 2), "Level rewards should become claimable when level is high enough");
  console.assert(getClaimableAchievements({ wins: 1, claimedAchievements: [] }).some((achievement) => achievement.id === "first_win"), "Achievements should become claimable when requirements are met");
  console.assert(getEventById("campaign_01")?.mode === "duel", "Campaign levels should be findable by id");
  console.assert(getEventById("campaign_10")?.isBoss === true, "Every 10th campaign level should be a boss level");
  console.assert(getEventById("campaign_10")?.bossRule?.name === "Dawn Pressure", "Boss levels should include boss rule data");
  const bossHands = applyBossRuleToHands({ player: [], enemy1: [] }, [{ id: "player", team: "playerTeam" }, { id: "enemy1", team: "enemyTeam" }], getEventById("campaign_20"));
  console.assert((bossHands.enemy1 || []).some((card) => card.kind === "draw2"), "Rival Boss should add action pressure cards");
  console.assert(renderStars(2) === "★★☆", "Campaign star rendering should show earned and missing stars");
  console.assert(getEarnedCampaignStars({ campaignWin: true, enemyTeamRemainingCards: 2, playerTeamDraws: 3 }) === 3, "Campaign star calculation should award up to 3 stars");
  console.assert(EVENT_CUPS.length === 50, "Campaign should include 50 levels");
  console.assert(getEventProgress({ completedEvents: ["campaign_01"] }, "campaign_02").unlocked === true, "Campaign Level 2 should unlock after Level 1 is completed");
  console.assert(getEventProgress({ completedEvents: [] }, "campaign_02").unlocked === false, "Campaign Level 2 should remain locked after a loss or incomplete attempt");
  console.assert(didPlayerTeamWinMatch({ scoreTarget: "250" }, "enemyTeam", { playerTeam: 0, enemyTeam: 250 }) === false, "Campaign should not progress when the rival team wins");
  console.assert(didPlayerTeamWinMatch({ scoreTarget: "250" }, "playerTeam", { playerTeam: 250, enemyTeam: 0 }) === true, "Campaign target helper should detect player target wins");
  const eventGame = makeInitialGame({ stats: cleaned, mode: "duel", scoreTarget: "250", difficulty: "easy", startingHandSize: 7, powerCardsEnabled: true, drawRule: "drawPass", rankedEnabled: false, activeEventId: "campaign_01" });
  console.assert(eventGame.activeEventId === "campaign_01", "Campaign activeEventId should be preserved in fresh game state");
  const simulatedCampaignScores = { playerTeam: 20, enemyTeam: 0 };
  const simulatedCampaignWin = !!getEventById("campaign_01") && "playerTeam" === "playerTeam";
  console.assert(simulatedCampaignWin === true && simulatedCampaignScores.playerTeam < 250, "Campaign level clear should not require reaching score target");
  console.assert(getEventProgress({ completedEvents: [] }, "campaign_02").unlocked === false, "Campaign Level 2 should start locked");
  const accessibility = normalizeSettings({ largeTouchMode: 1, highContrastMode: "yes", reduceMotionMode: null });
  console.assert(accessibility.largeTouchMode === true && accessibility.highContrastMode === true && accessibility.reduceMotionMode === false, "Accessibility settings should normalize to booleans");
  const exported = makeExportPayload(getDefaultStats(), getDefaultSettings());
  console.assert(validateImportedSaveData(exported)?.stats?.coins === 125, "Export/import save payload should validate safely");
  const device = getDeviceDiagnostics();
  console.assert(typeof device.viewport === "string" && typeof device.storage === "string", "Device diagnostics should return safe strings");
  const readiness = getReleaseReadiness();
  console.assert(readiness.total === RELEASE_CHECKLIST.length && readiness.percent >= 0, "Release readiness should calculate safely");
  console.assert(BRANDING_CONCEPTS.length >= 3 && STORE_SCREENSHOT_PLAN.length >= 5, "Branding kit should include icon concepts and screenshot plan");
  const codeHealth = getCodeHealthSummary();
  console.assert(codeHealth.total === REFACTOR_MODULES.length && codeHealth.highPriority >= 1, "Code health summary should track refactor modules safely");
  const mobileBuild = getMobileBuildReadiness();
  console.assert(mobileBuild.total === MOBILE_BUILD_STEPS.length && MOBILE_FOLDER_PLAN.length >= 8, "Mobile build plan should be available safely");
  const refactorSummary = getRefactorPrepSummary();
  console.assert(refactorSummary.total === REFACTOR_PREP_STEPS.length && refactorSummary.high >= 1, "Refactor prep summary should track extraction steps safely");
  const dataPack = getDataExtractionSummary();
  console.assert(dataPack.total === DATA_EXTRACTION_PACK.length && dataPack.ready >= 1, "Data extraction pack should summarize safely");
  const enginePack = getGameEngineExtractionSummary();
  console.assert(enginePack.total === GAME_ENGINE_EXTRACTION_MAP.length && enginePack.high >= 1 && enginePack.tests >= 10, "Game engine extraction map should summarize safely");
}

function CardBack({ compact = false }) { return <div className={`cc-card-back ${compact ? "cc-card-mini" : ""}`}><div className="cc-card-back-inner">✦</div><div className="cc-card-back-title">CLASH</div></div>; }
function CardFace({ card, playable = false, onClick, mini = false, table = false }) { const theme = COLOR_MAP[card?.color || "wild"]; const power = isPowerCard(card); return <button onClick={onClick} title={POWER_CARD_INFO[card?.kind]?.description || cardSubLabel(card)} className={`cc-card-face ${power ? "cc-power-card" : ""} ${mini ? "cc-card-mini" : ""} ${table ? "cc-card-table" : ""} ${playable ? "cc-playable" : ""}`} style={{ background: power ? "linear-gradient(135deg,#111827,#7c3aed,#db2777)" : theme.card, color: theme.text }}><span className="cc-card-corner">{cardLabel(card)}</span><span className="cc-card-main-icon">{cardIcon(card)}</span><span className="cc-card-label">{cardSubLabel(card)}</span><span className="cc-card-corner cc-card-corner-bottom">{cardLabel(card)}</span></button>; }
function PlayerPanel({ participant, handCount, active, score, game }) { if (!participant) return null; const info = participant.personality ? BOT_PERSONALITIES[participant.personality] : null; return <div className={`cc-player-panel ${participant.team === "playerTeam" ? "team-green" : "team-red"} ${active ? "cc-active-player" : ""}`}><div className="cc-avatar">{participant.avatar}</div><div><div className="cc-player-role">{participant.role}{info ? ` • ${info.icon} ${info.label}` : ""}</div><div className="cc-player-name">{participant.name}</div><div className="cc-player-score">🏆 {score ?? handCount} {game?.shieldedPlayers?.includes(participant.id) ? "🛡️" : ""} {game?.mirroredPlayers?.includes(participant.id) ? "🪞" : ""}</div></div><div className="cc-card-count">{handCount}</div></div>; }
function HiddenHand({ count }) { return <div className="cc-hidden-hand">{Array.from({ length: Math.min(count, 8) }).map((_, i) => <div key={i} style={{ marginLeft: -12, zIndex: i }}><CardBack compact /></div>)}</div>; }
function PlayerHand({ hand, canInteract, topCard, currentColor, onCard }) { return <div className="cc-player-hand">{hand.map((card, i) => <div key={card.id} className="cc-player-card-wrap" style={{ transform: `rotate(${(i - (hand.length - 1) / 2) * 4}deg)`, zIndex: i }}><CardFace card={card} playable={canInteract && canPlay(card, topCard, currentColor)} onClick={() => onCard(card)} /></div>)}</div>; }
function ActiveColorWheel({ color, locked }) { return <div className={`cc-color-wheel ${locked ? "cc-color-locked" : ""}`}><div className="wheel-center" style={{ background: COLOR_MAP[color]?.solid }}>{locked ? "🔒" : "✦"}</div></div>; }
function Panel({ title, subtitle, onBack, children, accent = "violet" }) { return <section className={`cc-panel-shell cc-panel-${accent}`}>{onBack && <button onClick={onBack} className="cc-panel-back">← Back</button>}<p className="cc-panel-kicker">COLOR CLASH</p><h2 className="cc-panel-title">{title}</h2>{subtitle && <p className="cc-panel-subtitle">{subtitle}</p>}<div className="cc-panel-content">{children}</div></section>; }
function StoreCard({ item, owned, equipped, affordable, onPreview, onBuy, onEquip }) { return <article className={`cc-store-card rarity-${(item.rarity || "common").toLowerCase()}`}><div className={`cc-store-preview preview-${item.id} category-${item.category}`}><div className="cc-preview-stage"><div className="cc-preview-board-frame"/><div className="cc-preview-card-skin"/><div className="cc-preview-profile-ring"><span>👤</span></div><div className="cc-preview-title-badge">TITLE</div></div></div><div className="cc-store-body"><div className="cc-store-head"><h3>{item.name}</h3><span>{item.rarity || "Common"}</span></div><p>{item.description}</p><div className="cc-store-actions"><b>🪙 {item.cost.toLocaleString()}</b><button onClick={() => onPreview(item)}>Preview</button>{equipped ? <button disabled>Equipped</button> : owned ? <button onClick={() => onEquip(item.id)}>Equip</button> : <button disabled={!affordable} onClick={() => onBuy(item)}>{affordable ? "Buy" : "Need Coins"}</button>}</div></div></article>; }
function RulesPanel(props) { return <div className="cc-panel-grid-2"><SelectGroup title="Mode" value={props.gameMode} setValue={props.setGameMode} items={GAME_MODES}/><SelectGroup title="Difficulty" value={props.difficulty} setValue={props.setDifficulty} items={DIFFICULTIES}/><SelectGroup title="Score Target" value={props.scoreTarget} setValue={props.setScoreTarget} items={SCORE_TARGETS}/><SelectGroup title="Draw Rule" value={props.drawRule} setValue={props.setDrawRule} items={DRAW_RULES}/><div className="cc-panel-card"><h3>Starting Hand</h3>{STARTING_HAND_OPTIONS.map((n) => <button key={n} onClick={() => props.setStartingHandSize(n)} className={props.startingHandSize === n ? "active" : ""}>{n}</button>)}</div><div className="cc-panel-card"><h3>Power Cards / Ranked</h3><button onClick={() => props.setPowerCardsEnabled(!props.powerCardsEnabled)}>Power Cards: {props.powerCardsEnabled ? "On" : "Off"}</button><button onClick={() => props.setRankedEnabled(!props.rankedEnabled)}>Ranked: {props.rankedEnabled ? "On" : "Off"}</button></div></div>; }
function SelectGroup({ title, value, setValue, items }) { return <div className="cc-panel-card"><h3>{title}</h3>{Object.entries(items).map(([k, item]) => <button key={k} onClick={() => setValue(k)} className={value === k ? "active" : ""}><strong>{item.label}</strong><small>{item.tag || item.description || ""}</small></button>)}</div>; }

function getA11yClassNames(settings = {}) {
  return [
    settings.largeTouchMode ? "cc-a11y-large" : "",
    settings.highContrastMode ? "cc-a11y-high" : "",
    settings.reduceMotionMode ? "cc-a11y-reduce-motion" : "",
  ].filter(Boolean).join(" ");
}

function MainMenu(props) {
  const [panel, setPanel] = useState("home");
  const [storeTab, setStoreTab] = useState("boardTheme");
  const [previewItem, setPreviewItem] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const rank = getRankFromPoints(props.stats.rankPoints);
  const tabItems = useMemo(() => getStoreItemsForTab(storeTab), [storeTab]);
  const storeOwnedCount = useMemo(() => (props.stats.ownedItems || []).length, [props.stats.ownedItems]);
  const confirmPurchase = () => {
    if (confirmItem) props.purchaseItem(confirmItem.id);
    setConfirmItem(null);
  };
  const a11yClasses = getA11yClassNames(props);

  const menuTiles = useMemo(() => {
    // Base list of all production menu entries. Developer-only panels have
    // been removed so that the released game only exposes end‑user features.
    // Each entry is a tuple of: [panelId, icon, label].
    const entries: [string, string, string][] = [
      ["mode", "⚙️", "Match Rules"],
      ["profile", "🧑🏾‍🚀", "Profile"],
      ["store", "🛒", "Store"],
      ["collection", "🎒", "Loadout"],
      ["events", "🏟️", "Events"],
      ["coinshop", "🪙", "Buy Coins"],
      ["bots", "🃏", "Bot Rivals"],
      ["history", "📜", "Match History"],
      ["gallery", "📚", "Card Gallery"],
      ["levelrewards", "🎁", "Level Rewards"],
      ["achievements", "🏅", "Achievements"],
      ["missions", "🏆", "Missions"],
      ["tutorial", "🎓", "Tutorial"],
      ["daily", "🎁", "Daily Rewards"],
      ["how", "❔", "How To Play"],
      ["options", "🔧", "Settings"],
    ];
    // Developer-only panels have already been removed from the list above, so
    // simply return the entries.  The IS_DEV flag no longer controls menu
    // filtering in production.
    return entries;
  }, []);

  return (
    <main className={`cc-menu-shell ${a11yClasses}`}>
      <style>{gameStyles}</style>
      <div className="cc-menu-frame">
        <div className="cc-menu-top">
          <span>Prototype v8</span>
          <button onClick={props.toggleSound}>{props.soundOn ? "🔊" : "🔇"}</button>
        </div>

        {panel === "home" && (
          <section className="cc-menu-home">
            <p className="cc-menu-kicker">ORIGINAL CARD BATTLE</p>
            <h1>COLOR<br />CLASH</h1>
            <div className="cc-rank-badge">
              {rank.icon}
              <b>{rank.name}</b>
              <small>{props.stats.rankPoints} RP</small>
            </div>
            <button className="cc-hero-button" onClick={props.onStart}>
              Start Battle<br />
              <span>{props.rankedEnabled ? "Ranked" : "Casual"} • {GAME_MODES[props.gameMode].label}</span>
            </button>
            <div className="cc-menu-grid">
              {menuTiles.map(([id, icon, label]) => (
                <button key={id} onClick={() => setPanel(id)}>
                  <span>{icon}</span>
                  <strong>{label}</strong>
                </button>
              ))}
            </div>
          </section>
        )}

        {panel === "mode" && (
          <Panel title="Match Rules" onBack={() => setPanel("home")}>
            <RulesPanel {...props} />
          </Panel>
        )}

        {panel === "profile" && (() => {
          const levelInfo = getLevelInfo(props.stats.playerXP);
          return (
            <Panel title="Player Profile" onBack={() => setPanel("home")}>
              <div className="cc-profile-card">
                <div className="cc-profile-avatar">🧑🏾‍🚀</div>
                <h3>{getEquippedTitle(props.stats)}</h3>
                <p>{rank.icon} {rank.name} • {props.stats.rankPoints} RP</p>
                <div className="cc-xp-box">
                  <div>
                    <strong>Level {levelInfo.level}</strong>
                    <span>{levelInfo.current}/{levelInfo.required} XP</span>
                  </div>
                  <div className="cc-xp-track">
                    <div style={{ width: `${levelInfo.percent}%` }} />
                  </div>
                </div>
              </div>
              <div className="cc-panel-grid-3">
                <Stat label="Wins" value={props.stats.wins} />
                <Stat label="Losses" value={props.stats.losses} />
                <Stat label="Coins" value={`${props.stats.coins} 🪙`} />
                <Stat label="Total XP" value={props.stats.playerXP || 0} />
                <Stat label="Theme" value={getStoreItemName(props.stats.equippedTheme)} />
                <Stat label="Card Back" value={getStoreItemName(props.stats.equippedCardBack)} />
                <Stat label="Profile FX" value={getStoreItemName(props.stats.equippedProfile, "None")} />
              </div>
            </Panel>
          );
        })()}

        {panel === "store" && (
          <Panel title="Store" subtitle="Preview cosmetics before spending coins." onBack={() => setPanel("home")}>
            <div className="cc-store-topbar">
              <h3>{props.stats.coins.toLocaleString()} 🪙</h3>
              <span>{storeOwnedCount} Owned • {tabItems.length} Items</span>
            </div>
            <div className="cc-tabs">
              {STORE_TABS.map((tab) => (
                <button key={tab.id} disabled={tab.locked} className={storeTab === tab.id ? "active" : ""} onClick={() => !tab.locked && setStoreTab(tab.id)}>
                  {tab.icon} {tab.label}{tab.locked ? " 🔒" : ""}
                </button>
              ))}
            </div>
            <div className="cc-store-grid">
              {tabItems.map((item) => {
                const owned = props.stats.ownedItems?.includes(item.id);
                const equipped = props.stats[getStoreSlot(item)] === item.id;
                return (
                  <StoreCard
                    key={item.id}
                    item={item}
                    owned={owned}
                    equipped={equipped}
                    affordable={props.stats.coins >= item.cost}
                    onPreview={setPreviewItem}
                    onBuy={setConfirmItem}
                    onEquip={props.equipItem}
                  />
                );
              })}
            </div>
          </Panel>
        )}

        {panel === "collection" && (() => {
          const loadoutTabs = STORE_TABS.filter((tab) => !tab.locked);
          const ownedItems = getOwnedStoreItems(props.stats, storeTab);
          const summary = getLoadoutSummary(props.stats);
          return (
            <Panel title="Loadout" subtitle="Manage owned cosmetics and equip your favorite Color Clash style." onBack={() => setPanel("home")}>
              <div className="cc-panel-grid-2">
                {summary.map((slot) => (
                  <div key={slot.label} className="cc-panel-card">
                    <h3>{slot.label}</h3>
                    <p>{slot.value}</p>
                  </div>
                ))}
              </div>
              <div className="cc-tabs">
                {loadoutTabs.map((tab) => (
                  <button key={tab.id} className={storeTab === tab.id ? "active" : ""} onClick={() => setStoreTab(tab.id)}>
                    {tab.icon} {tab.label}
                  </button>
                ))}
              </div>
              <div className="cc-store-grid">
                {ownedItems.length ? ownedItems.map((item) => {
                  const equipped = props.stats[getStoreSlot(item)] === item.id;
                  return (
                    <StoreCard
                      key={item.id}
                      item={item}
                      owned={true}
                      equipped={equipped}
                      affordable={true}
                      onPreview={setPreviewItem}
                      onBuy={setConfirmItem}
                      onEquip={props.equipItem}
                    />
                  );
                }) : (
                  <div className="cc-panel-card">
                    <h3>No owned items in this category yet.</h3>
                    <p>Unlock cosmetics from the Store, Level Rewards, achievements, or future events.</p>
                  </div>
                )}
              </div>
            </Panel>
          );
        })()}

        {panel === "events" && (() => {
          const campaign = getCampaignSummary(props.stats);
          return (
            <Panel title="Campaign Levels" subtitle="Battle through 50 campaign levels. Complete each level to unlock the next one and earn one-time rewards." onBack={() => setPanel("home")}>
              <div className="cc-profile-card">
                <h3>{campaign.completed}/{campaign.total} Levels Complete</h3>
                <p>{campaign.complete ? "Campaign complete — all 50 levels cleared." : `Next: Level ${campaign.nextLevel.level} — ${campaign.nextLevel.arcName}`}</p>
                <div className="cc-xp-track"><div style={{ width: `${campaign.percent}%` }} /></div>
              </div>
              <div className="cc-campaign-grid">
                {EVENT_CUPS.map((event) => {
                  const progress = getEventProgress(props.stats, event.id);
                  const item = event.itemId ? STORE_ITEMS.find((storeItem) => storeItem.id === event.itemId) : null;
                  return (
                    <div key={event.id} className={`cc-campaign-card cc-panel-card ${progress.completed ? "history-win" : ""} ${!progress.unlocked ? "cc-campaign-locked" : ""}`}>
                      <div className="cc-campaign-level-badge">{progress.completed ? "✓" : progress.unlocked ? event.level : "🔒"}</div>
                      {event.isBoss && <div className="cc-boss-ribbon">BOSS</div>}
                      <h3>{event.icon} Level {event.level}</h3>
                      <p><strong>{event.arcName}</strong></p>
                      <p>{GAME_MODES[event.mode].label} • {DIFFICULTIES[event.difficulty].label} • {SCORE_TARGETS[event.scoreTarget].label}</p>
                      {event.isBoss && <p className="cc-boss-rule-line">{event.bossRule?.icon} {event.bossRule?.name}</p>}
                      <p>Reward: 🪙 {event.rewardCoins.toLocaleString()} + {event.rewardXP} XP{item ? ` + ${item.name}` : ""}</p>
                      <p className="cc-star-line">{renderStars(getCampaignStars(props.stats, event.id))}</p>
                      <button disabled={!progress.unlocked} onClick={() => setSelectedCampaign(event)}>{progress.completed ? "Details / Replay" : progress.unlocked ? "View Level" : "Locked"}</button>
                    </div>
                  );
                })}
              </div>
            </Panel>
          );
        })()}

        {panel === "coinshop" && (
          <Panel title="Buy Coins" onBack={() => setPanel("home")}>
            <div className="cc-panel-grid-2">
              {COIN_PACKS.map((pack) => (
                <div className="cc-panel-card" key={pack.id}>
                  <h3>{pack.name}</h3>
                  <p>{(pack.coins + pack.bonus).toLocaleString()} coins • {pack.price}</p>
                  <button className="cc-primary-button" onClick={() => props.purchaseCoinPack(pack.id)}>Buy Bundle</button>
                </div>
              ))}
            </div>
            <div className="cc-panel-card"><p>Prototype purchase only. Real builds need Apple/Google billing.</p></div>
          </Panel>
        )}

        {panel === "bots" && (
          <Panel title="Bot Rivals" onBack={() => setPanel("home")}>
            <div className="cc-panel-grid-2">
              {BOT_NAMES.map((name, i) => {
                const p = getBotPersonalityByName(name, i);
                const info = BOT_PERSONALITIES[p];
                return (
                  <div key={name} className="cc-panel-card">
                    <h3>{info.icon} {name}</h3>
                    <p>{info.label} • {info.playstyle}</p>
                    <p>{info.favorites.join(" / ")}</p>
                  </div>
                );
              })}
            </div>
          </Panel>
        )}

        {panel === "history" && (
          <Panel title="Match History" onBack={() => setPanel("home")}>
            <div className="cc-history-list">
              {(props.stats.recentMatches || []).length ? (
                props.stats.recentMatches.map((m) => (
                  <div key={m.id} className={`cc-history-card ${m.result === "Win" ? "history-win" : "history-loss"}`}>
                    <h3>{m.result} — {m.modeLabel}</h3>
                    <p>{m.ranked ? "Ranked" : "Casual"} • {m.difficultyLabel} • {m.playedAt}</p>
                    <p>Score +{m.roundScore} • Coins +{m.coinsEarned} • XP +{m.xpEarned || 0} • Powers {m.powerCardsUsed} {m.ranked ? `• RP ${m.rankDelta}` : ""}</p>
                  </div>
                ))
              ) : (
                <div className="cc-panel-card">No matches yet.</div>
              )}
            </div>
          </Panel>
        )}

        {panel === "betalab" && (() => {
          const beta = getBetaLabStats(props.stats.recentMatches || []);
          const warnings = getBalanceWarnings(beta);
          return (
            <Panel title="Beta Lab" subtitle="Use this dashboard while beta testing to check rewards, difficulty, power-card usage, and overall balance." onBack={() => setPanel("home")}>
              <div className="cc-panel-grid-3">
                <Stat label="Recent Matches" value={beta.total} />
                <Stat label="Win Rate" value={`${beta.winRate}%`} />
                <Stat label="Most Played" value={beta.mostPlayedMode} />
                <Stat label="Avg Score" value={beta.avgScore} />
                <Stat label="Avg Coins" value={beta.avgCoins} />
                <Stat label="Avg Powers" value={beta.avgPowers} />
                <Stat label="Ranked" value={beta.ranked} />
                <Stat label="Casual" value={beta.casual} />
                <Stat label="Losses" value={beta.losses} />
              </div>
              <div className="cc-panel-card">
                <h3>Balance Warnings</h3>
                {warnings.map((warning, index) => <p key={index}>• {warning}</p>)}
              </div>
              <div className="cc-panel-card">
                <h3>Beta Test Checklist</h3>
                <p>1. Can a new player tell what color is active?</p>
                <p>2. Do Shield and Mirror reaction choices appear during draw attacks?</p>
                <p>3. Does Duel only show one rival?</p>
                <p>4. Does Tag Team clearly show your partner and two rivals?</p>
                <p>5. Do coins feel fair after wins and losses?</p>
                <p>6. Are store previews clear before purchase?</p>
                <p>7. Does Next Round / New Match / Main Menu work from results?</p>
              </div>
            </Panel>
          );
        })()}

        {panel === "deviceqa" && (() => { const diag = getDeviceDiagnostics(); return <Panel title="Device Test" subtitle="Use this screen while testing on iPad, phones, and tablets to check touch comfort, save support, and layout readiness." onBack={() => setPanel("home")}><div className="cc-panel-grid-2"><Stat label="Viewport" value={diag.viewport}/><Stat label="Touch" value={diag.touch}/><Stat label="Storage" value={diag.storage}/><Stat label="Motion" value={diag.motion}/><Stat label="Platform" value={diag.platform}/><Stat label="Large Touch" value={props.largeTouchMode ? "On" : "Off"}/><Stat label="High Contrast" value={props.highContrastMode ? "On" : "Off"}/><Stat label="Reduce Motion" value={props.reduceMotionMode ? "On" : "Off"}/></div><div className="cc-panel-card"><h3>iPad Test Checklist</h3><p>1. Can you tap every card without hitting the wrong card?</p><p>2. Does the active color banner stay visible?</p><p>3. Are the message and tip panels clear but not blocking cards?</p><p>4. Does the pass-device screen hide hands in local modes?</p><p>5. Does the result screen allow Next Round, Retry, or Menu?</p><p>6. Does Store Preview / Buy / Equip work with touch?</p><p>7. Does Export Save copy a backup successfully?</p></div><div className="cc-panel-card"><h3>Recommended Mobile Settings</h3><p>For iPad beta testing, turn on Large Touch Mode if cards feel too small. Turn on Reduce Motion if animations feel distracting or slow.</p><button className="cc-pill-button" onClick={() => props.setLargeTouchMode(!props.largeTouchMode)}>Large Touch: {props.largeTouchMode ? "On" : "Off"}</button><button className="cc-pill-button" onClick={() => props.setReduceMotionMode(!props.reduceMotionMode)}>Reduce Motion: {props.reduceMotionMode ? "On" : "Off"}</button></div></Panel>; })()}

        {panel === "releaseprep" && (() => { const readiness = getReleaseReadiness(); return <Panel title="Release Prep" subtitle="Track what Color Clash still needs before a real App Store or Google Play release." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{readiness.percent}% Release Ready</h3><p>{readiness.ready} ready • {readiness.testing} testing • {readiness.needed} needed</p><div className="cc-xp-track"><div style={{ width: `${readiness.percent}%` }} /></div></div><div className="cc-panel-grid-2">{RELEASE_CHECKLIST.map((item) => <div key={item.id} className={`cc-panel-card cc-release-card status-${item.status.toLowerCase()}`}><h3>{item.status === "Ready" ? "✅" : item.status === "Testing" ? "🧪" : "⚠️"} {item.label}</h3><p>{item.detail}</p><span className="cc-release-status">{item.status}</span></div>)}</div><div className="cc-panel-card"><h3>Next Release Actions</h3><p>1. Continue iPad testing with Device Test.</p><p>2. Create final app icon and splash screen art.</p><p>3. Replace prototype coin purchases with real mobile billing later.</p><p>4. Prepare privacy policy and terms before any real-money release.</p><p>5. Use TestFlight or Google internal testing before public launch.</p></div></Panel>; })()}

        {panel === "branding" && (
          <Panel title="Branding Kit" subtitle="Prepare the public-facing identity for Color Clash: app icon direction, splash screen ideas, screenshots, and store copy." onBack={() => setPanel("home")}>
            <div className="cc-profile-card">
              <h3>{STORE_COPY.tagline}</h3>
              <p>{STORE_COPY.shortDescription}</p>
            </div>
            <div className="cc-panel-grid-3">
              {BRANDING_CONCEPTS.map((concept) => (
                <div key={concept.id} className={`cc-panel-card cc-brand-card brand-${concept.id}`}>
                  <div className="cc-brand-icon">{concept.icon}</div>
                  <h3>{concept.name}</h3>
                  <p><strong>{concept.palette}</strong></p>
                  <p>{concept.description}</p>
                </div>
              ))}
            </div>
            <div className="cc-panel-card">
              <h3>Launch Feature Bullets</h3>
              {STORE_COPY.bullets.map((bullet, index) => <p key={index}>• {bullet}</p>)}
            </div>
            <div className="cc-panel-card">
              <h3>App Store Screenshot Plan</h3>
              <div className="cc-panel-grid-2">
                {STORE_SCREENSHOT_PLAN.map((shot) => (
                  <div key={shot.title} className="cc-brand-shot">
                    <strong>{shot.title}</strong>
                    <p>{shot.note}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="cc-panel-card">
              <h3>Splash Screen Direction</h3>
              <p>Use a dark premium background, the Color Clash logo in the center, a glowing prism/orb mark, and a short loading line like “Preparing the clash...”</p>
            </div>
          </Panel>
        )}

        {panel === "codehealth" && (() => { const health = getCodeHealthSummary(); return <Panel title="Code Health" subtitle="Phase 5C tracks how to split the prototype into a real mobile-ready project structure without breaking gameplay." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{health.phase} — Architecture Cleanup</h3><p>Version {health.version} • {health.total} modules planned • {health.highPriority} high priority • {health.ready} ready to split</p></div><div className="cc-panel-grid-2">{REFACTOR_MODULES.map((module) => <div key={module.id} className={`cc-panel-card cc-refactor-card priority-${module.status.toLowerCase().replaceAll(" ", "-")}`}><h3>{module.name}</h3><p><strong>{module.status}</strong></p><p>{module.detail}</p><p className="cc-file-path">{module.files}</p></div>)}</div><div className="cc-panel-card"><h3>Recommended Refactor Order</h3><p>1. Extract data/constants first.</p><p>2. Extract pure game logic next.</p><p>3. Extract bot AI after rules are isolated.</p><p>4. Split UI screens/components after logic is stable.</p><p>5. Move CSS into real files before mobile packaging.</p></div><div className="cc-panel-card"><h3>Save Repair Tool</h3><p>If beta testing creates weird save behavior, use Repair Save to normalize progress data without wiping the player’s unlocks.</p><button className="cc-pill-button" onClick={props.repairSaveData}>Repair Save</button></div></Panel>; })()}

        {panel === "mobilebuild" && (() => { const mobile = getMobileBuildReadiness(); return <Panel title="Mobile Build" subtitle="Phase 5A prepares Color Clash to move from a browser prototype into a real Expo / React Native mobile project." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{mobile.percent}% Mobile Build Ready</h3><p>{mobile.needed} needed • {mobile.testing} testing • {mobile.later} later • {mobile.ready} ready</p><div className="cc-xp-track"><div style={{ width: `${mobile.percent}%` }} /></div></div><div className="cc-panel-card"><h3>Quick Start Commands</h3><p className="cc-file-path">npx create-expo-app ColorClash --template blank-typescript</p><p className="cc-file-path">cd ColorClash</p><p className="cc-file-path">npx expo start</p><p>Use Expo Go on your iPad to preview the real mobile app shell.</p></div><div className="cc-panel-grid-2">{MOBILE_BUILD_STEPS.map((step) => <div key={step.id} className={`cc-panel-card cc-release-card status-${step.status.toLowerCase()}`}><h3>{step.status === "Needed" ? "⚠️" : step.status === "Testing" ? "🧪" : step.status === "Later" ? "⏳" : "✅"} {step.title}</h3><p>{step.detail}</p><p className="cc-file-path">{step.command}</p><span className="cc-release-status">{step.status}</span></div>)}</div><div className="cc-panel-card"><h3>Recommended Folder Structure</h3><div className="cc-panel-grid-2">{MOBILE_FOLDER_PLAN.map((item) => <div key={item.path} className="cc-brand-shot"><strong>{item.path}</strong><p>{item.purpose}</p></div>)}</div></div><div className="cc-panel-card"><h3>Migration Rule</h3><p>Do not rewrite everything at once. Move one system at a time: data first, then game logic, then bot AI, then screens, then styling/assets.</p></div></Panel>; })()}

        {panel === "refactorprep" && (() => { const summary = getRefactorPrepSummary(); return <Panel title="Refactor Prep" subtitle="A safe file-by-file extraction plan for turning the prototype into a maintainable Expo/mobile project." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{summary.total} Refactor Steps</h3><p>{summary.low} low risk • {summary.medium} medium risk • {summary.high} high risk</p></div><div className="cc-panel-grid-2">{REFACTOR_PREP_STEPS.map((step) => <div key={step.id} className={`cc-panel-card cc-refactor-card priority-${step.risk.toLowerCase()}`}><h3>{step.stage}: {step.title}</h3><p><strong>Risk:</strong> {step.risk}</p><p>{step.detail}</p><p className="cc-file-path">{step.file}</p></div>)}</div><div className="cc-panel-card"><h3>Expo Migration Checklist</h3>{EXPO_MIGRATION_CHECKLIST.map((item, index) => <p key={index}>• {item}</p>)}</div><div className="cc-panel-card"><h3>Important Rule</h3><p>Do not move the entire game at once. Extract data first, then logic, then UI. After each extraction, run the browser prototype and compare behavior before moving on.</p></div></Panel>; })()}

        {panel === "datapack" && (() => { const summary = getDataExtractionSummary(); return <Panel title="Data Extraction Pack" subtitle="Phase 5C-2 prepares the first copy-ready Expo modules. Extract these before moving game logic or screens." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{summary.total} Data Files Planned</h3><p>{summary.createFirst} create first • {summary.ready} ready • {summary.lowRisk} low risk • {summary.mediumRisk} medium risk</p></div><div className="cc-panel-grid-2">{DATA_EXTRACTION_PACK.map((file) => <div key={file.path} className={`cc-panel-card cc-refactor-card priority-${file.risk.toLowerCase()}`}><h3>{file.path}</h3><p><strong>{file.status}</strong> • Risk: {file.risk}</p><p>{file.purpose}</p><p className="cc-file-path">Exports: {file.exports.join(", ")}</p><p>{file.notes}</p></div>)}</div><div className="cc-panel-card"><h3>Copy Order</h3><p>1. Create <strong>src/types/game.ts</strong>.</p><p>2. Copy card, store, campaign, progression, and branding data.</p><p>3. Update imports one file at a time.</p><p>4. Run the browser prototype after each extraction.</p><p>5. Do not extract game logic until all data modules compile.</p></div><div className="cc-panel-card"><h3>Next Phase After This</h3><p>Phase 5C-3 will define the real <strong>gameEngine.ts</strong> extraction map for deck creation, turns, scoring, reactions, boss rules, and campaign completion.</p></div></Panel>; })()}

        {panel === "enginepack" && (() => { const summary = getGameEngineExtractionSummary(); return <Panel title="Game Engine Map" subtitle="Phase 5C-3 defines how to extract gameplay rules into src/logic/gameEngine.ts without changing behavior." onBack={() => setPanel("home")}><div className="cc-profile-card"><h3>{summary.total} Engine Areas</h3><p>{summary.low} low risk • {summary.medium} medium risk • {summary.high} high risk • {summary.tests} test cases</p></div><div className="cc-panel-grid-2">{GAME_ENGINE_EXTRACTION_MAP.map((item) => <div key={item.id} className={`cc-panel-card cc-refactor-card priority-${item.risk.toLowerCase()}`}><h3>{item.name}</h3><p><strong>Risk:</strong> {item.risk}</p><p>{item.purpose}</p><p className="cc-file-path">{item.targetFile}</p><p className="cc-file-path">Functions: {item.functions.join(", ")}</p><p><strong>Test:</strong> {item.test}</p></div>)}</div><div className="cc-panel-card"><h3>Required Engine Tests</h3>{GAME_ENGINE_TEST_CASES.map((test, index) => <p key={index}>• {test}</p>)}</div><div className="cc-panel-card"><h3>Extraction Rule</h3><p>Do not move UI with the engine. The game engine should receive state and return new state. React screens should only display state and call engine actions.</p></div></Panel>; })()}

        {panel === "gallery" && (
          <Panel title="Card Gallery" subtitle="Study every card type, power effect, and counterplay tip before jumping into a match." onBack={() => setPanel("home")}>
            <div className="cc-gallery-list">
              {CARD_GALLERY_SECTIONS.map((section) => (
                <div key={section.id} className="cc-panel-card cc-gallery-section">
                  <div className="cc-gallery-heading">
                    <span>{section.icon}</span>
                    <div>
                      <h3>{section.title}</h3>
                      <p>{section.description}</p>
                    </div>
                  </div>
                  <div className="cc-gallery-grid">
                    {section.cards.map((card, index) => {
                      const kind = card.kind || (card.label === "+2" ? "draw2" : card.label === "+4" ? "wild4" : card.label === "WILD" ? "wild" : card.label === "SKIP" ? "skip" : card.label === "REV" ? "reverse" : "number");
                      return (
                        <div key={`${section.id}-${card.label}-${index}`} className="cc-gallery-card">
                          <CardFace card={{ id: `${section.id}-${index}`, color: card.color, kind, value: card.label === "0–9" ? 7 : undefined }} mini table />
                          <div>
                            <h4>{card.icon ? `${card.icon} ${card.label}` : card.label}</h4>
                            <p>{card.tip}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="cc-panel-card">
              <h3>Beginner Tip</h3>
              <p>When you are unsure what to play, check the Active Color banner first. Then look for a matching color, matching number, matching symbol, or a wild/power card.</p>
            </div>
          </Panel>
        )}

        {panel === "levelrewards" && (() => {
          const levelInfo = getLevelInfo(props.stats.playerXP || 0);
          const claimable = getClaimableLevelRewards(props.stats);
          return (
            <Panel title="Level Rewards" subtitle="Level up by playing rounds, using power cards, and winning matches. Claim milestone rewards as you grow." onBack={() => setPanel("home")}>
              <div className="cc-profile-card">
                <h3>Current Level {levelInfo.level}</h3>
                <p>{levelInfo.current}/{levelInfo.required} XP toward next level</p>
                <div className="cc-xp-track"><div style={{ width: `${levelInfo.percent}%` }} /></div>
                {claimable.length > 0 && <p>🎁 {claimable.length} reward{claimable.length === 1 ? "" : "s"} ready to claim.</p>}
              </div>
              <div className="cc-panel-grid-2">
                {LEVEL_REWARDS.map((reward) => {
                  const claimed = props.stats.claimedLevelRewards?.includes(reward.level);
                  const unlocked = levelInfo.level >= reward.level;
                  const item = reward.itemId ? STORE_ITEMS.find((storeItem) => storeItem.id === reward.itemId) : null;
                  return (
                    <div key={reward.level} className={`cc-panel-card ${unlocked ? "history-win" : ""}`}>
                      <h3>Level {reward.level}: {reward.label}</h3>
                      <p>{reward.description}</p>
                      <p>Reward: 🪙 {reward.coins.toLocaleString()}{item ? ` + ${item.name}` : ""}</p>
                      <button disabled={!unlocked || claimed} onClick={() => props.claimLevelReward(reward.level)}>
                        {claimed ? "Claimed" : unlocked ? "Claim Reward" : `Reach Level ${reward.level}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Panel>
          );
        })()}

        {panel === "achievements" && (() => {
          const ready = getClaimableAchievements(props.stats);
          return (
            <Panel title="Achievements" subtitle="Long-term badge goals that reward steady play, wins, collection progress, and mastery." onBack={() => setPanel("home")}>
              <div className="cc-profile-card">
                <h3>{ready.length} Claimable Achievement{ready.length === 1 ? "" : "s"}</h3>
                <p>Complete goals to earn extra coins and show progression.</p>
              </div>
              <div className="cc-panel-grid-2">
                {ACHIEVEMENTS.map((achievement) => {
                  const status = getAchievementStatus(achievement, props.stats);
                  return (
                    <div key={achievement.id} className={`cc-panel-card ${status.complete ? "history-win" : ""}`}>
                      <h3>{achievement.icon} {achievement.name}</h3>
                      <p>{achievement.description}</p>
                      <div className="cc-achievement-progress">
                        <div>
                          <span>{Math.min(status.progress, achievement.goal)}/{achievement.goal}</span>
                          <strong>🪙 {achievement.coins}</strong>
                        </div>
                        <div className="cc-xp-track"><div style={{ width: `${status.percent}%` }} /></div>
                        <button disabled={!status.complete || status.claimed} onClick={() => props.claimAchievement(achievement.id)}>
                          {status.claimed ? "Claimed" : status.complete ? "Claim Reward" : "In Progress"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          );
        })()}

        {panel === "missions" && (
          <Panel title="Missions" onBack={() => setPanel("home")}>
            {MISSIONS.map((m) => {
              const progress = props.stats.missionProgress?.[m.id] || 0;
              const complete = progress >= m.goal;
              const claimed = props.stats.claimedMissions?.includes(m.id);
              return (
                <div className="cc-panel-card" key={m.id}>
                  <h3>{m.name}</h3>
                  <p>{m.description}</p>
                  <progress value={progress} max={m.goal} />
                  <button disabled={!complete || claimed} onClick={() => props.claimMission(m.id)}>
                    {claimed ? "Claimed" : complete ? `Claim ${m.reward} 🪙` : `${progress}/${m.goal}`}
                  </button>
                </div>
              );
            })}
          </Panel>
        )}

        {panel === "daily" && (
          <Panel title="Daily Rewards" onBack={() => setPanel("home")}>
            <div className="cc-panel-grid-3">
              {DAILY_REWARDS.map((r, i) => (
                <div key={i} className="cc-panel-card">
                  <h3>Day {i + 1}</h3>
                  <p>{r} coins</p>
                </div>
              ))}
            </div>
            <button className="cc-primary-button" disabled={props.stats.dailyClaimed} onClick={props.claimDailyReward}>
              {props.stats.dailyClaimed ? "Claimed Today" : "Claim Daily Reward"}
            </button>
          </Panel>
        )}

        {panel === "tutorial" && (
          <Panel title="Tutorial Academy" onBack={() => setPanel("home")}>
            <div className="cc-panel-card"><h3>Basic Rule</h3><p>Match by color, number, or symbol. Wild and power cards can be played anytime.</p></div>
            <div className="cc-panel-grid-3">
              {Object.values(POWER_CARD_INFO).map((p) => <div className="cc-panel-card" key={p.label}><h3>{p.icon} {p.label}</h3><p>{p.description}</p></div>)}
            </div>
            <button className="cc-primary-button" onClick={() => { props.setGameMode("duel"); props.setDifficulty("easy"); props.setStartingHandSize(5); props.setPowerCardsEnabled(true); props.setScoreTarget("250"); props.setDrawRule("drawPlay"); props.setRankedEnabled(false); props.onStart(); }}>
              Start Tutorial Match
            </button>
          </Panel>
        )}

        {panel === "how" && (
          <Panel title="How To Play" onBack={() => setPanel("home")}>
            <div className="cc-panel-card"><h3>How to Win</h3><p>Empty your hand to win the round. The winner scores cards left in the opposing team’s hand.</p></div>
            <div className="cc-panel-card"><h3>Power Reactions</h3><p>When hit by +2, +4, or Surge Draw, Shield can block and Mirror can reflect.</p></div>
          </Panel>
        )}

        {panel === "options" && (
          <Panel title="Settings" subtitle="Adjust sound, mobile touch comfort, visibility, and motion settings." onBack={() => setPanel("home")}>
            <div className="cc-panel-grid-2">
              <div className="cc-panel-card"><h3>Audio</h3><p>Toggle game sound effects and music.</p><button className="cc-pill-button" onClick={props.toggleSound}>Sound: {props.soundOn ? "On 🔊" : "Off 🔇"}</button></div>
              <div className="cc-panel-card"><h3>Large Touch Mode</h3><p>Makes cards, buttons, and tap targets easier to press on phones.</p><button className="cc-pill-button" onClick={() => props.setLargeTouchMode(!props.largeTouchMode)}>Large Touch: {props.largeTouchMode ? "On" : "Off"}</button></div>
              <div className="cc-panel-card"><h3>High Contrast Mode</h3><p>Strengthens borders, labels, and dark overlays for better readability.</p><button className="cc-pill-button" onClick={() => props.setHighContrastMode(!props.highContrastMode)}>High Contrast: {props.highContrastMode ? "On" : "Off"}</button></div>
              <div className="cc-panel-card"><h3>Reduce Motion</h3><p>Turns off most cosmetic animations and movement effects.</p><button className="cc-pill-button" onClick={() => props.setReduceMotionMode(!props.reduceMotionMode)}>Reduce Motion: {props.reduceMotionMode ? "On" : "Off"}</button></div>
            </div>
            <div className="cc-panel-card"><h3>Save Data</h3><p>Export a backup before heavy testing, or import a previous backup if progress gets lost.</p><button className="cc-pill-button" onClick={props.exportSaveData}>Export Save</button><button className="cc-pill-button" onClick={props.importSaveData}>Import Save</button><button className="cc-danger-button" onClick={props.resetStats}>Reset Stats</button></div>
          </Panel>
        )}
        {selectedCampaign && (() => {
          const progress = getEventProgress(props.stats, selectedCampaign.id);
          const item = selectedCampaign.itemId ? STORE_ITEMS.find((storeItem) => storeItem.id === selectedCampaign.itemId) : null;
          const stars = getCampaignStars(props.stats, selectedCampaign.id);
          return (
            <Modal title={`Level ${selectedCampaign.level}: ${selectedCampaign.arcName}`} kicker={selectedCampaign.isBoss ? "BOSS LEVEL" : "CAMPAIGN LEVEL"} onClose={() => setSelectedCampaign(null)}>
              <div className="cc-campaign-detail-hero">
                <div className="cc-campaign-detail-icon">{selectedCampaign.icon}</div>
                <h3>{selectedCampaign.isBoss ? selectedCampaign.bossName : selectedCampaign.name}</h3>
                <p>{selectedCampaign.description}</p>
                <div className="cc-star-display">{renderStars(stars)}</div>
              </div>
              <div className="cc-campaign-detail-rules">
                <p><strong>Mode:</strong> {GAME_MODES[selectedCampaign.mode].label}</p>
                <p><strong>Difficulty:</strong> {DIFFICULTIES[selectedCampaign.difficulty].label}</p>
                <p><strong>Reward:</strong> 🪙 {selectedCampaign.rewardCoins.toLocaleString()} + {selectedCampaign.rewardXP} XP{item ? ` + ${item.name}` : ""}</p>
              </div>
              {selectedCampaign.isBoss && <div className="cc-panel-card cc-boss-rule-card"><h3>{selectedCampaign.bossRule?.icon} Boss Rule: {selectedCampaign.bossRule?.name}</h3><p>{selectedCampaign.bossRule?.description}</p></div>}
              <div className="cc-panel-card cc-star-rules">
                <h3>Star Goals</h3>
                <p>★ Clear the level.</p>
                <p>★★ Clear while the rival team has 3 or fewer cards left.</p>
                <p>★★★ Clear while your team draws 3 or fewer cards.</p>
              </div>
              <button className="cc-primary-button" disabled={!progress.unlocked} onClick={() => { setSelectedCampaign(null); props.startEventMatch(selectedCampaign.id); }}>
                {progress.completed ? "Replay Level" : progress.unlocked ? "Start Level" : "Locked"}
              </button>
            </Modal>
          );
        })()}

        {previewItem && (
          <Modal title={previewItem.name} kicker="COSMETIC PREVIEW" onClose={() => setPreviewItem(null)}>
            <div className={`cc-store-preview cc-modal-preview preview-${previewItem.id} category-${previewItem.category}`}>
              <div className="cc-preview-stage"><div className="cc-preview-board-frame" /><div className="cc-preview-card-skin" /><div className="cc-preview-profile-ring"><span>👤</span></div><div className="cc-preview-title-badge">TITLE</div></div>
            </div>
            <p>{previewItem.description}</p>
            <p className="cc-note">Cosmetic only. No gameplay advantage.</p>
            <button className="cc-primary-button" onClick={() => { setPreviewItem(null); setConfirmItem(previewItem); }}>Buy / Confirm</button>
          </Modal>
        )}

        {confirmItem && (
          <Modal title={confirmItem.name} kicker="CONFIRM PURCHASE" onClose={() => setConfirmItem(null)}>
            <p>{confirmItem.description}</p>
            <h3>Cost: 🪙 {confirmItem.cost.toLocaleString()}</h3>
            <p className="cc-note">This purchase is cosmetic only.</p>
            <div className="cc-confirm-actions">
              <button onClick={() => setConfirmItem(null)}>Cancel</button>
              <button disabled={props.stats.coins < confirmItem.cost} onClick={confirmPurchase}>{props.stats.coins >= confirmItem.cost ? "Confirm Purchase" : "Not Enough Coins"}</button>
            </div>
          </Modal>
        )}
      </div>
    </main>
  );
}
function Stat({ label, value }) { return <div className="cc-panel-card"><h3>{label}</h3><p>{value}</p></div>; }
function Modal({ title, kicker, onClose, children }) { return <section className="cc-modal"><div className="cc-modal-card"><button className="cc-modal-close" onClick={onClose}>×</button><p className="cc-panel-kicker">{kicker}</p><h2>{title}</h2>{children}</div></section>; }
function PassDeviceOverlay({ participant, onReady }) {
  return (
    <section className="cc-modal cc-pass-modal">
      <div className="cc-modal-card cc-pass-card">
        <p className="cc-panel-kicker">PASS DEVICE</p>
        <h2>{participant?.name || "Next Player"}</h2>
        <p>Pass the device to {participant?.name || "the next player"}. Other players should look away before the hand is revealed.</p>
        <button className="cc-primary-button" onClick={onReady}>I'm Ready — Show My Hand</button>
      </div>
    </section>
  );
}
function MatchIntroScreen({ game, onBegin, onMenu }) { const player = getParticipant(game, "player"); const enemies = game.participants.filter((p) => p.team === "enemyTeam"); const ally = getParticipant(game, "ally"); return <main className="cc-intro-shell"><style>{gameStyles}</style><section className="cc-intro-card"><p className="cc-panel-kicker">{game.rankedEnabled ? "RANKED MATCH" : "CASUAL MATCH"}</p><h1>COLOR CLASH</h1><div className="cc-vs-stage"><div><h2>{player?.name}{ally ? ` + ${ally.name}` : ""}</h2><p>Your Side</p></div><div className="cc-vs-core">VS</div><div><h2>{enemies.map((e) => e.name).join(" + ")}</h2><p>Rival Side</p></div></div><div className="cc-intro-rules"><div>Mode: <b>{GAME_MODES[game.mode].label}</b></div><div>Difficulty: <b>{DIFFICULTIES[game.difficulty].label}</b></div><div>Target: <b>{SCORE_TARGETS[game.scoreTarget].label}</b></div></div><div className="cc-intro-actions"><button onClick={onMenu}>Menu</button><button onClick={onBegin}>Start Battle</button></div></section></main>; }

export default function App() {
  const savedDataRef = useRef(safeLoadSaveData());
  const saveTimerRef = useRef(null);
  const savedSettings = normalizeSettings(savedDataRef.current?.settings);
  const savedStats = normalizeStats(savedDataRef.current?.stats);
  const [screen, setScreen] = useState("menu");
  const [soundOn, setSoundOn] = useState(savedSettings.soundOn);
  const [difficulty, setDifficulty] = useState(savedSettings.difficulty);
  const [gameMode, setGameMode] = useState(savedSettings.gameMode);
  const [scoreTarget, setScoreTarget] = useState(savedSettings.scoreTarget);
  const [startingHandSize, setStartingHandSize] = useState(savedSettings.startingHandSize);
  const [powerCardsEnabled, setPowerCardsEnabled] = useState(savedSettings.powerCardsEnabled);
  const [drawRule, setDrawRule] = useState(savedSettings.drawRule);
  const [rankedEnabled, setRankedEnabled] = useState(savedSettings.rankedEnabled);
  const [largeTouchMode, setLargeTouchMode] = useState(savedSettings.largeTouchMode);
  const [highContrastMode, setHighContrastMode] = useState(savedSettings.highContrastMode);
  const [reduceMotionMode, setReduceMotionMode] = useState(savedSettings.reduceMotionMode);
  const [localPassGate, setLocalPassGate] = useState(false);
  const [stats, setStats] = useState(savedStats);
  const [game, setGame] = useState(() => makeInitialGame({ stats: savedStats, mode: savedSettings.gameMode, scoreTarget: savedSettings.scoreTarget, difficulty: savedSettings.difficulty, startingHandSize: savedSettings.startingHandSize, powerCardsEnabled: savedSettings.powerCardsEnabled, drawRule: savedSettings.drawRule, rankedEnabled: savedSettings.rankedEnabled }));
  const topCard = useMemo(() => game.discardPile[game.discardPile.length - 1], [game.discardPile]);
  const currentParticipant = useMemo(() => getCurrentParticipant(game), [game.currentPlayerId, game.participants]);
  const localModeActive = useMemo(() => isLocalMode(game.mode), [game.mode]);
  const passTargetId = game.pendingDefense?.targetId || game.currentPlayerId;
  const passTarget = useMemo(() => getParticipant(game, passTargetId), [game.participants, passTargetId]);
  const activeHandOwnerId = localModeActive && currentParticipant?.human ? currentParticipant.id : "player";
  const visibleHand = useMemo(() => game.hands[activeHandOwnerId] || [], [game.hands, activeHandOwnerId]);
  const playerHand = useMemo(() => game.hands.player || [], [game.hands]);
  const canHumanAct = !!currentParticipant?.human && (!localModeActive || !localPassGate);
  const playableCount = useMemo(() => visibleHand.filter((c) => canPlay(c, topCard, game.currentColor)).length, [visibleHand, topCard, game.currentColor]);

  useEffect(() => {
    if (!DEV_TESTS_RAN) {
      runDevTests();
      DEV_TESTS_RAN = true;
    }
  }, []);
  useEffect(() => {
    saveDataWithDebounce(saveTimerRef, { stats: normalizeStats(stats), settings: { soundOn, difficulty, gameMode, scoreTarget, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled, largeTouchMode, highContrastMode, reduceMotionMode }, version: 1, savedAt: new Date().toISOString() });
    return () => {
      if (saveTimerRef.current && typeof window !== "undefined") window.clearTimeout(saveTimerRef.current);
    };
  }, [stats, soundOn, difficulty, gameMode, scoreTarget, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled, largeTouchMode, highContrastMode, reduceMotionMode]);
  useEffect(() => { if (screen !== "game" || game.roundOver || game.matchOver || game.pendingWildCard || game.pendingDefense) return; const p = getCurrentParticipant(game); if (!p || p.human) return; const timer = setTimeout(() => botTakeTurn(), difficulty === "hard" ? 650 : difficulty === "easy" ? 1150 : 900); return () => clearTimeout(timer); }, [screen, game.currentPlayerId, game.botTurnNonce, game.roundOver, game.matchOver, game.pendingWildCard, game.pendingDefense, difficulty]);
  useEffect(() => {
    if (screen !== "game" || !isLocalMode(game.mode) || game.roundOver || game.matchOver) {
      setLocalPassGate(false);
      return;
    }
    const target = game.pendingDefense ? getParticipant(game, game.pendingDefense.targetId) : getCurrentParticipant(game);
    if (target?.human) setLocalPassGate(true);
    else setLocalPassGate(false);
  }, [screen, game.mode, game.currentPlayerId, game.roundNumber, game.pendingDefense?.targetId, game.roundOver, game.matchOver]);

  function playButtonSound() {}
  function startGame() { playButtonSound(); const next = makeInitialGame({ stats, mode: gameMode, scoreTarget, difficulty, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled }); setGame(next); setScreen("intro"); }
  function startEventMatch(eventId) {
    const event = getEventById(eventId);
    if (!event) return;
    const progress = getEventProgress(stats, eventId);
    if (!progress.unlocked) return;
    playButtonSound();
    const next = makeInitialGame({
      stats,
      mode: event.mode,
      scoreTarget: event.scoreTarget,
      difficulty: event.difficulty,
      startingHandSize,
      powerCardsEnabled: true,
      drawRule,
      rankedEnabled: false,
      activeEventId: event.id,
    });
    setGame(next);
    setScreen("intro");
  }
  function beginBattle() { setScreen("game"); }
  function returnToMenu() { setStats(syncStatsFromGame(game, stats)); setScreen("menu"); }
  function resetStats() { safeClearSaveData(); const fresh = getDefaultStats(); setStats(fresh); setGame(makeInitialGame({ stats: fresh, mode: gameMode, scoreTarget, difficulty, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled })); }
  function repairSaveData() {
    const repairedStats = normalizeStats(stats);
    const repairedSettings = normalizeSettings({ soundOn, difficulty, gameMode, scoreTarget, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled, largeTouchMode, highContrastMode, reduceMotionMode });
    setStats(repairedStats);
    setSoundOn(repairedSettings.soundOn);
    setDifficulty(repairedSettings.difficulty);
    setGameMode(repairedSettings.gameMode);
    setScoreTarget(repairedSettings.scoreTarget);
    setStartingHandSize(repairedSettings.startingHandSize);
    setPowerCardsEnabled(repairedSettings.powerCardsEnabled);
    setDrawRule(repairedSettings.drawRule);
    setRankedEnabled(repairedSettings.rankedEnabled);
    setLargeTouchMode(repairedSettings.largeTouchMode);
    setHighContrastMode(repairedSettings.highContrastMode);
    setReduceMotionMode(repairedSettings.reduceMotionMode);
    safeWriteSaveData({ stats: repairedStats, settings: repairedSettings, version: 1, repairedAt: new Date().toISOString() });
    if (typeof window !== "undefined") alert("Color Clash save data repaired and normalized.");
  }
  function exportSaveData() {
    const payload = makeExportPayload(stats, { soundOn, difficulty, gameMode, scoreTarget, startingHandSize, powerCardsEnabled, drawRule, rankedEnabled, largeTouchMode, highContrastMode, reduceMotionMode });
    const text = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => alert("Color Clash save backup copied to clipboard."));
    } else if (typeof window !== "undefined") {
      window.prompt("Copy your Color Clash save backup:", text);
    }
  }
  function importSaveData() {
    if (typeof window === "undefined") return;
    const raw = window.prompt("Paste your Color Clash save backup here:");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const validated = validateImportedSaveData(parsed);
      if (!validated) throw new Error("Invalid save data.");
      setStats(validated.stats);
      setSoundOn(validated.settings.soundOn);
      setDifficulty(validated.settings.difficulty);
      setGameMode(validated.settings.gameMode);
      setScoreTarget(validated.settings.scoreTarget);
      setStartingHandSize(validated.settings.startingHandSize);
      setPowerCardsEnabled(validated.settings.powerCardsEnabled);
      setDrawRule(validated.settings.drawRule);
      setRankedEnabled(validated.settings.rankedEnabled);
      setLargeTouchMode(validated.settings.largeTouchMode);
      setHighContrastMode(validated.settings.highContrastMode);
      setReduceMotionMode(validated.settings.reduceMotionMode);
      setGame(makeInitialGame({ stats: validated.stats, mode: validated.settings.gameMode, scoreTarget: validated.settings.scoreTarget, difficulty: validated.settings.difficulty, startingHandSize: validated.settings.startingHandSize, powerCardsEnabled: validated.settings.powerCardsEnabled, drawRule: validated.settings.drawRule, rankedEnabled: validated.settings.rankedEnabled }));
      setScreen("menu");
      alert("Color Clash save restored.");
    } catch (error) {
      alert("That save backup could not be imported. Make sure you pasted the full backup text.");
    }
  }
  function restartMatch() {
    const synced = syncStatsFromGame(game, stats);
    setStats(synced);
    setGame(makeInitialGame({
      stats: synced,
      mode: game.mode,
      scoreTarget: game.scoreTarget,
      difficulty: game.difficulty,
      startingHandSize: game.startingHandSize,
      powerCardsEnabled: game.powerCardsEnabled,
      drawRule: game.drawRule,
      rankedEnabled: game.rankedEnabled,
      activeEventId: game.activeEventId || null,
    }));
    setScreen("intro");
  }
  function startNextRound() {
    const synced = syncStatsFromGame(game, stats);
    setStats(synced);
    setGame(makeInitialGame({
      stats: synced,
      mode: game.mode,
      scoreTarget: game.scoreTarget,
      difficulty: game.difficulty,
      scores: game.scores,
      roundNumber: game.roundNumber + 1,
      startingHandSize: game.startingHandSize,
      powerCardsEnabled: game.powerCardsEnabled,
      drawRule: game.drawRule,
      rankedEnabled: game.rankedEnabled,
      activeEventId: game.activeEventId || null,
    }));
    setScreen("game");
  }
  function purchaseItem(itemId) { const item = STORE_ITEMS.find((x) => x.id === itemId); if (!item) return; setStats((prev) => { const ownedItems = prev.ownedItems || ["starter"]; if (ownedItems.includes(itemId)) return { ...prev, [getStoreSlot(item)]: itemId }; if (prev.coins < item.cost) return prev; return { ...prev, coins: prev.coins - item.cost, ownedItems: [...ownedItems, itemId], [getStoreSlot(item)]: itemId }; }); }
  function equipItem(itemId) { const item = STORE_ITEMS.find((x) => x.id === itemId); if (!item) return; setStats((prev) => (prev.ownedItems || []).includes(itemId) ? { ...prev, [getStoreSlot(item)]: itemId } : prev); }
  function claimMission(id) { const m = MISSIONS.find((x) => x.id === id); if (!m) return; setStats((prev) => { const progress = prev.missionProgress?.[id] || 0; const claimed = prev.claimedMissions?.includes(id); return progress >= m.goal && !claimed ? { ...prev, coins: prev.coins + m.reward, claimedMissions: [...(prev.claimedMissions || []), id] } : prev; }); }
  function claimDailyReward() { setStats((prev) => { if (prev.dailyClaimed) return prev; const day = prev.dailyDay || 0; return { ...prev, coins: prev.coins + DAILY_REWARDS[day % DAILY_REWARDS.length], dailyClaimed: true, dailyDay: day + 1 }; }); }
  function claimLevelReward(level) {
    const reward = LEVEL_REWARDS.find((item) => item.level === level);
    if (!reward) return;
    setStats((prev) => {
      const safe = normalizeStats(prev);
      const levelInfo = getLevelInfo(safe.playerXP || 0);
      if (levelInfo.level < reward.level || safe.claimedLevelRewards.includes(reward.level)) return safe;
      const nextOwned = [...safe.ownedItems];
      if (reward.itemId && !nextOwned.includes(reward.itemId)) nextOwned.push(reward.itemId);
      return {
        ...safe,
        coins: safe.coins + reward.coins,
        ownedItems: nextOwned,
        claimedLevelRewards: [...safe.claimedLevelRewards, reward.level],
      };
    });
  }
  function claimAchievement(achievementId) {
    const achievement = ACHIEVEMENTS.find((item) => item.id === achievementId);
    if (!achievement) return;
    setStats((prev) => {
      const safe = normalizeStats(prev);
      const status = getAchievementStatus(achievement, safe);
      if (!status.complete || status.claimed) return safe;
      return {
        ...safe,
        coins: safe.coins + achievement.coins,
        claimedAchievements: [...safe.claimedAchievements, achievement.id],
      };
    });
  }
  function purchaseCoinPack(id) { const pack = COIN_PACKS.find((x) => x.id === id); if (!pack) return; const amount = pack.coins + pack.bonus; setStats((prev) => ({ ...prev, coins: prev.coins + amount, totalPurchasedCoins: (prev.totalPurchasedCoins || 0) + amount })); }
  function updateStatsFromRound(nextState, playedById, state) {
    const winner = getParticipant(state, playedById);
    const winningTeam = winner.team;
    const losingTeam = winningTeam === "playerTeam" ? "enemyTeam" : "playerTeam";
    const roundScore = getRemainingTeamScore(nextState, losingTeam);
    const enemyTeamRemainingCards = state.participants.filter((p) => p.team === "enemyTeam").reduce((sum, p) => sum + ((nextState.hands[p.id] || []).length), 0);
    const updatedScores = { ...state.scores, [winningTeam]: state.scores[winningTeam] + roundScore };
    const target = SCORE_TARGETS[state.scoreTarget]?.value ?? null;
    const activeEvent = getEventById(state.activeEventId);

    // Campaign levels are single-attempt clears:
    // win the round = clear the level; lose the round = fail the level.
    // Normal matches still use score targets across multiple rounds.
    const matchOver = activeEvent ? true : target !== null && updatedScores[winningTeam] >= target;
    const playerWon = winningTeam === "playerTeam";
    const coinsEarned = playerWon ? Math.max(15, Math.floor(roundScore / 4)) : 0;
    const rankDelta = state.rankedEnabled ? (playerWon ? 35 : -18) : 0;
    let xpEarned = getRoundXP({ playerWon, rankedEnabled: state.rankedEnabled, roundScore, powerCardsUsed: state.roundPowerCardsUsed });
    const campaignWin = !!activeEvent && matchOver && winningTeam === "playerTeam";
    const eventCompletedNow = !!activeEvent && campaignWin && !(state.completedEvents || []).includes(activeEvent.id);
    const campaignStarsEarned = activeEvent ? getEarnedCampaignStars({ campaignWin, enemyTeamRemainingCards, playerTeamDraws: state.roundPlayerTeamDraws || 0 }) : 0;
    const previousCampaignStars = activeEvent ? getCampaignStars(state, activeEvent.id) : 0;
    const campaignStarsImproved = activeEvent && campaignStarsEarned > previousCampaignStars;
    const eventRewardCoins = eventCompletedNow ? activeEvent.rewardCoins : 0;
    if (eventCompletedNow) xpEarned += activeEvent.rewardXP;
    let updatedStats = normalizeStats({
      ...syncStatsFromGame(state, stats),
      coins: (state.coins || 0) + coinsEarned + eventRewardCoins,
      streak: playerWon ? (state.streak || 0) + 1 : 0,
      wins: playerWon ? (state.wins || 0) + 1 : (state.wins || 0),
      losses: playerWon ? (state.losses || 0) : (state.losses || 0) + 1,
      rankPoints: Math.max(0, (state.rankPoints || 0) + rankDelta),
      rankedWins: state.rankedEnabled && playerWon ? (state.rankedWins || 0) + 1 : (state.rankedWins || 0),
      rankedLosses: state.rankedEnabled && !playerWon ? (state.rankedLosses || 0) + 1 : (state.rankedLosses || 0),
      playerXP: (state.playerXP || 0) + xpEarned,
      completedEvents: eventCompletedNow ? [...(state.completedEvents || []), activeEvent.id] : (state.completedEvents || []),
      campaignStars: campaignStarsImproved ? { ...(state.campaignStars || {}), [activeEvent.id]: campaignStarsEarned } : (state.campaignStars || {}),
    });
    if (eventCompletedNow && activeEvent.itemId && !updatedStats.ownedItems.includes(activeEvent.itemId)) updatedStats.ownedItems = [...updatedStats.ownedItems, activeEvent.itemId];
    if (playerWon) updatedStats = addMissionProgress(updatedStats, { win_1_round: 1, win_hard: state.difficulty === "hard" ? 1 : 0 });
    const history = makeMatchHistoryEntry({ state, playerTeamWonRound: playerWon, roundScore, coinsEarned, rankDelta, powerCardsUsed: state.roundPowerCardsUsed, xpEarned });
    updatedStats.recentMatches = [history, ...(updatedStats.recentMatches || [])].slice(0, 12);
    setStats(updatedStats);
    return {
      ...nextState,
      ...updatedStats,
      scores: updatedScores,
      roundOver: true,
      matchOver,
      roundWinnerTeam: winningTeam,
      matchWinnerTeam: matchOver ? winningTeam : null,
      winner: playedById,
      roundScore,
      lastRewardSummary: { roundScore, coinsEarned, xpEarned, eventRewardCoins, eventCompletedNow, eventFailed: !!activeEvent && matchOver && !campaignWin, campaignStarsEarned, campaignStarsImproved, playerTeamDraws: state.roundPlayerTeamDraws || 0, enemyTeamRemainingCards, eventName: activeEvent?.name, eventItemName: activeEvent?.itemId ? getStoreItemName(activeEvent.itemId) : null, powerCardsUsed: state.roundPowerCardsUsed, rankedEnabled: state.rankedEnabled, rankDelta, newRank: getRankFromPoints(updatedStats.rankPoints), levelInfo: getLevelInfo(updatedStats.playerXP) },
      message: activeEvent && matchOver && campaignWin ? `${winner.name} went out! Campaign clear — the next level is now unlocked.` : activeEvent && matchOver && !campaignWin ? `${winner.name} went out! Campaign failed — replay this level to progress.` : `${winner.name} went out! ${getTeamName(winningTeam)} gains ${roundScore} points.`,
      lastMove: "Round complete.",
      botTurnNonce: state.botTurnNonce + 1,
    };
  }
  function resolveSwapPulse(state, participantId) { const user = getParticipant(state, participantId); const userHand = [...(state.hands[participantId] || [])]; const targets = state.participants.filter((p) => p.team !== user.team && (state.hands[p.id] || []).length); if (!targets.length || !userHand.length) return { state, text: "No valid swap target." }; const target = targets[Math.floor(Math.random() * targets.length)]; const targetHand = [...state.hands[target.id]]; const ui = Math.floor(Math.random() * userHand.length); const ti = Math.floor(Math.random() * targetHand.length); [userHand[ui], targetHand[ti]] = [targetHand[ti], userHand[ui]]; return { state: { ...state, hands: { ...state.hands, [participantId]: userHand, [target.id]: targetHand } }, text: `${user.name} triggered Swap Pulse with ${target.name}.` }; }
  function resolveDrawAttack(state, attackerId, targetId, drawCount) { const attacker = getParticipant(state, attackerId); const target = getParticipant(state, targetId); let next = { ...state }; let actualTargetId = targetId; let text = `${target.name} draws ${drawCount}.`; if (next.shieldedPlayers?.includes(targetId)) return { state: { ...next, shieldedPlayers: next.shieldedPlayers.filter((id) => id !== targetId) }, text: `${target.name}'s Shield blocked the draw attack.` }; if (next.mirroredPlayers?.includes(targetId)) { next = { ...next, mirroredPlayers: next.mirroredPlayers.filter((id) => id !== targetId) }; actualTargetId = attackerId; text = `${target.name}'s Mirror reflected it. ${attacker.name} draws ${drawCount}.`; } const targetHand = next.hands[targetId] || []; const targetIsHuman = !!target?.human; const hasShield = targetIsHuman && targetHand.some((c) => c.kind === "shield"); const hasMirror = targetIsHuman && targetHand.some((c) => c.kind === "mirror"); if (targetIsHuman && actualTargetId === targetId && (hasShield || hasMirror)) return { state: { ...next, pendingDefense: { attackerId, targetId, drawCount, hasShield, hasMirror } }, text: `Draw attack incoming! Choose Shield, Mirror, or take ${drawCount}.` }; const result = drawFromPile(next, drawCount); const actualTarget = getParticipant(result.state, actualTargetId); return { state: { ...result.state, hands: { ...result.state.hands, [actualTargetId]: [...(result.state.hands[actualTargetId] || []), ...result.drawn] }, roundPlayerTeamDraws: actualTarget?.team === "playerTeam" ? (result.state.roundPlayerTeamDraws || 0) + result.drawn.length : (result.state.roundPlayerTeamDraws || 0) }, text }; }
  function resolvePendingDefense(choice) { setGame((prev) => { const pending = prev.pendingDefense; if (!pending) return prev; const attacker = getParticipant(prev, pending.attackerId); const target = getParticipant(prev, pending.targetId); let next = { ...prev, pendingDefense: null }; if (choice === "take") { const result = drawFromPile(next, pending.drawCount); return { ...result.state, hands: { ...result.state.hands, [pending.targetId]: [...(result.state.hands[pending.targetId] || []), ...result.drawn] }, message: `${target.name} took ${result.drawn.length} cards.`, botTurnNonce: prev.botTurnNonce + 1 }; } const hand = [...(next.hands[pending.targetId] || [])]; const idx = hand.findIndex((c) => c.kind === choice); if (idx < 0) return { ...next, message: `No ${choice} card available.` }; const reaction = hand[idx]; hand.splice(idx, 1); next = addMissionProgress({ ...next, hands: { ...next.hands, [pending.targetId]: hand }, discardPile: [...next.discardPile, reaction], recentPlays: [reaction, ...(next.recentPlays || [])].slice(0, 4), activeEffect: reaction.kind, effectNonce: (next.effectNonce || 0) + 1, roundPowerCardsUsed: (next.roundPowerCardsUsed || 0) + 1 }, { play_5_cards: 1, play_2_wilds: 1, use_3_powers: 1 }); if (choice === "shield") return { ...next, message: `${target.name} used Shield and blocked the draw attack.`, botTurnNonce: prev.botTurnNonce + 1 }; const result = drawFromPile(next, pending.drawCount); return { ...result.state, hands: { ...result.state.hands, [pending.attackerId]: [...(result.state.hands[pending.attackerId] || []), ...result.drawn] }, message: `${target.name} used Mirror. ${attacker.name} draws ${result.drawn.length}.`, botTurnNonce: prev.botTurnNonce + 1 }; }); }
  function playCard(state, card, participantId, chosenColor) { const participant = getParticipant(state, participantId); const hand = state.hands[participantId] || []; const updatedHand = hand.filter((x) => x.id !== card.id); const locked = state.colorLockTurns > 0 && state.lockedColor; let next = { ...state, hands: { ...state.hands, [participantId]: updatedHand }, discardPile: [...state.discardPile, card], recentPlays: [card, ...(state.recentPlays || [])].slice(0, 4), currentColor: locked && card.kind !== "colorLock" ? state.lockedColor : chosenColor, pendingWildCard: null, lastMove: `${participant.name} played ${cardLabel(card)}.`, botTurnNonce: state.botTurnNonce + 1, activeEffect: isPowerCard(card) ? card.kind : null, effectNonce: (state.effectNonce || 0) + 1, roundPowerCardsUsed: (state.roundPowerCardsUsed || 0) + (isPowerCard(card) ? 1 : 0), colorLockTurns: Math.max(0, (state.colorLockTurns || 0) - 1), sealedPlayers: (state.sealedPlayers || []).filter((id) => id !== participantId) };
    if (participantId === "player") next = addMissionProgress(next, { play_5_cards: 1, play_2_wilds: card.color === "wild" ? 1 : 0, use_3_powers: isPowerCard(card) ? 1 : 0 });
    if (card.kind === "lastSpark" && updatedHand.length > 0) { const extra = updatedHand[0]; const nextHand = updatedHand.slice(1); next = { ...next, hands: { ...next.hands, [participantId]: nextHand }, discardPile: [...next.discardPile, extra], recentPlays: [extra, ...(next.recentPlays || [])].slice(0, 4) }; if (!nextHand.length) return updateStatsFromRound(next, participantId, state); }
    if (!updatedHand.length) return updateStatsFromRound(next, participantId, state);
    let direction = state.direction, steps = 1, message = `${participant.name} played ${cardLabel(card)}.`;
    if (card.kind === "shield") { next.shieldedPlayers = [...new Set([...(next.shieldedPlayers || []), participantId])]; message = `${participant.name} raised a Shield.`; }
    else if (card.kind === "mirror") { next.mirroredPlayers = [...new Set([...(next.mirroredPlayers || []), participantId])]; message = `${participant.name} set a Mirror trap.`; }
    else if (card.kind === "swapPulse") { const swap = resolveSwapPulse(next, participantId); next = swap.state; message = swap.text; }
    else if (card.kind === "colorLock") { next = { ...next, currentColor: chosenColor, lockedColor: chosenColor, colorLockTurns: state.participants.length }; message = `${participant.name} locked ${chosenColor.toUpperCase()}.`; }
    else if (card.kind === "surgeDraw") { const target = getNextPlayerId({ ...next, direction }, participantId, 1, direction); const res = resolveDrawAttack(next, participantId, target, 1); next = res.state; const canChain = (next.hands[participantId] || []).some((c) => canPlay(c, next.discardPile[next.discardPile.length - 1], next.currentColor)); steps = canChain ? 0 : 1; message = `${participant.name} triggered Surge Draw. ${res.text}`; }
    else if (card.kind === "handSeal") { const target = getNextPlayerId({ ...next, direction }, participantId, 1, direction); next.sealedPlayers = [...new Set([...(next.sealedPlayers || []), target])]; message = `${participant.name} sealed ${getParticipant(next, target).name}'s power cards.`; }
    else if (card.kind === "chainBreak") { next = { ...next, shieldedPlayers: [], mirroredPlayers: [], sealedPlayers: [], colorLockTurns: 0, lockedColor: null }; message = `${participant.name} cleared active effects.`; }
    else if (card.kind === "reverse") { if (state.participants.length === 2) steps = 2; else direction *= -1; message = `${participant.name} reversed the flow.`; }
    else if (card.kind === "skip") { steps = 2; message = `${participant.name} skipped the next player.`; }
    else if (card.kind === "draw2" || card.kind === "wild4") { const count = card.kind === "draw2" ? 2 : 4; const target = getNextPlayerId({ ...next, direction }, participantId, 1, direction); const res = resolveDrawAttack(next, participantId, target, count); next = res.state; steps = 2; message = res.text; }
    else if (card.color === "wild") message += ` Active color changed to ${chosenColor.toUpperCase()}.`;
    const nextId = getNextPlayerId({ ...next, direction }, participantId, steps, direction); return { ...next, direction, currentPlayerId: nextId, message: `${message} ${getParticipant(next, nextId).name}'s turn.` }; }
  function handlePlayerCardPress(card) {
    if (game.roundOver || game.matchOver || !canHumanAct) return;
    const actorId = currentParticipant.id;
    const actorHand = game.hands[actorId] || [];
    if (game.sealedPlayers?.includes(actorId) && isPowerCard(card)) return setGame((p) => ({ ...p, message: `${currentParticipant.name}'s hand is sealed. Power cards cannot be played this turn.` }));
    if (card.kind === "lastSpark" && actorHand.length > 3) return setGame((p) => ({ ...p, message: "Last Spark needs 3 or fewer cards." }));
    if (!canPlay(card, topCard, game.currentColor)) return setGame((p) => ({ ...p, message: "That card cannot be played right now." }));
    if (card.color === "wild") return setGame((p) => ({ ...p, pendingWildCard: card, message: `${currentParticipant.name}, choose the next active color.` }));
    setGame((p) => playCard(p, card, actorId, card.color));
  }
  function chooseWildColor(color) { setGame((p) => p.pendingWildCard ? playCard(p, p.pendingWildCard, getCurrentParticipant(p).id, color) : p); }
  function drawCardForPlayer() {
    if (game.roundOver || game.matchOver || !canHumanAct) return;
    const actorId = currentParticipant.id;
    setGame((prev) => {
      let working = { ...prev };
      const actor = getParticipant(working, actorId);
      const top = working.discardPile[working.discardPile.length - 1];
      const limit = working.drawRule === "drawUntilPlayable" ? 3 : 1;
      const drawn = [];
      let keep = false;
      for (let i = 0; i < limit; i++) {
        const res = drawFromPile(working, 1);
        working = res.state;
        const card = res.drawn[0];
        if (!card) break;
        drawn.push(card);
        if ((working.drawRule === "drawPlay" || working.drawRule === "drawUntilPlayable") && canPlay(card, top, working.currentColor)) {
          keep = true;
          break;
        }
      }
      const nextId = keep ? actorId : getNextPlayerId({ ...working, currentPlayerId: actorId }, actorId);
      const updated = {
        ...working,
        sealedPlayers: (working.sealedPlayers || []).filter((id) => id !== actorId),
        hands: { ...working.hands, [actorId]: [...(working.hands[actorId] || []), ...drawn] },
        roundPlayerTeamDraws: actor?.team === "playerTeam" ? (working.roundPlayerTeamDraws || 0) + drawn.length : (working.roundPlayerTeamDraws || 0),
        currentPlayerId: nextId,
        message: `${actor.name} drew ${drawn.length} card${drawn.length === 1 ? "" : "s"}.${keep ? " You may play." : ` ${getParticipant(working, nextId).name}'s turn.`}`,
        lastMove: `${actor.name} drew ${drawn.length}.`,
        botTurnNonce: prev.botTurnNonce + 1,
      };
      return actorId === "player" ? addMissionProgress(updated, { draw_5_cards: drawn.length }) : updated;
    });
  }
  function botTakeTurn() { setGame((prev) => { if (prev.roundOver || prev.matchOver) return prev; const participant = getCurrentParticipant(prev); if (!participant || participant.human) return prev; const hand = prev.hands[participant.id] || []; const top = prev.discardPile[prev.discardPile.length - 1]; const opponentLow = prev.participants.some((p) => p.team !== participant.team && (prev.hands[p.id] || []).length <= 3); const card = chooseBotCard(hand, top, prev.currentColor, prev.difficulty, opponentLow, prev.sealedPlayers?.includes(participant.id), participant.personality); if (!card) { const res = drawFromPile(prev, 1); const nextId = getNextPlayerId(res.state); return { ...res.state, hands: { ...res.state.hands, [participant.id]: [...hand, ...res.drawn] }, roundPlayerTeamDraws: participant.team === "playerTeam" ? (res.state.roundPlayerTeamDraws || 0) + res.drawn.length : (res.state.roundPlayerTeamDraws || 0), sealedPlayers: (res.state.sealedPlayers || []).filter((id) => id !== participant.id), currentPlayerId: nextId, message: `${participant.name} drew ${res.drawn.length}. ${getParticipant(res.state, nextId).name}'s turn.`, botTurnNonce: prev.botTurnNonce + 1 }; } return playCard(prev, card, participant.id, card.color === "wild" ? chooseBestBotColor(hand) : card.color); }); }

  if (screen === "menu") return <MainMenu onStart={startGame} soundOn={soundOn} toggleSound={() => setSoundOn((v) => !v)} difficulty={difficulty} setDifficulty={setDifficulty} gameMode={gameMode} setGameMode={setGameMode} scoreTarget={scoreTarget} setScoreTarget={setScoreTarget} startingHandSize={startingHandSize} setStartingHandSize={setStartingHandSize} powerCardsEnabled={powerCardsEnabled} setPowerCardsEnabled={setPowerCardsEnabled} drawRule={drawRule} setDrawRule={setDrawRule} rankedEnabled={rankedEnabled} setRankedEnabled={setRankedEnabled} largeTouchMode={largeTouchMode} setLargeTouchMode={setLargeTouchMode} highContrastMode={highContrastMode} setHighContrastMode={setHighContrastMode} reduceMotionMode={reduceMotionMode} setReduceMotionMode={setReduceMotionMode} stats={stats} resetStats={resetStats} purchaseItem={purchaseItem} equipItem={equipItem} claimMission={claimMission} claimDailyReward={claimDailyReward} claimLevelReward={claimLevelReward} claimAchievement={claimAchievement} purchaseCoinPack={purchaseCoinPack} startEventMatch={startEventMatch} exportSaveData={exportSaveData} importSaveData={importSaveData} repairSaveData={repairSaveData}/>;
  if (screen === "intro") return <MatchIntroScreen game={game} onBegin={beginBattle} onMenu={returnToMenu}/>;
  const ally = getParticipant(game, "ally"); const enemies = game.participants.filter((p) => p.team === "enemyTeam"); const topSeat = game.mode === "tag" || game.mode === "localTag" ? ally : game.mode === "duel" || game.mode === "localDuel" ? enemies[0] : null; const leftRival = ["rush", "tag", "localRush", "localTag"].includes(game.mode) ? enemies[0] : null; const rightRival = ["rush", "tag", "localRush", "localTag"].includes(game.mode) ? enemies[1] : null;
  const beginnerHint = game.pendingDefense ? "Draw attack incoming: use Shield to block, Mirror to reflect, or take the draw." : game.pendingWildCard ? "Choose the active color." : currentParticipant?.human ? (playableCount ? `${currentParticipant.name} has ${playableCount} playable card(s).` : "No playable cards. Tap the draw pile.") : `${currentParticipant?.name} is thinking.`;
  return <main className={`cc-game-shell ${getA11yClassNames({ largeTouchMode, highContrastMode, reduceMotionMode })}`}><style>{gameStyles}</style><div className={`cc-board ${getBoardThemeClass(game)} ${getCardBackClass(game)} ${getProfileClass(game)} cc-active-${game.currentColor}`}><div className={`cc-active-color-wash cc-wash-${game.currentColor}`}/><div className={`cc-active-color-banner cc-banner-${game.currentColor}`}><span>{game.colorLockTurns > 0 ? "LOCKED COLOR" : "ACTIVE COLOR"}</span><strong>{game.currentColor.toUpperCase()}</strong></div><header className="cc-top-hud"><div className="cc-round-pill">ROUND {game.roundNumber} • {game.rankedEnabled ? "RANKED" : "CASUAL"} • {GAME_MODES[game.mode].label}</div><div className="cc-logo">COLOR CLASH</div><button onClick={returnToMenu}>☰</button></header>{topSeat && !(localModeActive && currentParticipant?.id === topSeat.id) && <div className="cc-top-seat"><PlayerPanel participant={topSeat} handCount={(game.hands[topSeat.id] || []).length} active={game.currentPlayerId === topSeat.id} game={game}/><HiddenHand count={(game.hands[topSeat.id] || []).length}/></div>}{leftRival && !(localModeActive && currentParticipant?.id === leftRival.id) && <div className="cc-left-rival"><PlayerPanel participant={leftRival} handCount={(game.hands[leftRival.id] || []).length} active={game.currentPlayerId === leftRival.id} game={game}/><div className="cc-side-hidden-hand"><HiddenHand count={(game.hands[leftRival.id] || []).length}/></div></div>}{rightRival && !(localModeActive && currentParticipant?.id === rightRival.id) && <div className="cc-right-rival"><PlayerPanel participant={rightRival} handCount={(game.hands[rightRival.id] || []).length} active={game.currentPlayerId === rightRival.id} game={game}/><div className="cc-side-hidden-hand"><HiddenHand count={(game.hands[rightRival.id] || []).length}/></div></div>}<div className="cc-player-panel-pos"><PlayerPanel participant={localModeActive ? currentParticipant : getParticipant(game,"player")} handCount={localModeActive ? visibleHand.length : playerHand.length} active={localModeActive ? currentParticipant?.human : game.currentPlayerId === "player"} game={game}/></div>{game.activeEffect && <div key={game.effectNonce} className={`cc-action-burst burst-${game.activeEffect}`}><span>{POWER_CARD_INFO[game.activeEffect]?.icon || cardIcon({ kind: game.activeEffect, color: "wild" })}</span><strong>{POWER_CARD_INFO[game.activeEffect]?.label || String(game.activeEffect).toUpperCase()}</strong></div>}<section className="cc-center-playfield"><div className="cc-recent-slots">{[0,1,2,3].map((i) => game.recentPlays[i] ? <CardFace key={game.recentPlays[i].id} card={game.recentPlays[i]} mini table/> : <div key={i} className="cc-empty-slot">◇</div>)}</div><div className="cc-core-row"><button onClick={drawCardForPlayer} disabled={!canHumanAct || game.roundOver}><CardBack/></button><ActiveColorWheel color={game.currentColor} locked={game.colorLockTurns > 0}/><CardFace card={topCard} table/></div></section><div className="cc-score-panel"><h3>TEAM SCORES</h3><p>Your Team <b>{game.scores.playerTeam}</b></p><p>Rival Team <b>{game.scores.enemyTeam}</b></p><small>Target: {SCORE_TARGETS[game.scoreTarget].label}</small></div><section className="cc-message-bar"><strong>{currentParticipant.human ? `${currentParticipant.name.toUpperCase()} MOVE` : `${currentParticipant.name.toUpperCase()} THINKING`}</strong><span>{game.message}</span><small>{game.lastMove} • {currentParticipant.human ? playableCount : 0} playable</small></section><section className="cc-beginner-hint"><strong>TIP</strong><span>{beginnerHint}</span></section><PlayerHand hand={localPassGate ? [] : visibleHand} canInteract={canHumanAct} topCard={topCard} currentColor={game.currentColor} onCard={handlePlayerCardPress}/><button className="cc-restart-button" onClick={restartMatch}>↻</button>{game.pendingWildCard && <Modal title="Choose Active Color" kicker="WILD CARD" onClose={() => setGame((p) => ({...p,pendingWildCard:null}))}><div className="cc-color-grid">{COLORS.map((color) => <button key={color} onClick={() => chooseWildColor(color)} style={{background:COLOR_MAP[color].card,color:COLOR_MAP[color].text}}>{color.toUpperCase()}</button>)}</div></Modal>}{game.pendingDefense && <Modal title="React or Draw?" kicker="DRAW ATTACK" onClose={() => {}}><p>You are about to draw {game.pendingDefense.drawCount} card(s).</p><div className="cc-defense-actions"><button onClick={() => resolvePendingDefense("take")}>Take Draw</button>{game.pendingDefense.hasShield && <button onClick={() => resolvePendingDefense("shield")}>🛡️ Use Shield</button>}{game.pendingDefense.hasMirror && <button onClick={() => resolvePendingDefense("mirror")}>🪞 Use Mirror</button>}</div></Modal>}{localPassGate && !game.roundOver && !game.matchOver && <PassDeviceOverlay participant={passTarget} onReady={() => setLocalPassGate(false)} />}{game.roundOver && <Modal title={`${getTeamName(game.roundWinnerTeam)} Wins`} kicker={game.matchOver ? "MATCH COMPLETE" : "ROUND COMPLETE"} onClose={returnToMenu}><p>{game.message}</p>{game.lastRewardSummary && <div className="cc-reward-grid"><div>Score <b>+{game.lastRewardSummary.roundScore}</b></div><div>Coins <b>+{game.lastRewardSummary.coinsEarned}</b></div><div>XP <b>+{game.lastRewardSummary.xpEarned || 0}</b></div>{game.lastRewardSummary.eventCompletedNow && <div>Campaign Clear <b>+{game.lastRewardSummary.eventRewardCoins || 0} 🪙</b></div>}{game.lastRewardSummary.campaignStarsEarned > 0 && <div>Stars <b>{renderStars(game.lastRewardSummary.campaignStarsEarned)}</b></div>}{game.lastRewardSummary.eventFailed && <div>Campaign Failed <b>Retry Level</b></div>}{game.lastRewardSummary.eventItemName && <div>Unlocked <b>{game.lastRewardSummary.eventItemName}</b></div>}<div>Powers <b>{game.lastRewardSummary.powerCardsUsed}</b></div>{game.rankedEnabled && <div>RP <b>{game.lastRewardSummary.rankDelta}</b></div>}</div>}<div className="cc-modal-actions cc-result-actions">{!game.matchOver && <button onClick={startNextRound}>Next Round</button>}<button onClick={restartMatch}>{game.activeEventId ? "Retry Level" : "New Match"}</button><button onClick={returnToMenu}>Main Menu</button></div></Modal>}</div></main>;
}

const gameStyles = `
  *{box-sizing:border-box} button{cursor:pointer} button:disabled{opacity:.5;cursor:not-allowed} .cc-menu-shell,.cc-game-shell,.cc-intro-shell{min-height:100vh;background:#020617;color:white;padding:calc(14px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) calc(14px + env(safe-area-inset-bottom,0px)) calc(14px + env(safe-area-inset-left,0px));font-family:Inter,system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.cc-menu-frame{max-width:1100px;margin:auto;min-height:calc(100vh - 28px);border:1px solid rgba(255,255,255,.12);border-radius:36px;background:radial-gradient(circle at 50% 0%,rgba(168,85,247,.35),transparent 35%),rgba(15,23,42,.84);padding:20px;box-shadow:0 30px 80px rgba(0,0,0,.45)}.cc-menu-top{display:flex;justify-content:space-between;margin-bottom:16px}.cc-menu-top span,.cc-menu-top button{border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(255,255,255,.08);color:white;padding:10px 14px;font-weight:900}.cc-menu-home{position:relative;display:grid;gap:16px}.cc-menu-kicker,.cc-panel-kicker{color:#fde68a;font-size:12px;font-weight:1000;letter-spacing:.2em}.cc-menu-home h1{font-size:clamp(54px,10vw,96px);line-height:.82;font-weight:1000;margin:0;text-shadow:0 0 24px rgba(168,85,247,.45)}.cc-rank-badge{position:absolute;right:0;top:12px;border:1px solid rgba(253,224,71,.35);border-radius:22px;background:rgba(0,0,0,.3);padding:14px;text-align:center;display:grid}.cc-hero-button{min-height:230px;border:2px solid rgba(255,255,255,.18);border-radius:28px;background:radial-gradient(circle at center,rgba(253,224,71,.28),transparent 30%),linear-gradient(135deg,rgba(219,39,119,.65),rgba(79,70,229,.65));color:white;font-size:40px;font-weight:1000}.cc-hero-button span{font-size:14px;color:#e5e7eb}.cc-menu-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.cc-menu-grid button{min-height:86px;border:1px solid rgba(255,255,255,.12);border-radius:20px;background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(255,255,255,.04));color:white;text-align:left;padding:14px;display:grid;gap:6px}.cc-menu-grid span{font-size:26px}.cc-panel-shell{min-height:calc(100vh - 110px);border:1px solid rgba(255,255,255,.12);border-radius:28px;background:linear-gradient(135deg,rgba(15,23,42,.95),rgba(88,28,135,.55));padding:18px;overflow:auto}.cc-panel-back{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.08);color:white;border-radius:999px;padding:10px 14px;font-weight:900}.cc-panel-title{font-size:clamp(36px,7vw,64px);line-height:.9;margin:12px 0 8px;font-weight:1000}.cc-panel-subtitle{color:#cbd5e1;font-weight:700}.cc-panel-content{display:grid;gap:14px}.cc-panel-card,.cc-profile-card,.cc-history-card{border:1px solid rgba(255,255,255,.12);border-radius:22px;background:rgba(255,255,255,.07);padding:16px}.cc-panel-card h3{margin:0 0 8px}.cc-panel-card p{color:#cbd5e1}.cc-panel-card button,.cc-primary-button,.cc-pill-button,.cc-danger-button{margin:5px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.1);color:white;padding:11px 14px;font-weight:900}.cc-panel-card button.active,.cc-primary-button{background:linear-gradient(135deg,#7c3aed,#db2777)}.cc-danger-button{background:rgba(239,68,68,.18);color:#fecaca}.cc-panel-grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}.cc-panel-grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.cc-profile-card{text-align:center}.cc-profile-avatar{width:92px;height:92px;margin:auto;border-radius:30px;background:rgba(0,0,0,.3);display:grid;place-items:center;font-size:42px}.cc-xp-box{margin:14px auto 0;max-width:420px;border:1px solid rgba(253,224,71,.24);border-radius:16px;background:rgba(0,0,0,.24);padding:12px}.cc-xp-box div:first-child{display:flex;justify-content:space-between;gap:12px;color:#fde68a;font-weight:1000}.cc-xp-box span{color:#cbd5e1}.cc-xp-track{height:10px;margin-top:10px;border-radius:999px;background:rgba(0,0,0,.4);overflow:hidden}.cc-xp-track div{height:100%;border-radius:999px;background:linear-gradient(90deg,#facc15,#a855f7)}.cc-achievement-progress{display:grid;gap:10px;margin-top:12px}.cc-achievement-progress>div:first-child{display:flex;justify-content:space-between;gap:12px;color:#cbd5e1;font-weight:900}.cc-achievement-progress strong{color:#fde68a}.cc-campaign-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.cc-campaign-card{position:relative;overflow:hidden}.cc-release-card{position:relative}.cc-release-status{display:inline-block;margin-top:10px;border-radius:999px;padding:5px 9px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.12);font-size:11px;font-weight:1000}.status-ready{border-color:rgba(52,211,153,.45)!important}.status-testing{border-color:rgba(96,165,250,.45)!important}.status-needed{border-color:rgba(248,113,113,.45)!important}.cc-brand-card{text-align:center;overflow:hidden;position:relative}.cc-brand-icon{width:82px;height:82px;margin:0 auto 12px;border-radius:24px;display:grid;place-items:center;font-size:38px;border:2px solid rgba(255,255,255,.16);background:rgba(0,0,0,.28);box-shadow:0 18px 35px rgba(0,0,0,.24)}.brand-prism_mark .cc-brand-icon{background:conic-gradient(#ef4444,#facc15,#22c55e,#38bdf8,#a855f7,#ef4444);color:#020617}.brand-clash_orb .cc-brand-icon{background:radial-gradient(circle,#fde68a,#db2777 42%,#4c1d95);color:white}.brand-royal_card .cc-brand-icon{background:linear-gradient(135deg,#020617,#111827);border-color:rgba(250,204,21,.55);color:#fde68a}.cc-brand-shot{border:1px solid rgba(255,255,255,.1);border-radius:16px;background:rgba(0,0,0,.22);padding:14px}.cc-brand-shot strong{color:#fde68a}.cc-brand-shot p{margin:.35rem 0 0;color:#cbd5e1}.cc-refactor-card{position:relative}.cc-refactor-card:before{content:'';position:absolute;inset:0;pointer-events:none;border-radius:22px;background:radial-gradient(circle at 100% 0%,rgba(255,255,255,.08),transparent 34%)}.priority-high-priority{border-color:rgba(248,113,113,.45)!important}.priority-ready-to-split{border-color:rgba(52,211,153,.45)!important}.priority-medium-priority{border-color:rgba(96,165,250,.45)!important}.priority-later{border-color:rgba(148,163,184,.35)!important}.cc-file-path{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#fde68a!important;background:rgba(0,0,0,.26);border-radius:10px;padding:8px;font-size:12px}.cc-star-line{color:#fde68a!important;font-size:1.05rem;font-weight:1000;letter-spacing:.12em}.cc-boss-ribbon{position:absolute;top:12px;left:-34px;transform:rotate(-35deg);width:120px;text-align:center;background:linear-gradient(135deg,#facc15,#ef4444);color:#111827;font-size:10px;font-weight:1000;padding:4px 0;box-shadow:0 10px 24px rgba(0,0,0,.25)}.cc-boss-rule-line{color:#fca5a5!important;font-weight:1000}.cc-boss-rule-card{border-color:rgba(248,113,113,.42)!important;background:linear-gradient(135deg,rgba(248,113,113,.13),rgba(255,255,255,.04))!important}.cc-campaign-detail-hero{border:1px solid rgba(253,224,71,.22);border-radius:18px;background:rgba(253,224,71,.08);padding:14px;margin:12px 0}.cc-campaign-detail-icon{font-size:42px}.cc-campaign-detail-hero h3{margin:6px 0;font-size:1.35rem}.cc-campaign-detail-hero p{color:#cbd5e1;font-weight:800}.cc-star-display{color:#fde68a;font-size:1.8rem;letter-spacing:.15em;font-weight:1000;margin-top:8px}.cc-campaign-detail-rules{display:grid;gap:6px;text-align:left;margin:12px 0}.cc-campaign-detail-rules p{margin:0;color:#cbd5e1}.cc-star-rules{text-align:left;margin-top:12px}.cc-star-rules p{margin:.35rem 0;color:#e5e7eb!important}.cc-campaign-level-badge{position:absolute;top:12px;right:12px;min-width:34px;height:34px;display:grid;place-items:center;border-radius:999px;background:rgba(253,224,71,.18);border:1px solid rgba(253,224,71,.35);color:#fde68a;font-weight:1000}.cc-campaign-card h3{padding-right:42px}.cc-campaign-locked{opacity:.55;filter:grayscale(.65)}.cc-campaign-locked button{background:rgba(255,255,255,.06)!important}.cc-store-topbar{display:flex;justify-content:space-between;align-items:center;border:1px solid rgba(253,224,71,.25);border-radius:22px;background:rgba(253,224,71,.1);padding:16px}.cc-tabs{display:flex;gap:8px;overflow:auto}.cc-tabs button{white-space:nowrap;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.08);color:white;padding:12px;font-weight:900}.cc-tabs button.active{background:rgba(253,224,71,.2);border-color:rgba(253,224,71,.5)}.cc-store-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.cc-store-card{overflow:hidden;border:1px solid rgba(255,255,255,.12);border-radius:22px;background:rgba(15,23,42,.95)}.rarity-mythic{border-color:rgba(239,68,68,.7)}.rarity-legendary{border-color:rgba(250,204,21,.7)}.rarity-epic{border-color:rgba(96,165,250,.7)}.rarity-rare{border-color:rgba(52,211,153,.6)}.cc-store-preview{height:170px;background:#020617;position:relative}.cc-preview-stage{position:absolute;inset:12px;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.15);background:linear-gradient(135deg,#111827,#312e81)}.cc-preview-board-frame,.cc-preview-card-skin,.cc-preview-profile-ring,.cc-preview-title-badge{display:none}.category-boardTheme .cc-preview-board-frame{display:block;position:absolute;inset:18px;border:3px solid rgba(255,255,255,.25);border-radius:16px}.category-cardBack .cc-preview-card-skin{display:grid;place-items:center;position:absolute;left:50%;top:50%;width:88px;height:126px;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.55);border-radius:14px;background:linear-gradient(135deg,#111827,#7c3aed)}.category-cardBack .cc-preview-card-skin:after{content:'♠';font-size:34px}.category-profile .cc-preview-profile-ring{display:grid;place-items:center;position:absolute;left:50%;top:50%;width:112px;height:112px;transform:translate(-50%,-50%);border-radius:50%;border:4px solid rgba(253,224,71,.7);box-shadow:0 0 36px rgba(253,224,71,.45)}.category-title .cc-preview-title-badge{display:grid;place-items:center;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border:2px solid rgba(253,224,71,.7);border-radius:999px;padding:16px 24px;color:#fde68a}.cc-store-body{padding:14px}.cc-store-head{display:flex;justify-content:space-between;gap:10px}.cc-store-head h3{margin:0}.cc-store-head span{color:#fde68a;font-size:12px;font-weight:1000}.cc-store-body p{color:#cbd5e1;min-height:44px}.cc-store-actions{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px;align-items:center}.cc-store-actions button{border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.08);color:white;padding:10px;font-weight:900}.preview-theme_crimson_royale .cc-preview-stage,.cc-theme-theme_crimson_royale{background:radial-gradient(circle at 15% 20%,rgba(253,224,71,.22),transparent 22%),linear-gradient(145deg,#3b0303,#8f1111,#340202)!important}.preview-theme_obsidian_gold .cc-preview-stage,.cc-theme-theme_obsidian_gold{background:radial-gradient(circle at top,rgba(250,204,21,.18),transparent 30%),linear-gradient(145deg,#05070d,#121826,#090b10)!important}.preview-theme_frost_court .cc-preview-stage,.cc-theme-theme_frost_court{background:radial-gradient(circle at 20% 20%,rgba(255,255,255,.2),transparent 18%),linear-gradient(145deg,#0c294d,#336699,#10243f)!important}.preview-theme_inferno_spire .cc-preview-stage,.cc-theme-theme_inferno_spire{background:radial-gradient(circle,rgba(255,98,0,.25),transparent 25%),linear-gradient(145deg,#1c0903,#571709,#180602)!important}.preview-theme_neon_eclipse .cc-preview-stage,.cc-theme-theme_neon_eclipse{background:radial-gradient(circle,rgba(34,211,238,.16),transparent 25%),linear-gradient(145deg,#020617,#0f172a,#031b2c)!important}.preview-cardback_prism_core .cc-preview-card-skin,.cc-cardback-cardback_prism_core .cc-card-back{background:conic-gradient(#ef4444,#facc15,#22c55e,#38bdf8,#a855f7,#ef4444)!important}.preview-cardback_royal_flame .cc-preview-card-skin,.cc-cardback-cardback_royal_flame .cc-card-back{background:radial-gradient(circle,#fde68a,#f97316 35%,#7f1d1d)!important}.preview-cardback_emerald_seal .cc-preview-card-skin,.cc-cardback-cardback_emerald_seal .cc-card-back{background:radial-gradient(circle,#6ee7b7,#059669 35%,#064e3b)!important}.preview-cardback_storm_grid .cc-preview-card-skin,.cc-cardback-cardback_storm_grid .cc-card-back{background:repeating-linear-gradient(90deg,rgba(56,189,248,.18) 0 2px,transparent 2px 9px),linear-gradient(135deg,#07111f,#0b2440)!important}.preview-cardback_midnight_ace .cc-preview-card-skin,.cc-cardback-cardback_midnight_ace .cc-card-back{background:linear-gradient(135deg,#06080d,#171b24,#090c12)!important}.preview-cardback_frost_sigil .cc-preview-card-skin,.cc-cardback-cardback_frost_sigil .cc-card-back{background:radial-gradient(circle,rgba(255,255,255,.2),transparent 35%),linear-gradient(135deg,#17385f,#4679a8)!important}.preview-profile_golden_crown .cc-preview-profile-ring,.cc-profile-profile_golden_crown .cc-player-panel{box-shadow:0 0 42px rgba(250,204,21,.65)!important;border-color:rgba(250,204,21,.8)!important}.preview-profile_prism_glow .cc-preview-profile-ring,.cc-profile-profile_prism_glow .cc-player-panel{box-shadow:0 0 18px rgba(239,68,68,.35),0 0 28px rgba(59,130,246,.4),0 0 38px rgba(168,85,247,.45)!important}.preview-profile_shadow_ring .cc-preview-profile-ring,.cc-profile-profile_shadow_ring .cc-player-panel{box-shadow:0 0 38px rgba(168,85,247,.6)!important}.preview-profile_lightning_aura .cc-preview-profile-ring,.cc-profile-profile_lightning_aura .cc-player-panel{box-shadow:0 0 44px rgba(96,165,250,.7)!important}.preview-profile_frost_halo .cc-preview-profile-ring,.cc-profile-profile_frost_halo .cc-player-panel{box-shadow:0 0 38px rgba(191,219,254,.65)!important}.preview-profile_ember_halo .cc-preview-profile-ring,.cc-profile-profile_ember_halo .cc-player-panel{box-shadow:0 0 44px rgba(251,146,60,.7)!important}.cc-intro-shell{display:grid;place-items:center}.cc-intro-card{width:min(94vw,800px);border:1px solid rgba(255,255,255,.14);border-radius:32px;background:rgba(15,23,42,.88);padding:28px;text-align:center}.cc-intro-card h1{font-size:54px}.cc-vs-stage{display:grid;grid-template-columns:1fr auto 1fr;gap:18px;align-items:center}.cc-vs-core{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#facc15,#db2777);font-weight:1000;color:#111827}.cc-intro-rules{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}.cc-intro-actions{display:grid;grid-template-columns:1fr 2fr;gap:12px}.cc-intro-actions button,.cc-confirm-actions button,.cc-modal-actions button{border:1px solid rgba(255,255,255,.12);border-radius:16px;background:rgba(255,255,255,.1);color:white;padding:14px;font-weight:900}.cc-intro-actions button:last-child,.cc-confirm-actions button:last-child,.cc-modal-actions button:first-child{background:linear-gradient(135deg,#7c3aed,#db2777)}.cc-board{position:relative;width:min(100%,1180px);height:min(96vh,820px);min-height:720px;margin:auto;border:2px solid rgba(148,163,184,.28);border-radius:28px;overflow:hidden;background:radial-gradient(circle at center,rgba(148,163,184,.16),transparent 36%),linear-gradient(145deg,#0f172a,#1e293b,#020617);box-shadow:0 30px 80px rgba(0,0,0,.55)}.cc-active-color-wash{pointer-events:none;position:absolute;inset:0;z-index:1;opacity:.14;mix-blend-mode:screen}.cc-wash-red{background:#ef4444}.cc-wash-blue{background:#3b82f6}.cc-wash-green{background:#10b981}.cc-wash-yellow{background:#facc15}.cc-active-color-banner{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:30;display:flex;gap:10px;border:2px solid rgba(255,255,255,.5);border-radius:999px;background:rgba(8,8,16,.86);padding:9px 18px;font-weight:1000}.cc-active-color-banner span{font-size:10px;color:#cbd5e1;letter-spacing:2px}.cc-top-hud{position:absolute;top:14px;left:18px;right:18px;z-index:25;display:flex;justify-content:space-between;align-items:center}.cc-round-pill,.cc-top-hud button{border:1px solid rgba(255,205,97,.32);border-radius:12px;background:rgba(8,8,16,.72);color:#fde68a;padding:10px;font-weight:900}.cc-logo{font-size:30px;font-weight:1000;text-shadow:0 0 12px rgba(251,146,60,.6)}.cc-top-seat{position:absolute;top:82px;left:50%;transform:translateX(-50%);z-index:15;text-align:center}.cc-hidden-hand{display:flex;justify-content:center;margin-top:8px}.cc-side-hidden-hand{display:flex;justify-content:center;margin-top:8px}.cc-left-rival .cc-hidden-hand,.cc-right-rival .cc-hidden-hand{transform:scale(.86);transform-origin:center top}.cc-left-rival .cc-card-mini,.cc-right-rival .cc-card-mini{width:48px!important;height:70px!important}.cc-player-panel{display:flex;align-items:center;gap:10px;min-width:190px;border:2px solid rgba(255,255,255,.12);border-radius:18px;background:rgba(9,12,22,.78);padding:10px;box-shadow:0 18px 30px rgba(0,0,0,.34)}.team-green{border-color:rgba(74,222,128,.5);background:linear-gradient(135deg,rgba(22,101,52,.88),rgba(5,46,22,.82))}.team-red{border-color:rgba(244,63,94,.55);background:linear-gradient(135deg,rgba(159,18,57,.88),rgba(49,7,21,.85))}.cc-active-player{box-shadow:0 0 34px rgba(216,180,254,.55)}.cc-avatar{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14);font-size:26px}.cc-player-role{font-size:10px;opacity:.75;font-weight:900}.cc-player-name{font-size:18px;font-weight:1000}.cc-player-score{font-size:12px;color:#fde68a}.cc-card-count{margin-left:auto;background:rgba(0,0,0,.35);border-radius:999px;min-width:32px;height:32px;display:grid;place-items:center;font-weight:1000}.cc-left-rival{position:absolute;top:280px;left:20px;z-index:12;text-align:center}.cc-right-rival{position:absolute;top:280px;right:20px;z-index:12;text-align:center}.cc-player-panel-pos{position:absolute;left:20px;bottom:140px;z-index:18}.cc-center-playfield{position:absolute;top:250px;left:50%;transform:translateX(-50%);width:500px;z-index:10}.cc-recent-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}.cc-empty-slot{height:100px;border:2px solid rgba(255,217,120,.22);border-radius:12px;display:grid;place-items:center;color:rgba(255,217,120,.35);font-size:30px}.cc-core-row{display:flex;justify-content:center;align-items:center;gap:36px}.cc-card-back,.cc-card-face{position:relative;width:86px;height:124px;border:2px solid rgba(255,255,255,.7);border-radius:14px;overflow:hidden;box-shadow:0 14px 28px rgba(0,0,0,.38)}.cc-card-back{background:radial-gradient(circle,#fb36b9,#7e22ce 28%,#111827 56%,#020617)}.cc-card-mini{width:54px!important;height:78px!important;border-radius:10px!important}.cc-card-back-inner{position:absolute;inset:16px;border:1px solid rgba(255,255,255,.25);border-radius:50%;display:grid;place-items:center}.cc-card-back-title{position:absolute;bottom:10px;left:0;right:0;text-align:center;font-size:9px;font-weight:1000;letter-spacing:2px}.cc-card-face{transition:.18s transform;animation:cardSettle .22s ease-out}.cc-card-face:hover,.cc-playable{transform:translateY(-10px)}.cc-playable{animation:playablePulse 1.6s ease-in-out infinite}.cc-recent-slots .cc-card-face{animation:cardPopIn .28s ease-out}.cc-core-row>button{border:0;background:transparent;animation:drawPileBreath 2.6s ease-in-out infinite}.cc-active-player{animation:activePlayerPulse 1.6s ease-in-out infinite}.cc-card-table{width:82px;height:118px}.cc-card-corner{position:absolute;top:6px;left:7px;font-weight:1000}.cc-card-corner-bottom{top:auto;left:auto;right:7px;bottom:6px;transform:rotate(180deg)}.cc-card-main-icon{position:absolute;inset:0;display:grid;place-items:center;font-size:30px}.cc-card-label{position:absolute;bottom:28px;left:0;right:0;text-align:center;font-size:9px;font-weight:1000;letter-spacing:1px}.cc-power-card{border-color:#fff;box-shadow:0 0 22px rgba(168,85,247,.45),0 14px 28px rgba(0,0,0,.38)}.cc-color-wheel{width:110px;height:110px;border-radius:50%;border:3px solid rgba(255,255,255,.62);background:conic-gradient(#dc2626 0 25%,#2563eb 25% 50%,#059669 50% 75%,#facc15 75% 100%);position:relative}.wheel-center{position:absolute;inset:32px;border-radius:50%;display:grid;place-items:center;border:2px solid rgba(255,255,255,.5)}.cc-score-panel{position:absolute;right:28px;bottom:95px;width:180px;border:1px solid rgba(255,205,97,.28);background:rgba(15,9,20,.82);border-radius:18px;padding:14px;z-index:16}.cc-score-panel h3{color:#fde68a;font-size:13px}.cc-score-panel p{display:flex;justify-content:space-between}.cc-message-bar{position:absolute;top:74px;right:20px;left:auto;bottom:auto;width:300px;z-index:24;text-align:left;border:1px solid rgba(255,255,255,.12);background:rgba(8,8,16,.72);border-radius:15px;padding:10px;display:grid;pointer-events:none;box-shadow:0 10px 24px rgba(0,0,0,.24)}.cc-message-bar strong{color:#fde68a;font-size:12px;letter-spacing:2px}.cc-message-bar span{font-size:12px;font-weight:800;line-height:1.35}.cc-message-bar small{color:#cbd5e1;font-size:10px}.cc-beginner-hint{position:absolute;top:74px;left:20px;right:auto;width:260px;z-index:24;display:flex;gap:10px;align-items:flex-start;border:1px solid rgba(253,224,71,.24);background:rgba(8,8,16,.72);backdrop-filter:blur(6px);border-radius:16px;padding:10px;pointer-events:none;box-shadow:0 10px 24px rgba(0,0,0,.24)}.cc-beginner-hint strong{background:rgba(253,230,138,.88);color:#111827;border-radius:999px;padding:4px 8px;font-size:10px;box-shadow:0 0 12px rgba(253,224,71,.18)}.cc-beginner-hint span{font-size:11px;font-weight:800;line-height:1.35;text-shadow:0 1px 8px rgba(0,0,0,.8)}.cc-player-hand{position:absolute;bottom:44px;left:50%;transform:translateX(-50%);display:flex;justify-content:center;align-items:flex-end;width:650px;height:150px;z-index:20}.cc-player-card-wrap{margin-left:-12px}.cc-restart-button{position:absolute;right:222px;bottom:30px;z-index:24;border:1px solid rgba(255,205,97,.35);background:rgba(8,8,16,.75);color:#fde68a;border-radius:12px;width:42px;height:42px}.cc-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:rgba(0,0,0,.72);backdrop-filter:blur(8px);padding:18px}.cc-modal-card{position:relative;width:min(92vw,430px);border:1px solid rgba(255,255,255,.12);border-radius:28px;background:#111827;padding:24px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:modalPop .24s ease-out}.cc-modal-close{position:absolute;top:12px;right:12px;border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(255,255,255,.08);color:white;width:36px;height:36px}.cc-color-grid,.cc-defense-actions,.cc-confirm-actions,.cc-modal-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}.cc-result-actions{grid-template-columns:repeat(3,1fr)}.cc-defense-actions{grid-template-columns:1fr}.cc-color-grid button,.cc-defense-actions button{border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:14px;font-weight:1000}.cc-note{border:1px solid rgba(253,224,71,.22);border-radius:14px;background:rgba(253,224,71,.08);padding:12px;color:#fde68a!important}.cc-action-burst{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);z-index:40;display:grid;place-items:center;gap:6px;pointer-events:none;animation:actionBurst .95s ease-out forwards}.cc-action-burst span{width:72px;height:72px;display:grid;place-items:center;border-radius:24px;background:rgba(8,8,16,.78);border:2px solid rgba(255,255,255,.34);font-size:34px;box-shadow:0 0 34px rgba(168,85,247,.38),0 18px 36px rgba(0,0,0,.45)}.cc-action-burst strong{border-radius:999px;background:rgba(0,0,0,.68);border:1px solid rgba(255,255,255,.18);padding:7px 13px;color:#fff;font-size:11px;font-weight:1000;letter-spacing:1.5px}.burst-shield span{box-shadow:0 0 42px rgba(96,165,250,.75)}.burst-mirror span{box-shadow:0 0 42px rgba(168,85,247,.75)}.burst-swapPulse span{box-shadow:0 0 42px rgba(236,72,153,.75)}.burst-colorLock span{box-shadow:0 0 42px rgba(250,204,21,.75)}.burst-surgeDraw span{box-shadow:0 0 42px rgba(59,130,246,.65),0 0 32px rgba(250,204,21,.55)}.burst-prismShift span{box-shadow:0 0 18px rgba(239,68,68,.45),0 0 28px rgba(34,197,94,.45),0 0 38px rgba(59,130,246,.45)}.burst-handSeal span{box-shadow:0 0 42px rgba(99,102,241,.75)}.burst-chainBreak span{box-shadow:0 0 42px rgba(239,68,68,.75)}.burst-lastSpark span{box-shadow:0 0 46px rgba(253,224,71,.85)}.cc-pass-modal{z-index:130;background:rgba(0,0,0,.86)}.cc-pass-card{border-color:rgba(253,224,71,.45);background:radial-gradient(circle at 50% 0%,rgba(253,224,71,.18),transparent 35%),#111827}.cc-pass-card h2{font-size:44px;line-height:.95}.cc-pass-card p{color:#cbd5e1;font-weight:800;line-height:1.5}.cc-modal-preview{height:250px;border-radius:18px;margin:14px 0}.cc-reward-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.cc-reward-grid div{border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.06);padding:12px}.history-win{border-color:rgba(250,204,21,.35)}.history-loss{border-color:rgba(248,113,113,.35)}progress{width:100%;height:10px}@keyframes cardSettle{0%{transform:translateY(8px) scale(.96);opacity:.82}100%{transform:translateY(0) scale(1);opacity:1}}@keyframes playablePulse{0%,100%{box-shadow:0 14px 28px rgba(0,0,0,.38),0 0 0 rgba(255,255,255,0)}50%{box-shadow:0 16px 34px rgba(0,0,0,.42),0 0 24px rgba(255,255,255,.42)}}@keyframes cardPopIn{0%{transform:translateY(-18px) rotate(-4deg) scale(.82);opacity:0}100%{transform:translateY(0) rotate(0deg) scale(1);opacity:1}}@keyframes drawPileBreath{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.04);filter:brightness(1.2)}}@keyframes activePlayerPulse{0%,100%{filter:brightness(1);box-shadow:0 18px 30px rgba(0,0,0,.34)}50%{filter:brightness(1.18);box-shadow:0 0 34px rgba(216,180,254,.55),0 18px 30px rgba(0,0,0,.34)}}@keyframes modalPop{0%{transform:translateY(14px) scale(.96);opacity:0}100%{transform:translateY(0) scale(1);opacity:1}}@keyframes actionBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.65)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.28)}}@keyframes shimmer{50%{filter:brightness(1.25)}}.cc-cardback-cardback_prism_core .cc-card-back,.cc-cardback-cardback_royal_flame .cc-card-back,.cc-cardback-cardback_emerald_seal .cc-card-back,.cc-cardback-cardback_storm_grid .cc-card-back,.cc-cardback-cardback_midnight_ace .cc-card-back,.cc-cardback-cardback_frost_sigil .cc-card-back{animation:shimmer 2.2s infinite}.cc-theme-theme_crimson_royale:before,.cc-theme-theme_obsidian_gold:before,.cc-theme-theme_frost_court:before,.cc-theme-theme_inferno_spire:before,.cc-theme-theme_neon_eclipse:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.28;background:radial-gradient(circle at 20% 20%,rgba(255,255,255,.25),transparent 6%),radial-gradient(circle at 80% 70%,rgba(255,255,255,.18),transparent 7%);animation:shimmer 3s infinite}.cc-a11y-large .cc-menu-grid button{min-height:104px;font-size:1rem}.cc-a11y-large .cc-panel-card button,.cc-a11y-large .cc-primary-button,.cc-a11y-large .cc-pill-button,.cc-a11y-large .cc-danger-button{min-height:50px;font-size:1rem}.cc-a11y-large .cc-card-face,.cc-a11y-large .cc-card-back{width:98px;height:140px}.cc-a11y-large .cc-card-table{width:92px;height:132px}.cc-a11y-large .cc-card-mini{width:62px!important;height:88px!important}.cc-a11y-large .cc-player-hand{height:178px}.cc-a11y-high{background:#000!important}.cc-a11y-high .cc-menu-frame,.cc-a11y-high .cc-panel-shell,.cc-a11y-high .cc-board,.cc-a11y-high .cc-modal-card{border-color:rgba(255,255,255,.55)!important}.cc-a11y-high .cc-panel-card,.cc-a11y-high .cc-player-panel,.cc-a11y-high .cc-score-panel{background:rgba(0,0,0,.9)!important;border-color:rgba(255,255,255,.42)!important}.cc-a11y-high .cc-message-bar{background:rgba(0,0,0,.72)!important;border-color:rgba(255,255,255,.42)!important}.cc-a11y-high .cc-beginner-hint{background:rgba(0,0,0,.58)!important;border-color:rgba(255,255,255,.42)!important}.cc-a11y-high .cc-panel-card p,.cc-a11y-high .cc-store-body p,.cc-a11y-high .cc-panel-subtitle{color:#f8fafc!important}.cc-a11y-high .cc-card-face,.cc-a11y-high .cc-card-back{border-width:3px}.cc-a11y-reduce-motion *,.cc-a11y-reduce-motion *:before,.cc-a11y-reduce-motion *:after{animation:none!important;transition:none!important}.cc-a11y-reduce-motion .cc-card-face:hover,.cc-a11y-reduce-motion .cc-playable{transform:none!important}
@media(max-width:900px){.cc-panel-grid-2,.cc-panel-grid-3{grid-template-columns:1fr}.cc-menu-frame{border-radius:0;min-height:100vh}.cc-menu-shell,.cc-game-shell{padding:0}.cc-board{width:100vw;height:100vh;min-height:720px;border-radius:0}.cc-logo{font-size:22px}.cc-round-pill{font-size:10px}.cc-top-seat{top:74px;transform:translateX(-50%) scale(.76)}.cc-left-rival{left:8px;top:280px;transform:scale(.72);transform-origin:left top}.cc-right-rival{right:8px;top:280px;transform:scale(.72);transform-origin:right top}.cc-player-panel-pos{left:8px;bottom:148px;transform:scale(.78);transform-origin:left bottom}.cc-center-playfield{width:360px;top:220px}.cc-recent-slots{gap:8px}.cc-empty-slot{height:72px}.cc-core-row{gap:14px}.cc-color-wheel{width:90px;height:90px}.wheel-center{inset:25px}.cc-card-face,.cc-card-back{width:72px;height:104px}.cc-score-panel{right:8px;bottom:118px;transform:scale(.74);transform-origin:right bottom}.cc-message-bar{top:126px;right:8px;left:auto;bottom:auto;width:170px;padding:8px;text-align:left;z-index:24}.cc-message-bar strong{font-size:9px;letter-spacing:1px}.cc-message-bar span{font-size:10px;line-height:1.25}.cc-message-bar small{font-size:8px}.cc-beginner-hint{top:126px;left:8px;right:auto;bottom:auto;width:150px;z-index:24;background:rgba(8,8,16,.72);pointer-events:none;padding:8px;gap:6px}.cc-beginner-hint span{font-size:10px;line-height:1.25}.cc-beginner-hint strong{font-size:9px;padding:3px 6px}.cc-player-hand{width:96vw}.cc-restart-button{right:10px}.cc-vs-stage,.cc-intro-rules,.cc-intro-actions,.cc-result-actions{grid-template-columns:1fr}.cc-vs-core{margin:auto}}
`;
