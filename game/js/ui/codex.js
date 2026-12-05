// THE CODEX SCREEN (index.html #codex-screen, css/codex.css): every card of every faction, with its story.
// The main menu's Codex button opens it (openCodex); "‹ Back to the menu" goes back. It's a screen of the game since
// 2026-11-27 (before, it was a page of its own, codex-demo.html), so fullscreen stays on.
// It reads the game's real data (cards.js, abilities.js, factions.js, and every card's story in lore.js) and draws
// the three panels again whenever you change the faction, the tab, the filter or the card.
// It used to add SAMPLE cards of its own; since 2026-12-03 (Hamza: "remove any placeholders, even in the codex") it
// shows only the real cards in cards.js. (Two samples even hid real cards: Gilgamesh and Si'lat had the same ids.)
// TWO-SIDED CARDS (2026-11-28): a card that becomes another card (an Avenger like the Fish, a Shapeshifter) has a ↻
// button under its big picture: it turns the card over to its other side (flipCard, below).
import { CARDS } from "../core/cards.js";
import { ABILITIES } from "../core/abilities.js";
import { FACTIONS } from "../core/factions.js";
import { LORE } from "../core/lore.js"; // every card's story: who, which mythology, the tale
import { LEADER_PERKS } from "../core/perks.js";
import { createCardElement, pickCardForm, abilityIcon } from "./card-factory.js";
import { showScreen } from "./screens.js";
import { playMusic, stopMusic, playSound, setupHoverSound } from "./audio.js";
import { isPhone } from "./touch.js";

// The codex's music (the "codex" list in audio.js) starts a little after the codex opens (the user's wish,
// 2026-11-26), so it's quiet for a moment first. TO CHANGE THE WAIT: the number is in milliseconds (1000 = 1 second).
const MUSIC_DELAY = 2000;
let musicTimer = null;

// THE CODEX'S SOUNDS (2026-11-26). Same files and same on/off button as the rest of the game (js/ui/audio.js):
//   the mouse goes onto a card in the grid  -> "card"         (like your hand in a match)
//   you click a card                        -> "explaining"   (like the card view in a match)
//   the codex opens                         -> "menu_opening" (try-out, from the reference)
//   another faction                         -> "redraw"       (try-out, from the reference)
//   another tab or filter                   -> "game_buy"     (try-out, from the reference)

// What the faction switch goes through: the game's factions, then the neutral cards.
const INFO = {
	...FACTIONS,
	neutral: { name: "Neutral", description: "Cards of no faction: every deck can use them." },
};
const IDS = Object.keys(INFO);

// Plain-English introductions for newcomers: where each faction comes from and how it fights.
const ABOUT = {
	mesopotamia: "Ancient Iraq between the Tigris and Euphrates—home to the world's first cities, writing, laws, and gods of wisdom and stone.",
	arabs: "Scholars, desert raiders, and shadow agents across Arabia and Persia—built around speed, raids, and hidden information.",
	monsters: "Demons, restless ghosts, marsh phantoms, and jinn kings drawn from Mesopotamian, Iraqi, and Arabian folklore.",
	kurds: "Mountain warriors and storytellers of the Zagros highlands—holding narrow passes and keeping ancient traditions alive.",
	neutral: "Shared soldiers, weather, magic items, and classic storytellers from the Thousand and One Nights that any deck can bring.",
};

const ALL = {}; // every card the codex shows, by id: the real cards in cards.js
for (const [id, card] of Object.entries(CARDS)) ALL[id] = { ...card, id: id, uid: id };

// TWO-SIDED CARDS (2026-11-28): a card can have another side, the card it becomes: the card an Avenger calls
// (`summons`: the Fish -> the Kulullû) or a Shapeshifter's true form (`transformsInto`). The codex shows it on the
// BACK of the first card: the ↻ button under the big card (or the F key) turns it over.
// A back side that nobody owns (count 0) isn't shown as a card of its own in the grid: you meet it by flipping.
const otherSideId = (card) => card.summons || card.transformsInto || "";
const BACK_OF = {}; // the id of a back side -> the card it's the back of
for (const card of Object.values(ALL)) {
	if (ALL[otherSideId(card)]) BACK_OF[otherSideId(card)] = card;
}
const onlyABackSide = (card) => card.count === 0 && Boolean(BACK_OF[card.id]);
let flippedId = null; // the card whose big picture is turned over right now (its back side shows), or null

const GROUPS = [
	["leader", "Leaders"],
	["unit", "Units"],
	["special", "Special cards"],
];
const FILTERS = [
	["all", "All"],
	["leader", "Leaders"],
	["close", "Close combat"],
	["ranged", "Ranged"],
	["siege", "Siege"],
	["special", "Special"],
];
const ROW_NAMES = {
	close: "Close combat (front line)",
	ranged: "Ranged (middle row)",
	siege: "Siege (back row)",
};
const GHOSTS = 12; // a faction with fewer cards than this gets empty places up to it

// What the screen is showing right now. Every click changes one of these, then draw() draws it all again.
const show = { faction: IDS[0], tab: "cards", filter: "all", query: "", card: null };

const codex = document.getElementById("codex-screen");
const menu = document.getElementById("codex-menu");

// ---------- Small helpers ----------

// make("p", "codex-label", "Perk") -> <p class="codex-label">Perk</p>
function make(tag, className = "", text = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}

function pennant() {
	return make("span", "faction-pennant");
}

// A faction's cards, as the grid shows them (not the back sides: they're on the back of their card).
function cardsOf(faction) {
	return Object.keys(ALL).filter((id) => ALL[id].faction === faction && !onlyABackSide(ALL[id]));
}

// Does this card pass the filter? "all", a type ("leader", "special") or a row ("close", ...).
function passes(card, filter) {
	return filter === "all" || card.type === filter || card.row === filter;
}

// Units by row then power, the others by name.
function inOrder(a, b) {
	const rows = ["close", "ranged", "siege"];
	if (a.row !== b.row) return rows.indexOf(a.row) - rows.indexOf(b.row);
	if (a.power !== b.power) return a.power - b.power;
	return a.name.localeCompare(b.name);
}

// ---------- Drawing ----------

function draw() {
	codex.dataset.faction = show.faction; // the whole screen takes the faction's colors
	codex.dataset.tab = show.tab;
	document.getElementById("codex-faction-name").textContent = INFO[show.faction].name;
	for (const button of document.querySelectorAll("#codex-tabs button")) {
		button.classList.toggle("active", button.dataset.tab === show.tab);
	}
	for (const item of menu.children) item.classList.toggle("current", item.dataset.faction === show.faction);
	drawAbout();
	if (show.tab === "cards") drawCards();
	if (show.tab === "abilities") drawAbilities();
	drawDetail();
}

// LEFT: the faction.
function drawAbout() {
	const cards = cardsOf(show.faction).map((id) => ALL[id]);
	const units = cards.filter((c) => c.type === "unit");
	const strongest = units.reduce((top, c) => (!top || c.power > top.power ? c : top), null);
	const facts = make("dl", "codex-facts");
	const fact = (label, value) => facts.append(make("dt", "", label), make("dd", "", value));
	fact("Cards", cards.length);
	fact("Leaders", cards.filter((c) => c.type === "leader").length);
	fact("Units", units.length);
	fact("Special cards", cards.filter((c) => c.type === "special").length);
	fact("Strongest unit", strongest ? `${strongest.name} (${strongest.power})` : "-");

	document.getElementById("codex-about").replaceChildren(
		pennant(),
		make("h2", "", INFO[show.faction].name),
		make("p", "codex-label", "Faction perk"),
		make("p", "", INFO[show.faction].description),
		make("p", "codex-label", "About"),
		make("p", "codex-sample", ABOUT[show.faction]),
		make("p", "codex-label", "In numbers"),
		facts,
	);
}

function matchesSearch(card, query) {
	if (!query) return true;
	const q = query.toLowerCase();
	const lore = LORE[card.id];
	const ability = ABILITIES[card.ability];
	const back = ALL[otherSideId(card)];
	return [
		card.name, card.quote,
		ability?.name, ability?.description,
		lore?.who, lore?.from,
		back?.name, LORE[back?.id]?.who,
	].some((part) => part && part.toLowerCase().includes(q));
}

// MIDDLE, Cards tab: the filter buttons + search box, then the faction's cards in groups.
function drawCards() {
	const cards = cardsOf(show.faction).map((id) => ALL[id]);
	const filters = make("div");
	filters.id = "codex-filters";
	for (const [id, label] of FILTERS) {
		const count = cards.filter((c) => passes(c, id)).length;
		const chip = make("button", "codex-chip", `${label} · ${count}`);
		chip.classList.toggle("active", id === show.filter);
		chip.addEventListener("click", () => {
			if (id !== show.filter) playSound("game_buy");
			show.filter = id;
			show.card = null;
			draw();
		});
		filters.append(chip);
	}
	const search = document.createElement("input");
	search.id = "codex-search";
	search.type = "search";
	search.placeholder = "Search name, myth, or ability...";
	search.value = show.query;
	search.addEventListener("input", () => {
		show.query = search.value.trim();
		renderCardsGrid(cards, grid);
		drawDetail();
	});
	filters.append(search);

	const grid = make("div");
	grid.id = "codex-grid";
	renderCardsGrid(cards, grid);
	document.getElementById("codex-main").replaceChildren(filters, grid);
}

function renderCardsGrid(cards, grid) {
	grid.replaceChildren();
	const shown = cards.filter((c) => passes(c, show.filter) && matchesSearch(c, show.query));
	for (const [type, title] of GROUPS) {
		const group = shown.filter((c) => c.type === type).sort(inOrder);
		if (group.length === 0) continue;
		grid.append(make("h3", "", title));
		for (const card of group) grid.append(gridCard(card));
	}
	// Empty places, so a faction that's still small shows how the grid fills up.
	if (!show.query && show.filter === "all" && cards.length < GHOSTS) {
		grid.append(make("h3", "", "Cards to come"));
		for (let i = cards.length; i < GHOSTS; i++) grid.append(make("div", "codex-ghost", "?"));
	}
	if (shown.length === 0) {
		grid.append(make("p", "codex-sample", show.query ? `No cards match "${show.query}".` : "No cards of this kind yet."));
	}

	// The card on the right: the one you clicked, or the first one shown.
	if (!shown.some((c) => c.id === show.card)) show.card = shown.length > 0 ? shown.sort(byGroup)[0].id : null;
	for (const el of grid.querySelectorAll(".card")) el.classList.toggle("selected", el.dataset.uid === show.card);
}

// Leaders first, then units, then specials: the order the grid shows them in.
function byGroup(a, b) {
	const types = GROUPS.map((g) => g[0]);
	return types.indexOf(a.type) - types.indexOf(b.type) || inOrder(a, b);
}

const formCache = new Map();

function gridCard(card) {
	const el = createCardElement(pickCardForm(card, formCache));
	if (card.sample) el.append(make("span", "codex-sample-tag", "sample"));
	el.addEventListener("click", () => {
		playSound("explaining");
		show.card = card.id;
		draw();
		openSheet(); // phones: the card's panel slides up from the bottom
	});
	return el;
}

// MIDDLE, Abilities tab: this faction's abilities first, then all remaining abilities in the game.
function drawAbilities() {
	const list = make("div");
	list.id = "codex-abilities";
	const entries = Object.entries(ABILITIES).map(([id, ability]) => {
		const users = Object.values(ALL).filter((c) => c.ability === id);
		const leaderOnly = Boolean(ability.leaderOnly) || (users.length > 0 && users.every((c) => c.type === "leader"));
		const who = cardsOf(show.faction).map((c) => ALL[c]).filter((c) => c.ability === id).map((c) => c.name);
		return { id, ability, leaderOnly, who: [...new Set(who)] };
	});
	const mine = entries.filter((e) => e.who.length > 0);
	const others = entries.filter((e) => e.who.length === 0);

	const appendGroup = (heading, items) => {
		if (items.length === 0) return;
		list.append(make("h3", "codex-ability-section", heading));
		for (const { id, ability, leaderOnly, who } of items) {
			const box = make("div", "codex-ability");
			const words = make("div", "codex-ability-words");
			const title = leaderOnly ? `${ability.name} (Leader ability)` : ability.name;
			words.append(make("h3", "", title), make("p", "", ability.description));
			words.append(make("p", "codex-who", who.length > 0 ? `Used by: ${who.join(", ")}` : "Not on any card of this faction yet."));
			const icon = leaderOnly ? null : abilityIcon(id, "codex-ability-icon");
			box.append(icon || make("span", "codex-ability-icon"), words);
			list.append(box);
		}
	};

	// NEUTRAL (Hamza, 2026-12-01): the Neutral page lists EVERY ability in the game, with a header per faction,
	// Neutral first (drawAllAbilities, below).
	if (show.faction === "neutral") {
		drawAllAbilities(list);
		return;
	}
	appendGroup(`Used in ${INFO[show.faction].name}`, mine);
	appendGroup(mine.length > 0 ? "Other abilities in the game" : "All abilities in the game", others);
	document.getElementById("codex-main").replaceChildren(list);
}

// Abilities only one faction may have: the card check (js/core/create-card.js) refuses them on any other faction's
// card. Keep this list the same as the checks there when you add a faction-only ability.
const ONLY_FOR = { possess: "monsters", eye: "mesopotamia", gardens: "mesopotamia" };

// WHERE AN ABILITY IS LISTED on the Neutral page (its "home"):
//   1. an ability only one faction may have (ONLY_FOR)            -> that faction
//   2. on the cards of exactly one faction, and no neutral card     -> that faction (for now: another faction
//      may get it later)
//   3. on neutral cards, or on the cards of several factions        -> Neutral (shared)
//   4. on no card at all yet                                        -> "Ready, but not on a card yet"
// Sample cards don't count: they aren't in the game.
function abilityHomes() {
	const homes = {};
	for (const id of Object.keys(ABILITIES)) {
		const users = Object.values(ALL).filter((c) => c.ability === id && !c.sample);
		const factions = [...new Set(users.map((c) => c.faction))];
		let home = "neutral";
		if (ONLY_FOR[id]) home = ONLY_FOR[id];
		else if (users.length === 0) home = "unused";
		else if (factions.length === 1) home = factions[0];
		const leaderOnly = Boolean(ABILITIES[id].leaderOnly) || (users.length > 0 && users.every((c) => c.type === "leader"));
		homes[id] = { home, leaderOnly, users: [...new Set(users.map((c) => c.name))] };
	}
	return homes;
}

function drawAllAbilities(list) {
	const homes = abilityHomes();
	// Neutral first, then the factions in the order of factions.js, then the abilities no card has yet.
	const order = ["neutral", ...Object.keys(FACTIONS), "unused"];
	for (const home of order) {
		const ids = Object.keys(homes).filter((id) => homes[id].home === home);
		if (ids.length === 0) continue;
		// The header: the faction's emblem (assets/factions/) and its name.
		const heading = make("h3", "codex-ability-section codex-ability-faction");
		if (home !== "unused") {
			const emblem = document.createElement("img");
			emblem.src = `assets/factions/${home}.svg`;
			emblem.alt = "";
			heading.append(emblem);
		}
		const title = home === "neutral" ? "Neutral · any deck can use these"
			: home === "unused" ? "Ready, but not on a card yet"
			: `${INFO[home].name} · on this faction's cards`;
		heading.append(make("span", "", title));
		list.append(heading);
		for (const id of ids) {
			const ability = ABILITIES[id];
			const { users, leaderOnly } = homes[id];
			const box = make("div", "codex-ability");
			const words = make("div", "codex-ability-words");
			words.append(
				make("h3", "", leaderOnly ? `${ability.name} (Leader ability)` : ability.name),
				make("p", "", ability.description),
				make("p", "codex-who", users.length > 0 ? `Used by: ${users.join(", ")}` : "No card has it yet."),
			);
			const icon = leaderOnly ? null : abilityIcon(id, "codex-ability-icon");
			box.append(icon || make("span", "codex-ability-icon"), words);
			list.append(box);
		}
	}
	document.getElementById("codex-main").replaceChildren(list);
}

// (The Story tab, a faction overview, was removed on 2026-12-01 at Hamza's choice.)

// RIGHT: the chosen card, big, and everything about it. A two-sided card is drawn with its back side behind it, and
// the ↻ button under it (flipCard). It shows the side it was left on, as long as the same card stays chosen.
function drawDetail() {
	const detail = document.getElementById("codex-detail");
	const card = ALL[show.card];
	if (!card) {
		detail.replaceChildren(make("p", "codex-sample", "This faction has no cards yet. Click a card to read about it here."));
		return;
	}
	if (flippedId !== card.id) flippedId = null; // another card was chosen: it starts on its front
	const back = ALL[otherSideId(card)];
	const flipped = Boolean(back) && flippedId === card.id;
	const text = make("div", "codex-detail-text");
	text.append(...aboutCard(flipped ? back : card, card));
	detail.replaceChildren(back ? flipCard(card, back, flipped) : bigCard(card), text);
	detail.scrollTop = 0;
}

function bigCard(card) {
	const el = createCardElement(pickCardForm(card, formCache));
	el.classList.add("big");
	return el;
}

// THE FLIP: both sides are real cards, back to back in one box; the box turns half a circle in 3D (css/codex.css,
// .codex-flip). The button sits on the card's bottom edge.
function flipCard(front, back, flipped) {
	const box = make("div", "codex-flip");
	box.classList.toggle("flipped", flipped); // a box drawn already turned doesn't animate: it starts that way
	const inner = make("div", "codex-flip-inner");
	const backSide = bigCard(back);
	backSide.classList.add("codex-back-side");
	inner.append(bigCard(front), backSide);
	const button = make("button", "codex-flip-button", flipLabel(front, flipped));
	button.title = "Turn the card over (F)";
	button.addEventListener("click", flip);
	box.append(inner, button);
	return box;
}

function flipLabel(front, flipped) {
	if (flipped) return `↺ Back to ${front.name}`;
	return front.summons ? "↻ What takes its place" : "↻ Its true form";
}

// The ↻ button or the F key: the chosen card turns over, and the text under it changes to the side now showing.
function flip() {
	const card = ALL[show.card];
	const back = card && ALL[otherSideId(card)];
	const detail = document.getElementById("codex-detail");
	const box = detail.querySelector(".codex-flip");
	if (!back || !box || codex.dataset.tab !== "cards") return;
	flippedId = flippedId === card.id ? null : card.id;
	const flipped = flippedId === card.id;
	box.classList.toggle("flipped", flipped);
	box.querySelector(".codex-flip-button").textContent = flipLabel(card, flipped);
	const text = detail.querySelector(".codex-detail-text");
	text.replaceChildren(...aboutCard(flipped ? back : card, card));
	text.classList.remove("changed");
	void text.offsetWidth; // starts the fade-in again (the browser has to notice the class was gone)
	text.classList.add("changed");
	detail.scrollTo({ top: 0, behavior: "smooth" }); // so you see the card turn, even after reading further down
	playSound("card");
}

// Everything under the big card, about `card`: the side showing. front: the card chosen in the grid (the same card,
// unless its back side is showing).
function aboutCard(card, front) {
	let meta = `${card.legendary ? "Legendary · " : ""}Unit · ${ROW_NAMES[card.row]} · Power ${card.power}`;
	if (card.type === "leader") meta = "Leader · one per deck";
	if (card.type === "special") meta = "Special card";
	const ability = ABILITIES[card.ability];
	const lore = LORE[card.id]; // its story, from js/core/lore.js (or nothing yet)
	const isBack = card !== front;

	// First its name and its quote.
	const parts = [make("p", "codex-meta", meta), make("h2", "", card.name)];
	if (card.quote) parts.push(make("blockquote", "", `"${card.quote}"`));

	// THE STORY: the main part of the codex.
	if (lore) {
		const fact = make("div", "codex-fact");
		fact.append(make("p", "codex-label", "Did you know?"), make("p", "", lore.fact));
		parts.push(
			make("span", "codex-from", lore.from),
			make("p", "codex-label", "Who is this?"),
			make("p", "codex-who-is", lore.who),
		);
		// EXPLAINING THE UNKNOWN (Hamza, 2026-12-01): weather and other natural events have an extra box: what
		// people long ago believed was behind them (gods, demons, omens), because they had no other way to explain
		// them. Optional field `unknown` in lore.js; paragraphs with \n\n like the story.
		if (lore.unknown) {
			const box = make("div", "codex-unknown");
			box.append(
				make("p", "codex-label", "Explaining the unknown"),
				...lore.unknown.split("\n\n").map((text) => make("p", "", text)),
			);
			parts.push(box);
		}
		parts.push(
			make("p", "codex-label", "The story"),
			// A long story can have paragraphs: write \n\n in lore.js between them (2026-11-29, Ninkasi's Beer).
			...lore.story.split("\n\n").map((text) => make("p", "codex-story-text", text)),
		);
		// Fact and source are left out when a story has none (2026-12-05: Hamza's "arab short" cards).
		if (lore.fact) parts.push(fact);
		if (lore.source) parts.push(make("p", "codex-label", "Read more"), make("p", "codex-source", lore.source));
	} else {
		parts.push(
			make("p", "codex-label", "The story"),
			make("p", "codex-sample", "No story written yet. Add one in js/core/lore.js, under this card's id."),
		);
	}

	// THE GAME PART: what the card does in a match.
	const gameTitle = card.legendary
		? (ability ? `In the game · Legendary · ${ability.name}` : "In the game · Legendary")
		: (ability ? `In the game · ${ability.name}` : "In the game");
	const gameText = ability
		? (card.legendary ? `Immune to weather, Scorch, buffs, horns, and card abilities. ${ability.description}` : ability.description)
		: (card.legendary
			? "Legendary card: immune to weather, Scorch, buffs, horns, and card abilities."
			: "No ability: this card simply adds its power to its row.");
	// The title has the ability's icon in front of it (2026-11-29). Not for a leader: leaders have no ability icon.
	const gameLabel = make("p", "codex-label codex-game-label", gameTitle);
	const icon = ability && card.type !== "leader" ? abilityIcon(card.ability, "codex-game-icon") : null;
	if (icon) gameLabel.prepend(icon);
	parts.push(
		make("div", "codex-divider"),
		gameLabel,
		make("p", "", gameText),
	);
	const sidePerk = card.type === "leader" ? LEADER_PERKS[card.id] : null;
	if (sidePerk) {
		parts.push(make("p", "codex-label", `Leader perk · ${sidePerk.name}`), make("p", "", sidePerk.description));
	}
	// Lovers (v1.1): who the partner is (and the Lovers words, when Lovers isn't the card's main ability).
	if (card.lover && ALL[card.lover]) {
		const words = card.ability === "lovers" ? "" : `${ABILITIES.lovers.description} `;
		parts.push(make("p", "codex-label", "Lovers"), make("p", "", `${words}Partner: ${ALL[card.lover].name}.`));
	}
	if (Array.isArray(card.images) && card.images.length > 1) {
		parts.push(make("p", "codex-label", "Shapeshifter"), make("p", "", `Randomly takes one of ${card.images.length} forms each time it enters a match.`));
	}
	// A two-sided card: how one side leads to the other.
	if (isBack) {
		parts.push(
			make("p", "codex-label", "How it comes"),
			make("p", "", front.summons
				? `When ${front.name} leaves the board (the end of a round, burned by Scorch, sacrificed for a wish), ${card.name} takes its place, and stays for the next round.`
				: `When ${front.name} is activated with Ninkasi's Beer on its row, it turns into ${card.name}.`),
		);
	} else if (ALL[otherSideId(card)]) {
		parts.push(make("p", "codex-flip-hint", "This card has another side: turn it over with ↻ under the picture."));
	}
	let copies = card.type === "leader" ? "Leader: always yours to choose." : `${card.count} ${card.count === 1 ? "copy" : "copies"}`;
	if (isBack && card.count === 0) copies = `None: only ${front.name} brings it into a match.`;
	parts.push(make("p", "codex-label", "In your collection"), make("p", "", copies));
	if (card.sample) parts.push(make("p", "codex-sample", "A sample card: it isn't in the game yet."));
	return parts;
}

// ---------- Clicks and keys ----------

// The faction before (-1) or after (+1), going around at the ends.
function step(direction) {
	const at = IDS.indexOf(show.faction);
	changeFaction(IDS[(at + direction + IDS.length) % IDS.length]);
}

function changeFaction(id) {
	closeSheet();
	if (id !== show.faction) playSound("redraw"); // the menu's current faction: nothing changes, no sound
	show.faction = id;
	show.filter = "all";
	show.query = "";
	show.card = null;
	menu.hidden = true;
	draw();
}

// ---------- Opening and leaving ----------

// main.js calls this once. back: what "‹ Back to the menu" does (main.js passes the menu's showMenu).
// PHONES (Hamza 2026-12-04): the codex is one column, the card grid. Tapping a card slides its panel (#codex-detail) up
// from the bottom like a sheet; the ✕, a tap outside it, a new faction or leaving the codex slides it down again.
// On a PC the panel is the right column, as always: these do nothing there (css/mobile.css only matches phones).
function openSheet() {
	if (isPhone()) document.getElementById("codex-detail").classList.add("sheet-open");
}

function closeSheet() {
	document.getElementById("codex-detail").classList.remove("sheet-open");
}

export function setupCodex(back) {
	document.getElementById("codex-sheet-close").addEventListener("click", closeSheet);
	document.addEventListener("click", (event) => {
		const sheet = document.getElementById("codex-detail");
		if (!sheet.classList.contains("sheet-open")) return;
		if (event.target.closest("#codex-detail, #codex-grid .card")) return;
		closeSheet();
	});
	// The faction menu: built once, a button for each faction.
	for (const id of IDS) {
		const item = make("button", "codex-menu-item");
		item.dataset.faction = id; // its pennant takes this faction's colors
		item.append(pennant(), make("span", "", INFO[id].name));
		item.addEventListener("click", () => changeFaction(id));
		menu.append(item);
	}

	document.getElementById("codex-back").addEventListener("click", () => {
		closeSheet();
		clearTimeout(musicTimer); // the codex's music doesn't start on the menu
		menu.hidden = true;
		back(); // the menu shows again, and its music comes back
	});
	document.getElementById("codex-prev").addEventListener("click", () => step(-1));
	document.getElementById("codex-next").addEventListener("click", () => step(1));
	document.getElementById("codex-faction").addEventListener("click", (event) => {
		event.stopPropagation(); // or the click below would close the menu again right away
		menu.hidden = !menu.hidden;
	});
	// A click anywhere else closes the menu.
	document.addEventListener("click", (event) => {
		if (!event.target.closest("#codex-menu")) menu.hidden = true;
	});
	for (const button of document.querySelectorAll("#codex-tabs button")) {
		button.addEventListener("click", () => {
			if (button.dataset.tab !== show.tab) playSound("game_buy");
			show.tab = button.dataset.tab;
			draw();
		});
	}
	// The "card" sound when the mouse goes onto a card in the grid. #codex-main stays, only what's inside it is
	// drawn again, so one listener on it is enough for every tab and faction.
	setupHoverSound(document.getElementById("codex-main"));
	// The keys, only while the codex is on the screen. A key the card view already used (right-click a card: ← → go
	// through the cards, Esc closes it) is left alone: event.defaultPrevented says so (js/ui/picker.js).
	document.addEventListener("keydown", (event) => {
		if (codex.hidden || event.defaultPrevented) return;
		if (event.target && event.target.id === "codex-search") {
			if (event.key === "Escape") event.target.blur();
			return;
		}
		if (event.key === "ArrowLeft") step(-1);
		if (event.key === "ArrowRight") step(1);
		if (event.key === "Escape") menu.hidden = true;
		// F: a two-sided card turns over (nothing happens on others, or while the card view is open over the codex).
		if ((event.key === "f" || event.key === "F") && document.getElementById("picker").hidden) flip();
	});
}

// The main menu's Codex button calls this. The codex opens on the faction and tab it was left on.
export function openCodex() {
	formCache.clear();
	showScreen("codex-screen");
	draw();
	playSound("menu_opening");
	// The menu's music fades out at once; after MUSIC_DELAY, the codex's starts.
	stopMusic();
	clearTimeout(musicTimer);
	musicTimer = setTimeout(() => {
		if (!codex.hidden) playMusic("codex");
	}, MUSIC_DELAY);
}
