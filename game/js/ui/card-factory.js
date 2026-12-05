// THE CARD FACTORY: puts a card together from three things:
//   its data     core/cards.js (name, power, row, ability, picture file name, quote)
//   its picture  assets/sm/
//   its icons    the tables just below (which icon file goes with each row and ability)
// The sizes and colors are in css/card.css.

// ICONS. To use a new icon, put the file in assets/icons/ and write its file name here.
// null (or left out) = no icon yet: the card shows a placeholder symbol.
// false = no icons on purpose: the card shows no ribbon at all, only its picture and name (the Decoy).

// Row icons: which row a card goes in.
const ROW_ICONS = {
	close: "card_row_close.png",
	ranged: "card_row_ranged.png",
	siege: "card_row_siege.png",
};

// Ability icons on UNIT cards: one per ability in core/abilities.js. The files are the reference's, for the
// abilities that work like a Gwent ability (2026-11-14). The Gwent name is on the right. Since 2026-11-29 the
// abilities with no Gwent twin have our own icons: a black symbol drawn on a blank copy of the bronze frame.
const ABILITY_ICONS = {
	summon: "card_ability_muster.png", // Muster
	pack: "card_ability_pack.png", // Pack (2026-11-29, our own drawing: a clawed paw)
	resurrection: "card_ability_medic.png", // Medic
	graverobber: "card_ability_graverobber.png", // (2026-11-29, our own: a skull and a shovel)
	lovers: "card_ability_lovers.png", // v1.1: our own icon (two hearts). A side ability: see the lover field
	shapeshift: "card_ability_shapeshift.png", // v1.1: our own icon (a half-human, half-beast mask between two turning arrows). Shapeshift: shifts into a graveyard unit with +2 power
	spy: "card_ability_spy.png", // Spy
	buff: "card_ability_morale.png", // Morale Boost
	rally: "card_ability_morale.png", // Rally (Kawa, 2026-12-04): a stronger buff, same icon
	bond: "card_ability_bond.png", // Tight Bond
	avenger: "card_ability_avenger.png", // Avenger (2026-11-16; this file is really a WebP picture with a .png name)
	mimic: "card_ability_berserker.png", // Mimic (Gwent's Berserker) (2026-11-16)
	agile: "card_ability_agile.png", // Agile (2026-11-16): the two arrows. Its row badge: AGILE_ROW_ICON, below
	reveal: "card_ability_reveal.png", // (2026-11-29, our own: a hand of cards, one turned face up)
	steal: "card_ability_steal.png", // (2026-11-29, our own: the top card taken off a deck)
	crimson_flame: "card_ability_witch_hunt.png", // (2026-11-29) the reference's Witch Hunt bonfire
	possess: "card_ability_possess.png", // (2026-11-29, our own: a hooded spirit)
	burden: "card_ability_burden.png", // (2026-11-29, our own: a heavy weight, -1)
	wailing: "card_ability_wailing.png", // Wailing Heads (2026-12-06, Hamza: its own icon): the Waq-Waq tree with its wailing heads
	paralyze: "card_ability_paralyze.png", // Paralyse (2026-12-06, Hamza: its own icon): al-Jathoom crouching on a sleeper
	freeze: "card_ability_frost.png", // Geshtinanna's frost: Gwent's frost snowflake (2026-12-04, Hamza; Witcher art, replace before publishing)
	eye: "card_ability_eye.png", // An Eye for an Eye (2026-11-29, our own: Hammurabi's scales)
	scribe: "card_ability_scribe.png", // Royal Scribe (2026-11-29, our own: a clay tablet and a reed pen)
	muse: "card_special_horn.png", // Song of the Court (Oraib, 2026-12-02): the horn, since she works like one (reused icon)
	triad: "card_ability_pantheon.png", // Divine Triad (Anu, 2026-12-02): the same god star as Pantheon (Hamza: reuse a similar icon)
	pantheon: "card_ability_pantheon.png", // Pantheon (2026-12-01, our own: the eight-pointed star, the cuneiform sign for "god")
	draw: "card_ability_scribe.png", // Draw (Nineveh Scribes, 2026-12-01): the same tablet and pen until it has its own icon
	gardens: "card_ability_gardens.png", // Hanging Gardens (2026-11-29, our own: a terraced garden)
	corpse_eater: "card_ability_corpse_eater.png", // Corpse Eater (2026-11-30, our own: a gnawed bone)
	call_storm: "card_ability_call_storm.png", // Call the Storm (Enlil, 2026-12-02, our own: a storm cloud with lightning)
	clear_skies: "card_ability_clear_skies.png", // Clear the Skies (Enki, 2026-12-02, our own: the sun breaking through a cloud)
	kur: "card_ability_scorch.png", // Mouth of Kur (2026-12-02): the reference's Scorch skull for units (Hamza's pick)
	vanguard: "card_ability_bond.png", // Night Vanguard (Kurds, 2026-12-02): the Tight Bond icon, reused (riders together)
	pickpocket: "card_ability_steal.png", // Zamanak (Kurds, 2026-12-05): the Steal icon, reused
	pilfer: "card_ability_steal.png", // Sleight of Hand (Kurds, 2026-12-02): the Steal icon, reused
	vow: "card_ability_vow.png", // Vow of Vengeance (Al-Zir Salim, 2026-12-05, our own: a sword point down, a drop of blood falling from it)
	royal_command: "card_ability_morale.png", // Royal Command (Sargon): the plus (Morale) icon, Hamza 2026-12-02 (the crown icon is no longer used)
	decoy: false,
};

// An Agile card's ROW badge: Gwent's sword-and-bow icon, so you can see it goes on close OR ranged (like the
// reference, which shows this one and the two arrows). On the board, where it lies shows which row it took.
const AGILE_ROW_ICON = "card_row_agile.png";
// A LEGENDARY card (2026-11-29): no extra badge any more. Like Gwent's hero cards, its power sits in the reference's
// hero medallion (power_hero.png, css/card.css ".card.legendary .power-badge"), and that's what marks it.

// The one bigger icon a SPECIAL card shows, where a unit's power would be (like the reference's special cards).
const SPECIAL_ICONS = {
	horn: "card_special_horn.png", // Commander's Horn
	rain: "card_weather_rain.png", // Torrential Rain: the siege-row weather, the same as ours
	sandstorm: "card_weather_storm.png", // Gwent's storm: blowing wind (2026-12-04, Hamza; was the fog icon; Witcher art, replace before publishing)
	sunstroke: "card_special_sunstroke.png", // (2026-11-29, our own: a burning sun over heat waves)
	scorch: "card_special_scorch.png", // Scorch (2026-11-16)
	clear: "card_weather_clear.png", // Clear Weather (2026-11-16)
	bead: "card_weather_clear.png", // the Seven-Eyed Bead (2026-12-02): the Clear Weather sun, reused (it clears a curse)
	transform: "card_special_ninkasi_beer.png", // Ninkasi's Beer (2026-11-30, our own: a goblet with two reed straws)
	destiny: "card_special_tablet.png", // the Tablet of Destinies (2026-11-30, our own: a clay tablet with cuneiform)
	wish: "card_special_wish.png", // the Genie's wish (2026-11-29, our own: an oil lamp)
	lure: "card_special_seize.png", // Lured Away (Majnoon): the reference's Seize hand, which does the same thing
	library: "card_special_library.png", // Library of the World (2026-12-02, our own: an open book under an arch)
	doom: "card_special_scorch.png", // The Three Apples (2026-12-03): the Scorch flame, reused (it destroys a card)
	decoy: false,
};

// AN ABILITY'S ICON, for the places that DESCRIBE an ability (2026-11-29): the codex and the card view (right-click).
// It's the same icon the cards show. Not for leaders: they show no ability icon anywhere.
// The Decoy shows no icon on its card on purpose, so in those lists it uses the reference's decoy icon.
const LIST_ONLY_ICONS = { decoy: "card_special_decoy.png" };

// The icon's file name (in assets/icons/), or null when the ability has none.
export function abilityIconFile(ability) {
	return LIST_ONLY_ICONS[ability] || SPECIAL_ICONS[ability] || ABILITY_ICONS[ability] || null;
}

// The icon as a picture, ready to put next to the ability's name, or null when there's none.
// className: its CSS class, which sets its size where it's used (codex.css, picker.css).
export function abilityIcon(ability, className = "ability-icon") {
	const file = abilityIconFile(ability);
	if (!file) return null;
	const img = document.createElement("img");
	img.className = className;
	img.src = `assets/icons/${file}`;
	img.alt = ""; // the ability's name is written next to it, so a screen reader doesn't need the picture
	img.draggable = false;
	return img;
}

// What a card shows while its ability has no icon yet.
const ABILITY_PLACEHOLDERS = {
	summon: "👥", pack: "🐾", resurrection: "✨", graverobber: "💀", shapeshift: "🎭", spy: "🕵️", reveal: "👁️", steal: "🖐️", crimson_flame: "🔥", horn: "📯",
	buff: "💪", rally: "💪", bond: "🤝", pantheon: "✴️", wish: "🧞", sunstroke: "🥵", sandstorm: "🌪️", rain: "🌧️",
	possess: "👻", burden: "🧓", avenger: "🔁", mimic: "🐺", lovers: "💞", transform: "🌕", scorch: "🔥", kur: "💀", clear: "☀️", wailing: "😱", bead: "🧿",
	lure: "🌀", destiny: "📜", eye: "⚖️", scribe: "📜", draw: "📜", gardens: "🌴", corpse_eater: "🦴", royal_command: "💪", vanguard: "🐎", pilfer: "🖐️",
	paralyze: "💤", freeze: "❄️", doom: "🍎", vow: "🩸", pazuzu_storm: "🌪️", pickpocket: "🖐️",
};

// Remembers which card each element shows, so the card view knows what was right-clicked.
const cardOf = new WeakMap();

export function getCardData(el) {
	return cardOf.get(el);
}

// Picks one random image from card.images outside a match (Deck Builder, Codex), cached per card id so clicks don't flicker.
export function pickCardForm(card, cache) {
	if (!Array.isArray(card.images) || card.images.length === 0) return card;
	let image = cache.get(card.id);
	if (!image) {
		image = card.images[Math.floor(Math.random() * card.images.length)];
		cache.set(card.id, image);
	}
	return { ...card, image: image };
}

// power: the number the card shows. On a row, the board passes the power the card counts with right now:
// green when that's more than its own power (a horn, a buff), red when it's less (weather).
export function createCardElement(card, power = card.power) {
	const el = document.createElement("div");
	el.className = "card";
	el.dataset.uid = card.uid; // which card this is, so a click can tell the game "card 17"
	el.dataset.faction = card.faction; // picks the ribbon color in card.css
	if (card.legendary) el.classList.add("legendary");
	if (card.image) el.style.backgroundImage = `url("assets/sm/${card.image}")`;

	// The faction ribbon: power (a crown for leaders), then the row icon, then the ability icon.
	// Special cards (weather, the horn, Scorch...) have no power or row, and no ribbon cloth (2026-11-16): only their
	// ability's icon, in the top-left corner. The ribbon's picture is the faction's (css/factions.css).
	// LEADERS (Hamza, 2026-12-01, like Gwent's): only the picture. No ribbon (the faction band), no crown, no
	// icons, no name. A leader with no picture yet (a placeholder) still shows its name, or it would be a blank card.
	if (card.type === "leader") {
		el.classList.add("leader");
		if (!card.image) {
			const text = part("div", "card-text");
			text.append(part("div", "card-name", card.name));
			el.append(text);
		}
		cardOf.set(el, card);
		return el;
	}
	const ribbon = part("div", "card-ribbon");
	if (card.type === "unit") {
		const badge = part("span", "power-badge", power);
		if (power > card.power) badge.classList.add("up");
		if (power < card.power) badge.classList.add("down");
		ribbon.append(badge);
		const rowIcon = card.ability === "agile" ? AGILE_ROW_ICON : ROW_ICONS[card.row];
		ribbon.append(iconBadge("row-badge", rowIcon, "?"));
	} else if (card.type === "special") {
		el.classList.add("special"); // no ribbon cloth behind its icon, like Gwent's special cards (css/card.css)
	}
	// Leaders show no ability icon, like Gwent's (2026-11-29): their ability is explained in words instead (the card
	// view, the codex, the leader's ability window).
	if (card.ability && card.type !== "leader") {
		const placeholder = ABILITY_PLACEHOLDERS[card.ability] || "★";
		if (card.type === "special") ribbon.append(iconBadge("special-badge", SPECIAL_ICONS[card.ability], placeholder));
		else ribbon.append(iconBadge("ability-badge", ABILITY_ICONS[card.ability], placeholder));
	}
	// Lovers (v1.1) next to a main ability (Abla): a second ability badge under the first.
	if (card.type === "unit" && card.lover && card.ability !== "lovers") {
		ribbon.append(iconBadge("ability-badge", ABILITY_ICONS.lovers, ABILITY_PLACEHOLDERS.lovers));
	}

	// Name and quote at the bottom (small cards hide the quote).
	const text = part("div", "card-text");
	text.append(part("div", "card-name", card.name));
	if (card.quote) text.append(part("div", "card-quote", `"${card.quote}"`));

	if (ABILITY_ICONS[card.ability] === false) el.append(text); // no ribbon, no icons
	else el.append(ribbon, text);
	cardOf.set(el, card);
	return el;
}

// THE BACK OF A CARD: what you see of a card you're not allowed to look at (the opponent's hand), or of one
// flying face down out of a deck. It keeps the card's uid, so the animations can follow it, and the owner's
// faction, which picks its color and emblem (css/factions.css). It doesn't know anything else about its card:
// getCardData gives nothing for it, so a right-click on it shows nothing.
export function createCardBack(uid, faction) {
	const el = document.createElement("div");
	el.className = "card card-back";
	if (uid !== null) el.dataset.uid = uid;
	el.dataset.faction = faction;
	return el;
}

// A round badge showing an icon file from assets/icons/, or the placeholder while there's no file.
function iconBadge(className, iconFile, placeholder) {
	if (!iconFile) return part("span", className, placeholder);
	const badge = part("span", `${className} has-icon`);
	badge.style.backgroundImage = `url("assets/icons/${iconFile}")`;
	return badge;
}

// One piece of a card: an element with a class and some text.
function part(tag, className, text = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
