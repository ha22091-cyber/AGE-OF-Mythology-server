// THE COIN TOSS, before round 1: you call heads or tails, the coin spins and lands, and whoever called it right
// wins the toss. The winner then chooses who goes first: themselves or the other player (Hamza, 2026-12-04).
// The engine tosses the coin (the move { type: "coin", seat: "p1", call: "heads" }) and takes the winner's choice
// ({ type: "first", seat, starts }); this file only asks and shows. The coin's look and its spin are in css/match.css.
import { wait } from "./banner.js";

const SPIN_MS = 1600; // the same as the spin animations in css/match.css
const RESULT_MS = 1400; // how long "Heads! You won the toss." and "You go first." stay
const overlay = document.getElementById("coin-toss");
const coin = document.getElementById("coin");
const buttons = document.getElementById("coin-buttons");
const firstButtons = document.getElementById("first-buttons");

// Shows the question and waits for a click on Heads or Tails. Gives back "heads" or "tails".
// It's a promise: the match flow writes `const call = await askCoinCall(...)` and waits there until the click.
export function askCoinCall(question) {
	document.getElementById("coin-question").textContent = question;
	document.getElementById("coin-text").textContent = "";
	coin.className = ""; // the coin lies still, heads up
	firstButtons.hidden = true;
	buttons.hidden = false;
	overlay.hidden = false;
	return new Promise((resolve) => {
		for (const button of buttons.children) {
			button.onclick = () => {
				buttons.hidden = true;
				resolve(button.dataset.call); // "heads" or "tails", from data-call in index.html
			};
		}
	});
}

// ONLINE: the other player calls the coin. The coin and the question show, without the buttons, until their call
// comes back from the database (then showCoinResult spins it).
export function showCoinWait(question) {
	document.getElementById("coin-question").textContent = question;
	document.getElementById("coin-text").textContent = "";
	coin.className = "";
	buttons.hidden = true;
	firstButtons.hidden = true;
	overlay.hidden = false;
}

// ONLINE: the match ended before the coin was called (the host ran out of time): the coin goes away.
export function hideCoin() {
	overlay.hidden = true;
}

// The coin spins and lands on `side` ("heads" or "tails"), then `text` ("Heads! You won the toss.") shows under it.
// The window stays open: the toss's winner chooses who goes first next (askFirstChoice or showFirstWait).
export async function showCoinResult(side, text) {
	overlay.hidden = false;
	buttons.hidden = true;
	coin.className = side; // starts the spin that ends on that face
	await wait(SPIN_MS);
	document.getElementById("coin-text").textContent = text;
	await wait(RESULT_MS);
}

// The toss's winner chooses who goes first: two buttons under the coin. meLabel is the winner's button ("I go
// first"), opLabel the other player's. Gives back "me" or "op" (data-first in index.html).
export function askFirstChoice(question, meLabel, opLabel) {
	document.getElementById("coin-question").textContent = question;
	const [mine, theirs] = firstButtons.children;
	mine.textContent = meLabel;
	theirs.textContent = opLabel;
	buttons.hidden = true;
	firstButtons.hidden = false;
	overlay.hidden = false;
	return new Promise((resolve) => {
		for (const button of firstButtons.children) {
			button.onclick = () => {
				firstButtons.hidden = true;
				resolve(button.dataset.first);
			};
		}
	});
}

// The other player (online, or the AI) won the toss and is choosing: the coin stays, without buttons.
export function showFirstWait(question) {
	document.getElementById("coin-question").textContent = question;
	buttons.hidden = true;
	firstButtons.hidden = true;
	overlay.hidden = false;
}

// The choice is made: "You go first." shows for a moment, then the window closes and the cards are dealt.
export async function showFirstResult(text) {
	firstButtons.hidden = true;
	document.getElementById("coin-text").textContent = text;
	await wait(RESULT_MS);
	overlay.hidden = true;
}
