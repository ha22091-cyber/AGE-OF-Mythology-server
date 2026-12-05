// WRITE YOUR CARDS HERE. Every card is a block with the same fields in the same order.
// To add a card: copy a block, give it a new id, change the values. Leave a field empty ("") when it doesn't apply.
// create-card.js checks every card when the game loads (mistakes show in the Console, F12).
// The full guide (every field, type, row, faction and ability): docs/cards-guide.md
//   name     what players see
//   faction  a faction id from factions.js: "mesopotamia", "arabs", "monsters" or "kurds".
//            Or "neutral": the card belongs to no faction, and every faction's deck can use it
//   type     "unit" (goes on a row), "leader" (leader slot) or "special" (weather and the horn)
//   row      "close", "ranged" or "siege": the row it goes in (this picks its row icon). Empty for leaders and specials
//   power    a number, like 5. Empty for leaders and specials
//   ability  an ability id from abilities.js (this picks its ability icon), or empty
//   group    cards with the same group are "related": Summon brings them all, e.g. "ghouls". Each member of a
//            Summon group is its own card with 1 copy, named "Group - Name", like "Ghoul - Qutrub" (docs/cards-guide.md)
//   image    the picture's file name in assets/sm/, e.g. "archer.jpg": 420 x 600 (7:10, the card's shape), small
//            letters and _ (no spaces)
//   count    how many copies the player owns: the most they can put in one deck (the deck builder shows it under
//            each card). A whole number for units and specials, empty for leaders. 0 = nobody owns it: only an
//            ability brings it into a match (the card an Avenger calls, a Mimic's true form)
//   quote    a short line under the name in the card view
// Two more fields, only on the cards whose ability needs them (write them after quote):
//   summons         Avenger: the id of the card that takes its place, e.g. summons: "anqa"
//   lover           Lovers (v1.1): the id of its partner card, e.g. lover: "abla" (the partner names it back)
//   transformsInto  Mimic: the id of its true form, e.g. transformsInto: "ghoul_unveiled"
//   onlyFor         a NEUTRAL card only some factions may use, e.g. onlyFor: ["arabs", "kurds"] (the placeholders)
//
// CLEANED UP ON 2026-11-20: most cards without a picture are gone (Falconer, Informant, the buff units, the
// Ghouls, Shield Brother, Hakim, Qareen, Desert Rider, Anqa's Egg and the Anqa, Blood Moon, Scorch, War Horn,
// Sunstroke: back since 2026-12-04 with a picture). Every ABILITY is still in abilities.js: give one to a new card and it works again.
// The few PLACEHOLDERS left (no picture: Archer x3, the leader Shahryar; Camel Rider, Roc, Catapult, Ifrit, Desert
// Stranger and Ghoul Unveiled were deleted 2026-12-02 (Hamza)) are there so every faction still has the 22 units a deck needs. Replace them with
// your own cards as you make them. Since 2026-12-01 (Hamza) the unit placeholders are only for Arabs and Kurds
// (onlyFor): Old Mesopotamia and Monsters have 22 units of their own. Since 2026-12-02 the Kurds too (24), so the
// placeholders are only for the Arabs. When the Arabs have 22 of their own, delete them.

// The three rows a unit can go in. Other files use this list instead of writing their own.
export const ROWS = ["close", "ranged", "siege"];

export const CARDS = {
	// ---------- NEUTRAL UNITS: every faction can use them ----------
	// The placeholder Archer (no picture) was removed on 2026-12-05 (Hamza): every faction has 22 units of its own now.
	// GESHTINANNA (2026-12-03, Hamza: the freeze ability, "for all characters"): Dumuzi's sister, who takes his place in
	// the underworld for half of every year. NEUTRAL: every faction may use her. Hailstorm (freeze, Hamza's pick
	// 2026-12-03): every unit now on the ranged and siege rows, on both sides, freezes to power 1. PLACEHOLDER PICTURE: Frederic Leighton, "The Return of Persephone" (1891),
	// public domain (the Greek story of the same kind); replace with a Mesopotamian painting when there is one.
	geshtinanna: {
		name: "Geshtinanna",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 3,
		ability: "freeze",
		group: "",
		image: "geshtinanna.jpg",
		count: 1,
		quote: "Half the year I am below. Feel how cold it gets.",
	},
	// ---------- OLD MESOPOTAMIA ----------
	// THE SPEARMEN (2026-12-01, Hamza: "defensive more than aggressive"): BUFF, every other unit in their row counts +1.
	AssyrinSpearman:{
		name:"spearnabenfetry",
		faction: "mesopotamia",
		type: "unit",
		row:"close",
		power: 1,
		ability: "buff",
		group: "",
		image: "assyrian_spearman.jpg",
		count: 2,
		quote: "Lock the shields, level the spears—we shatter every line like clay.",

	} ,
	sumerian_spearmen: {
		name: "Sumerian Spearmen",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 3,
		ability: "buff",
		group: "",
		image: "sumerian_spearmen.jpg",
		count: 5,
		quote: "Shields locked, spears raised—the wall of Lagash never breaks.",
	},
	sumerian_war_chariots: {
		name: "Sumerian War Chariots",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 6,
		ability: "",
		group: "",
		image: "sumerian_war_chariots.jpg",
		count: 3,
		quote: "Wood, bronze, and charging hooves—nothing stands before the battle wagon.",
	},
	// The Assyrian archer and his shield-bearer: they fought in pairs, one shooting, one covering him.
	assyrian_archer: {
		name: "Assyrian Archer",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "bond", // Tight Bond (Hamza 2026-12-02): both archers in the ranged row count double each (4 -> 8)
		group: "assyrian_archers",
		image: "assyrian_archer.jpg",
		count: 3,
		quote: "Behind his shield, I never miss.",
	},
	// AGILE: the rider with a spear and a bow, so he fits the close-combat row or the ranged row.
	assyrian_horseman: {
		name: "Assyrian Horseman",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 5,
		ability: "agile",
		group: "",
		image: "assyrian_horseman.jpg",
		count: 3,
		quote: "The spear for the charge, the bow for the chase.",
	},
	// ENKIDU, the Wildman: starts as an 8-power unit; when awakened by Ninkasi's Beer,
	// he becomes Legendary (Power 12, immune to weather, Scorch, buffs, horns, and targeting).
	enkidu: {
		name: "Enkidu",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 8,
		ability: "mimic",
		group: "",
		image: "enkidu.jpg",
		count: 1,
		quote: "Raised among the wild gazelles, waiting for the cup that wakes the hero.",
		transformsInto: "enkidu_awakened",
	},
	// Brought only by awakening Enkidu with Ninkasi's Beer: count 0, Legendary.
	enkidu_awakened: {
		name: "Enkidu - Awakened",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 12,
		ability: "",
		group: "",
		image: "enkidu.jpg",
		count: 0,
		quote: "He drank seven jugs of beer, washed the wildness away, and stood equal to a king.",
		legendary: true,
	},
	// SARGON THE GREAT (Card Book, 2026-12-01): a LEGENDARY hero with ROYAL COMMAND: the unit right beside him on each
	// side of his row counts +2 (abilities.js). Legendary: weather, Scorch, buffs, horns and targeting don't touch him.
	sargon_the_great: {
		name: "Sargon the Great",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 10,
		ability: "royal_command",
		group: "",
		image: "sargon_the_great.jpg",
		count: 1,
		quote: "I am Sargon, the mighty king, king of Akkad. Let any king who comes after me do what I have done.",
		legendary: true,
	},
	// ASSYRIAN SLINGER (Card Book, 2026-12-01): a plain ranged unit.
	assyrian_slinger: {
		name: "Assyrian Slinger",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "assyrian_slinger.jpg",
		count: 3,
		quote: "No arrows left? The riverbed is full of stones.",
	},
	assyrian_royal_archers: {
		name: "Assyrian Royal Archers",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 3,
		ability: "",
		group: "",
		image: "assyrian_royal_archers.jpg",
		count: 3,
		quote: "Hold the bow steady—when the king raises his hand, the sky turns dark with iron.",
	},
	// ZIGGURAT BUILDERS (Card Book, 2026-12-01): BUFF: every other unit in its Siege row counts +1, even in bad weather.
	ziggurat_builders: {
		name: "Ziggurat Builders",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 3,
		ability: "buff",
		group: "",
		image: "ziggurat_builders.jpg",
		count: 3,
		quote: "One brick is nothing. A million bricks reach the gods.",
	},
	// NINEVEH SCRIBES (Hamza, 2026-12-01): DRAW: when you play this card, you draw one card from your deck.
	// Picture: Hamza's scribe with a clay tablet among the shelves of the library (assets/sm/nineveh_scribes.jpg).
	nineveh_scribes: {
		name: "Nineveh Scribes",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 3,
		ability: "draw",
		group: "",
		image: "nineveh_scribes.jpg",
		count: 2,
		quote: "Every war is won twice: once on the field, once on the clay.",
	},
	// AVENGER (2026-11-28, like Gwent's Cow and Chort): a weak fish of the rivers. When it leaves the board (the end of
	// a round, burned by Scorch, sacrificed for a wish) the Kulullû takes its place on the board, and stays for the
	// next round. In the codex, a button flips the card to its other side, the Kulullû.
	fish: {
		name: "Fish",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 2,
		ability: "avenger",
		group: "",
		image: "fish.jpg",
		count: 1,
		quote: "Fish Fish",
		summons: "kulullu", // the card that takes its place
	},
	// THE KULULLÛ, the Fish-Man of Babylonian myth: brought only by the Fish (count 0, nobody can put it in a deck).
	kulullu: {
		name: "Kulullû",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 8,
		ability: "",
		group: "",
		image: "kulullu.jpg",
		count: 0,
		quote: "Tiamat made me to destroy. Marduk taught me to guard.",
	},

	// THE BĀRÛ DIVINER (Card Book, 2026-11-29, put back 2026-11-30): a SPY. He goes to your opponent's siege row
	// (his 2 power counts for them) and you draw 2 cards.
	baru_diviner: {
		name: "Bārû Diviner",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 2,
		ability: "spy",
		group: "",
		image: "baru_diviner.jpg",
		count: 1,
		quote: "The liver has spoken. Your king's plans are no longer his own.",
	},
	// LAMASSU - GATE GUARDIAN (Card Book, 2026-11-30): no ability. Its strength is its power: 12.
	lamassu_guardian: {
		name: "Lamassu - Gate Guardian",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 12,
		ability: "",
		group: "",
		image: "lamassu_guardian.jpg",
		count: 1,
		quote: "No evil passes the gate while I stand.",
	},
	babylonian_gatekeepers: {
		name: "Babylonian Gatekeepers",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 4,
		ability: "bond",
		group: "babylonian_gatekeepers",
		image: "babylonian_gatekeepers.jpg",
		count: 3,
		quote: "Stand before the blue bricks of Babylon—only those with the king's seal pass.",
	},

	// THE WATER OF LIFE (changed 2026-11-29, was a special card): now a Mesopotamian unit with 2 power and
	// RESURRECTION (Gwent's Medic): when you play it, you pick one unit from your discard pile and it comes back.
	// From the Sumerian myth where the water of life wakes the goddess Inanna in the underworld. No picture yet.
	// THE GREAT GODS (2026-12-02, Hamza, from his "Mesopotamia Cards and Abilities" file). Anu, Enlil and Enki get NEW
	// abilities (Hamza's picks): Anu = Divine Triad, Enlil = Call the Storm, Enki = Clear the Skies. Shamash: Reveal
	// (one card only).
	anu: {
		name: "Anu",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 5,
		ability: "triad",
		group: "",
		image: "anu.jpg",
		count: 1,
		quote: "The sky is his crown; the gods sit at his feet.",
	},
	enlil: {
		name: "Enlil",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 4,
		ability: "call_storm",
		group: "",
		image: "enlil.jpg",
		count: 1,
		quote: "When Enlil frowns, the wind tears the reeds from the marsh.",
	},
	enki: {
		name: "Enki",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "clear_skies",
		group: "",
		image: "enki.jpg",
		count: 1,
		quote: "Sweet water from the deep, and a trick for every trouble.",
	},
	shamash: {
		name: "Shamash",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "reveal",
		group: "",
		image: "shamash.jpg",
		count: 1,
		quote: "Nothing hides from the sun. Not even the cards in your hand.",
	},
	// MUŠḪUŠŠU (2026-12-02, Hamza): the dragon of the Ishtar Gate. A legendary unit with no ability: just strong.
	mushussu: {
		name: "Mušḫuššu",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 10,
		ability: "",
		group: "",
		image: "mushussu_head.jpg",
		count: 1,
		quote: "Scales of a serpent, claws of an eagle, the gate's own fury.",
		legendary: true,
	},
	// HAMMURABI (2026-12-02, Hamza, from his Mesopotamia Word file: "The Lawgiver", power 8). Legendary, with
	// An Eye for an Eye (Hamza's pick, 2026-12-02). Picture: the Word file's painting (image1).
	hammurabi: {
		name: "Hammurabi",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 8,
		ability: "eye",
		group: "",
		image: "hammurabi.jpg",
		count: 1,
		quote: "So that the strong may not oppress the weak.",
		legendary: true,
	},
	// DAYYĀLU SCOUTS (2026-12-02, Hamza's pick): the second new spy. Picture (2026-12-04, Hamza's): a hooded Assyrian
	// scout on a cliff watching an enemy city, a lamassu relief behind him (already 7:10, scaled to 420 x 600).
	dayyalu: {
		name: "Dayyālu Scouts",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 2,
		ability: "spy",
		group: "",
		image: "dayyalu.jpg",
		count: 1,
		quote: "The king's eyes walk in the enemy's camp tonight.",
	},
	// EA-NASIR (2026-12-02, Hamza): the copper scammer of Ur, a spy with high power. The picture is the real
	// complaint tablet Nanni wrote to him (British Museum). The quote is Nanni's own words from that tablet.
	ea_nasir: {
		name: "Ea-nasir",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 5,
		ability: "spy",
		group: "",
		image: "ea_nasir_statue.jpg",
		count: 1,
		quote: "\"What do you take me for, that you treat somebody like me with such contempt?\" (Nanni)",
	},
	// Picture (2026-12-02): Ishtar, a colour plate from Donald Mackenzie's "Myths and Legends of Babylonia and
	// Assyria" (1916), public domain. In the myth, Ishtar is brought back to life with the water of life.
	water_of_life: {
		name: "Water of Life",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 2,
		ability: "resurrection",
		group: "",
		image: "water_of_life.jpg",
		count: 2,
		quote: "One drop, and what slept in the clay remembers it was alive.",
	},
	// NINKASI'S BEER (2026-11-29): takes the old Water of Life's job. A Mesopotamian special card: pick one of your
	// rows, and EVERY card there that needs activation is activated (a Desert Stranger becomes the Ghoul Unveiled).
	// Picture: Hamza's Sumerian beer goblet with reed straws (assets/sm/ninkasi_beer.jpg).
	ninkasi_beer: {
		name: "Ninkasi's Beer",
		faction: "mesopotamia",
		type: "special",
		row: "",
		power: "",
		ability: "transform",
		group: "",
		image: "ninkasi_beer.jpg",
		count: 2,
		quote: "Drink, and wake: Ninkasi pours for the brave.",
	},

	// THE SIEGE ENGINE OF ASHURNASIRPAL (2026-12-03, Hamza: "the weird siege machine", a legendary siege unit): the
	// Assyrian six-wheeled battering ram with an archers' turret. No ability: raw power. Picture: the wall relief from
	// Nimrud (British Museum), a public-domain photo, toned warm and cropped to 7:10.
	// 2026-12-04 (Hamza): NOT legendary anymore, a normal card with 3 copies, and his new picture: a painting of an
	// Assyrian siege tower at a city wall (the siege tower cropped to 7:10; the old relief is still in assets/sm/).
	// Same day: power 10 → 8 (Hamza: with 3 copies, 10 was too strong). Later the same day, Hamza's new picture: a
	// painting of a domed Assyrian siege tower at a city wall (cropped to 7:10, assyrian_siege_engine_tower.jpg).
	assyrian_siege_engine: {
		name: "Siege Engine of Ashurnasirpal",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "",
		group: "",
		image: "assyrian_siege_engine_tower.jpg",
		count: 3,
		quote: "No wall has answered me twice.",
	},
	// TOWER ARCHERS (Hamza 2026-12-04): the archers who shoot from behind the siege tower, to cover the men pushing it.
	// BUFF on the siege row: every other unit there counts +1, even in bad weather, so they make the Siege Engines
	// stronger. Picture: cut from Hamza's painting of the Assyrian siege (only the archers under the tower).
	// Power 3 and 2 copies: Claude's pick, change freely.
	assyrian_tower_archers: {
		name: "Tower Archers",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 3,
		ability: "buff",
		group: "",
		image: "assyrian_tower_archers.jpg",
		count: 2,
		quote: "Push the tower. We'll keep their heads down.",
	},
	// THE ASSYRIAN SIEGE TOWER (2026-12-03, Hamza: a normal siege unit, picture from the reference files).
	// PLACEHOLDER PICTURE: Witcher art (realms_reinforced_tower), replace before publishing.
	assyrian_siege_tower: {
		name: "Assyrian Siege Tower",
		faction: "mesopotamia",
		type: "unit",
		row: "siege",
		power: 6,
		ability: "",
		group: "",
		image: "assyrian_siege_tower.jpg",
		count: 1,
		quote: "From up here, their walls are just a floor.",
	},
	// ---------- ARABS ----------
	// HASSAN-I SABBAH (Card Book, 2026-11-30): a SPY. He goes to your opponent's close row (his 3 power counts for
	// them) and you draw 2 cards.
	hassan_i_sabbah: {
		name: "Hassan-i Sabbah",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 3,
		ability: "spy",
		group: "",
		image: "hassan_i_sabbah.jpg",
		count: 1,
		quote: "Nothing is true; everything is permitted.",
	},
	// THE LOVERS (v1.1, Hamza 2026-11-30): Antarah ibn Shaddad and Abla. Each has lover: the other's id. While both
	// are on your side of the board, both count double (abilities.js, Lovers). Pictures: Hamza will send them.
	antarah: {
		name: "Antarah ibn Shaddad",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 4,
		ability: "lovers", // no ability of his own: only the Lovers side ability
		lover: "abla",
		group: "",
		image: "antarah.jpg",
		count: 1,
		quote: "I remembered you while the spears drank from me.",
	},
	abla: {
		name: "Abla",
		faction: "arabs",
		type: "unit",
		row: "siege",
		power: 4,
		ability: "resurrection", // her own ability; Lovers comes with the lover field
		lover: "antarah",
		group: "",
		image: "abla.jpg", // 2026-12-03, Hamza's pick: Sophie Anderson's painting "Scheherazade" (public domain)
		count: 1,
		quote: "Ride home, Antarah. The tribe will sing your name.",
	},
	war_elephant: {
		name: "War Elephant",
		faction: "arabs",
		type: "unit",
		row: "siege",
		power: 10,
		ability: "",
		group: "",
		image: "war_elephant.jpg",
		count: 1,
		quote: "A walking fortress with a wooden tower on its back—no gate holds when it charges.",
	},
	// ABU NUWAS (Hamza 2026-11-29, art 2026-12-02): the Baghdad night poet, the Arabs' Dandelion: the other units in
	// his row count double (muse, like Oraib). Picture: Hamza's Gemini painting.
	abu_nuwas: {
		name: "Abu Nuwas",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 2,
		ability: "muse",
		group: "",
		image: "abu_nuwas.jpg",
		count: 1,
		quote: "Leave the ruined camps to the old poets. Sing me the city at night.",
	},
	// LAYLA, THE COURT SINGER (2026-12-02, Hamza; was "Oraib" until 2026-12-03, Hamza: "should be now called Layla, and
	// it doesn't have anything to do with the Majnun card"). Song of the Court = Gwent's Dandelion. The card id stays
	// "oraib" so saved decks keep her. PLACEHOLDER PICTURE: Witcher art, replace before publishing.
	oraib: {
		name: "Layla",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 2,
		ability: "muse",
		group: "",
		image: "oraib.jpg",
		count: 1,
		quote: "Tune the oud, and let the whole hall forget the war for one song.",
	},
	// THE SIEGE ENGINES (2026-12-02, Hamza): from the Gwent reference (Northern Realms Trebuchet and Catapult).
	// PLACEHOLDER PICTURES: Witcher art, replace before publishing. Each copy picks one of the two pictures.
	// MANJANIQ: the Arab counterweight trebuchet. 3 copies, same power, no ability.
	manjaniq: {
		name: "Manjaniq",
		faction: "arabs",
		type: "unit",
		row: "siege",
		power: 6,
		ability: "",
		group: "",
		image: "manjaniq_1.jpg",
		count: 3,
		quote: "Pull the ropes together, and the stone flies over the wall.",
		images: ["manjaniq_1.jpg", "manjaniq_2.jpg"],
	},
	// ARRADA: the lighter Arab stone-thrower. Bond (Gwent's Tight Bond): two in the same row count double each.
	arrada: {
		name: "Arrada Catapult",
		faction: "arabs",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "bond",
		group: "arradas",
		image: "arrada_1.jpg",
		count: 3,
		quote: "One cracks the wall. Two bring it down.",
		images: ["arrada_1.jpg", "arrada_2.jpg"],
	},
	// THREE NEW ARABS UNITS (2026-12-02, Hamza picked the pictures, Claude the names). PLACEHOLDER PICTURES: Witcher art,
	// replace before publishing (the Witcher flags were cropped off the Lancers).
	// CAMEL ARCHER: a plain unit, no ability.
	camel_archer: {
		name: "Bedouin Camel Archer",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "camel_archer.jpg",
		count: 3,
		quote: "The hawk sees them first. My arrow reaches them first.",
	},
	// LANCERS OF AL-HIRA: Bond (Tight Bond), like the Arrada: in the same row they count double each, triple for three.
	hira_lancers: {
		name: "Lancers of al-Hira",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 5,
		ability: "bond",
		group: "hira_lancers",
		image: "hira_lancers.jpg",
		count: 3,
		quote: "The river guards our backs. The lance guards the rest.",
	},
	// DESERT SCOUT: a Spy (Hamza: "kind of a scout, so a spy ability could work"). Low power: it goes to the enemy.
	desert_scout: {
		name: "Desert Scout",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 2,
		ability: "spy",
		group: "",
		image: "desert_scout.jpg",
		count: 1,
		quote: "I counted their fires. Now count your blessings.",
	},
	// THE ROC (2026-12-02, Hamza): the giant bird of Sindbad's voyages. Not evil, so an Arabs unit, not a Monster.
	// A normal card (not legendary). Agile: it flies, so you choose close-combat or ranged. Picture: Edmund Dulac's
	// Sindbad plate (1914, public domain), cropped to 7:10.
	roc: {
		name: "The Roc",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 6,
		ability: "agile",
		group: "",
		image: "roc.jpg",
		count: 1,
		quote: "Its egg was a white dome, and its shadow hid the sun.",
	},
	// BAHAMUT (2026-12-03, back from the codex): the giant fish that carries the world, from Arabic cosmology. Not
	// evil, so an Arabs unit (Hamza, 2026-11-29), not a Monster. Stats from the old codex sample (siege 9, no ability).
	// Picture: the world-stack page of a Wonders of Creation manuscript (PR FILE\...\monsters\Bahamut.jpg).
	bahamut: {
		name: "Bahamut",
		faction: "arabs",
		type: "unit",
		row: "siege",
		power: 9,
		ability: "",
		group: "",
		image: "bahamut.jpg",
		count: 1,
		quote: "The world rests on its back. For now.",
	},
	// THE JINNI OF THE RING (2026-12-03, Hamza): the ring's servant from Aladdin's tale. Hamza: "make him bring a unit
	// from the desired pile" = Resurrection (a unit from your discard pile is played at once). Picture: Hamza's,
	// fan art of a lamp genie: PLACEHOLDER, replace before publishing.
	jinni_of_the_ring: {
		name: "The Jinni of the Ring",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 4,
		ability: "resurrection",
		group: "",
		image: "jinni_of_the_ring.jpg",
		count: 1,
		quote: "Ask, master. The ring has called, and I have come.",
	},
	// JA'FAR THE VIZIER (2026-12-03, Hamza): Harun al-Rashid's vizier in the Arabian Nights. Power only for now (Hamza
	// will pick an ability later). Picture: Hamza's, fan art of a film vizier with the artist's signature: PLACEHOLDER,
	// replace before publishing.
	jafar_vizier: {
		name: "Ja'far the Vizier",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 5,
		ability: "",
		group: "",
		image: "jafar_vizier.jpg",
		count: 1,
		quote: "Three days, my caliph, and the thief will be found. Or my head is yours.",
	},
	// THE FIVE FROM HAMZA'S "arab short" FILE (2026-12-05). Pictures: the ones in his file, cut to 420x600.
	// AL-ZIR SALIM: Vow of Vengeance, the ability from the file (abilities.js, vow). Not legendary (Hamza agreed).
	al_zir_salim: {
		name: "Al-Zir Salim",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 7,
		ability: "vow",
		group: "",
		image: "al_zir_salim.jpg",
		count: 1,
		quote: "A brother's blood does not dry in the sand until the oath is paid.",
	},
	// ABU FANUS: Hamza dropped the file's ability ("Deceptive Lantern") and asked for one we already have that fits:
	// Paralyse, like Al-Jathoom. The traveller who follows his light is lost: one enemy unit counts 0.
	abu_fanus: {
		name: "Abu Fanus",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "paralyze",
		group: "",
		image: "abu_fanus.jpg",
		count: 1,
		quote: "Follow the light in the dunes, and you will never find the road again.",
	},
	// THE PHOENIX (2026-12-05, Hamza: a legendary Arabs creature with the revive ability, the heart icon). The Arab
	// 'Anqa. Row and power are Claude's suggestion (ranged 8), to confirm with Hamza. Picture: Hamza's, 420x600.
	phoenix: {
		name: "The Phoenix",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 8,
		ability: "resurrection",
		group: "",
		image: "phoenix.jpg",
		count: 1,
		quote: "From my own ashes I rise, and I do not rise alone.",
		legendary: true,
	},
	// BAHLOL and IBN BATTUTA: plain spies (Hamza: "just a normal spy"). Ibn Battuta's power is 4 (Hamza), not the file's 2.
	bahlol: {
		name: "Bahlol",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 2,
		ability: "spy",
		group: "",
		image: "bahlol.jpg",
		count: 1,
		quote: "Even the sharpest ear misses the truth spoken in jest.",
	},
	ibn_battuta: {
		name: "Ibn Battuta",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 4,
		ability: "spy",
		group: "",
		image: "ibn_battuta.jpg",
		count: 1,
		quote: "Traveling leaves you speechless, then turns you into a storyteller.",
	},
	// HOUSE OF WISDOM (2026-12-02, Hamza's own drawing): a special card. Library of the World: draw 2, throw 1 away.
	house_of_wisdom: {
		name: "House of Wisdom",
		faction: "arabs",
		type: "special",
		row: "",
		power: "",
		ability: "library",
		group: "",
		image: "house_of_wisdom.jpg",
		count: 2,
		quote: "Every book in the world, copied by candlelight in Baghdad.",
	},

	// ---------- MONSTERS ----------
	// THE BURDEN (Sindbad's Old Man of the Sea): he climbs on a unit on the opponent's close-combat row, and it loses
	// 1 power at the start of each of their turns.
	old_man_of_the_sea: {
		name: "Old Man of the Sea",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "burden",
		group: "",
		image: "old_man_of_the_sea.jpg", // Sindbad carrying the Old Man of the Sea
		count: 1,
		quote: "Carry me across the stream, kind traveller. Just this once.",
	},
	// TANTAL - OF THE MARSHES: a legendary shapeshifter of the southern Iraqi marshes (power 5, immune to weather,
	// Scorch, buffs, horns, and targeting abilities; uses Shapeshift on EITHER discard pile while keeping Legendary immunity).
	tantal_of_the_marshes: {
		name: "Tantal - of the Marshes",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 5,
		ability: "shapeshift",
		group: "",
		image: "tantal_of_the_marshes_2.jpg",
		count: 1,
		quote: "Look away for one heartbeat, and the reeds wear a different face.",
		legendary: true,
		images: [
			"tantal_of_the_marshes_1.jpg",
			"tantal_of_the_marshes_2.jpg",
			"tantal_of_the_marshes_3.jpg",
			"tantal_of_the_marshes_4.jpg",
		],
	},
	// SI'LA: Monsters' non-legendary shapeshifter (Shapeshift — transforms into a unit from your opponent's board with +2 power).
	// Story in lore.js (silat).
	silat: {
		name: "Si'la",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "shapeshift",
		group: "",
		image: "silat.jpg",
		count: 1,
		quote: "No mirror knows her true face; even the dead lend her their shadow.",
	},
	// AL-SA'LUWA: Graverobber — steals a unit from your opponent's discard pile and plays it on your side at once.
	// Picture (2026-12-02): Hamza's black-and-white drawing of a wolf-like beast (PLACEHOLDER, replace before publishing).
	al_saluwa: {
		name: "Al-Sa'luwa",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "graverobber",
		group: "",
		image: "al_saluwa.jpg",
		count: 1,
		quote: "Why wake your own dead when theirs still remember how to fight?",
	},
	// MOUTH OF KUR (2026-12-02, Hamza): Monsters unit, close 6, with Gwent's Scorch: when played, the strongest unit on
	// the whole board is destroyed (both sides, legendaries safe). 1 copy.
	// Picture: Hamza's black-and-white drawing of a mass of demons (PLACEHOLDER, replace before publishing).
	mouth_of_kur: {
		name: "Mouth of Kur",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "kur",
		group: "",
		image: "mouth_of_kur.jpg",
		count: 1,
		quote: "The mountain opens its mouth, and the land of no return is hungry.",
	},
	// EDIMMU (Card Book, 2026-11-30): the restless ghost of the unburied dead. POSSESSED: pick a unit on your
	// opponent's side, it loses half its power and the Edimmu gains that half.
	edimmu: {
		name: "Edimmu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "possess",
		group: "",
		image: "edimmu.jpg",
		count: 1,
		quote: "You forgot my grave. Now I will borrow your body.",
	},
	// ALU: faceless shadow-demon of Mesopotamian folklore that smothers its prey and drains their strength (Possessed).
	alu: {
		name: "Alu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "possess",
		group: "",
		image: "alu.jpg",
		count: 1,
		quote: "No face, no voice—only a shadow over your chest while your strength drains away.",
	},
	// GHOUL - CORPSE EATER (Card Book, 2026-11-30): CORPSE EATER. Pick a unit with an ability in your opponent's
	// discard pile: the Ghoul copies that ability and uses it at once, keeping its own power (4) and row. The eaten
	// card is removed from the game. Not part of the Ghoul Pack (no group).
	ghoul_corpse_eater: {
		name: "Ghoul - Corpse Eater",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 4,
		ability: "corpse_eater",
		group: "",
		image: "ghoul_corpse_eater.jpg",
		count: 1,
		quote: "The dead keep their gifts. I only have to chew.",
	},
	girtablilu: {
		name: "Girtablilu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "",
		group: "",
		image: "girtablilu.jpg",
		count: 4,
		quote: "Their gaze is death; their terror guards the mountain gate of the rising sun.",
	},
	humbaba: {
		name: "Humbaba",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "",
		group: "",
		image: "humbaba.jpg",
		count: 1,
		quote: "His roar is the flood, his mouth is fire, and his breath is death among the cedars.",
	},
	// THE GHOUL PACK: playing one calls the rest from your hand and deck (Pack). When all 4 are on your board
	// together, each counts double (2 -> 4, 16 total); if even one is missing, none get the buff.
	ghoul_scavenger: {
		name: "Ghoul - Scavenger",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "pack",
		group: "ghouls",
		image: "ghoul_scavenger.jpg",
		count: 1,
		quote: "First to gnaw the bone, first to call the pack.",
	},
	ghoul_stalker: {
		name: "Ghoul - Stalker",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "pack",
		group: "ghouls",
		image: "ghoul_stalker.jpg",
		count: 1,
		quote: "A lantern of hunger burning behind cracked ribs.",
	},
	ghoul_ravager: {
		name: "Ghoul - Ravager",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "pack",
		group: "ghouls",
		image: "ghoul_ravager.jpg",
		count: 1,
		quote: "From the rafters and shadows, it drops on the straggler.",
	},
	ghoul_hunter: {
		name: "Ghoul - Hunter",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "pack",
		group: "ghouls",
		image: "ghoul_hunter.jpg",
		count: 1,
		quote: "One shadow in the dunes is a warning; four shadows mean the feast has begun.",
	},
	// SHADOW GHOUL: Bond (x3 copies). Play them together on your close-combat row to multiply their power (3 -> 6/6 -> 9/9/9).
	shadow_ghoul: {
		name: "Shadow Ghoul",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "bond",
		group: "shadow_ghouls",
		image: "shadow_ghoul.jpg",
		count: 3,
		quote: "One eyes you through the mist; three tear the night apart.",
	},
	// THE WOLVES (2026-12-02, Hamza): taken from the Gwent reference (Toussaint "Wolves", Muster). Playing one calls
	// the other out of your hand and deck (Summon). PLACEHOLDER PICTURES: Witcher art, replace before publishing.
	wolf_howler: {
		name: "Wolf - Howler",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "summon",
		group: "wolves",
		image: "wolf_howler.jpg",
		count: 1,
		quote: "One howl in the wadi, and the second answers.",
	},
	wolf_prowler: {
		name: "Wolf - Prowler",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "summon",
		group: "wolves",
		image: "wolf_prowler.jpg",
		count: 1,
		quote: "While the dogs chase his brother, he is already among the sheep.",
	},

	// ---------- THE GODS (2026-12-01): the gods from the Jinn and Monsters list in "Card Suggestions" (List 1,
	// Ancient Iraq), not its demons and beasts. Row and power from that list. ability is empty ON PURPOSE: Hamza
	// gives them their abilities. The gods' ability is ready: ability: "pantheon" (gods count double, triple... on
	// any row, like a Bond across the whole board). No pictures yet (image: "").
	// KINGU: Tiamat's husband and the general of her army; she gave him the Tablet of Destinies.
	kingu: {
		name: "Kingu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "",
		group: "",
		image: "kingu.jpg", // 2026-12-03: Witcher art from the Gwent reference (PLACEHOLDER, replace before publishing): Imlerith
		count: 1,
		quote: "Tiamat gave me the Tablet. Its word is my word.",
	},
	// NAMTAR: the god of fate and death, messenger of Ereshkigal, queen of the underworld.
	// 2026-12-02 (Hamza): legendary, power 9. 2026-12-03: Hamza's new picture (a dark figure holding a black orb, his
	// file "Erra.jpg"; PLACEHOLDER, replace before publishing) and the Scorch ability (kur): the bringer of the sixty
	// diseases burns the strongest unit on the board.
	namtar: {
		name: "Namtar",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 9,
		ability: "kur",
		group: "",
		image: "namtar.jpg",
		count: 1,
		quote: "Sixty sicknesses walk behind me. I only knock.",
		legendary: true,
	},
	// LAMASHTU (2026-12-02, Hamza: legendary; she holds a horn, so a buff, Claude's pick): the demoness of fever who
	// stole newborns. Morale (buff): every OTHER unit in her row counts +1. PLACEHOLDER PICTURE: fan art, replace.
	lamashtu: {
		name: "Lamashtu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "lamashtu.jpg",
		count: 1,
		quote: "Hear my horn, little ones. Mother is coming.",
		legendary: true,
	},
	// UŠUMGALLU, "Great Dragon" (2026-12-02, Hamza: "add it with the ability scourge"): one of Tiamat's eleven monsters.
	// Scorch on a unit (ability "kur", the same as the Mouth of Kur). PLACEHOLDER PICTURE: fan art, replace.
	usumgallu: {
		name: "Ušumgallu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "kur",
		group: "",
		image: "usumgallu.jpg",
		count: 1,
		quote: "Tiamat filled my veins with venom instead of blood.",
	},
	// THREE MORE MONSTERS (2026-12-02, Hamza approved the names). PLACEHOLDER PICTURES: fan art and Witcher art, replace.
	// GALLÛ: the underworld's demon officers. Tight Bond: in the same row they count double each, triple for three.
	gallu: {
		name: "Gallû Demons",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 4,
		ability: "bond",
		group: "gallu",
		image: "gallu.jpg",
		count: 3,
		quote: "We eat no food, we drink no water. We only take.",
	},
	// QUTRUB: the Arab night creature of graveyards and the wild. Graverobber, like Al-Sa'luwa.
	qutrub: {
		name: "Qutrub",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "graverobber",
		group: "",
		image: "qutrub.jpg",
		count: 1,
		quote: "By day I sleep among the tombs. By night I choose a new one.",
	},
	// THE WAQ-WAQ TREE: the tree whose fruits are human heads. Wailing Heads (Hamza 2026-12-02): it curses the
	// opponent's siege row. A normal card (not legendary), so power 5.
	waqwaq_tree: {
		name: "The Waq-Waq Tree",
		faction: "monsters",
		type: "unit",
		row: "siege",
		power: 5,
		ability: "wailing",
		group: "",
		image: "waqwaq_tree.jpg",
		count: 1,
		quote: "Waq! Waq! Waq!",
	},
	// RĀBIṢU, THE LURKER (2026-12-02, Hamza: "spy it is"): a Spy, played on your opponent's side; you draw 2 cards.
	// PLACEHOLDER PICTURE: fan art, replace.
	rabisu: {
		name: "Rābiṣu, the Lurker",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 4,
		ability: "spy",
		group: "",
		image: "rabisu.jpg",
		count: 1,
		quote: "I wait behind your door. I have always waited.",
	},
	// BAŠMU (2026-12-02, Hamza: "Basmo it is"): the horned venomous serpent, one of Tiamat's eleven monsters.
	// No ability yet (Hamza will choose). PLACEHOLDER PICTURE: fan art (ArtStation watermark cropped off), replace.
	basmu: {
		name: "Bašmu",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 6,
		ability: "",
		group: "",
		image: "basmu.jpg",
		count: 1,
		quote: "Tiamat gave me horns, and venom for every one of you.",
	},
	// THREE MORE MONSTERS from Hamza's Witcher pictures (2026-12-02, Hamza approved). PLACEHOLDER PICTURES: Witcher
	// art, replace before publishing.
	// ASAKKU: the demon of sickness that fought Ninurta. Legendary, high power, no ability (Hamza).
	asakku: {
		name: "Asakku",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 10,
		ability: "",
		group: "",
		image: "asakku.jpg",
		count: 1,
		quote: "The fish boil in the rivers when I pass.",
		legendary: true,
	},
	// THE FERRY OF HUMUT-TABAL: the boat of the underworld ferryman. Siege row, Corpse Eater: it carries off a dead
	// card from your discard pile and takes its ability.
	humut_tabal_ferry: {
		name: "The Ferry of Humut-tabal",
		faction: "monsters",
		type: "unit",
		row: "siege",
		power: 5,
		ability: "corpse_eater",
		group: "",
		image: "humut_tabal_ferry.jpg",
		count: 1,
		quote: "Take him away quickly. That is my name, and my only order.",
	},
	// NABBĀSH, THE GRAVE ROBBER (Hamza: "the normal one. You just revive one of the cards"): Resurrection.
	nabbash: {
		name: "Nabbāsh, the Grave Robber",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "resurrection",
		group: "",
		image: "nabbash.jpg",
		count: 1,
		quote: "The dead keep nothing. I keep everything.",
	},
	// AL-JATHOOM (2026-12-03, Hamza): the sleep-paralysis demon of Iraqi and Arab folklore. Paralyse: one enemy unit
	// counts 0 (the Seven-Eyed Bead wakes it and guards against it). Picture (2026-12-03): Henry Fuseli, 'The Nightmare'
	// (1781, public domain): a demon sitting on a sleeper's chest, cropped to 7:10.
	al_jathoom: {
		name: "Al-Jathoom",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "paralyze",
		group: "",
		image: "al_jathoom.jpg",
		count: 1,
		quote: "Lie still. I am only sitting down.",
	},
	// BACK FROM THE CODEX (2026-12-03, Hamza: the Monsters cards that were only in the codex go into the game).
	// Stats from the old codex samples. Nasnas: half a man (Wonders of Creation manuscript page, PR FILE\...\Nasnas.jpg).
	// Marid: the rebellious sea jinni of 'The Fisherman and the Jinni'.
	nasnas: {
		name: "Nasnas",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 3,
		ability: "",
		group: "",
		image: "nasnas.jpg",
		count: 3,
		quote: "Half a body. Twice the hunger.",
	},
	marid: {
		name: "Marid",
		faction: "monsters",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "",
		group: "",
		image: "marid.jpg",
		count: 1,
		quote: "The sea stood up and walked.",
	},
	// MUŠMAḪḪŪ, "the exalted serpent" (2026-12-03, Hamza's river-dragon picture): one of Tiamat's eleven monsters.
	// A normal unit, no ability. PLACEHOLDER PICTURE: Christopher Burdett fan art (watermark cropped off), replace.
	mushmahhu: {
		name: "Mušmaḫḫū",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 7,
		ability: "",
		group: "",
		image: "mushmahhu.jpg",
		count: 1,
		quote: "Seven heads, and every one of them is hungry.",
	},
	// THE SEBETTU, "the Seven": warrior gods, sons of the sky god Anu, who march with Erra. Three cards, one copy each,
	// named "Group - Name" like the Ghouls (no group: their abilities are Hamza's to choose).
	sebettu_first: {
		name: "Sebettu - First",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 3,
		ability: "",
		group: "",
		image: "sebettu_first.jpg", // 2026-12-03: Witcher art from the Gwent reference (PLACEHOLDER, replace before publishing): Eredin
		count: 1,
		quote: "Anu named our fates: be without rival.",
	},
	sebettu_second: {
		name: "Sebettu - Second",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 3,
		ability: "",
		group: "",
		image: "sebettu_second.jpg", // 2026-12-03: Witcher art from the Gwent reference (PLACEHOLDER, replace before publishing): Eredin
		count: 1,
		quote: "Blaze like fire, and the mountains melt.",
	},
	sebettu_third: {
		name: "Sebettu - Third",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 3,
		ability: "",
		group: "",
		image: "sebettu_third.jpg", // 2026-12-03: Witcher art from the Gwent reference (PLACEHOLDER, replace before publishing): Eredin
		count: 1,
		quote: "Where the Seven march, no city sleeps.",
	},

	// ---------- SPECIAL CARDS: no row and no power; their ability is the whole card ----------
	// THE GENIE: a special card with no power. It grants one of three wishes, paid for by sacrificing your own units
	// (the wishes and their costs: WISHES in abilities.js).
	genie: {
		name: "Genie",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "wish",
		group: "",
		image: "genie.jpg",
		count: 3,
		quote: "Three wishes. None of them free.",
	},
	// MAJNOON, "the madman" (2026-11-20): LURED AWAY (abilities.js). Your opponent's weakest unit goes mad and walks
	// over to your side, onto the same row.
	majnoon: {
		name: "Majnoon",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "lure",
		group: "",
		image: "majnoon.jpg",
		count: 1,
		quote: "Do not answer when the wind says your name.",
	},
	// TABLETS OF DESTINY (Card Book #28, 2026-12-02): instant neutral spell. Takes the top 2 cards of your
	// opponent's deck into your hand. Overpowered, so 1 copy only.
	tablets_of_destiny: {
		name: "Tablets of Destiny",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "destiny",
		group: "",
		image: "tablets_of_destiny.jpg",
		count: 1,
		quote: "He who holds the Tablets writes who rules and who obeys.",
	},
	// CLEAR WEATHER (Gwent's Clear Weather): all the weather leaves the board.
	// Picture: bright sun over mountains and a clear blue sky (assets/sm/clear_weather.jpg).
	clear_weather: {
		name: "Clear Weather",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "clear",
		group: "",
		image: "clear_weather.jpg",
		count: 3,
		quote: "The wind dropped, the clouds broke, and the armies saw each other again.",
	},
	// THE SEVEN-EYED BEAD (2026-12-02, Hamza): the Iraqi blue clay charm with seven holes (kharazat umm sabi' 'uyun).
	// A special card: lifts curses from one of your rows (Wailing Heads). Neutral. PLACEHOLDER PICTURE: a
	// photo of a tree hung with blue eye beads, "Nazar Boncuğu (Evil Eye)" by Ugolgeci, Wikimedia Commons,
	// CC BY-SA 4.0 (credit the photographer if it stays; 2026-12-03, Hamza asked for another picture).
	seven_eyed_bead: {
		name: "Seven-Eyed Bead",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "bead",
		group: "",
		image: "seven_eyed_bead.jpg",
		count: 2,
		quote: "Seven eyes to watch the one that envies you.",
	},
	// SINBAD THE SAILOR (2026-12-03, Hamza): a legendary Arabs unit, power 10. Ability: Draw (like the Nineveh
	// Scribes): he comes home from every voyage with treasure, so you draw a card. Picture: Hamza's (made with Gemini).
	sinbad: {
		name: "Sinbad the Sailor",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 10,
		ability: "draw",
		group: "",
		image: "sinbad.jpg",
		count: 1,
		quote: "Seven times I swore never to sail again. Seven times the sea called louder.",
		legendary: true,
	},
	// ZARQA AL-YAMAMA (2026-12-03, Hamza: "we have this card... bring it back and give it an image"): the blue-eyed
	// woman of al-Yamama who could see three days' ride away. Stats from the Arabs card suggestions list (Ranged 6,
	// Reveal: she sees what's coming, so you see some of your opponent's hand). Picture: Frederick Arthur Bridgman,
	// "On the Terrace" (public domain), cropped: a woman on a rooftop watching the distance.
	zarqa_al_yamama: {
		name: "Zarqa al-Yamama",
		faction: "arabs",
		type: "unit",
		row: "ranged",
		power: 6,
		ability: "reveal",
		group: "",
		image: "zarqa_al_yamama.jpg",
		count: 1,
		quote: "I see trees walking towards us. Laugh if you like: they are men.",
	},
	// THE FORTY THIEVES (2026-12-03, Hamza): from Ali Baba's tale. Tight Bond (Hamza: "when you play two of them, the
	// power can increase"): the thieves and their captain share the group "forty_thieves", so together in a row each
	// counts its power times how many of them are there. Pictures (public domain): H. J. Ford's "Open, Sesame!" from
	// Andrew Lang's Arabian Nights (1898), tinted; the captain disguised as an oil merchant, from an old coloured edition.
	forty_thief: {
		name: "One of the Forty Thieves",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 2,
		ability: "bond",
		group: "forty_thieves",
		image: "forty_thieves.jpg",
		count: 4, // Hamza 2026-12-03: 4 thieves
		quote: "Forty riders, one cave, and a door that answers only to a word.",
	},
	thief_captain: {
		name: "Captain of the Forty Thieves",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 4,
		ability: "bond",
		group: "forty_thieves",
		image: "thief_captain.jpg",
		count: 1,
		quote: "Oil for sale! Thirty-eight jars, and not one of them asleep.",
	},
	// ALI BABA (2026-12-03, Hamza: "if you played Alibaba, it will bring the 40 thief"): Summon. He is in the thieves'
	// group, so playing him also plays every thief and the captain from your hand and deck. He isn't a Bond card, so
	// he doesn't multiply them. Picture: J. B. Clark, "Ali Baba at the cave" (public domain), tinted like the thieves.
	ali_baba: {
		name: "Ali Baba",
		faction: "arabs",
		type: "unit",
		row: "close",
		power: 3,
		ability: "summon",
		group: "forty_thieves",
		image: "ali_baba.jpg",
		count: 1,
		quote: "Open, Sesame! And may the rock never learn my name.",
		legendary: true, // Hamza 2026-12-03
	},
	// THE THREE APPLES (2026-12-03, Hamza): a NEUTRAL special card (every faction), from the Arabian Nights tale where
	// Ja'far the Vizier must find a murderer. Since 2026-12-03 (Hamza) it works like Gwent's Scorch: the strongest unit
	// on the board is destroyed (all of them if tied, both sides). Before that it had Doom (a 3-turn countdown); the
	// doom code is still in abilities.js, unused. Picture: Paul Cezanne, "Three Apples" (Barnes Foundation, PD).
	three_apples: {
		name: "The Three Apples",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "scorch",
		group: "",
		image: "three_apples.jpg",
		count: 1,
		quote: "One apple stolen, one lie told, and a life lost by morning.",
	},
	// BLESSING OF INANNA (2026-12-02, Hamza: "as the horn card in The Witcher"): Gwent's Commander's Horn. A special
	// card played in the slot beside one of your rows: every unit in that row counts double (legendary units don't).
	// One horn per row, and not on a row a leader already doubled (Gilgamesh, Ishtar, Salah ad-Din). Neutral: every
	// faction can use it. Renamed "Blessing of Battle" on 2026-12-03 (Hamza: a name that fits all the factions); the id
	// stays inanna_blessing so saved decks still work.
	inanna_blessing: {
		name: "Blessing of Battle",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "horn",
		group: "",
		image: "inanna_blessing.jpg",
		count: 3,
		quote: "Sound the horns and beat the drums: today the weak stand twice as tall.",
	},
	// THE DECOY: neutral, so every faction's deck can use it. It shows no icons at all (card-factory.js).
	decoy: {
		name: "Decoy",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "decoy",
		group: "",
		image: "decoy.jpg",
		count: 3,
		quote: "Straw and an old helmet: from far away, it fights like anyone else.",
	},
	sandstorm: {
		name: "Sandstorm",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "sandstorm",
		group: "",
		image: "sandstorm.jpg",
		count: 3,
		quote: "When the sun drowns in sand, even kings remember the gods.",
	},
	// SUNSTROKE (back on 2026-12-04, Hamza's picture: desert dunes under a blazing sun, cropped to 7:10): the close-row
	// weather. Its ability, icon, Blender animation and sound were already in the game; only the card was missing.
	sunstroke: {
		name: "Sunstroke",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "sunstroke",
		group: "",
		image: "sunstroke.jpg",
		count: 3,
		quote: "At noon even the bravest sword grows too heavy to lift.",
	},
	rain: {
		name: "Rain",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "rain",
		group: "",
		image: "bad_wather.jpg",
		count: 3,
		quote: "Wet ropes, heavy stones, silent catapults.",
	},

	// ---------- LEADERS: one per deck, in the leader slot. Their ability works once per match (docs/rules.md, section 9).
	// No pictures yet. SCHEHERAZADE is the Arabs' leader since 2026-12-01 (Hamza): A THOUSAND AND ONE NIGHTS, choose a
	// row and one of 3 abilities from your deck, and a random unit from your deck with it is played there
	// (abilities.js, tale). SHAHRYAR is an Arabs leader since 2026-12-03 (Hamza: "Shahriyar should be for Arabs").
	scheherazade: {
		name: "Scheherazade",
		faction: "arabs",
		type: "leader",
		row: "",
		power: "",
		ability: "tale",
		group: "",
		image: "scheherazade_2.jpg", // 2026-12-03 (Hamza wanted another): Virginia Frances Sterrett, Arabian Nights (1928, public domain)
		count: "",
		quote: "Shall I tell you one more story?",
	},
	// GILGAMESH (2026-12-02, Hamza): Old Mesopotamia's leader. KING OF URUK: the close combat row counts double for
	// the round, and Enkidu comes out of the deck onto it (abilities.js, king_of_uruk).
	gilgamesh: {
		name: "Gilgamesh",
		faction: "mesopotamia",
		type: "leader",
		row: "",
		power: "",
		ability: "king_of_uruk",
		group: "",
		image: "gilgamesh_leader.jpg", // 2026-12-03: Hamza's new picture (Gilgamesh with his staff and a lamassu)
		count: "",
		quote: "He who saw the deep, the king of Uruk.",
	},
	// ISHTAR (2026-12-02, Hamza): Old Mesopotamia's second leader. CALL TO WAR: choose one of your rows, it counts
	// double until the round ends, like Gwent's Commander's Horn (abilities.js, call_to_war).
	ishtar: {
		name: "Ishtar",
		faction: "mesopotamia",
		type: "leader",
		row: "",
		power: "",
		ability: "call_to_war",
		group: "",
		image: "ishtar.jpg",
		count: "",
		quote: "Love and war walk through my gate together.",
	},
	// SHAHRYAR's ability (2026-12-03, Hamza: "each faction 2 leaders, make them decent"): SCORCH (kur), the king who had
	// a bride put to death every dawn: the strongest unit on the board dies. Picture: Ferdinand Keller, 'Scheherazade
	// and Sultan Shahryar' (1880, public domain), cropped on the sultan.
	shahryar: {
		name: "Shahryar",
		faction: "arabs",
		type: "leader",
		row: "",
		power: "",
		ability: "kur",
		group: "",
		image: "shahryar.jpg",
		count: "",
		quote: "One betrayal was enough. Speak well before dawn, or never see another.",
	},
	red_king: {
		name: "The Red King",
		faction: "monsters",
		type: "leader",
		row: "",
		power: "",
		ability: "crimson_flame",
		group: "",
		image: "red_king.jpg",
		count: "",
		quote: "Seven kings divide the week; Tuesday, the blade, and the flame belong to me.",
	},
	// PAZUZU (2026-12-05, Hamza): the Monsters' second leader, in place of the King of the Jinn (removed, Hamza: "Remove
	// the other one. Not the red"). King of the Wind Demons: a Sandstorm from your deck is played at once, like
	// Foltest's fog in Gwent (abilities.js, pazuzu_storm). Picture: Hamza's painting of him in the sandstorm (2026-12-05).
	pazuzu: {
		name: "Pazuzu",
		faction: "monsters",
		type: "leader",
		row: "",
		power: "",
		ability: "pazuzu_storm",
		group: "",
		image: "pazuzu.jpg",
		count: "",
		quote: "I am Pazuzu, son of Hanbi, king of the evil wind demons.",
	},
	// AHURA MAZDA, LEADER (2026-12-05, Hamza): replaces Shahmaran as the Kurds' second leader ("I will remove Shahmaran and
	// instead this guy"). The supreme god of truth and light in the Avestan (Zoroastrian) tradition; Hamza OK'd the
	// religion rule for him. Ability: SOVEREIGN LIGHT (abilities.js): all weather leaves the board and every curse on
	// your side is lifted. Picture: Hamza's golden armoured king with the flaming sword.
	ahura_mazda: {
		name: "Ahura Mazda",
		faction: "kurds",
		type: "leader",
		row: "",
		power: "",
		ability: "sovereign_light",
		group: "",
		image: "ahura_mazda.jpg",
		count: "",
		quote: "Where truth and clarity stand, shadow loses its footing.",
	},
	// ---------- KURDS (2026-12-02, Hamza's Kurdish_Cards_and_Abilities file + his pasted Horsemen of Mariwan) ----------
	// NO ABILITIES for now (Hamza, 2026-12-02 evening): only power, row, picture and codex. He'll choose the abilities later.
	// Gold cards are legendary. Pictures: his Telegram
	// paintings (Downloads\Telegram Desktop\photo_N). Zarathustra, Ahura Mazda and Ahriman were NOT added (religious-book
	// rule, asked); on 2026-12-05 Hamza added Zarathustra (unit) and Ahura Mazda (leader). Ahriman stays out. Zamanak is left out too (no fitting picture; Hamza: leave out what doesn't fit). Shahmaran is a Kurds LEADER since 2026-12-03. The Kurds have no leader and no perk yet, so no Kurds deck can be played yet.
	kawa: {
		name: "Kawa the Blacksmith",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 9,
		ability: "rally", // Rally (Hamza 2026-12-04): every other unit in his row +2 (was Buff, +1)
		group: "",
		image: "kawa.jpg",
		count: 1,
		quote: "Light the fires on the mountains: the tyrant's night is over.",
		legendary: true,
	},
	// ZARATHUSTRA (2026-12-05, Hamza's Kurdish file V2, which he now lets in): Gold = legendary, ranged 9. Ability:
	// ONLY "remove all the weather" (Hamza: "his ability is only this"), so Enki's Clear the Skies. No picture yet.
	zarathustra: {
		name: "Zarathustra",
		faction: "kurds",
		type: "unit",
		row: "ranged",
		power: 9,
		ability: "clear_skies",
		group: "",
		image: "zarathustra.jpg",
		count: 1,
		quote: "Truth stands clear against every shadow when conscience chooses the light.",
		legendary: true,
	},
	// SALAH AD-DIN, LEADER (2026-12-03, Hamza): the Kurds' leader, in place of Bedir Khan Beg (removed). Was a legendary
	// close 10 unit (Muse) until then. Ability: CALL TO WAR (Ishtar's): choose one of your rows, it counts double until
	// the round ends, like a Blessing of Battle beside it, even with no such card in your deck.
	salah_ad_din: {
		name: "Salah ad-Din",
		faction: "kurds",
		type: "leader",
		row: "",
		power: "",
		ability: "call_to_war",
		group: "",
		image: "salah_ad_din.jpg",
		count: "",
		quote: "Unite first. Then no wall will stand against us.",
	},
	sharafkhan: {
		name: "Sharafkhan Bidlisi",
		faction: "kurds",
		type: "unit",
		row: "ranged",
		power: 7,
		ability: "draw",
		group: "",
		image: "sharafkhan.jpg",
		count: 1,
		quote: "So that the history of the noble and grand ruling houses of Kurdistan may not remain behind the veil of obscurity and concealment.",
	},
	dimdim: {
		name: "Dimdim Fortress",
		faction: "kurds",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "buff",
		group: "",
		image: "dimdim_fort.jpg",
		count: 1,
		quote: "The mountain stands, and the fortress stands with it.",
		legendary: true,
	},
	mem: {
		name: "Mem",
		faction: "kurds",
		type: "unit",
		row: "ranged",
		power: 6,
		ability: "lovers",
		group: "",
		image: "mem_u_zin.jpg",
		count: 1,
		quote: "Even the walls between us cannot keep our names apart.",
		lover: "zin",
	},
	zin: {
		name: "Zîn",
		faction: "kurds",
		type: "unit",
		row: "ranged",
		power: 6,
		ability: "lovers",
		group: "",
		image: "mem_u_zin.jpg",
		count: 1,
		quote: "Even the walls between us cannot keep our names apart.",
		lover: "mem",
	},
	// ZEMBÎLFIROŞ (2026-12-03, Hamza): a Spy: it goes on the opponent's side and you draw 2 cards (abilities.js, spy).
	zembilfiros: {
		name: "Zembîlfiroş",
		faction: "kurds",
		type: "unit",
		row: "ranged",
		power: 5,
		ability: "spy",
		group: "",
		image: "zembilfiros.jpg",
		count: 1,
		quote: "I sell baskets, not my conscience.",
	},
	peri: {
		name: "Perî",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "spy",
		group: "",
		image: "peri.jpg",
		count: 1,
		quote: "Neither friend nor foe: I only pass between your worlds.",
	},
	kecelok: {
		name: "Keçelok",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 4,
		ability: "pilfer",
		group: "",
		image: "kecelok.jpg",
		count: 1,
		quote: "Kings have swords. I have jokes, and I am still alive.",
	},
	// ZAMANAK (2026-12-05, Hamza): the Kurdish trickster, power 4 (the doc's Bronze). Ability: PICKPOCKET (his own pick,
	// in place of the doc's Pilfer): the top 2 cards of the opponent's deck go into your hand. The doc says "Flexible
	// row"; close for now. Picture: the doc's (Hamza may send a trickster picture later).
	zamanak: {
		name: "Zamanak",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 4,
		ability: "pickpocket",
		group: "",
		image: "zamanak.jpg",
		count: 1,
		quote: "What slips from a careless hand soon strengthens another's blade.",
	},
	dew: {
		name: "Dêw",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 9,
		ability: "",
		group: "",
		image: "dew.jpg",
		count: 1,
		quote: "The mountain path is mine. Pay the toll, or be the toll.",
		legendary: true,
	},
	// ZHUK moved to the MONSTERS (2026-12-05, Hamza: "I just want to make it a monster"), with his new picture
	// (a creature at a door, zhuk.jpg). His ability (Night's Lure in the doc) is waiting for Hamza's pick.
	zhuk: {
		name: "Zhuk",
		faction: "monsters",
		type: "unit",
		row: "ranged",
		power: 5,
		ability: "",
		group: "",
		image: "zhuk.jpg",
		count: 2,
		quote: "It speaks with your mother's voice. Do not answer.",
	},
	// AHRIMAN / ANGRA MAINYU (2026-12-06, Hamza: "make it a legendary for now with a decent amount of power"): from the
	// Kurdish file (V2), put with the Monsters. Gold (legendary), melee, strength 9 as in the doc. No ability yet: the
	// doc's "Blight of Angra" may come later. Picture: the doc's picture, cropped.
	ahriman: {
		name: "Ahriman",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 9,
		ability: "",
		group: "",
		image: "ahriman.jpg",
		count: 1,
		legendary: true,
		quote: "Every edifice of order invites the slow rot of opposition.",
	},
	salim_si_tanga: {
		name: "Salim Si Tanga",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "vanguard",
		group: "",
		image: "salim_si_tanga.jpg",
		count: 1,
		quote: "Twelve riders, one night, one heart.",
	},
	jawamer_agha: {
		name: "Jawamer Agha Dangina",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "buff",
		group: "",
		image: "jawamer_agha.jpg",
		count: 1,
		quote: "Beat the drums! Let them think we are a hundred.",
	},
	zulal_agha: {
		name: "Zulal Agha Margayi",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "vanguard",
		group: "",
		image: "zulal_agha.jpg",
		count: 1,
		quote: "Strike fast, ride faster, and never ride alone.",
	},
	mahmoud_beg: {
		name: "Mahmoud Beg Bashchawish",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "buff",
		group: "",
		image: "mahmoud_beg.jpg",
		count: 1,
		quote: "Keep the line. A horseman alone is a target; twelve are a wall.",
	},
	dara_agha: {
		name: "Dara Agha Mirade",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 3,
		ability: "",
		group: "",
		image: "dara_agha.jpg",
		count: 1,
		quote: "They are many. Good: more of them to fall.",
	},
	// THE OTHER SEVEN HORSEMEN OF MARIWAN (2026-12-02, Hamza: use the remaining Telegram pictures). Until 2026-12-05 they
	// were one card (mariwan_rider) with 7 copies and 7 random pictures. Hamza, 2026-12-05: one card per picture, power 8,
	// all with Buff. Their names aren't in his file, so they are numbered (I to VII) until he gives names.
	mariwan_1: {
		name: "Horseman of Mariwan I",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_1.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_2: {
		name: "Horseman of Mariwan II",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_2.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_3: {
		name: "Horseman of Mariwan III",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_3.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_4: {
		name: "Horseman of Mariwan IV",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_4.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_5: {
		name: "Horseman of Mariwan V",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_5.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_6: {
		name: "Horseman of Mariwan VI",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_6.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
	mariwan_7: {
		name: "Horseman of Mariwan VII",
		faction: "kurds",
		type: "unit",
		row: "close",
		power: 8,
		ability: "buff",
		group: "",
		image: "mariwan_7.jpg",
		count: 1,
		quote: "Twelve riders came down from the mountains. Count again: we are still twelve.",
	},
};
