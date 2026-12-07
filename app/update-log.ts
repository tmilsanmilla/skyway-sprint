export interface UpdateLogEntry {
  readonly id: string;
  readonly publishedAt: string;
  readonly title: string;
  readonly changes: readonly string[];
}

export const VISIBLE_UPDATE_LIMIT = Number.POSITIVE_INFINITY;

/**
 * Player-facing release history, newest first.
 *
 * Add one entry whenever a player-visible update ships. Keep the wording about
 * what players will notice rather than database, deployment, or code details.
 */
export const UPDATE_LOG: readonly UpdateLogEntry[] = [
  {
    id: "2026-12-07-laserdrome-and-unlocks",
    publishedAt: "2026-12-07T05:00:00Z",
    title: "LASERDROME THEMES + ENDLESS UNLOCKS",
    changes: [
      "Endless opens with the original Normal, Hardcore and Impossible difficulties for guests and signed-in players.",
      "The unlocks tab shows how much gameplay time you have saved and when each feature opens.",
      "Laserdrome has black pavement and green lights. Equipping a different theme changes the colors and lane markings in Photon Fury and Photon Race.",
      "Each Photon character keeps six original looks and gets six redesigned skins with distinct names and patterns.",
    ],
  },
  {
    id: "2026-11-25-road-and-inventory",
    publishedAt: "2026-11-25T18:00:00Z",
    title: "CLASSIC ROAD + INVENTORY RESTORED",
    changes: [
      "Classic uses a gray asphalt road in solo and queued runs. Each other map keeps its own scenery.",
      "Inventory characters use white rectangular cards again. Every class lists Common, Uncommon, Rare, Epic, Legendary and Mythic as separate rows.",
      "Photon Fury tracks use black surfaces and green lane markings across all themes.",
    ],
  },
  {
    id:"2026-11-23-track-and-field",publishedAt:"2026-11-24T00:00:00Z",title:"TRACK AND FIELD",
    changes:[
      "Solo run progress is saved after the run, with pending results retained for safe retry. Hardcore starts and stays at one maximum HP.",
      "Flare is Epic. Jester is Rare and joins Trickster. Roster rows are grouped by rarity, with double-width Mythics and clearer character/mastery descriptions.",
      "Unknown Map and Pixel Pulse sign-in are removed. Existing linked players keep their Skyway account and progress using Skyway sign-in.",
      "Photon characters now have twelve looks each including default; Laserdrome has fifty-five themes including default. Mystery boxes and extraction packs use the revised rewards.",
      "Photon Race costs 1,000 Photons plus 1,000 Stardust. Previous purchases are refunded 1,000 Photons once. Ranked begins a new season at 1,500 ELO with zero wins and losses; historical results remain archived.",
      "Classic returns to a gray road. Azure preserves the former blue look as an optional environment. Trials use distinct normal obstacle speeds and show the actual failure reason.",
    ],
  },
  {
    id: "2026-11-21-six-class-overhaul",
    publishedAt: "2026-11-22T02:55:14Z",
    title: "SIX CLASSES + PHOTON RACE",
    changes: [
      "Rebuilt the roster into Runner, Healer, Tank, Trickster, Tactician and Chaotic classes with specific character descriptions.",
      "Added Photon Race, a separate Quests tab, more admin commands and searchable command documentation.",
      "Waves use a shared 40-second clock and a 20% speed step; melon scoring and Unlimited collection requirements follow the new balance.",
      "Mastery effects belong to their original characters; separate Inventory flairs are removed.",
    ],
  },

  {
    id: "2026-11-17-photon-balance-and-mastery-toggle",
    publishedAt: "2026-11-18T00:17:02Z",
    title: "PHOTON BALANCE + MASTERY SWITCH",
    changes: [
      "Photon Fury starts at the requested 40% faster base pace while the speed display still begins at 1×.",
      "Updated normal obstacle chances to 10% Rocks, 10% Needles, 18% Cars, 10% Logs, 26% Spikes and 26% Barrels. Magnet uses its separate revised distribution.",
      "Earned mastery switches now sit beside the character name in the inventory. Rewritten flairs keep their separate switch.",
      "Ninjablade's low-health bonus follows the same nearest-half-heart rules as the other character benefits, while actual HP stays exact.",
    ],
  },
  {
    id: "2026-10-24-pixel-return-sign-in",
    publishedAt: "2026-10-24T13:09:00Z",
    title: "PIXEL PULSE RETURN SIGN-IN",
    changes: [
      "Already-linked accounts can use Continue with Pixel Pulse again after signing out or changing browsers.",
      "New Pixel Pulse connections remain unavailable. Skyway sign-in and account recovery stay available, and existing accounts and progress are kept.",
    ],
  },
  {
    id: "2026-10-19-mastery-progress-and-replays",
    publishedAt: "2026-10-19T23:34:14Z",
    title: "LIVE QUESTS + TRIAL REPLAYS",
    changes: [
      "Track your active mastery quest while playing, with a collapsible progress panel and clear save status.",
      "Replay a completed mastery trial for practice without earning extra rewards or changing your mastery settings.",
      "Main admins can grant or revoke masteries through the player editor, with commands saved in the player's record.",
      "Unlimited checks whether you currently own Ranked and Photon Fury, including earlier unlocks. XP saves no longer hide an owned mode.",
      "Corrected the daily-mode tab to show its level 15 requirement.",
    ],
  },
  {
    id: "2026-10-19-masteries-and-duels",
    publishedAt: "2026-10-19T22:44:07Z",
    title: "MASTERIES + STEADIER DUELS",
    changes: [
      "Eight characters now have optional mastery quests, separate trials, new abilities and switchable flair upgrades. Smoke can use a basic charged throw before mastery.",
      "Owned character flairs can be equipped across characters. Character-only flair effects still require the matching character.",
      "Fixed background account updates rewinding live 1v1 scores, refreshed expiring sign-ins without restarting runs, and restored guarded duel abilities.",
      "New players can choose a username again. Username saves keep the 30-day rename limit and stay limited to your own profile.",
      "Gem streaks continue across waves without a cap. Physical Endless Gems give 10 XP each, with a new score-based XP curve and level requirements.",
      "Levels restart at 0 while accounts, Gems, inventory, scores and existing mode unlocks are kept. New unlocks require level 15 for daily modes, 25 for Photon Fury, 35 for Ranked and 45 plus the collection requirements for Unlimited.",
      "Daily modes now include Mundane and Sunday Quicksand. Ordinary duels exclude Mythics; Unlimited keeps its separate collection requirements.",
      "Refreshed extraction odds, Photon rewards, skins and themes, plus clearer admin currency and report controls.",
    ],
  },
  {
    id: "2026-10-15-map-refresh",
    publishedAt: "2026-10-15T23:02:29Z",
    title: "MAP REFRESH + PHOTON FURY",
    changes: [
      "Ruins replaces Alley: four lanes, shared character bans, and a Pumpkin each wave. Miss three in a row and the run ends.",
      "Refreshed map obstacles and character rules. On Terminal, use Z, X and C to face left, forward or right before swinging your sword.",
      "Attack prices rise with each purchase in a wave. Most obstacles have a four-purchase limit; Snowflakes are uncapped.",
      "Duplicate Skyway pulls now award Stardust for direct character and cosmetic unlocks. Box quantities stop at 99.",
      "Photon Fury has a futuristic arena, 16 characters, four starters, 48 special skins, 17 themes and 200-Photon Mystery Boxes.",
      "Everyone restarts at level 0 and 0 XP with a new leveling curve, clear XP progress and end-of-run awards. Accounts, Gems, inventory, scores and paid mode unlocks are kept.",
      "Casual 1v1 requires level 5 for free. New Ranked unlocks need level 25 and 100 Gems; Photon Fury needs level 15 and 225 Gems.",
      "Snowflakes preserve Gem streaks, Melons give more score as waves increase, leaderboards load properly, and music keeps a steadier, slightly slower beat.",
    ],
  },
  {
    id: "2026-10-10-photon-starter-speed",
    publishedAt: "2026-10-10T21:05:15-04:00",
    title: "SIMPLER PHOTONS + 1× START",
    changes: [
      "Photon Fury's run counter and results show earned Photons without separate reflection or point totals.",
      "Magician is Photon Fury's only included starter. Other characters require their own unlock.",
      "Endless and 1v1 start at 1× speed and still speed up by 0.25× each wave.",
    ],
  },
  {
    id: "2026-10-10-update-2-0",
    publishedAt: "2026-10-10T20:58:22-04:00",
    title: "CLEARER UPDATE LOG",
    changes: [
      "The Update Log now shows only the latest 10 updates, newest first.",
      "Update numbers now use decimals: the latest is 2.0, followed by 1.9, 1.8, and earlier updates.",
    ],
  },
  {
    id: "2026-10-10-character-switching",
    publishedAt: "2026-10-10T20:58:21-04:00",
    title: "CHARACTER SWITCHING + LEAVING 1V1",
    changes: [
      "You can equip your unlocked characters and cosmetics again. Endless and 1v1 character choices stay separate.",
      "Leave a 1v1 from match setup or the Leave 1v1 button during play. Leaving an active match forfeits it; cancelling a search no longer restarts it.",
    ],
  },
  {
    id: "2026-10-09-run-start-access",
    publishedAt: "2026-10-09T21:35:17-04:00",
    title: "RUN START FIX",
    changes: [
      "Fixed the account progress connection error that blocked signed-in players from starting Endless runs.",
      "Restored run tracking, Gem collection, and result saves without resetting player data.",
    ],
  },
  {
    id: "2026-10-09-simpler-levels",
    publishedAt: "2026-10-09T16:00:18-04:00",
    title: "SIMPLER LEVELS",
    changes: [
      "Your level now shows a broad progress bar without XP numbers or a run-end XP popup. Endless still earns progress as before.",
      "Everyone restarts at level 0. Gems, characters, cosmetics, scores, and paid mode unlocks are kept.",
    ],
  },
  {
    id: "2026-10-08-update-19",
    publishedAt: "2026-10-08T19:59:07-04:00",
    title: "DAILY DUELS",
    changes: [
      "Game Modes unlocks at level 5 and rotates daily between RNG and Hardcore Duel. RNG assigns temporary characters; Hardcore Duel is Ace-only with one heart and no healing.",
      "Ban one of four random maps in 10 seconds, see the map reveal, then choose your character by class in 15 seconds. Both ready starts the match early.",
      "Finishing second gives +5% score and +500. Ties go to the second finisher. Ranked rating changes now use your games from the last 28 days.",
      "Melons give more score at higher waves. Music plays 30% faster, with new weapon, impact, vortex, wind and highway sounds.",
      "Removed bot practice and admin Test Mode. Accounts, inventory and past results are kept.",
    ],
  },
  {
    id: "2026-10-08-update-18",
    publishedAt: "2026-10-08T19:19:13-04:00",
    title: "EXTRACTION SHOP",
    changes: [
      "Normal Boxes cost 11 Gems for 10 pulls. Rare Boxes unlock at level 10 for 19 Gems; Legendary Boxes unlock at level 20 for 27 Gems.",
      "Each box shows its pull mix and odds. Only Legendary pulls can give Mythics. Duplicates no longer refund Gems.",
      "Direct unlocks are limited to Common, Uncommon, and Rare items, with separate prices for characters and cosmetics.",
      "Hardcore uses Ace with a 2× mode score bonus, or 2.2× including Ace.",
    ],
  },
  {
    id: "2026-10-08-update-17",
    publishedAt: "2026-10-08T19:03:01-04:00",
    title: "LEVELS AND PHOTONS",
    changes: [
      "Everyone begins at level 0 with 0 XP. Endless score earns XP; the first level needs 200 XP, then each next level needs 100 more.",
      "Photon Fury unlocks at level 15 for 100 Gems. Ranked unlocks independently at level 25 for 100 Gems.",
      "Impossible is removed. Hardcore uses Ace only.",
      "Photon Fury uses points, not score. Earn at least 4 points for a reward; 7 points earns 10 Photons.",
    ],
  },
  {
    id: "2026-10-06-remove-inventory-flairs",
    publishedAt: "2026-10-06T21:56:58-04:00",
    title: "SIMPLER CHARACTER LOADOUTS",
    changes: [
      "Removed Inventory flairs, their equipment menu, and their extra gameplay bonuses.",
      "Characters keep their abilities and looks. Map weapons and the Photon Lightsaber are unchanged.",
    ],
  },
  {
    id: "2026-10-06-new-progression-and-photons",
    publishedAt: "2026-10-06T20:34:54-04:00",
    title: "A FRESH LEVEL JOURNEY",
    changes: [
      "Everyone starts again at level 0. Endless score earns XP, with 200 XP for the first level and 100 more needed for each next level.",
      "Photon Fury unlocks at level 15 for 100 Gems. Ranked unlocks separately at level 25 for 100 Gems.",
      "Removed Impossible. Hardcore now always uses Ace, with one heart and no healing.",
      "Photon Fury now rewards points only: at least 3 points are needed, and 5 points earn 19 Photons. Removed its score counter.",
    ],
  },
  {
    id: "2026-10-04-photon-look-and-guide",
    publishedAt: "2026-10-04T17:51:41-04:00",
    title: "A MORE FAMILIAR PHOTON FURY",
    changes: [
      "Photon Fury now uses Skyway's familiar pixel characters, obstacles, scenery, and menus, with a small laser accent.",
      "Lightsaber and character ability buttons sit below the course without covering lanes.",
      "Simplified How to Play to explain movement, blocking with the Lightsaber, and earning Photons.",
    ],
  },
  {
    id: "2026-10-04-sign-in-access",
    publishedAt: "2026-10-04T17:26:36-04:00",
    title: "SIGN-IN ACCESS FIX",
    changes: [
      "Fixed a cached-session error that could leave signed-in players stuck on Could Not Verify.",
      "Try Again now rebuilds your sign-in connection instead of repeating the failed access check.",
      "Restored admin tools without changing anyone's admin role, and fixed player lookup after the Neon move.",
    ],
  },
  {
    id: "2026-10-03-photon-strategic",
    publishedAt: "2026-10-03T19:15:52-04:00",
    title: "PHOTON FURY: STRATEGIC",
    changes: [
      "Added Bluff: 5 HP and softer spikes, with a delayed, shorter Lightsaber guard.",
      "Added Magnet: collect Warpstones for 3 points and a random teleport—but touching one while guarding ends your run.",
      "Added Bear: alternate normal play with announced Chaos stages that bring faster hazards, double damage, triple reflection points, and a half-heart heal afterward.",
      "Added Wrench: turn a hazard in your lane into a barrel with E, and use a longer Lightsaber guard with a chance to earn a bonus point.",
    ],
  },
  {
    id: "2026-10-03-photon-rush",
    publishedAt: "2026-10-03T18:42:49-04:00",
    title: "PHOTON FURY: RUSH",
    changes: [
      "Added Wizard: wrap between the outside lanes with no cooldown, and missed Lightsaber swings cost no HP.",
      "Added Burner: 30% faster obstacles and double reflection points, with a shorter guard, a 2-second Lightsaber cooldown, and a 0.05-second delay on each turn.",
      "Photon Fury now shows reflection points separately from your saved Photons.",
    ],
  },
  {
    id: "2026-10-03-photon-characters",
    publishedAt: "2026-10-03T18:40:04-04:00",
    title: "PHOTON FURY CHARACTERS",
    changes: [
      "Unlocking Photon Fury includes Magician, Tick, Trumpet, and Saxophone in its separate inventory.",
      "Magician earns a bonus point every 40 active seconds. Tick has a longer guard, while Trumpet starts with 5 HP and 12 Lightsaber durability.",
      "Saxophone can heal half a heart with E every 25 seconds while its Lightsaber is intact.",
      "The standard Lightsaber cooldown is now 1.5 seconds. Each character shows its own guard time, cooldown, health, and durability.",
    ],
  },
  {
    id: "2026-10-03-photon-fury",
    publishedAt: "2026-10-03T15:56:00-04:00",
    title: "PHOTON FURY + MATCH SETUP",
    changes: [
      "Photon Fury brings a four-lane Laserdrome, a one-block Lightsaber, stacking Needles, and permanent Photons. Unlock it at level 15 for 100 Gems.",
      "Pick an owned, map-legal character during the ten seconds before each 1v1 or practice match.",
      "Weapon cooldowns show tenths of a second. Katana swings block one hazard; turn delays add and score bonuses multiply.",
      "Ranked ratings reset to a fresh 1500 baseline and prior access is locked. Added an RNG tab for the upcoming mode.",
    ],
  },
  {
    id: "2026-10-03-meadow-terminal",
    publishedAt: "2026-10-03T14:51:00-04:00",
    title: "MEADOW + TERMINAL",
    changes: [
      "Added Meadow: six lanes, a risky score-bonus lane, and Vortex pulls. Frozen turns take 0.4 seconds here.",
      "Added Terminal: rivals share a metro course as Ace with 4 HP, a limited-durability Sword, and one edge wrap per wave.",
      "Q activates map weapons. Grove now has five lanes.",
      "Fixed sign-in refresh and password-reset screens.",
    ],
  },
  {
    id: "2026-09-29-account-recovery",
    publishedAt: "2026-09-29T22:23:00-04:00",
    title: "EASIER ACCOUNT RECOVERY",
    changes: [
      "Forgot Password now completes through the new account system and clearly reports delivery problems.",
      "Added Continue with Google as a free recovery option when an email is delayed or missing. Using the same email keeps existing stats and inventory.",
    ],
  },
  {
    id: "2026-09-25-character-copy",
    publishedAt: "2026-09-25T20:21:57-04:00",
    title: "CLEARER CHARACTER GUIDE",
    changes: [
      "Character abilities now show their exact rules immediately in short, readable points.",
      "Scribe is now Epic. Its description clearly explains the hazard choice and next-wave spawn cap.",
      "Added this Update Log and simplified repetitive Gem and 1v1 wording.",
    ],
  },
  {
    id: "2026-09-21-account-upgrade",
    publishedAt: "2026-09-21T15:42:49-04:00",
    title: "ACCOUNT SYSTEM UPGRADE",
    changes: [
      "Prepared a safer account system while keeping player IDs, stats, inventory, reports, and match history intact.",
      "Existing players can use Forgot Password once when the new sign-in system goes live.",
    ],
  },
  {
    id: "2026-09-12-shop-refunds",
    publishedAt: "2026-09-12T21:16:35-04:00",
    title: "FAIRER DUPLICATE REFUNDS",
    changes: [
      "Duplicate pulls now refund the correct share of their box price, with whole Gems rounded up.",
    ],
  },
  {
    id: "2026-09-10-advanced-kits",
    publishedAt: "2026-09-10T21:47:44-04:00",
    title: "CHARACTERS, MAP VOTES + 1V1",
    changes: [
      "Fixed advanced character abilities, added clearer live ability panels, and improved mobile Gem streak controls.",
      "Players now vote for two 1v1 maps. Rival attacks trickle through the next wave instead of arriving all at once.",
      "Admin Test Mode can safely preview every character without ranked results or permanent rewards.",
    ],
  },
  {
    id: "2026-09-08-balance-pass",
    publishedAt: "2026-09-08T23:36:54-04:00",
    title: "GAMEPLAY + CHARACTER FIXES",
    changes: [
      "Balanced character abilities and repaired reported Medic, Trickster, practice-bot, pickup, and obstacle problems.",
      "Attack Coins now sync during the 1v1 intermission, and overlapping hazards are blocked more reliably.",
      "XP, Gem streaks, health displays, and arena labels now use the intended values.",
    ],
  },
  {
    id: "2026-09-07-arenas",
    publishedAt: "2026-09-07T23:14:43-04:00",
    title: "ARENA MAPS + COMPLETE KITS",
    changes: [
      "Added multiple 1v1 Arena maps with their own lane counts and rules.",
      "Completed Runner and Healer abilities, added map guides, and made default looks equipable again.",
      "Endless gained Melons while Attack Coins stayed exclusive to 1v1.",
    ],
  },
  {
    id: "2026-09-05-ranked-progression",
    publishedAt: "2026-09-05T20:17:41-04:00",
    title: "LEVELS + RANKED PROGRESSION",
    changes: [
      "Added account levels, XP, Ranked 1v1 progression, and stronger character ownership checks.",
      "Admin player tools and account security were expanded.",
    ],
  },
  {
    id: "2026-09-04-roster-rework",
    publishedAt: "2026-09-04T13:35:42-04:00",
    title: "ROSTER ROLES + WEAPONS",
    changes: [
      "Reorganized characters into Runner, Healer, Tank, Trickster, and Misc based on what their abilities do.",
      "Character weapons gained real gameplay bonuses instead of being visual-only items.",
    ],
  },
  {
    id: "2026-09-03-more-characters",
    publishedAt: "2026-09-03T20:11:51-04:00",
    title: "BIGGER ROSTER + SAFER WAVES",
    changes: [
      "Expanded and rebalanced the character roster with new extractable kits and unique pixel looks.",
      "Improved box results, reports, sound effects, and obstacle generation so waves keep an escape route.",
    ],
  },
  {
    id: "2026-09-02-inventory",
    publishedAt: "2026-09-02T20:12:01-04:00",
    title: "INVENTORY, PRACTICE + BOXES",
    changes: [
      "Added an expandable Inventory, bot practice, batch box opening, and a reveal animation.",
      "Every character received a unique look, clearer rules, and balance changes.",
      "1v1 intermissions were shortened to 10 seconds and separated from Endless difficulty settings.",
    ],
  },
  {
    id: "2026-09-01-multiplayer",
    publishedAt: "2026-09-01T23:47:04-04:00",
    title: "1V1, CLASSES + PIXEL STYLE",
    changes: [
      "Added realtime 1v1, character classes, collectible cosmetics, rarity boxes, and character abilities.",
      "Added Hardcore and Impossible, smarter hit feedback, new obstacle behavior, and telegraphed spikes.",
      "Added soundtracks, pause audio controls, an Inventory, leaderboards, and admin roles.",
    ],
  },
  {
    id: "2026-08-31-launch",
    publishedAt: "2026-08-31T22:24:29-04:00",
    title: "SKYWAY SPRINT LAUNCH",
    changes: [
      "Launched the five-lane runner with waves, obstacles, Gems, Guest play, accounts, high scores, and player reports.",
      "Added usernames, password recovery, account settings, and saved player progress.",
    ],
  },
] as const;

export const LATEST_UPDATE_VERSION = String(UPDATE_LOG.length);

/** Launch is Update 1. Keep stable whole-number labels when filtering history. */
export const getRecentUpdates = (
  entries: readonly UpdateLogEntry[] = UPDATE_LOG,
): readonly (UpdateLogEntry & { readonly version: string })[] => {
  return entries.map((entry, index) => ({
    ...entry,
    version: String(UPDATE_LOG.some(item => item.id === entry.id)
      ? UPDATE_LOG.length - UPDATE_LOG.findIndex(item => item.id === entry.id)
      : entries.length - index),
  }));
};

export const validateUpdateLog = (
  entries: readonly UpdateLogEntry[] = UPDATE_LOG,
): readonly string[] => {
  const errors: string[] = [];
  const ids = new Set<string>();
  let previousTime = Number.POSITIVE_INFINITY;

  entries.forEach((entry, index) => {
    const timestamp = Date.parse(entry.publishedAt);
    if (!entry.id.trim() || ids.has(entry.id))
      errors.push(`Entry ${index + 1} has a missing or duplicate id.`);
    ids.add(entry.id);
    if (!Number.isFinite(timestamp))
      errors.push(`${entry.id || `Entry ${index + 1}`} has an invalid date.`);
    if (timestamp > previousTime)
      errors.push(`${entry.id} is out of newest-first order.`);
    previousTime = timestamp;
    if (!entry.title.trim() || entry.changes.length === 0)
      errors.push(`${entry.id} is missing player-facing copy.`);
    if (entry.changes.some((change) => !change.trim()))
      errors.push(`${entry.id} contains an empty change.`);
  });

  return errors;
};
