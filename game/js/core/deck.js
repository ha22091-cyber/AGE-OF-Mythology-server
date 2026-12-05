// Decks: which cards a player brings to a match, and what every deck needs (build, shuffle, draw).
// Data and logic only, no HTML, like everything in core/.
import { CARDS } from "./cards.js";
import { FACTIONS } from "./factions.js";
import { createCard } from "./create-card.js";
import { randomInt } from "./random.js";

// THE DECK RULES (docs/rules.md, section 4), the same as Gwent's. There's no largest deck: the player picks
// from all the cards they own, and never more copies of a card than its `count` in cards.js.
// The leader doesn't count, it has its own slot.
export const MIN_UNITS = 22; // at least this many unit cards
export const MAX_SPECIALS = 10; // at most this many special cards (horns, weather)

// A deck list: a leader, plus card id -> number of copies.
// THE DEFAULT DECK: the AI plays it, and ?hotseat / ?sandstorm use it. (The deck builder starts with STARTER_DECK,
// below.) All remaining neutral units (22 units) + 8 specials.
// IMPORTANT: every id here must exist in cards.js. If you delete a card there, take it out of here too.
export const DEFAULT_DECK = {
	name: "Default deck",
	leader: "scheherazade", // a deck with no faction may use any leader: hot-seat and ?abilities try Scheherazade's tale
	cards: {
		archer: 1, geshtinanna: 1, // the last placeholder (2026-12-03), the neutral Geshtinanna and the Arabs' own 20 units: 22 units
		hassan_i_sabbah: 1, antarah: 1, abla: 1, war_elephant: 1, abu_nuwas: 1, oraib: 1, manjaniq: 3, arrada: 3,
		camel_archer: 3, hira_lancers: 3, desert_scout: 1, roc: 1,
		majnoon: 1, decoy: 1, sandstorm: 2, rain: 1, clear_weather: 1, genie: 1,
	},
};

// THE STARTER DECK: what the deck builder shows the first time, so a new player can press Start right away.
// The 22 neutral placeholder units, and only specials that help you (Decoys, one Majnoon to
// lure a weak enemy unit over, one Clear Weather). No weather: it hits both sides. 26 cards.
// Each faction's starter deck is this one plus that faction's own cards (FACTION_STARTER_CARDS, below), minus the
// cards the faction can't use: since 2026-12-01 the placeholders are only for Arabs and Kurds (onlyFor in
// cards.js), so Old Mesopotamia and Monsters start with their own cards and the specials. See starterDeck.
export const STARTER_DECK = {
	name: "Starter deck",
	leader: "shahryar", // an Arabs leader since 2026-12-03; every faction now has its own (FACTION_STARTER_LEADERS)
	cards: {
		archer: 1, // the last placeholder (2026-12-03): only the Arabs get it
		decoy: 2, majnoon: 1, clear_weather: 1, three_apples: 1, // The Three Apples: neutral Scorch since 2026-12-03
	},
};

// THE FACTIONS' OWN CARDS in their starter decks: faction id -> card id -> copies. They're added to STARTER_DECK's
// cards. When you write a faction's real cards in cards.js, put the ones a new player should start with here.
// A faction with no cards here starts with STARTER_DECK alone. A mistake here (a card that doesn't exist, more
// copies than you own) shows in the Console when the game loads (checkStarterDecks, at the end of this file).
export const FACTION_STARTER_CARDS = {
	// Every Mesopotamia unit but the Fish (the player adds it): 24 units.
	mesopotamia: {
		AssyrinSpearman: 2, sumerian_spearmen: 5, assyrian_archer: 2, assyrian_horseman: 2, enkidu: 1, sargon_the_great: 1,
		assyrian_slinger: 2, ziggurat_builders: 3, nineveh_scribes: 2, baru_diviner: 1, lamassu_guardian: 1,
		water_of_life: 2, ninkasi_beer: 1,
	},
	// The Arabs' own units (2026-12-01), so Scheherazade's tale has abilities to offer (Spy, Lovers, Resurrection).
	arabs: {
		hassan_i_sabbah: 1, antarah: 1, abla: 1, war_elephant: 1, abu_nuwas: 1, oraib: 1, manjaniq: 3, arrada: 3,
		camel_archer: 3, hira_lancers: 3, desert_scout: 1, roc: 1, geshtinanna: 1, jinni_of_the_ring: 1, jafar_vizier: 1, forty_thief: 4, thief_captain: 1, ali_baba: 1, zarqa_al_yamama: 1, sinbad: 1,
	}, // 30 units (The Three Apples is neutral now, in STARTER_DECK) + Geshtinanna + 1 placeholder Archer = 32
	// Every Monsters unit, the gods too: 26 units (Zhuk x2 since 2026-12-05).
	monsters: {
		old_man_of_the_sea: 1, tantal_of_the_marshes: 1, silat: 1, al_saluwa: 1, edimmu: 1, alu: 1, ghoul_corpse_eater: 1,
		girtablilu: 4, humbaba: 1, ghoul_scavenger: 1, ghoul_stalker: 1, ghoul_ravager: 1, ghoul_hunter: 1, shadow_ghoul: 3,
		kingu: 1, namtar: 1, sebettu_first: 1, sebettu_second: 1, sebettu_third: 1,
		zhuk: 2, // moved from the Kurds (2026-12-05)
	},
	// Every Kurds unit (2026-12-02): 23 units (2026-12-05: Zhuk x2 went to the Monsters, Zarathustra and Zamanak came in), so the Kurds need no placeholders.
	kurds: {
		kawa: 1, zarathustra: 1, zamanak: 1, sharafkhan: 1, dimdim: 1, mem: 1, zin: 1, zembilfiros: 1, peri: 1, kecelok: 1, dew: 1,
		salim_si_tanga: 1, jawamer_agha: 1, zulal_agha: 1, mahmoud_beg: 1, dara_agha: 1,
		mariwan_1: 1, mariwan_2: 1, mariwan_3: 1, mariwan_4: 1, mariwan_5: 1, mariwan_6: 1, mariwan_7: 1,
	},
};

// THE FACTIONS' OWN LEADERS in their starter decks (2026-12-01): the others start with STARTER_DECK's leader.
export const FACTION_STARTER_LEADERS = { arabs: "scheherazade", monsters: "red_king", mesopotamia: "gilgamesh", kurds: "salah_ad_din" };

// The deck a faction starts with in the deck builder: STARTER_DECK's cards and leader, plus the faction's own
// cards. It's a new object every time, so changing it never changes STARTER_DECK.
export function starterDeck(faction) {
	const cards = {};
	for (const [id, copies] of Object.entries(STARTER_DECK.cards)) {
		if (canUse(CARDS[id], faction)) cards[id] = copies;
	}
	return {
		name: FACTIONS[faction].name,
		faction: faction,
		leader: FACTION_STARTER_LEADERS[faction] || STARTER_DECK.leader,
		cards: { ...cards, ...FACTION_STARTER_CARDS[faction] },
	};
}

// Can a deck of this faction hold this card? Its own faction's cards, and the neutral ones, except a neutral card
// with onlyFor (cards.js: the placeholders, 2026-12-01), which only the factions in its list may use.
// A deck with no faction (DEFAULT_DECK, ?hotseat) may hold anything. The deck builder and the lobby ask this too.
export function canUse(card, faction) {
	if (!faction || card.faction === faction) return true;
	if (card.faction !== "neutral") return false;
	return !card.onlyFor || card.onlyFor.includes(faction);
}

// A SAVED DECK MADE BEFORE A RULE CHANGED (2026-12-01): a copy without the cards this faction can't use any more
// (a deleted card, a placeholder kept for other factions), and with the faction's starter leader if its leader
// can't lead it now (Scheherazade became the Arabs'). The lobby keeps the repaired deck if it follows the rules.
export function repairDeck(deck, faction) {
	const cards = {};
	for (const [id, copies] of Object.entries(deck.cards || {})) {
		// The 7 plain Horsemen of Mariwan became 7 cards (2026-12-05): a saved deck's copies become mariwan_1, _2, ...
		if (id === "mariwan_rider") {
			for (let i = 1; i <= Math.min(copies, 7); i++) if (canUse(CARDS[`mariwan_${i}`], faction)) cards[`mariwan_${i}`] = 1;
			continue;
		}
		if (CARDS[id] && CARDS[id].type !== "leader" && canUse(CARDS[id], faction)) cards[id] = copies;
	}
	const leader = CARDS[deck.leader];
	const fits = leader && leader.type === "leader" && canUse(leader, faction);
	return { ...deck, leader: fits ? deck.leader : starterDeck(faction).leader, cards: cards };
}

// Checks a deck list against the deck rules. Gives back a list of problems, in words; an empty list means the
// deck is fine. The engine checks every deck before a match starts; the deck builder will show these as warnings.
export function checkDeck(deckList) {
	const problems = [];
	// A deck with a faction (the deck builder's) holds only that faction's cards and neutral ones. A deck
	// without one (DEFAULT_DECK) isn't checked for this.
	const faction = deckList.faction;
	if (faction && !FACTIONS[faction]) problems.push(`there is no faction "${faction}" in factions.js`);
	const otherFaction = (card) => !canUse(card, faction);

	const leader = CARDS[deckList.leader];
	if (!leader || leader.type !== "leader") problems.push(`"${deckList.leader}" is not a leader card in cards.js`);
	else if (otherFaction(leader)) problems.push(`the leader "${leader.name}" belongs to another faction`);

	let units = 0;
	let specials = 0;
	// Each entry is a pair: [card id, number of copies].
	for (const [id, copies] of Object.entries(deckList.cards)) {
		const card = CARDS[id];
		if (!card) problems.push(`there is no card "${id}" in cards.js`);
		else if (card.type === "unit") units += copies;
		else if (card.type === "special") specials += copies;
		else problems.push(`"${card.name}" is a leader: it goes in the leader slot, not in the deck`);
		if (card && card.type !== "leader" && copies > card.count) {
			problems.push(`it has ${copies} "${card.name}" cards, but you only own ${card.count}`);
		}
		if (card && otherFaction(card)) problems.push(`"${card.name}" can't go in a ${FACTIONS[faction]?.name || faction} deck`);
	}
	if (units < MIN_UNITS) problems.push(`it needs at least ${MIN_UNITS} unit cards (it has ${units})`);
	if (specials > MAX_SPECIALS) problems.push(`it can have at most ${MAX_SPECIALS} special cards (it has ${specials})`);
	return problems;
}

// Turns a deck list into real cards for a match: one object per copy, numbered by the match (create-card.js).
//
// THE CARDS ARE MADE IN A FIXED ORDER: sorted by card id (2026-11-30). Each card gets its uid (its number) in the
// order it's made, and the shuffle works on that order. Online, the deck list comes from the database, and the
// database doesn't promise to give a deck's cards back in the order they were written: one computer could get
// { archer, roc, ... } and the other { roc, archer, ... }. Then the same uid would be a different card on each
// screen, the two matches would split ("The two screens don't agree"), and a reload could even deal other cards.
// Sorted by id first, every computer makes the same cards with the same uids, whatever order the list came in.
export function buildDeck(deckList, match) {
	return deckOrder(deckList).map((id) => createCard(match, id));
}

// A deck's cards as ONE NUMBERED LIST of card ids, one entry per copy: ["archer", "archer", "camel_archer", ...].
// The first id becomes the match's first card, and so on. (2026-11-30) An online match stores this list in the
// database when it starts (js/net/online.js, deck.order), and a list keeps its order there: so both screens, and
// every reload, read the SAME numbered list and make the same cards, instead of each working out its own.
// A deck without a stored list (single player, or a match from before) gets one here, sorted by card id.
// The stored list is used only if it holds exactly the deck's cards (a list that doesn't match is ignored).
export function deckOrder(deckList) {
	const sorted = [];
	const ids = Object.keys(deckList.cards).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	for (const id of ids) {
		for (let i = 0; i < deckList.cards[id]; i++) sorted.push(id);
	}
	const stored = deckList.order;
	if (Array.isArray(stored) && stored.length === sorted.length && [...stored].sort().join() === [...sorted].sort().join()) {
		return [...stored];
	}
	return sorted;
}

// Mixes the cards in place, so every order is equally likely (the Fisher–Yates shuffle).
// From the last card down: swap it with a random card at or before it. That card is then settled,
// and the next step only mixes the cards in front of it.
// The random numbers come from the match's seed (random.js), so both computers online get the same order.
export function shuffle(cards, match) {
	for (let i = cards.length - 1; i > 0; i--) {
		const j = randomInt(match, i + 1); // a random spot from 0 to i (i included)
		const temp = cards[i];
		cards[i] = cards[j];
		cards[j] = temp;
	}
}

// Moves up to `count` cards from the top of one pile (index 0) to the end of another, and returns them.
// Drawing is draw(player.deck, player.hand). A "steal" ability could be draw(opponent.deck, player.hand).
// If the pile runs out, you just get fewer cards.
export function draw(from, to, count = 1) {
	const cards = from.splice(0, count);
	to.push(...cards);
	return cards;
}

// Puts a card back into a deck at a random spot (the redraw). There are deck.length + 1 spots: before the first
// card, between two cards, or after the last. The random spot comes from the match's seed, like the shuffle.
export function returnToDeck(deck, card, match) {
	const spot = randomInt(match, deck.length + 1);
	deck.splice(spot, 0, card);
}

// When the game loads: every faction's starter deck must follow the deck rules, so a new player can always press
// Start. A problem shows in the Console (F12), like a mistake in cards.js does.
function checkStarterDecks() {
	for (const faction of Object.keys(FACTIONS)) {
		for (const problem of checkDeck(starterDeck(faction))) {
			console.error(`deck.js, the ${FACTIONS[faction].name} starter deck: ${problem}`);
		}
	}
}
checkStarterDecks();
