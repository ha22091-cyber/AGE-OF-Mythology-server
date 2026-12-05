// Turns a card id from cards.js into a real card for a match: a copy of its data, plus a uid that no other
// card in the match has. It also checks all of cards.js once when the game loads, and prints a clear message in the
// Console (F12) for each mistake. Data only, no HTML, like everything in core/.
import { CARDS, ROWS } from "./cards.js";
import { ABILITIES } from "./abilities.js";
import { FACTIONS } from "./factions.js";
import { randomInt } from "./random.js";

// Every card block in cards.js has exactly these fields, in this order.
const FIELDS = ["name", "faction", "type", "row", "power", "ability", "group", "image", "count", "quote"];
// And these only when its ability or rarity needs them: Avenger names the card that takes its place, a Mimic
// names its true form, a Lovers card names its partner (lover, v1.1), a legendary unit sets legendary: true, and a card with multiple random forms lists images.
const OPTIONAL_FIELDS = ["summons", "transformsInto", "legendary", "images", "lover", "onlyFor"];
const TYPES = ["unit", "leader", "special"];

// Two "archer" cards in a deck are two separate objects with different uids, so the game can tell them apart.
// The match counts its own cards (match.nextUid, starting at 1). So every match numbers its cards the same way on
// every computer, and a move like { uid: 17 } means the same card on both.
export function createCard(match, id) {
	const data = CARDS[id];
	if (!data) throw new Error(`There is no card "${id}" in cards.js`);
	const card = { ...data, id: id, uid: match.nextUid++ };
	if (Array.isArray(data.images) && data.images.length > 0) {
		card.image = data.images[randomInt(match, data.images.length)];
	}
	return card;
}

// The check, once when the game loads.
for (const [id, card] of Object.entries(CARDS)) {
	const problem = (text) => console.error(`cards.js, card "${id}": ${text}`);

	for (const field of FIELDS) {
		if (!(field in card)) problem(`the field "${field}" is missing (write ${field}: "" if it's empty).`);
	}
	for (const field in card) {
		if (!FIELDS.includes(field) && !OPTIONAL_FIELDS.includes(field)) {
			problem(`"${field}" is not a card field (a typo?). Fields: ${FIELDS.join(", ")}, and when needed ${OPTIONAL_FIELDS.join(", ")}.`);
		}
	}

	if (!card.name) problem("it needs a name.");
	// onlyFor (2026-12-01): a neutral card that only some factions may use (deck.js canUse).
	if ("onlyFor" in card) {
		if (card.faction !== "neutral") problem("onlyFor is for neutral cards only: a faction's own card is already only for that faction.");
		if (!Array.isArray(card.onlyFor) || card.onlyFor.some((f) => !FACTIONS[f])) {
			problem(`onlyFor must be a list of faction ids, like onlyFor: ["arabs", "kurds"] (${Object.keys(FACTIONS).join(", ")}).`);
		}
	}
	if (card.faction !== "neutral" && !FACTIONS[card.faction]) {
		problem(`faction must be "neutral" or a faction id from factions.js (${Object.keys(FACTIONS).join(", ")}), not "${card.faction}".`);
	}
	if (!TYPES.includes(card.type)) problem(`type must be "unit", "leader" or "special", not "${card.type}".`);
	const ability = ABILITIES[card.ability];
	if (card.ability && !ability) problem(`there is no ability "${card.ability}" in abilities.js.`);
	if (card.ability === "summon" && !card.group) problem('Summon needs a group, like group: "ghouls".');
	if (card.ability === "pack" && (!card.group || card.type !== "unit")) {
		problem('Pack goes on unit cards with a group, like group: "ghouls".');
	}
	if (card.ability === "buff" && card.type !== "unit") problem('a buff goes on unit cards: type: "unit".');
	if (card.ability === "rally" && card.type !== "unit") problem('Rally goes on unit cards: type: "unit".');
	if (card.ability === "bond" && !card.group) problem('Bond needs a group, like group: "brothers" (the same on every card of the team).');
	if (card.ability === "bond" && card.type !== "unit") problem('Bond goes on unit cards: type: "unit".');
	// Resurrection may also be a leader's ability (Shahmaran, Kurds, 2026-12-03).
	if (card.ability === "resurrection" && card.type !== "unit" && card.type !== "leader") problem('Resurrection goes on unit or leader cards.');
	if ((card.ability === "graverobber" || card.ability === "shapeshift") && card.type !== "unit") {
		problem(`${ABILITIES[card.ability].name} goes on unit cards: type: "unit".`);
	}
	// Reveal is for leaders (and legendary cards, once they exist): too strong for a normal card (2026-11-15).
	// Reveal: a leader's move, or a unit's when it's played (Shamash, 2026-12-02: one card only).
	if (card.ability === "reveal" && card.type === "special") problem('Reveal goes on a leader or a unit card, not a special.');
	if (ability && ability.leaderOnly && card.type !== "leader") problem(`${ability.name} is for leader cards only: type: "leader".`);
	if (ability && ability.needsWish && card.type !== "special") problem('the wish goes on special cards: type: "special".');
	if (ability && ability.weatherRow && card.type !== "special") problem('weather goes on special cards: type: "special".');
	if (ability && ability.chooseRow && card.type !== "special") problem('the horn goes on special cards: type: "special".');
	if (ability && ability.targetsOwnUnit && card.type !== "special") problem('the decoy goes on special cards: type: "special".');
	// The second batch (2026-11-16).
	if (card.ability === "possess" && card.faction !== "monsters") problem('Possessed is for Monsters cards only: faction: "monsters".');
	for (const id of ["possess", "burden", "wailing", "paralyze", "freeze", "agile", "avenger", "mimic", "corpse_eater", "royal_command", "draw", "pantheon", "vow", "pickpocket"]) {
		if (card.ability === id && card.type !== "unit") problem(`${ABILITIES[id].name} goes on unit cards: type: "unit".`);
	}
	// Old Mesopotamia's three (2026-11-24): unit cards of that faction. The Royal Scribe is open to every faction
	// since v1.1 (Hamza, 2026-11-30): it's only a unit card.
	if (card.ability === "scribe" && card.type !== "unit") problem('Royal Scribe goes on unit cards: type: "unit".');
	for (const id of ["eye", "gardens"]) {
		if (card.ability === id && card.type !== "unit") problem(`${ABILITIES[id].name} goes on unit cards: type: "unit".`);
		if (card.ability === id && card.faction !== "mesopotamia") problem(`${ABILITIES[id].name} is for Old Mesopotamia cards only: faction: "mesopotamia".`);
	}
	for (const id of ["transform", "scorch", "clear", "lure", "destiny", "bead", "doom"]) {
		if (card.ability === id && card.type !== "special") problem(`${ABILITIES[id].name} goes on special cards: type: "special".`);
	}
	if (card.ability === "agile" && !ability.rows.includes(card.row)) {
		problem(`an Agile card's row must be one of ${ability.rows.join(" or ")}: the row it goes on when nobody chooses.`);
	}
	if (card.ability === "avenger" && !(CARDS[card.summons] && CARDS[card.summons].type === "unit")) {
		problem('Avenger needs summons: the id of a unit card in cards.js, like summons: "anqa".');
	}
	if (card.ability === "mimic" && !(CARDS[card.transformsInto] && CARDS[card.transformsInto].type === "unit")) {
		problem('a Mimic needs transformsInto: the id of a unit card in cards.js, like transformsInto: "ghoul_unveiled".');
	}
	// Lovers (v1.1): `lover` is the partner's card id, and the partner names this card back.
	if (card.ability === "lovers" && !card.lover) problem('Lovers needs lover: the id of its partner, like lover: "abla".');
	if (card.lover) {
		const partner = CARDS[card.lover];
		if (card.type !== "unit") problem('Lovers goes on unit cards: type: "unit".');
		if (!partner || partner.type !== "unit") problem(`lover must be the id of a unit card in cards.js, not "${card.lover}".`);
		else if (partner.lover !== id) problem(`its partner ${card.lover} must name it back: lover: "${id}".`);
	}
	if ("legendary" in card && typeof card.legendary !== "boolean") {
		problem("legendary must be true or false.");
	}
	if (card.legendary && card.type !== "unit") {
		problem('legendary only goes on unit cards: type: "unit".');
	}
	if ("images" in card && (!Array.isArray(card.images) || card.images.length === 0 || card.images.some((img) => typeof img !== "string" || !img))) {
		problem('images must be a non-empty list of file names, like images: ["a.jpg", "b.jpg"].');
	}
	// count 0: nobody owns it; only an ability brings it into a match (Avenger, Transformation).
	if (card.type !== "leader" && !(Number.isInteger(card.count) && card.count >= 0)) {
		problem("count must be how many copies you own, a whole number like count: 3 (0: only an ability brings it).");
	}

	if (card.type !== "unit") continue; // leaders and specials have no row or power
	if (!ROWS.includes(card.row)) problem(`row must be "close", "ranged" or "siege", not "${card.row}".`);
	if (typeof card.power !== "number") problem("power must be a number, like power: 5.");
}
