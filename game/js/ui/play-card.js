// PLAYING A CARD: click a card in your hand to pick it up. It rises, and every place it can go glows: its row,
// your opponent's row for a spy, the weather box, the slots beside your rows for the horn, for the decoy each
// unit on your rows (the one you click goes back to your hand), for Possessed and the Old Man each unit on your
// opponent's side (the one you click is their target), for Agile its two rows.
// Click a glowing place to play it there. Click the card again, click anywhere else, or press Esc to put it back.
// The engine decides which places are allowed, so when it isn't your turn nothing glows and the card stays put.
import { getCardData, abilityIcon } from "./card-factory.js";
import { ROWS } from "../core/cards.js";
import { ABILITIES, weakestUnits, sleepers, isTargetableUnit } from "../core/abilities.js";
import { isAllowed, applyAction } from "../core/game.js";
import { playSound, setupHoverSound } from "./audio.js";
import { openWish, isWishing } from "./wish.js";
import { pickCard } from "./card-view.js";
import { sortHand } from "./board.js";

let picked = null; // the card you picked up, or null
// Where it can go: [{ selector: "#me-close", move: { type: "play", ... } }, ...]. A selector is a CSS selector:
// a zone ("#me-close"), or one card on the board for the decoy ('#me-close .card[data-uid="17"]').
let places = [];
const leaderOverlay = document.getElementById("leader-mode");
const leaderList = document.getElementById("leader-mode-list");

// main.js calls this once. game = the match on screen ({ match, view }, see match-flow.js),
// onMove(move) sends a move to the engine.
export function setupPlayCard(game, onMove) {
	setupHoverSound(document.getElementById("me-hand"));
	document.getElementById("leader-mode-cancel").addEventListener("click", closeLeaderModal);
	document.addEventListener("click", (event) => {
		if (isWishing() || !leaderOverlay.hidden) return; // overlays handle their own clicks
		// Throw away (2026-12-03): the button offered for a card that can't be played (offerThrowAway, below).
		const thrower = event.target.closest("#throw-away");
		if (thrower) {
			const move = { type: "throwAway", seat: game.view.me, uid: Number(thrower.dataset.uid) };
			putBack();
			if (isAllowed(game.match, move)) onMove(move);
			return;
		}
		const place = places.find((p) => event.target.closest(p.selector));
		if (place) {
			putBack();
			onMove(place.move);
			return;
		}
		if (event.target.closest("#me-leader")) {
			putBack();
			openLeaderChoice(game, onMove);
			return;
		}
		// The Monsters' shapeshift (v1.2): the glowing unit that stayed from the last round (js/ui/board.js).
		if (!picked && event.target.closest(".card.shapeshift-ready")) {
			startShapeshift(game, onMove);
			return;
		}
		const el = event.target.closest("#me-hand .card");
		const card = el ? getCardData(el) : null;
		// The Genie isn't put somewhere: clicking it opens the wish window (js/ui/wish.js).
		const ability = card ? ABILITIES[card.ability] : null;
		if (ability && ability.needsWish) {
			putBack();
			// Nothing to pay a wish with: offer to throw the Genie away instead of opening an empty wish window.
			if (offerThrowAway(game, card, el)) return;
			openWish(game, card, onMove);
			return;
		}
		if (card && card !== picked) pickUp(game, card, el);
		else putBack();
	});
	// Scorch (2026-12-02, Hamza): hovering a Scorch card in your hand shows which cards would burn (showDoomed).
	document.addEventListener("mouseover", (event) => {
		const el = event.target.closest("#me-hand .card");
		if (!el || picked) return;
		showDoomed(game, getCardData(el));
	});
	document.addEventListener("mouseout", (event) => {
		if (!picked && event.target.closest("#me-hand .card")) clearDoomed();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		if (!leaderOverlay.hidden) closeLeaderModal();
		else if (!isWishing()) putBack();
	});
}

function closeLeaderModal() {
	leaderOverlay.hidden = true;
}

function openLeaderChoice(game, onMove) {
	const match = game.match;
	const seat = game.view.me;
	if (!match || game.busy || match.phase !== "play" || match.turn !== seat || match.choice) return;
	const player = match[seat];
	if (!player.leaderReady || !player.leader) return;
	const leader = player.leader;
	const ability = ABILITIES[leader.ability];
	if (!ability) return;

	document.getElementById("leader-mode-title").textContent = `${leader.name} · ${ability.name}`;
	document.getElementById("leader-mode-text").textContent = ability.description;
	leaderList.replaceChildren();

	if (ability.choices) {
		showTaleRows(match, seat, ability, onMove);
	} else if (ability.ownRows) {
		// Ishtar's Call to War: one button per row of yours; a row that already has a horn can't be picked.
		for (const row of ROWS) {
			const move = { type: "leader", seat: seat, row: row };
			const btn = optionButton(ROW_LABELS[row], "Every unit in this row counts double until the round ends.", "Call this row to war", rowIcon(row));
			btn.disabled = !isAllowed(match, move);
			btn.addEventListener("click", (event) => {
				event.stopPropagation();
				closeLeaderModal();
				onMove(move);
			});
			leaderList.append(btn);
		}
	} else if (ability.modes) {
		for (const [modeId, mode] of Object.entries(ability.modes)) {
			const moves = ROWS
				.map((row) => ({ selector: `#op-${row}`, move: { type: "leader", seat: seat, mode: modeId, row: row } }))
				.filter((p) => isAllowed(match, p.move));
			const btn = document.createElement("button");
			btn.className = "wish-option";
			btn.disabled = moves.length === 0;
			const h3 = document.createElement("h3");
			h3.textContent = mode.name;
			const p = document.createElement("p");
			p.textContent = mode.description;
			const span = document.createElement("span");
			span.textContent = "Choose enemy row";
			btn.append(h3, p, span);
			btn.addEventListener("click", (event) => {
				// The click must stop here: on the page (setupPlayCard) it would find no row under it and put the
				// leader back, which takes the rows' highlight off again before you can pick one.
				event.stopPropagation();
				closeLeaderModal();
				picked = leader;
				places = moves;
				for (const place of places) {
					const zone = document.querySelector(place.selector);
					zone.classList.add("target", "affected");
				}
				playSound("card");
			});
			leaderList.append(btn);
		}
	} else {
		const move = { type: "leader", seat: seat };
		const btn = document.createElement("button");
		btn.className = "wish-option";
		btn.disabled = !isAllowed(match, move);
		const h3 = document.createElement("h3");
		h3.textContent = ability.name;
		const p = document.createElement("p");
		p.textContent = ability.description;
		const span = document.createElement("span");
		span.textContent = "Use once per match";
		btn.append(h3, p, span);
		btn.addEventListener("click", () => {
			closeLeaderModal();
			onMove(move);
		});
		leaderList.append(btn);
	}
	leaderOverlay.hidden = false;
	playSound("explaining");
}

// SCHEHERAZADE'S TALE (core/abilities.js, tale), in two steps in the leader window. Step 1: the three rows, each with
// its icon; a row whose deck cards offer no ability can't be clicked. Step 2: the abilities that row offers (up to 3,
// the engine picks them: taleChoices), each with its icon and words. Click one: the move is sent. "Another row" goes
// back to step 1. The card that comes is a secret: the window never says which cards could answer.
const ROW_LABELS = { close: "Close combat", ranged: "Ranged", siege: "Siege" };

function showTaleRows(match, seat, ability, onMove) {
	document.getElementById("leader-mode-text").textContent = "Choose the row your story's hero will fight on.";
	leaderList.replaceChildren();
	for (const row of ROWS) {
		const offered = ability.choices(match, seat, row);
		const btn = optionButton(
			ROW_LABELS[row],
			offered.length > 0 ? "A hero from your deck joins this row." : "No unit with an ability in your deck for this row.",
			offered.length > 0 ? `${offered.length} ${offered.length === 1 ? "story" : "stories"} to choose from` : "",
			rowIcon(row),
		);
		btn.disabled = offered.length === 0;
		btn.addEventListener("click", (event) => {
			event.stopPropagation();
			playSound("card");
			showTaleAbilities(match, seat, ability, row, onMove);
		});
		leaderList.append(btn);
	}
}

function showTaleAbilities(match, seat, ability, row, onMove) {
	document.getElementById("leader-mode-text").textContent =
		`${ROW_LABELS[row]}: choose the story. A random unit from your deck with this ability comes to the row. Its power is a secret until it lands.`;
	leaderList.replaceChildren();
	for (const id of ability.choices(match, seat, row)) {
		const move = { type: "leader", seat: seat, row: row, mode: id };
		const btn = optionButton(ABILITIES[id].name, ABILITIES[id].description, "Tell this story", abilityIcon(id, "tale-icon"));
		btn.disabled = !isAllowed(match, move);
		btn.addEventListener("click", (event) => {
			event.stopPropagation();
			closeLeaderModal();
			onMove(move);
		});
		leaderList.append(btn);
	}
	const back = optionButton("Another row", "Go back and choose a different row.", "", null);
	back.addEventListener("click", (event) => {
		event.stopPropagation();
		playSound("card");
		showTaleRows(match, seat, ability, onMove);
	});
	leaderList.append(back);
}

// A row's icon (the same files the cards use), as a picture for the leader window.
function rowIcon(row) {
	const img = document.createElement("img");
	img.className = "tale-icon";
	img.src = `assets/icons/card_row_${row}.png`;
	img.alt = "";
	img.draggable = false;
	return img;
}

// One big button in the leader window: an icon (or none), a title, the words, and a small line at the bottom.
function optionButton(title, text, note, icon) {
	const btn = document.createElement("button");
	btn.className = "wish-option";
	const h3 = document.createElement("h3");
	h3.textContent = title;
	const p = document.createElement("p");
	p.textContent = text;
	const span = document.createElement("span");
	span.textContent = note;
	if (icon) btn.append(icon);
	btn.append(h3, p, span);
	return btn;
}

// THE MONSTERS' SHAPESHIFT (core/perks.js), once per match and free (your turn goes on): the unit changes shape, and
// you swap a card of your hand for a random card of your deck. With cards in both, you choose the hand card first
// (Esc: never mind). With an empty hand or deck there's nothing to swap: it just changes shape.
function startShapeshift(game, onMove) {
	const match = game.match;
	const seat = game.view.me;
	if (game.busy) return;
	const player = match[seat];
	if (player.hand.length === 0 || player.deck.length === 0) {
		if (isAllowed(match, { type: "shapeshift", seat: seat })) onMove({ type: "shapeshift", seat: seat });
		return;
	}
	pickCard("Restless Shapeshifters: choose a card of your hand to swap for a random card of your deck", sortHand(player.hand), (card) => {
		const move = { type: "shapeshift", seat: seat, uid: card.uid };
		if (isAllowed(game.match, move)) onMove(move);
	});
}

function pickUp(game, card, el) {
	putBack(); // one card at a time
	// Only the places the engine allows (your turn, and e.g. not a row that already has a horn).
	const allowed = placesFor(game.match, card, game.view.me).filter((place) => isAllowed(game.match, place.move));
	if (allowed.length === 0) {
		offerThrowAway(game, card, el); // it can't be played anywhere now: it may be thrown away
		return;
	}
	picked = card;
	places = allowed;
	el.classList.add("picked");
	for (const place of places) document.querySelector(place.selector).classList.add("target");
	showAffectedRows(game.match, card);
	showDoomed(game, card);
	playSound("card");
}

// THROW AWAY (Hamza 2026-12-03): a card that can't be played in any way right now (Majnoon with no enemy unit, the
// Genie with nothing to sacrifice...) gets a button above your hand: "Throw away". It goes to your discard pile and
// uses your turn (core/game.js, "throwAway"). Gives back true when the button is shown.
function offerThrowAway(game, card, el) {
	const move = { type: "throwAway", seat: game.view.me, uid: card.uid };
	if (!isAllowed(game.match, move)) return false;
	let button = document.getElementById("throw-away");
	if (!button) {
		button = document.createElement("button");
		button.id = "throw-away";
		button.type = "button";
		document.body.append(button);
	}
	button.textContent = `🗑 Throw away ${card.name} (it can't be played now)`;
	button.dataset.uid = String(card.uid);
	button.hidden = false;
	el.classList.add("picked");
	playSound("card");
	return true;
}

function putBack() {
	const thrower = document.getElementById("throw-away");
	if (thrower) thrower.hidden = true;
	const el = document.querySelector("#me-hand .picked");
	if (el) el.classList.remove("picked");
	for (const place of places) document.querySelector(place.selector)?.classList.remove("target", "affected");
	for (const row of document.querySelectorAll(".zone.affected")) row.classList.remove("affected", "clears");
	clearDoomed();
	picked = null;
	places = [];
}

// WHAT A WEATHER CARD WILL DO, shown before you play it (2026-11-16): while it's picked up, the rows it will hit get a
// warning tint, on both sides of the board (weather hits both). Clear Weather: the rows it will free (every row
// that has weather now) get a light tint instead. You still play the card on the weather box. The look:
// css/board.css (.zone.affected).
function showAffectedRows(match, card) {
	const ability = ABILITIES[card.ability];
	let rows = [];
	if (ability && ability.weatherRow) rows = [ability.weatherRow];
	if (ability && ability.clearsWeather) rows = match.weather.map((w) => ABILITIES[w.ability].weatherRow);
	for (const row of rows) {
		for (const place of ["me", "op"]) {
			const zone = document.getElementById(`${place}-${row}`);
			zone.classList.add("affected");
			if (ability.clearsWeather) zone.classList.add("clears");
		}
	}
}

// WHAT A SCORCH WILL BURN, shown before you play it (2026-12-02, Hamza: "highlight the card that is about to
// burn"): while a Scorch card (the special, or a unit with the skull: Mouth of Kur, Ušumgallu) is picked up or
// hovered, every card on the board that it would destroy glows red (class doomed, css/board.css). To know exactly
// which, the move is tried on a COPY of the match: the real match is never touched, so online play is not affected.
// The Mouth of Kur and Ušumgallu never burn themselves (2026-12-06), so they never glow either.
const SCORCH_ABILITIES = ["scorch", "kur"];
function showDoomed(game, card) {
	clearDoomed();
	const match = game.match;
	if (!card || !match || !SCORCH_ABILITIES.includes(card.ability)) return;
	const seat = game.view.me;
	const place = placesFor(match, card, seat).find((p) => isAllowed(match, p.move));
	if (!place) return; // not your turn: nothing to show
	try {
		const copy = JSON.parse(JSON.stringify(match));
		if (!applyAction(copy, place.move)) return;
		for (const side of ["p1", "p2"]) {
			const where = side === game.view.me ? "me" : "op";
			for (const row of ROWS) {
				for (const c of match[side].rows[row]) {
					const still = ROWS.some((r) => copy[side].rows[r].some((x) => x.uid === c.uid));
					if (still) continue;
					document.querySelector(`#${where}-${row} .card[data-uid="${c.uid}"]`)?.classList.add("doomed");
				}
			}
		}
	} catch (error) {
		console.error("Scorch preview failed (nothing changed in the match):", error);
	}
}

function clearDoomed() {
	for (const el of document.querySelectorAll(".card.doomed")) el.classList.remove("doomed");
}

// Every place a card from your hand could go: the zone on the board, and the move that plays it there.
// seat = the seat at the bottom of the screen (yours).
function placesFor(match, card, seat) {
	const ability = ABILITIES[card.ability];
	const move = { type: "play", seat: seat, uid: card.uid };
	if (ability && ability.chooseRow) {
		// The horn: the slot beside each of your rows. The move says which row.
		return ROWS.map((row) => ({ selector: `#me-${row}-special`, move: { ...move, row: row } }));
	}
	if (ability && (ability.rows || ability.targetsOwnRow)) {
		// Agile: its rows. Transformation: all your rows. The move says which row.
		return (ability.rows || ROWS).map((row) => ({ selector: `#me-${row}`, move: { ...move, row: row } }));
	}
	if (ability && ability.targetsOwnUnit) {
		// The decoy: every targetable unit on your rows (not another decoy, not a legendary hero, and not one the Old Man rides).
		return ROWS.flatMap((row) =>
			match[seat].rows[row].filter(isTargetableUnit).map((c) => ({
				selector: `#me-${row} .card[data-uid="${c.uid}"]`,
				move: { ...move, target: c.uid },
			})),
		);
	}
	if (ability && ability.targetsEnemyUnit) {
		// Possessed, the Old Man: every targetable unit on your opponent's allowed rows glows; click one. With none there, your
		// own row glows, and the card is played with nothing to pick.
		const enemy = match[seat === "p1" ? "p2" : "p1"];
		const targets = (ability.enemyRows || ROWS).flatMap((row) =>
			enemy.rows[row]
				.filter((c) => isTargetableUnit(c) && (!ability.canTarget || ability.canTarget(card, c)))
				.map((c) => ({ selector: `#op-${row} .card[data-uid="${c.uid}"]`, move: { ...move, target: c.uid } })),
		);
		if (ability.needsTarget) return targets; // the Three Apples: nothing to pick, nowhere to play it
		return targets.length > 0 ? targets : [{ selector: `#me-${card.row}`, move: move }];
	}
	// Tablet of Destinies: every card on your rows that waits to be activated glows: click the one to wake.
	if (ability && ability.targetsSleeper) {
		return sleepers(match, seat).map((c) => ({
			selector: `#me-${c.row} .card[data-uid="${c.uid}"]`,
			move: { ...move, target: c.uid },
		}));
	}
	// Lured Away (Majnoon): your opponent's weakest unit glows (several, if they tie): click the one you lure over.
	if (ability && ability.luresWeakest) {
		return weakestUnits(match, seat === "p1" ? "p2" : "p1").map((c) => ({
			selector: `#op-${c.row} .card[data-uid="${c.uid}"]`,
			move: { ...move, target: c.uid },
		}));
	}
	// Scorch: any of your rows plays it.
	if (ability && ability.playsAnywhere) return ROWS.map((row) => ({ selector: `#me-${row}`, move: move }));
	if (ability && (ability.weatherRow || ability.clearsWeather)) return [{ selector: "#weather", move: move }];
	const place = ability && ability.goesToOpponent ? "op" : "me"; // a spy goes on your opponent's row
	return [{ selector: `#${place}-${card.row}`, move: move }];
}
