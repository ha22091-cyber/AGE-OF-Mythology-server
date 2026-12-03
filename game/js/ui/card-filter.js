// CARD FILTERS (2026-12-02, Hamza: "search by the row, plus the ability by its icon... fluent with what we have, for
// both the multiplayer and the single player"). A slim bar over a collection of cards: the deck builder's
// (js/ui/deck-builder.js) and the lobby's deck screen (js/ui/lobby.js) each have one, over their Collection panel.
//   Row:      All · Close combat · Ranged · Siege · Special cards. The same round bronze icons the cards wear.
//             An Agile card counts for both of its rows.
//   Ability:  one icon for each UNIT ability your faction's cards have (so the bar only offers what you can find),
//             the same icon the cards show. Lovers counts for Abla too (her side ability). A special card's ability
//             isn't listed: "Special cards" finds those.
// Both together narrow it down: "Ranged" + the Spy icon = your ranged spies. Click a lit button again to drop it;
// "All" drops both. A line under the bar says what's shown, in words ("Ranged · Spy — 2 cards"); on a PC, the mouse
// over a button says what it is there first. The look: css/card-filter.css. It never changes a deck, only what shows.
import { CARDS } from "../core/cards.js";
import { ABILITIES } from "../core/abilities.js";
import { abilityIconFile } from "./card-factory.js";
import { playSound } from "./audio.js";

const ROW_FILTERS = [
	{ id: "all", name: "All cards" },
	{ id: "close", name: "Close combat", icon: "card_row_close.png" },
	{ id: "ranged", name: "Ranged", icon: "card_row_ranged.png" },
	{ id: "siege", name: "Siege", icon: "card_row_siege.png" },
	{ id: "special", name: "Special cards", glyph: "deck_stats_special.png" }, // a small glyph: shown on a bronze disc
];

// bar: an empty element to fill. onChange(): called after every click, so the screen shows the cards again.
// available(id): whether that card shows at all (copies left), for the count in the caption.
// Gives back { setCards(ids), matches(id), refresh(), clear() }.
export function createCardFilter(bar, onChange, available = () => true) {
	let row = "all";
	let ability = null;
	let ids = []; // the cards of the collection now (card ids)
	bar.classList.add("card-filter");

	function render() {
		const rows = element("div", "card-filter-group");
		for (const f of ROW_FILTERS) {
			const button = filterButton(f.name, f.icon ? iconImage(f.icon) : f.glyph ? glyphDisc(f.glyph) : element("span", "card-filter-word", "All"));
			button.classList.toggle("on", row === f.id);
			button.addEventListener("click", () => pickRow(f.id));
			rows.append(button);
		}
		const abilities = element("div", "card-filter-group abilities");
		for (const id of abilitiesIn(ids)) {
			const file = abilityIconFile(id);
			const button = filterButton(ABILITIES[id].name, file ? iconImage(file) : element("span", "card-filter-word", ABILITIES[id].name[0]));
			button.classList.toggle("on", ability === id);
			button.addEventListener("click", () => pickAbility(id));
			abilities.append(button);
		}
		const caption = element("p", "card-filter-caption", captionText());
		// The mouse over a button: its name in the caption, so every icon explains itself (a PC; a phone just taps).
		for (const button of [...rows.children, ...abilities.children]) {
			button.addEventListener("mouseenter", () => (caption.textContent = button.dataset.name));
			button.addEventListener("mouseleave", () => (caption.textContent = captionText()));
		}
		bar.replaceChildren(rows, element("span", "card-filter-divider"), abilities, caption);
	}

	function pickRow(id) {
		row = id === row || id === "all" ? "all" : id;
		if (id === "all") ability = null; // "All" shows everything again
		changed();
	}

	function pickAbility(id) {
		ability = ability === id ? null : id;
		changed();
	}

	function changed() {
		playSound("card");
		render();
		onChange();
	}

	// "Ranged · Spy — 2 cards", or "All cards — 24 cards".
	function captionText() {
		const parts = [];
		if (row !== "all") parts.push(ROW_FILTERS.find((f) => f.id === row).name);
		if (ability) parts.push(ABILITIES[ability].name);
		const count = ids.filter((id) => matches(id) && available(id)).length;
		return `${parts.length ? parts.join(" · ") : "All cards"} — ${count} ${count === 1 ? "card" : "cards"}`;
	}

	function matches(id) {
		const card = CARDS[id];
		if (!card) return false;
		return fitsRow(card, row) && (!ability || hasAbility(card, ability));
	}

	return {
		// The collection changed (another faction, a card used up): new ability icons. A chosen ability the new
		// collection doesn't have is dropped, so the bar never hides every card for a reason you can't see.
		setCards(newIds) {
			ids = newIds;
			if (ability && !abilitiesIn(ids).includes(ability)) ability = null;
			render();
		},
		matches: matches,
		refresh: render, // the copies changed: the caption counts again
		clear() {
			row = "all";
			ability = null;
			render();
		},
	};
}

// Does a card belong to a row filter? Units by their row (Agile: either of its rows), special cards to "special".
function fitsRow(card, row) {
	if (row === "all") return true;
	if (row === "special") return card.type === "special";
	if (card.type !== "unit") return false;
	const rows = (ABILITIES[card.ability] && ABILITIES[card.ability].rows) || [card.row];
	return rows.includes(row);
}

function hasAbility(card, id) {
	return card.ability === id || (id === "lovers" && Boolean(card.lover));
}

// Every ability the unit cards have, sorted by name (not the special cards: "Special cards" finds them).
function abilitiesIn(ids) {
	const found = new Set();
	for (const id of ids) {
		const card = CARDS[id];
		if (!card || card.type !== "unit") continue;
		if (ABILITIES[card.ability]) found.add(card.ability);
		if (card.lover) found.add("lovers");
	}
	return [...found].sort((a, b) => ABILITIES[a].name.localeCompare(ABILITIES[b].name));
}

function filterButton(title, inside) {
	const button = element("button", "card-filter-button");
	button.type = "button";
	button.dataset.name = title; // shown in the caption line under the bar (no browser tooltip: the caption says it)
	button.setAttribute("aria-label", title);
	button.append(inside);
	return button;
}

// A small picture on a bronze disc, the same size as the round icons (the special cards' glyph).
function glyphDisc(file) {
	const disc = element("span", "card-filter-word");
	const img = iconImage(file);
	img.classList.add("glyph");
	disc.append(img);
	return disc;
}

function iconImage(file) {
	const img = element("img", "card-filter-icon");
	img.src = `assets/icons/${file}`;
	img.alt = "";
	img.draggable = false;
	return img;
}

function element(tag, className, text = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
