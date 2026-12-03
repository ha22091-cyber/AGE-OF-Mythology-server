// CARDS THAT LEAVE THE GAME (2026-12-01, Hamza: "burn it, make an animation, and don't put it in the graveyard").
// Some cards go to no discard pile once used, so nothing can bring them back (core/abilities.js):
//   Majnoon         after its lure, the card rises from the hand to the middle of the board and BURNS there
//                   (castAway, end "burn"; match-flow.js calls it for every Majnoon move, yours or the opponent's)
//   the Genie       rises to the middle and VANISHES in violet smoke as its pulse bursts (end "vanish"; genie-magic.js)
//   the units sacrificed to the Genie   burn where they stand (burnInPlace; genie-magic.js)
// It only touches the screen, never the match: the cards are already gone from it. A copy of each card plays the
// animation (class card-copy, no uid: the board's own animations ignore it), and the real one is hidden or redrawn.
// The fire is the Red King's burst of flame (assets/effects/fire-burst.webp, .fx.fire-burst in css/crimson-flame.css).
import { createCardElement } from "./card-factory.js";
import { playSound } from "./audio.js";

const FLY_MS = 480; // the card rises from the hand to the middle
const HOLD_MS = 220; // it hangs there a moment, big enough to read
const BURN_MS = 950; // it catches fire, chars and crumbles away
const VANISH_MS = 550; // the Genie dissolves
const GROW = 1.6; // how big it is in the middle, compared with a card on the board
const SCORCHED = "brightness(1.8) sepia(1) saturate(5) hue-rotate(-25deg)"; // catching fire
const ASH = "brightness(0.25) sepia(1) saturate(3) hue-rotate(-30deg)"; // burnt
const VIOLET = "brightness(1.6) sepia(1) hue-rotate(225deg) saturate(2.6) blur(2px)"; // the Genie's smoke

// A played card that leaves the game: a face-up copy rises from `from` (its box on the screen before the move, or
// nothing: then it appears in the middle) to `point` (the board's coordinates; the middle of the rows when left
// out), then burns ("burn") or vanishes ("vanish"). Gives back how long it all takes, in ms.
export function castAway(board, card, from, { point = rowsMiddle(board), flyMs = FLY_MS, holdMs = HOLD_MS, end = "burn" } = {}) {
	const frame = board.getBoundingClientRect();
	const copy = createCardElement(card);
	copy.classList.add("card-copy", "cast-away");
	copy.removeAttribute("data-uid");
	board.append(copy);
	const own = copy.getBoundingClientRect(); // a card's size on the board
	copy.style.left = `${point.x - own.width / 2}px`;
	copy.style.top = `${point.y - own.height / 2}px`;

	// Where it starts, as a move and a size from where it ends.
	const start = from
		? {
			transform: `translate(${from.left + from.width / 2 - frame.left - point.x}px, ${from.top + from.height / 2 - frame.top - point.y}px) scale(${from.width / own.width})`,
			opacity: 1,
		}
		: { transform: `scale(${GROW * 0.6})`, opacity: 0 };
	const big = { transform: `scale(${GROW})`, opacity: 1, filter: "none" };
	const endMs = end === "burn" ? BURN_MS : VANISH_MS;
	const total = flyMs + holdMs + endMs;
	const at = (ms) => ms / total; // a moment as a keyframe offset
	const finish =
		end === "burn"
			? [
				{ ...big, filter: SCORCHED, offset: at(flyMs + holdMs + endMs * 0.35) },
				{ transform: `scale(${GROW * 0.9})`, filter: ASH, opacity: 0 },
			]
			: [{ transform: `scale(${GROW * 1.25})`, filter: VIOLET, opacity: 0 }];
	copy.animate(
		[
			{ ...start, filter: "none", offset: 0 },
			{ ...big, offset: at(flyMs) },
			{ ...big, offset: at(flyMs + holdMs) },
			...finish,
		],
		{ duration: total, easing: "ease-in-out", fill: "both" },
	);
	if (end === "burn") {
		const fire = flyMs + holdMs;
		const px = frame.width / 1920;
		fireBurst(board, point, 300 * px, fire + 60, false);
		fireBurst(board, { x: point.x + 18 * px, y: point.y - 30 * px }, 220 * px, fire + 260, true);
		setTimeout(() => playSound("fire_hit"), Math.max(0, fire - 80));
	}
	setTimeout(() => copy.remove(), total + 50);
	return total;
}

// A card on the board burns where it stands (the Genie's sacrifice), starting `at` ms from now: the card is hidden
// and a copy of it chars and crumbles, in a burst of flame. Gives back when it's over (ms from now).
export function burnInPlace(board, el, at) {
	const frame = board.getBoundingClientRect();
	const rect = el.getBoundingClientRect();
	const copy = el.cloneNode(true);
	copy.classList.remove("picked", "target", "affected");
	copy.classList.add("card-copy", "cast-away");
	copy.removeAttribute("data-uid");
	board.append(copy);
	const own = copy.getBoundingClientRect();
	copy.style.left = `${rect.left - frame.left + (rect.width - own.width) / 2}px`;
	copy.style.top = `${rect.top - frame.top + (rect.height - own.height) / 2}px`;
	copy.style.scale = `${rect.width / own.width}`;
	copy.style.opacity = "0"; // until it takes the real card's place
	copy.animate(
		[
			{ filter: "none", opacity: 1 },
			{ filter: SCORCHED, opacity: 1, offset: 0.35 },
			{ filter: ASH, opacity: 0, translate: `0 ${-10 * (frame.width / 1920)}px` },
		],
		{ duration: BURN_MS, delay: at, easing: "ease-in", fill: "forwards" },
	);
	setTimeout(() => {
		copy.style.opacity = "";
		el.style.visibility = "hidden"; // the real card: gone from the row (the board is drawn again soon)
	}, at);
	const px = frame.width / 1920;
	fireBurst(board, { x: rect.left + rect.width / 2 - frame.left, y: rect.top + rect.height / 2 - frame.top }, 230 * px, at + 80, Math.random() < 0.5);
	setTimeout(() => copy.remove(), at + BURN_MS + 50);
	return at + BURN_MS;
}

// The middle of the six rows, in the board's coordinates.
export function rowsMiddle(board) {
	const frame = board.getBoundingClientRect();
	const rows = [...board.querySelectorAll(".row-cards")].map((zone) => zone.getBoundingClientRect()).filter((r) => r.width);
	if (rows.length === 0) return { x: frame.width / 2, y: frame.height / 2 };
	return {
		x: (Math.min(...rows.map((r) => r.left)) + Math.max(...rows.map((r) => r.right))) / 2 - frame.left,
		y: (Math.min(...rows.map((r) => r.top)) + Math.max(...rows.map((r) => r.bottom))) / 2 - frame.top,
	};
}

// A burst of flame with its middle at `point` (board coordinates), `size` pixels, starting `delay` ms from now.
function fireBurst(board, point, size, delay, mirror) {
	const el = document.createElement("div");
	el.className = `fx fire-burst${mirror ? " mirror" : ""}`;
	el.style.left = `${point.x}px`;
	el.style.top = `${point.y}px`;
	el.style.setProperty("--s", `${size}px`);
	el.style.animationDelay = `${delay}ms`;
	board.append(el);
	el.animate(
		[
			{ opacity: 0, scale: 0.8 },
			{ opacity: 1, scale: 1, offset: 0.12 },
			{ opacity: 1, scale: 1.1 },
		],
		{ duration: 500, delay: delay, easing: "ease-out", fill: "both" },
	);
	setTimeout(() => el.remove(), delay + 550);
}
