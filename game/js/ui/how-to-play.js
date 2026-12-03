// THE HOW TO PLAY SCREEN (index.html #how-to-play-screen, css/how-to-play.css).
// Brief rules and board overview; abilities and card lore live in the Codex.
import { playSound } from "./audio.js";

const screen = document.getElementById("how-to-play-screen");

export function setupHowToPlay(back, openCodex) {
	document.getElementById("how-to-play-back").addEventListener("click", () => {
		playSound("card");
		back();
	});
	document.getElementById("how-to-play-codex").addEventListener("click", () => {
		playSound("menu_buy");
		openCodex();
	});
	document.addEventListener("keydown", (event) => {
		if (!screen.hidden && event.key === "Escape") back();
	});
}
