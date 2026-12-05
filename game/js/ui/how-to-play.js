// THE HOW TO PLAY SCREEN (index.html #how-to-play-screen, css/how-to-play.css).
// Rewritten 2026-12-05 (Hamza: "make it more understandable for new players, because not a lot of players play
// Gwent"): a short illustrated book. One idea per page, a picture on the left (real cards from cards.js, drawn by the
// card factory, so they always look like the game's), a few short lines on the right. Next / Back buttons, the
// list of pages on the left, the ← → keys. Esc goes back to the menu.
// The cards on these pages are real cards: a right-click (a long press on a phone) opens the card view on them.
// The board picture (assets/how-to-play/board.jpg) is a screenshot of a staged match, 1920 x 1080; the numbered
// boxes on it (BOARD_SPOTS) are measured in that picture's pixels. A new board layout needs a new screenshot.
import { playSound } from "./audio.js";
import { createCardElement, createCardBack } from "./card-factory.js";
import { CARDS } from "../core/cards.js";
import { FACTIONS } from "../core/factions.js";
import { isPhone } from "./touch.js";

const screen = document.getElementById("how-to-play-screen");
const list = document.getElementById("htp-pages");
const visual = document.getElementById("htp-visual");
const stepLabel = document.getElementById("htp-step");
const heading = document.getElementById("htp-heading");
const lines = document.getElementById("htp-lines");
const tip = document.getElementById("htp-tip");
const page = document.getElementById("htp-page");
const prev = document.getElementById("htp-prev");
const next = document.getElementById("htp-next");
const counter = document.getElementById("htp-counter");

let current = 0;
let fakeUid = -1; // the example cards get their own (negative) uids, so they never look like a match's cards

// "right-click" on a PC, "press and hold" on a phone (js/ui/touch.js turns a long press into a right-click).
const inspect = () => (isPhone() ? "press and hold" : "right-click");

// ---------- small helpers that build the pictures ----------

function make(tag, className = "", html = "") {
	const el = document.createElement(tag);
	if (className) el.className = className;
	if (html) el.innerHTML = html;
	return el;
}

// A real card from cards.js, drawn like in the game. power: the number it shows (weather makes it 1).
function card(id, power) {
	const data = { ...CARDS[id], id: id, uid: fakeUid-- };
	if (Array.isArray(data.images) && data.images.length) data.image = data.images[0];
	return createCardElement(data, power ?? data.power);
}

function icon(file, className = "htp-ico") {
	const img = make("img", className);
	img.src = `assets/icons/${file}`;
	img.alt = "";
	return img;
}

const gem = (on) => `<img class="htp-gem" src="assets/icons/${on ? "icon_gem_on" : "icon_gem_broken"}.png" alt="">`;

// ---------- the pages ----------
// nav: the name in the list. lines: short sentences (HTML). wide: the picture gets more room (the board).

const PAGES = [
	{
		nav: "The goal",
		step: "Step 1",
		title: "Win 2 rounds out of 3",
		lines: [
			"A match has up to <b>3 rounds</b>. Win <b>2 rounds</b> and you win the match.",
			"In each round, both players put cards on the board. The player with the <b>higher total power</b> wins the round.",
			`You have <b>2 gems</b> ${gem(true)}${gem(true)}. Lose a round and one of them breaks ${gem(false)}. Lose both and the match is over.`,
		],
		tip: "A tie breaks a gem on both sides.",
		visual: goalPicture,
	},
	{
		nav: "The board",
		step: "Step 2",
		title: "The board at a glance",
		wide: true,
		lines: [], // the numbered legend is made by boardPicture
		tip: "Point at a number on the right to light up its place on the board.",
		visual: boardPicture,
	},
	{
		nav: "The three rows",
		step: "Step 3",
		title: "Every unit has its row",
		lines: [
			`${ico("card_row_close.png")} <b>Close combat</b>: the front row, nearest the middle.`,
			`${ico("card_row_ranged.png")} <b>Ranged</b>: the middle row (archers, slingers).`,
			`${ico("card_row_siege.png")} <b>Siege</b>: the back row (catapults, towers, beasts).`,
			"The icon on a unit card shows its row, and it can only go there. <b>Your score is all three rows added up.</b>",
		],
		tip: "Rows matter: weather and some abilities hit one row only.",
		visual: rowsPicture,
	},
	{
		nav: "Reading a card",
		step: "Step 4",
		title: "What a card tells you",
		lines: [
			"<b>The number</b> at the top is the card's power: what it adds to your score.",
			"<b>The icons</b> under it: its row, then its ability (what it does when you play it).",
			"<b>Gold sun</b> = legendary: weather, boosts and attacks can't touch it.",
			"<b>Special cards</b> have no power: they do something instead (weather, double a row, destroy...).",
		],
		tip: "", // set when the page opens: right-click or press and hold
		visual: anatomyPicture,
	},
	{
		nav: "Your turn",
		step: "Step 5",
		title: "One move per turn",
		lines: [
			"A coin toss decides who goes first. You get <b>10 cards</b>, and you may swap up to <b>2</b> of them for new ones.",
			"Then you take turns. On your turn you do <b>one</b> of three things (see the picture).",
			"Once you pass, you're done for this round. The other player can keep playing until they pass too.",
			"When both players have passed, the round ends and the higher total wins it.",
		],
		tip: "Hold <b>Give up</b> for 3 seconds to leave a match (you lose it).",
		visual: turnPicture,
	},
	{
		nav: "The secret: passing",
		step: "Step 6",
		title: "Cards are your real treasure",
		lines: [
			"<b>Your hand doesn't refill between rounds.</b> A card you play now is gone for the next rounds.",
			"So don't win a round by a lot. Win it by a little, then <b>pass</b>.",
			"Ahead? Pass. The other player must spend cards to catch up.",
			"Far behind? Pass too. Losing one round is fine if you keep more cards for the next two.",
		],
		tip: "The cards left in each hand are shown next to each name (Hand: 7). Watch it.",
		visual: passPicture,
	},
	{
		nav: "Special cards",
		step: "Step 7",
		title: "Special cards change the battle",
		lines: [
			"<b>Weather</b> hits one row on <b>both sides</b>: every unit there counts as 1. Legendary units are safe.",
			"Sunstroke hits close combat, Sandstorm ranged, Rain siege. <b>Clear Weather</b> removes them all.",
			"Some specials go next to a row (Blessing of Battle doubles it), some take a unit back (Decoy), some destroy (The Three Apples).",
		],
		tip: "Every card is explained in the Codex: its ability, and its story.",
		visual: specialsPicture,
	},
	{
		nav: "Factions & leaders",
		step: "Step 8",
		title: "Pick your side",
		lines: [
			"Each <b>faction</b> has its own cards and a <b>perk</b>: a bonus that works by itself.",
			"Your <b>leader</b> card has a power you can use <b>once per match</b>: click it on the board.",
			"Build your deck in the <b>Deck builder</b>: at least <b>22 unit cards</b>, at most <b>10 special cards</b>. Neutral cards fit any deck.",
		],
		tip: "Not sure what to pick? Every faction's starter deck is ready to play.",
		visual: factionsPicture,
	},
	{
		nav: "Ready!",
		step: "Step 9",
		title: "Quick tips for your first match",
		lines: [
			"You know enough to play. The best teacher is a match against the computer: <b>Single player</b> on the main menu.",
			"Come back to these pages any time: <b>How to play</b> on the main menu.",
		],
		tip: "",
		visual: tipsPicture,
	},
];

function ico(file) {
	return `<img class="htp-ico" src="assets/icons/${file}" alt="">`;
}

// 1. THE GOAL: three rounds of an example match, with the gems after each one.
function goalPicture() {
	const box = make("div", "htp-goal");
	const rounds = [
		{ n: "Round 1", me: 34, op: 28, myGems: 2, opGems: 1, text: "You win the round", win: true },
		{ n: "Round 2", me: 21, op: 30, myGems: 1, opGems: 1, text: "They win: one of your gems breaks", win: false },
		{ n: "Round 3", me: 40, op: 37, myGems: 1, opGems: 0, text: "You win the round", win: true },
	];
	for (const r of rounds) {
		const row = make("div", `htp-round ${r.win ? "win" : "lose"}`);
		row.append(
			make("span", "htp-round-name", r.n),
			make("span", "htp-round-side", `You <span class="htp-gems">${gem(r.myGems > 0)}${gem(r.myGems > 1)}</span>`),
			make("span", "htp-round-score", `<b class="${r.win ? "best" : ""}">${r.me}</b> : <b class="${r.win ? "" : "best"}">${r.op}</b>`),
			make("span", "htp-round-side", `<span class="htp-gems">${gem(r.opGems > 0)}${gem(r.opGems > 1)}</span> Opponent`),
			make("span", "htp-round-result", r.text),
		);
		box.append(row);
	}
	box.append(make("div", "htp-victory", "2 rounds won: <b>Victory!</b>"));
	return box;
}

// 2. THE BOARD: the screenshot, with numbered boxes. [left, top, width, height] in the picture's 1920 x 1080 pixels.
const BOARD_SPOTS = [
	{ box: [700, 8, 824, 402], name: "Opponent's rows", text: "Their cards. They face yours across the middle line." },
	{ box: [700, 426, 824, 403], name: "Your rows", text: "Close combat (front), ranged, siege (back)." },
	{ box: [506, 460, 58, 64], name: "Row total", text: "The power of that one row." },
	{ box: [418, 700, 76, 80], corner: "bottom", name: "Your score", text: "All your rows added up. Higher than theirs wins the round." },
	{ box: [330, 694, 76, 42], name: "Your gems", text: "Your 2 lives. A lost round breaks one." },
	{ box: [130, 824, 120, 154], name: "Your leader", text: "Click it to use its power, once per match." },
	{ box: [126, 432, 310, 174], name: "Weather", text: "Weather cards land here. They hit both sides." },
	{ box: [572, 838, 948, 134], name: "Your hand", text: "Click a card, then click a glowing place to play it." },
	{ box: [1540, 824, 302, 154], name: "Discard pile & deck", text: "Used cards go to the discard pile. The number is the cards left in your deck." },
	{ box: [306, 846, 136, 112], name: "Pass & Give up", text: "Hold for 3 seconds." },
];

function boardPicture() {
	const box = make("div", "htp-board");
	const img = make("img", "htp-board-img");
	img.src = "assets/how-to-play/board.jpg";
	img.alt = "The game board";
	box.append(img);
	lines.replaceChildren();
	BOARD_SPOTS.forEach((spot, i) => {
		const [x, y, w, h] = spot.box;
		const mark = make("div", "htp-spot");
		mark.style.left = `${(x / 1920) * 100}%`;
		mark.style.top = `${(y / 1080) * 100}%`;
		mark.style.width = `${(w / 1920) * 100}%`;
		mark.style.height = `${(h / 1080) * 100}%`;
		mark.append(make("span", "htp-num", String(i + 1)));
		if (spot.corner) mark.classList.add(spot.corner); // its number at the bottom, clear of a neighbour's
		box.append(mark);
		const item = make("li", "htp-legend", `<span class="htp-num">${i + 1}</span><span><b>${spot.name}</b> ${spot.text}</span>`);
		const light = (on) => () => mark.classList.toggle("lit", on);
		item.addEventListener("pointerenter", light(true));
		item.addEventListener("pointerleave", light(false));
		mark.addEventListener("pointerenter", () => item.classList.add("lit"));
		mark.addEventListener("pointerleave", () => item.classList.remove("lit"));
		lines.append(item);
	});
	return box;
}

// 3. THE THREE ROWS: an example side of the board (Old Mesopotamia), with each row's total and the score.
function rowsPicture() {
	const box = make("div", "htp-rows");
	const rows = [
		{ row: "close", label: "Close combat", cards: ["sumerian_war_chariots", "kulullu"] },
		{ row: "ranged", label: "Ranged", cards: ["assyrian_slinger", "assyrian_royal_archers"] },
		{ row: "siege", label: "Siege", cards: ["assyrian_siege_tower"] },
	];
	let total = 0;
	for (const r of rows) {
		const sum = r.cards.reduce((s, id) => s + CARDS[id].power, 0);
		total += sum;
		const strip = make("div", "htp-row");
		const name = make("div", "htp-row-name");
		name.append(icon(`card_row_${r.row}.png`, "htp-row-icon"), make("span", "", r.label));
		const cards = make("div", "htp-row-cards");
		for (const id of r.cards) cards.append(card(id));
		strip.append(make("span", "htp-row-total", String(sum)), name, cards);
		box.append(strip);
	}
	box.append(make("div", "htp-row-sum", `Score: ${rows.map((r) => r.cards.reduce((s, id) => s + CARDS[id].power, 0)).join(" + ")} = <b>${total}</b>`));
	return box;
}

// 4. READING A CARD: a big unit card with labels pointing at its parts, a legendary one and a special one.
function anatomyPicture() {
	const box = make("div", "htp-anatomy");
	const main = make("div", "htp-anatomy-main");
	const big = card("hira_lancers");
	big.classList.add("htp-big");
	main.append(big);
	// The badges sit 12.5% from the card's left edge, at 12.5%, 42.5% and 72.5% of its width from the top (css/card.css).
	const labels = [
		{ text: "Power", top: 12.5 },
		{ text: "Row (close combat)", top: 42.5 },
		{ text: "Ability (Bond)", top: 72.5 },
	];
	for (const l of labels) {
		const tag = make("div", "htp-callout", `<span>${l.text}</span>`);
		tag.style.setProperty("--y", l.top);
		main.append(tag);
	}
	const nameTag = make("div", "htp-callout htp-callout-name", "<span>Name</span>");
	main.append(nameTag);
	const side = make("div", "htp-anatomy-side");
	const legend = make("figure", "htp-figure");
	legend.append(card("kawa"), make("figcaption", "", "<b>Legendary</b><br>gold sun, can't be changed"));
	const special = make("figure", "htp-figure");
	special.append(card("sandstorm"), make("figcaption", "", "<b>Special card</b><br>no power, it does something"));
	side.append(legend, special);
	box.append(main, side);
	return box;
}

// 5. YOUR TURN: the three things you can do.
function turnPicture() {
	const box = make("div", "htp-choices");
	const play = make("div", "htp-choice");
	const playArt = make("div", "htp-choice-art");
	playArt.append(card("camel_archer"), make("span", "htp-arrow", "➜"), make("span", "htp-glow-row", "row"));
	play.append(make("span", "htp-num", "1"), playArt, make("h3", "", "Play a card"), make("p", "", "Click a card in your hand. The places it can go glow: click one."));
	const leader = make("div", "htp-choice");
	const leaderArt = make("div", "htp-choice-art");
	leaderArt.append(card("gilgamesh"), icon("icon_leader_active.png", "htp-crown"));
	leader.append(make("span", "htp-num", "2"), leaderArt, make("h3", "", "Use your leader"), make("p", "", "Click your leader card. Its power works once per match."));
	const pass = make("div", "htp-choice");
	const passArt = make("div", "htp-choice-art");
	passArt.append(make("span", "htp-pass", "Pass"), make("span", "htp-hold", "hold 3 s"));
	pass.append(make("span", "htp-num", "3"), passArt, make("h3", "", "Pass"), make("p", "", "Hold the Pass button for 3 seconds. You play no more cards this round."));
	box.append(play, leader, pass);
	return box;
}

// 6. PASSING: you're ahead and pass; the opponent has to spend cards.
function passPicture() {
	const box = make("div", "htp-pass-story");
	const side = (who, score, hand, faction, note, passed) => {
		const el = make("div", `htp-player${passed ? " passed" : ""}`);
		const fan = make("div", "htp-fan");
		for (let i = 0; i < hand; i++) fan.append(createCardBack(null, faction));
		el.append(
			make("div", "htp-player-top", `<b>${who}</b><span class="htp-big-score">${score}</span>`),
			fan,
			make("div", "htp-player-hand", `Hand: <b>${hand}</b>`),
			make("p", "htp-player-note", note),
		);
		return el;
	};
	const before = make("div", "htp-story-step");
	before.append(make("p", "htp-story-title", "Round 1: you're ahead"));
	const duel = make("div", "htp-duel");
	duel.append(side("You", 31, 6, "arabs", "<b>You pass now.</b>", true), make("span", "htp-vs", "vs"), side("Opponent", 24, 7, "monsters", "To beat 31, they must play more cards.", false));
	before.append(duel);
	const after = make("div", "htp-story-step");
	after.append(make("p", "htp-story-title", "Round 2 starts"), make("div", "htp-story-end", "You still have <b>6</b> cards. They spent 3 to win round 1, so they have only <b>4</b>. Now you're the stronger one."));
	box.append(before, make("div", "htp-down", "▼"), after);
	return box;
}

// 7. SPECIAL CARDS: five real ones, each with one line.
function specialsPicture() {
	const box = make("div", "htp-specials");
	const cards = [
		["sandstorm", "Weather: one row counts 1, both sides"],
		["clear_weather", "Removes all the weather"],
		["inanna_blessing", "Doubles one of your rows"],
		["decoy", "Takes one of your units back to your hand"],
		["three_apples", "Destroys the strongest unit"],
	];
	for (const [id, text] of cards) {
		const fig = make("figure", "htp-figure");
		fig.append(card(id), make("figcaption", "", `<b>${CARDS[id].name}</b><br>${text}`));
		box.append(fig);
	}
	return box;
}

// 8. FACTIONS & LEADERS: each faction's emblem, perk and leaders (from factions.js and cards.js).
function factionsPicture() {
	const box = make("div", "htp-factions");
	for (const [id, faction] of Object.entries(FACTIONS)) {
		const col = make("div", "htp-faction");
		const emblem = make("img", "htp-emblem");
		emblem.src = `assets/factions/${id}.svg`;
		emblem.alt = "";
		const leaders = make("div", "htp-leaders");
		for (const [cid, c] of Object.entries(CARDS)) if (c.type === "leader" && c.faction === id) leaders.append(card(cid));
		col.append(emblem, make("h3", "", faction.name), make("p", "htp-perk", faction.perkName ? `Perk: <b>${faction.perkName}</b>` : "Perk: coming soon"), leaders);
		box.append(col);
	}
	return box;
}

// 9. READY: the tips, and the way out.
function tipsPicture() {
	const box = make("div", "htp-tips");
	const tips = [
		["🎯", "Look at both scores before every card. Do you really need to play one more?"],
		["🃏", "Keep your strongest cards for the last round."],
		["✋", "Watch the other player's hand count. Fewer cards means less danger."],
		["🌪️", "Weather punishes a row full of strong units. Spread them out, or keep a Clear Weather."],
		["🔎", `Don't know a card? <b>${inspect().replace(/^./, (c) => c.toUpperCase())}</b> it, in a match too.`],
	];
	for (const [emoji, text] of tips) box.append(make("div", "htp-tip-row", `<span class="htp-tip-ico">${emoji}</span><span>${text}</span>`));
	const go = make("div", "htp-go");
	const codex = make("button", "htp-button", "Open the Codex ›");
	codex.type = "button";
	codex.addEventListener("click", () => document.getElementById("how-to-play-codex").click());
	const menu = make("button", "htp-button", "Back to the menu");
	menu.type = "button";
	menu.addEventListener("click", () => document.getElementById("how-to-play-back").click());
	go.append(codex, menu);
	box.append(go);
	return box;
}

// ---------- showing a page ----------

function show(index, sound = true) {
	current = Math.max(0, Math.min(PAGES.length - 1, index));
	const p = PAGES[current];
	if (sound) playSound("card");
	stepLabel.textContent = `${p.step} of ${PAGES.length}`;
	heading.textContent = p.title;
	lines.replaceChildren(...p.lines.map((html) => make("li", "", html)));
	visual.replaceChildren(p.visual()); // the board page fills the lines with its legend
	const tipText = current === 3 ? `Try it: <b>${inspect()}</b> a card on this page to read it, like in a match.` : p.tip;
	tip.innerHTML = tipText ? `💡 ${tipText}` : "";
	tip.hidden = !tipText;
	page.classList.toggle("wide", Boolean(p.wide));
	page.classList.remove("turn");
	void page.offsetWidth; // restart the page's fade-in
	page.classList.add("turn");
	for (const [i, item] of [...list.children].entries()) item.classList.toggle("current", i === current);
	prev.disabled = current === 0;
	next.textContent = current === PAGES.length - 1 ? "Back to the menu" : "Next ›";
	counter.textContent = `${current + 1} / ${PAGES.length}`;
}

export function setupHowToPlay(back, openCodex) {
	document.getElementById("how-to-play-back").addEventListener("click", () => {
		playSound("card");
		back();
	});
	document.getElementById("how-to-play-codex").addEventListener("click", () => {
		playSound("menu_buy");
		openCodex();
	});
	PAGES.forEach((p, i) => {
		const item = make("li", "", `<span class="htp-num">${i + 1}</span><span>${p.nav}</span>`);
		item.addEventListener("click", () => show(i));
		list.append(item);
	});
	prev.addEventListener("click", () => show(current - 1));
	next.addEventListener("click", () => {
		if (current === PAGES.length - 1) document.getElementById("how-to-play-back").click();
		else show(current + 1);
	});
	document.addEventListener("keydown", (event) => {
		// A key the card view already used (Esc closes it, ← → go through its cards) is left alone (js/ui/picker.js).
		if (screen.hidden || event.defaultPrevented) return;
		if (event.key === "Escape") back();
		if (event.key === "ArrowRight") show(current + 1);
		if (event.key === "ArrowLeft") show(current - 1);
	});
	// A phone has no arrow keys or Esc: the line at the bottom says what to tap instead.
	if (isPhone()) document.querySelector("#how-to-play-nav .htp-keys").textContent = "Tap Next to turn the page, or a step on the left";
	show(0, false);
}
