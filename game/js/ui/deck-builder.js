// THE DECK BUILDER, laid out like the reference's deck screen: your card collection on the left, your deck on the
// right, the faction on top (Change Faction opens the picker), the leader, the stats and Start game in the middle.
// Click a card in the collection to move one copy into your deck; click a card in your deck to move it back. You own
// a fixed number of each card (`count` in core/cards.js): the number at the bottom of a collection card is how many
// copies are left to add, and at the bottom of a deck card how many are in the deck. The two always add up to count.
// A collection card with no copies left disappears, and comes back when a copy leaves the deck.
// Every faction has its own deck (see `decks` below): the copies you put in one faction's deck don't count for another.
// Click the leader to choose another one in the picker (js/ui/picker.js). Right-click any card to see it big, with
// the rest of its panel at its sides (js/ui/card-view.js).
// Sounds, like the reference: "card" when the mouse goes onto a card, "menu_buy" in, "discard" out.
// core/deck.js has the rules (checkDeck, MIN_UNITS, MAX_SPECIALS); this file only renders the screen and reacts to
// clicks, the same split as everywhere else (core/ = rules, ui/ = screen).
import { CARDS } from "../core/cards.js";
import { ABILITIES } from "../core/abilities.js";
import { FACTIONS } from "../core/factions.js";
import { LORE } from "../core/lore.js";
import { LEADER_PERKS } from "../core/perks.js";
import { starterDeck, checkDeck, canUse, MIN_UNITS, MAX_SPECIALS } from "../core/deck.js";
import { createCardElement, pickCardForm } from "./card-factory.js";
import { showScreen } from "./screens.js";
import { startMatch } from "./match-flow.js";
import { hideEndScreen } from "./end-screen.js";
import { playSound, setupHoverSound } from "./audio.js";
import { openPicker } from "./picker.js";
import { showWarning } from "./warning.js";
import { createCardFilter } from "./card-filter.js";

const bankEl = document.getElementById("deck-builder-bank");
// The filter bar over the collection (by row, by ability: ui/card-filter.js). It only hides cards, never moves them.
const filter = createCardFilter(document.getElementById("deck-builder-filter"), showFiltered, (id) => copiesLeft(id) > 0);
// ...and the one over your deck. Both list every ability your faction's cards have, so the icons stay put while
// cards move from one side to the other.
const deckFilter = createCardFilter(document.getElementById("deck-builder-deck-filter"), () => renderDeckPanel(), (id) => (deck.cards[id] || 0) > 0);
const deckEl = document.getElementById("deck-builder-deck");
const unitsEl = document.getElementById("deck-builder-units");
const specialsEl = document.getElementById("deck-builder-specials");
const totalEl = document.getElementById("deck-builder-total");
const strengthEl = document.getElementById("deck-builder-strength");
const leaderCardEl = document.getElementById("deck-builder-leader-card");

const FACTION_IDS = Object.keys(FACTIONS);

// EVERY FACTION HAS ITS OWN DECK, like in Gwent: faction id -> { leader, cards: card id -> how many copies }.
// Changing faction doesn't carry your cards over: it puts the deck you were editing away and takes out the other
// faction's, just as you left it. A faction you open for the first time gets its starter deck (starterDeck in
// core/deck.js), so you're always greeted by a deck that's ready to play.
// The decks are kept while the page is open. (Saving them for good comes with accounts: Firebase.)
const decks = {};
let faction = FACTION_IDS[0];
let deck = deckOf(faction); // the deck on the screen: always decks[faction]

// A faction's deck, the first time it's asked for: EMPTY, with the faction's starter leader (Hamza, 2026-12-02: every
// card waits in the Collection, you build the deck yourself). The computer still plays the full starter decks.
function deckOf(id) {
	if (!decks[id]) {
		const starter = starterDeck(id);
		decks[id] = { leader: starter.leader, cards: {} };
	}
	return decks[id];
}

// Every collection card's element, by card id, so a click can update just that one card (no re-render of
// the whole collection panel for a single copy moved).
const bankCards = new Map();

export function setupDeckBuilder() {
	renderFaction();
	renderLeader();
	renderBank();
	refresh();

	setupHoverSound(bankEl);
	setupHoverSound(deckEl);
	setupHoverSound(leaderCardEl);
	leaderCardEl.addEventListener("click", chooseLeader);
	document.getElementById("deck-builder-change-faction").addEventListener("click", chooseFaction);
	document.getElementById("deck-builder-start").addEventListener("click", onStart);
	// The end screen's "Change deck": from a finished match back to here.
	document.getElementById("end-change-deck").addEventListener("click", () => {
		hideEndScreen();
		showScreen("deck-builder-screen");
	});
}

// Whether a card can go in a deck of the current faction: that faction's own cards, and the neutral ones (not a
// placeholder kept for other factions: canUse in core/deck.js).
function fits(id) {
	return canUse(CARDS[id], faction);
}

// The leaders you can choose: the current faction's and the neutral ones.
function leaderChoices() {
	return Object.keys(CARDS).filter((id) => CARDS[id].type === "leader" && fits(id));
}

const formCache = new Map();

function cardElement(id) {
	return createCardElement(pickCardForm({ ...CARDS[id], id: id, uid: id }, formCache));
}

// ---------- The faction ----------

// The top of the screen: the faction's pennant, name and perk. The pennant's colors and emblem come from
// data-faction alone (css/factions.css).
function renderFaction() {
	document.getElementById("deck-builder-pennant").dataset.faction = faction;
	document.getElementById("deck-builder-faction-name").textContent = FACTIONS[faction].name;
	document.getElementById("deck-builder-faction-description").textContent = FACTIONS[faction].description;
}

// Change Faction: every faction in the picker, as a card with its pennant and name.
function chooseFaction() {
	openPicker("Choose your faction", {
		items: FACTION_IDS,
		start: FACTION_IDS.indexOf(faction),
		render: factionCard,
		describe: (id) => ({ name: FACTIONS[id].name, text: FACTIONS[id].description }),
		onPick: changeFaction,
	});
}

function factionCard(id) {
	const el = document.createElement("div");
	el.className = "faction-card";
	el.dataset.faction = id; // the card's glow and the pennant inside it take this faction's colors
	const pennant = document.createElement("span");
	pennant.className = "faction-pennant";
	const name = document.createElement("div");
	name.className = "faction-card-name";
	name.textContent = FACTIONS[id].name;
	el.append(pennant, name);
	return el;
}

// A new faction: its own deck comes out (the one you were editing stays with its faction), and the collection now
// shows the new faction's cards.
function changeFaction(id) {
	if (id === faction) return;
	faction = id;
	deck = deckOf(id);
	renderFaction();
	renderLeader();
	renderBank();
	refresh();
}

// ---------- The leader ----------

function renderLeader() {
	leaderCardEl.replaceChildren(cardElement(deck.leader));
}

// Click the leader: every leader you can choose, big, in the picker, with its ability written out under it.
function chooseLeader() {
	const choices = leaderChoices();
	openPicker("Choose your leader", {
		items: choices,
		start: choices.indexOf(deck.leader),
		render: (id) => {
			const el = cardElement(id);
			el.classList.add("big"); // the big card design (with its quote), sized by css/picker.css
			return el;
		},
		describe: (id) => {
			const ability = ABILITIES[CARDS[id].ability];
			const perk = LEADER_PERKS[id];
			const lines = [];
			if (ability) lines.push(`${ability.name}: ${ability.description}`);
			if (perk) lines.push(`${perk.name}: ${perk.description}`);
			return {
				lore: LORE[id]?.who || "",
				name: CARDS[id].name,
				text: lines.length > 0 ? lines.join(" ") : "No ability yet.",
			};
		},
		onPick: (id) => {
			deck.leader = id;
			renderLeader();
		},
	});
}

// ---------- The two card panels ----------

// The collection: one card for each card of this faction and each neutral one (not the leaders: they have their own
// slot), with its copies-left number at the bottom.
function renderBank() {
	bankEl.replaceChildren();
	bankCards.clear();
	const ids = Object.keys(CARDS).filter((id) => CARDS[id].type !== "leader" && fits(id) && CARDS[id].count > 0);
	filter.setCards(ids); // this faction's abilities in the filter bars
	deckFilter.setCards(ids);
	for (const id of ids) {
		const el = cardElement(id);
		addCountBadge(el);
		el.addEventListener("click", () => addToDeck(id));
		bankEl.append(el);
		bankCards.set(id, el);
	}
	showFiltered();
}

// Shows the collection cards the filter lets through (and that have copies left), or a line saying none does.
function showFiltered() {
	for (const id of bankCards.keys()) updateBankCard(id);
	filter.refresh();
	let empty = bankEl.querySelector(".card-filter-empty");
	const none = [...bankCards.values()].every((el) => el.hidden);
	if (none && !empty) {
		empty = document.createElement("p");
		empty.className = "card-filter-empty";
		empty.textContent = "No card left in your collection matches this filter. Look in your deck, on the right.";
		bankEl.append(empty);
	}
	if (!none && empty) empty.remove();
}

// How many copies of a card are still in the collection: the ones you own minus the ones in the deck.
function copiesLeft(id) {
	return CARDS[id].count - (deck.cards[id] || 0);
}

// A collection card's number. With no copies left it's hidden (the element stays, ready to come back), the same
// way the deck panel drops a card with 0 copies in the deck.
function updateBankCard(id) {
	const el = bankCards.get(id);
	const left = copiesLeft(id);
	el.querySelector(".deck-count-badge").textContent = `x${left}`;
	el.hidden = left === 0 || !filter.matches(id); // used up, or filtered out
}

// Click a collection card: one copy moves into the deck, if you have one left.
function addToDeck(id) {
	if (copiesLeft(id) <= 0) return;
	deck.cards[id] = (deck.cards[id] || 0) + 1;
	playSound("menu_buy");
	showFiltered(); // its count, and the "no match" line
	refresh();
}

// The mirror: one copy moves back to the collection.
function removeFromDeck(id) {
	if (!deck.cards[id]) return;
	deck.cards[id]--;
	playSound("discard");
	showFiltered(); // its count, and the "no match" line
	refresh();
}

// The number at the bottom of a panel card, under its name (inside the card's dark name strip, css/card.css,
// so it reads on any picture).
function addCountBadge(el, text = "") {
	const badge = document.createElement("span");
	badge.className = "deck-count-badge";
	badge.textContent = text;
	el.querySelector(".card-text").append(badge);
}

function renderDeckPanel() {
	deckEl.replaceChildren();
	deckFilter.refresh(); // its caption counts again
	for (const [id, count] of Object.entries(deck.cards)) {
		if (count <= 0 || !deckFilter.matches(id)) continue;
		const el = cardElement(id);
		addCountBadge(el, `x${count}`);
		el.addEventListener("click", () => removeFromDeck(id));
		deckEl.append(el);
	}
	if (!deckEl.children.length && Object.values(deck.cards).some((n) => n > 0)) {
		const empty = document.createElement("p");
		empty.className = "card-filter-empty";
		empty.textContent = "No card in your deck matches this filter.";
		deckEl.append(empty);
	}
}

// ---------- The stats, and Start game ----------

// Like the reference: the unit count shows the minimum next to it only while it's not reached yet; either number
// turns red (.bad) while it breaks a rule.
function refresh() {
	let units = 0;
	let specials = 0;
	let strength = 0;
	for (const [id, count] of Object.entries(deck.cards)) {
		if (CARDS[id].type === "unit") {
			units += count;
			strength += CARDS[id].power * count;
		} else {
			specials += count;
		}
	}
	totalEl.textContent = units + specials;
	unitsEl.textContent = units < MIN_UNITS ? `${units} / ${MIN_UNITS}` : units;
	unitsEl.classList.toggle("bad", units < MIN_UNITS);
	specialsEl.textContent = `${specials} / ${MAX_SPECIALS}`;
	specialsEl.classList.toggle("bad", specials > MAX_SPECIALS);
	strengthEl.textContent = strength;
	renderDeckPanel();
}

// Start game: take the deck you're editing onto the board, the same way the end screen's "Play again" reuses
// whichever deck was last played (match-flow.js remembers it). The deck is named after its faction (the board shows
// it under your name).
function onStart() {
	const deckList = { name: FACTIONS[faction].name, faction: faction, leader: deck.leader, cards: { ...deck.cards } };
	const problems = checkDeck(deckList);
	if (problems.length > 0) {
		// checkDeck's reasons start with a small letter ("it needs at least 22 unit cards"): one per line, capitalized.
		showWarning("Your deck isn't ready yet", problems.map((p) => p[0].toUpperCase() + p.slice(1)));
		return;
	}
	showScreen("board-screen");
	startMatch(deckList);
}
