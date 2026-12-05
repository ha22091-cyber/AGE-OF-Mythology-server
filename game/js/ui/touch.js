// TOUCH SCREENS (2026-12-01): a LONG PRESS does what a right-click does on a PC. Phones have no right-click, and the
// game uses it to open the card view (js/ui/card-view.js) and to close it again (js/ui/picker.js). So: keep a finger on
// something for about half a second without moving it, and the game gets a "contextmenu" event there, like a
// right-click. The tap that ends the long press is then ignored, so a long press on a card in your hand shows the
// card without also picking it up.
// Only fingers: a mouse or a pen never gets here (pointerType), so on a PC nothing changes.
// Android already turns a long press into a contextmenu by itself. When it does, ours isn't sent (one view, not two),
// and if ours came first, Android's late one is stopped.
// Is this a phone or a tablet (a finger, no mouse to hover)? The same test as css/mobile.css. (2026-12-04)
export function isPhone() {
	return matchMedia("(hover: none) and (pointer: coarse)").matches;
}

const HOLD_MS = 550; // how long the finger must stay
const MOVE_PX = 12; // moving more than this is a swipe or a scroll, not a long press
const AFTER_MS = 400; // the tap that comes right after the finger lifts is ignored for this long

export function setupLongPress() {
	let press = null; // the finger on the screen now: { x, y, target, timer, fired, native }
	let ignoreClicksUntil = 0;
	let ignoreNativeUntil = 0;

	document.addEventListener("pointerdown", (event) => {
		if (event.pointerType !== "touch" || !event.isPrimary) return;
		end();
		press = { x: event.clientX, y: event.clientY, target: event.target, fired: false, native: false };
		press.timer = setTimeout(fire, HOLD_MS);
	});
	document.addEventListener("pointermove", (event) => {
		if (!press || press.fired || event.pointerType !== "touch") return;
		if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_PX) end();
	});
	document.addEventListener("pointerup", () => {
		if (press && press.fired) ignoreClicksUntil = Date.now() + AFTER_MS;
		end();
	});
	document.addEventListener("pointercancel", end);

	// Capture phase: these run before the game's own listeners.
	document.addEventListener("contextmenu", (event) => {
		if (!event.isTrusted) return; // ours
		if (press && !press.fired) press.native = true; // Android's, before ours: ours isn't needed
		else if (Date.now() < ignoreNativeUntil) {
			event.preventDefault();
			event.stopImmediatePropagation(); // Android's, after ours: a second one would close the view again
		}
	}, true);
	document.addEventListener("click", (event) => {
		if (Date.now() < ignoreClicksUntil) {
			event.preventDefault();
			event.stopImmediatePropagation();
		}
	}, true);

	function fire() {
		if (!press || press.native) return;
		press.fired = true;
		ignoreNativeUntil = Date.now() + 1500;
		press.target.dispatchEvent(new MouseEvent("contextmenu", {
			bubbles: true,
			cancelable: true,
			clientX: press.x,
			clientY: press.y,
			button: 2,
		}));
		navigator.vibrate?.(15); // a tiny buzz, where the phone allows it
	}

	function end() {
		if (press) clearTimeout(press.timer);
		press = null;
	}
}
