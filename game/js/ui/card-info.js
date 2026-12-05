// CARD INFO ON PHONES (2026-12-04, Hamza: "if someone touched the card, I want the explanation to be visible on the
// left... only for phones, not for computers"). On a PC you hover and right-click; a phone has neither, so a tap on
// any card on the board (your hand, a row, a leader) shows a panel on the right, between the two decks: the card, its name, its ability
// and what it does. A tap anywhere that isn't a card hides it. A long press still opens the big card view (touch.js).
// On a PC this file does nothing: the panel is only made on a touch screen (the same test as css/mobile.css).
import { createCardElement, getCardData } from "./card-factory.js";
import { describeCard } from "./card-view.js";
import { isPhone } from "./touch.js";

export function setupCardInfo() {
	if (!isPhone()) return;
	const board = document.getElementById("board-screen");
	const panel = document.createElement("aside");
	panel.id = "card-info";
	panel.hidden = true;
	board.append(panel);

	document.addEventListener("click", (event) => {
		if (board.hidden) return;
		const el = event.target.closest("#board-screen .card");
		const card = el && !panel.contains(el) ? getCardData(el) : null;
		if (card) show(panel, card);
		else panel.hidden = true;
	});
}

function show(panel, card) {
	const info = describeCard(card);
	const picture = createCardElement(card);
	picture.classList.add("card-info-picture");

	const name = document.createElement("h3");
	name.textContent = card.name;
	const meta = document.createElement("p");
	meta.className = "card-info-meta";
	meta.textContent = info.meta.replace(`${card.name} · `, ""); // the name is already the title
	const ability = document.createElement("h4");
	ability.textContent = info.name;
	const text = document.createElement("p");
	text.className = "card-info-text";
	text.textContent = info.text;

	const head = document.createElement("div");
	head.className = "card-info-head";
	head.append(name, meta);
	const top = document.createElement("div");
	top.className = "card-info-top";
	top.append(picture, head);
	panel.replaceChildren(top, ability, text);
	panel.hidden = false;
}
