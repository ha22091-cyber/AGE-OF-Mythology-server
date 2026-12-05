// AUDIO: the game's music and its short sound effects.
//
//   MUSIC  = long tracks in the background: the menu's, each faction's.       Files: assets/audio/music/
//   SOUNDS = short effects (a card played, a pass, your turn).              Files: assets/audio/sounds/
//
// TO ADD MUSIC: put the .mp3 in assets/audio/music/ and write its file name in the right list of MUSIC below.
// A list with several tracks: each time one is needed, one of them is picked at random (same chance each). To make
// one more likely, write it twice.
// TO ADD A SOUND: put the .mp3 in assets/audio/sounds/, write its name in SOUND_FILES, then call
// playSound("its-name") where it should play.
//
// The player's choices (music on/off, sounds on/off, both volumes) are kept in the browser (localStorage), so they're
// the same next time, on every page. The ♫ and speaker buttons turn them on and off (js/ui/sound-settings.js); the
// volumes keep their defaults below (no slider for them since 2026-11-24, to keep it simple).
//
// Sound belongs to the screen, so the engine (core/) never plays one: the AI tries out moves on a copy of the
// match, and you'd hear every card it only thought about.

// ---------- What plays (the only part you need to edit) ----------

// The music lists. Each name is a file in assets/audio/music/. THESE ARE PLACEHOLDERS (2026-11-24): the files don't
// exist yet, so the game is silent there (the console says which file is missing). Put a file with that name in the
// folder, or change the name here.
const MUSIC = {
	// The title, the main menu and the deck builder (2026-12-01): "The Land (Bouzouki)", the user's own pick. Made calmer
	// and smoother (a soft hall echo, the sharp highs a little softer, loud and quiet parts closer together), with a
	// 3-second build-up in front of it: a low drone on D, a rising desert wind and the first notes played backwards,
	// then a deep boom as the music starts. See MUSIC_INTRO just below.
	menu: ["menu-the-land.mp3"],
	// The codex (js/ui/codex.js: it starts this list itself, a moment after it opens). A TRY-OUT (2026-11-24): "Call of the Ancients" (A Plague Tale: Requiem, copyrighted:
	// swap it before the game is published), its first 30 s + 5 s of silence, so the loop has a quiet pause.
	codex: ["codex.mp3"],

	// A match: the soundtrack of YOUR faction (the player at this screen), picked at random from its list.
	// The ids are the factions' ids (core/factions.js).
	// Mesopotamia (2026-11-29): "Olympus Aflame" (Hades II, copyrighted: a TRY-OUT for the class demo, swap it before
	// the game is published). Made quieter to sit with the other sounds, 7 min. One track in the list, so it loops.
	mesopotamia: ["mesopotamia-olympus-aflame.mp3"],
	// Arabs (2026-11-29): "Tisser la Beauté" (Sirène, copyrighted: a TRY-OUT for the class demo, swap it before the
	// game is published). The whole song, 3 min 15 s, made quieter to sit with the other sounds. The usual Arab music
	// (the user's choice: common, not rare).
	// + (2026-11-30): the opening themes of two TV series, Diriliş: Ertuğrul and Kuruluş: Osman (copyrighted: TRY-OUTS
	// for the class demo, swap them before the game is published). Made quieter to match the other music (the Osman
	// one was much louder). One of them may move to the Kurds later: cut its name from here and paste it in kurds.
	// Three tracks: each time one ends, the next is picked at random from the three (so there's no loop).
	arabs: ["arabs-rare-tisser-la-beaute.mp3", "arabs-dirilis-ertugrul.mp3", "arabs-kurulus-osman.mp3"],
	// Monsters (2026-12-03): the Frostpunk 2 main theme (copyrighted: a TRY-OUT for the class demo, swap it before the
	// game is published). The whole track, 3 min, made as loud as the other music. "Pusher" still plays 1 time in 10.
	monsters: ["monsters-frostpunk-2.mp3"],
	// Monsters, THE DECIDING ROUND (2026-12-04, Hamza): "The Great Old Enemy" (copyrighted: a TRY-OUT for the class
	// demo, swap it before the game is published). Plays instead of the list above when both players are down to their
	// last life (1-1). Made as loud as the Frostpunk theme, the silence at its end cut so the loop has no hole.
	// See DECIDER_MUSIC and playFactionMusic below.
	monsters_decider: ["monsters-decider-great-old-enemy.mp3"],
	// Kurds (2026-12-03): "Her tom dewê to", Hesen Zîrek's song played by Reşo û Dilovan, instrumental (copyrighted: a
	// TRY-OUT for the class demo, swap it before the game is published). 1 min 36 s, made quieter to match the others.
	kurds: ["kurds-hesen-zirek.mp3"],
	match: ["battle.mp3"], // a match whose faction has no list above (the ?abilities test deck has no faction)
};

// TRACKS WITH A BUILD-UP IN FRONT (2026-12-01): the second where the real music starts in the file. The build-up
// plays only once, after "Click to start" (main-menu.js calls playTitleMusic, and shows the game's name at that
// second). Every other time (the track loops, you come back to the menu) it starts straight at that second.
// IF YOU EDIT THE TRACK and the music starts at another second, change the number here: the title follows it.
const MUSIC_INTRO = {
	"menu-the-land.mp3": 3.0,
};

// EASTER EGGS (2026-11-29): a rare track that sometimes plays INSTEAD of the list's usual music. Each time a track of
// that list starts (a match begins, or a track ends), there's `chance` of it being this one: 0.1 = 1 time in 10.
// TO MAKE IT RARER OR MORE COMMON: change the chance (0.05 = 1 in 20, 0.25 = 1 in 4).
// Jinn and Monsters: "Pusher" (Justice feat. Gesaffelstein, from GTA VI, copyrighted: a TRY-OUT for the class demo,
// swap it before the game is published). The whole song, 7 min.
const RARE_MUSIC = {
	monsters: { file: "monsters-rare-pusher.mp3", chance: 0.1 },
};

// Which list each screen plays (the ids of the .screen sections in index.html). The board isn't here: a match picks
// its faction's list itself (js/ui/match-flow.js calls playFactionMusic).
const SCREEN_MUSIC = {
	"menu-screen": "menu",
	"deck-builder-screen": "menu", // the same list as the menu: it just keeps playing, it doesn't start again
	"lobby-screen": "menu", // the multiplayer lobby: the menu's music too
	// (The codex isn't here: it starts its own list a moment after it opens, js/ui/codex.js.)
};

const SOUND_FILES = [
	"card", // the mouse goes onto a card you can pick, or you pick it
	"common1", "common2", "common3", // a card is played on a row (ROW_SOUNDS below)
	"explaining", // the card view opens, or goes to another card
	"pass", // a player passes
	"round1_start", // round 1 starts
	"round_win", // a player at this screen wins a round
	"round_lose", // the other side wins a round: your life gem breaks (2026-11-29, copied from the reference's sfx/)
	"turn_me", "turn_op", // your turn, the opponent's turn
	// A HERO (a legendary unit, the gold cards) is played, by either side (2026-12-04, Hamza): war horns from Frostpunk
	// (copyrighted: TRY-OUTS for the class demo, swap them before the game is published). hero_horn for Old
	// Mesopotamia, Arabs and Kurds; monsters_hero_horn for the Monsters. The silence at their start and end was cut,
	// they swell in (0.35 s) and die away (1 to 1.5 s) in the file. playHeroHorn below.
	"hero_horn",
	"monsters_hero_horn",
	// GESHTINANNA'S FROST (the freeze ability, 2026-12-04, Hamza): another Frostpunk horn (copyrighted: a TRY-OUT, swap
	// it before publishing). 10 dB louder (the file was very quiet), the silence at its end cut, a soft start and end.
	// Played the same gentle way as the hero horn (playHeroHorn below).
	"frost_horn",
	"menu_buy", // deck builder: a card goes from the collection into your deck
	"discard", // deck builder: a card goes from your deck back to the collection
	// The codex (js/ui/codex.js). TRY-OUTS (2026-11-26), copied from the reference's sfx/: the user decides if they stay.
	"menu_opening", // the codex opens
	"redraw", // the redraw window ("swap your cards") opens at the start of a match (js/ui/redraw.js); and, for
	// now, the codex shows another faction (the user hasn't decided that one yet)
	"game_buy", // the codex shows another tab (Cards, Abilities, Story) or filter
	// The Sandstorm weather card (WEATHER_SOUNDS below). Made 2026-11-26 from the user's sandstorm recording: 3.9 s of
	// it, about 3 semitones lower, softer, quieter, with a 0.6 s fade in and a 2 s fade out.
	"sandstorm",
	// Rain and Sunstroke (2026-11-28), the same kind of clip: about 5 s, fades in and out, no loop, as loud as the storm.
	// Made from free Mixkit sound effects (mixkit.co, free license, no credit needed):
	//   rain       heavy rain drops, the hiss softened a little and given some body, and a thunder crash 0.45 s in:
	//              the lightning flash on the rows comes at the same moment (css/weather-motion.css)
	//   sunstroke  a hot whoosh, then a low burning roar (a fire sound, deeper and muffled) with a few ember crackles
	"rain",
	"sunstroke",
	// The Genie (2026-11-28, js/ui/wish.js and js/ui/genie-magic.js), also made from free Mixkit sound effects:
	//   genie_wish     the wish window opens: a mysterious harp and a soft magic swoosh (3.8 s)
	//   genie_granted  a wish is granted (both players hear it): a magic whoosh, then at 0.7 s a sparkling poof,
	//                  a puff of smoke and a shining choir, when the burst shows on the board (4.7 s)
	"genie_wish",
	"genie_granted",
	// The Red King's Crimson Flame (2026-11-28, js/ui/crimson-flame.js), also from free Mixkit sound effects:
	//   crimson_flame  he calls the fire (as his banner shows): a roar that swells up, then crackling embers (2.9 s)
	//   fire_hit       a fireball hits a unit: a short sizzling burst with a soft thump (0.9 s; up to six in a row)
	//   embers_burn    a burning row flares up at the start of a turn: a flare of flame and a few crackles (1.8 s)
	"crimson_flame",
	"fire_hit",
	"embers_burn",
];

// Which sound a card makes when it's played, by its row.
const ROW_SOUNDS = { close: "common1", ranged: "common2", siege: "common3" };

// WEATHER SOUNDS (2026-11-26): a short sound when a weather card is played, by the card's ability id (core/cards.js).
// Each file is a brief clip (about 4.7 s) that fades in and out by itself, so it never loops: you hear the storm
// arrive, then it's quiet again. Only ONE weather sound plays at a time: a new one (or Clear Weather, or the end of
// the round) fades out the one still playing, so rain + sandstorm + sunstroke never pile up.
// TO ADD ONE: put e.g. rain.mp3 in assets/audio/sounds/, add "rain" to SOUND_FILES and rain: "rain" here.
const WEATHER_SOUNDS = { sandstorm: "sandstorm", rain: "rain", sunstroke: "sunstroke" };

// ---------- The player's settings ----------

const SAVE_KEY = "aom-audio";
export const settings = load();

function load() {
	const defaults = { music: true, sounds: true, musicVolume: 0.4, soundVolume: 0.8 };
	// The browser can refuse localStorage (a private window): then the defaults are used, and nothing breaks.
	try {
		return { ...defaults, ...JSON.parse(localStorage.getItem(SAVE_KEY)) };
	} catch {
		return defaults;
	}
}

function save() {
	try {
		localStorage.setItem(SAVE_KEY, JSON.stringify(settings));
	} catch {
		// not saved this time: it still works until the page is closed
	}
}

// The Settings panel calls this: setAudio({ music: false }) or setAudio({ soundVolume: 0.5 }).
export function setAudio(changes) {
	Object.assign(settings, changes);
	save();
	if (!settings.music) {
		clearTimeout(startTimer);
		startTimer = null;
		fade(music, 0, FADES.settings, () => music.pause());
	} else if (music.paused) {
		startTrack(false, FADES.in);
	} else {
		fade(music, settings.musicVolume, FADES.settings);
	}
}

// ---------- Sounds ----------

// Every file is loaded once, when the game starts, so it's ready the moment it's needed.
const sounds = {};
for (const name of SOUND_FILES) {
	const sound = new Audio(`assets/audio/sounds/${name}.mp3`);
	sound.preload = "auto";
	sound.addEventListener("error", () => {
		console.error(`The sound file "${name}.mp3" is missing or broken (assets/audio/sounds/).`);
	});
	sounds[name] = sound;
}

// It answers (a promise) true if the sound really plays, false if not: off, blocked, or the window isn't active. Most
// callers ignore that; the codex uses it to try its opening sound again at the first click.
export function playSound(name) {
	const sound = sounds[name];
	if (!sound) {
		console.error(`There is no sound "${name}" in audio.js`);
		return Promise.resolve(false);
	}
	if (!settings.sounds) return Promise.resolve(false);
	// A game that isn't the active window stays quiet. Windows sends the mouse and the wheel to whatever is under the
	// mouse, even a window in the background, so moving or scrolling over it would otherwise make sounds.
	if (!document.hasFocus()) return Promise.resolve(false);
	// A copy each time, so sounds in quick succession (the mouse going over your hand) don't cut each other off.
	// Browsers block sound until the player's first click. play() then fails, which is fine: it just stays silent.
	const copy = sound.cloneNode();
	copy.volume = settings.soundVolume;
	return copy.play().then(() => true, () => false);
}

// ---------- The horns (2026-12-04, Hamza) ----------
// A hero is played (either side), or a card with an ability in ABILITY_HORNS: its horn plays on the SOUND EFFECTS
// channel (the speaker button and settings.soundVolume, like every other sound), on top of the music. It must be heard
// clearly without drowning the song, so two things happen together:
//   1. The horn is LOUD (the files were made louder, 2026-12-04) and swells in over HORN_RISE seconds.
//   2. The music DIPS a little (to MUSIC_DIP of its volume) while the horn sounds, and rises back as the horn dies
//      away. Film and game mixers call this "ducking": the music makes room, it never stops.
// Another faction's horn: add a sound file and a line in HERO_HORNS.
const HERO_HORNS = {
	monsters: "monsters_hero_horn",
	mesopotamia: "hero_horn",
	arabs: "hero_horn",
	kurds: "hero_horn",
};
const ABILITY_HORNS = { freeze: "frost_horn" }; // Geshtinanna's frost (2026-12-04, Hamza)
// How loud each horn is next to the other sounds (1 = as loud). The Monsters' is the loudest (Hamza: "especially
// for the monsters"). The browser can't go above full volume, so a level above 1 is capped there.
const HORN_LEVELS = { monsters_hero_horn: 1.25, hero_horn: 1.0, frost_horn: 1.0 };
const HORN_RISE = 0.25; // seconds to swell in
const MUSIC_DIP = 0.6; // the music goes down to this much of its volume under a horn (1 = no dip)
const DIP_DOWN = 0.4; // seconds for the music to make room
const DIP_UP = 1.5; // seconds for the music to come back as the horn fades

export function playHeroHorn(faction) {
	playHorn(HERO_HORNS[faction]);
}

export function playAbilityHorn(ability) {
	playHorn(ABILITY_HORNS[ability]);
}

let dipTimer = null;
function playHorn(name) {
	const sound = sounds[name];
	if (!sound || !settings.sounds || !document.hasFocus()) return; // the same rules as playSound
	const copy = sound.cloneNode();
	copy.volume = 0;
	const level = Math.min(1, settings.soundVolume * (HORN_LEVELS[name] || 1));
	copy.play().then(() => {
		fade(copy, level, HORN_RISE);
		dipMusic(copy.duration);
	}, () => {});
}

// The music makes room for `seconds` (a horn's length), then comes back. A second horn while the first still sounds
// keeps it down longer. If the track changes in the meantime, the new one is left alone.
function dipMusic(seconds) {
	const player = music;
	if (!settings.music || player.paused || fading.has(player) || startTimer) return;
	if (!dipTimer) fade(player, settings.musicVolume * MUSIC_DIP, DIP_DOWN);
	clearTimeout(dipTimer);
	const hold = Math.max(0.5, (Number.isFinite(seconds) ? seconds : 4) - DIP_UP);
	dipTimer = setTimeout(() => {
		dipTimer = null;
		if (player === music && !player.paused && settings.music) fade(player, settings.musicVolume, DIP_UP);
	}, hold * 1000);
}

// ---------- Weather sounds ----------

let weatherSound = null; // the weather clip playing now (a copy of the sound), or null

// match-flow.js calls this when a special card is played, with its ability id ("sandstorm", "rain", "clear", ...).
// A weather card with a sound plays it (and fades out the one still playing); Clear Weather only fades it out.
export function playWeatherSound(ability) {
	if (!WEATHER_SOUNDS[ability] && ability !== "clear") return; // not weather, or weather with no sound yet
	stopWeatherSound();
	const sound = sounds[WEATHER_SOUNDS[ability]];
	if (!sound || !settings.sounds || !document.hasFocus()) return; // the same rules as playSound
	const copy = sound.cloneNode();
	copy.volume = settings.soundVolume;
	copy.addEventListener("ended", () => {
		if (weatherSound === copy) weatherSound = null;
	});
	weatherSound = copy;
	copy.play().catch(() => {});
}

// The weather clip still playing (if any) fades out in about a third of a second. The end of a round calls it too.
export function stopWeatherSound() {
	const copy = weatherSound;
	if (!copy) return;
	weatherSound = null;
	const timer = setInterval(() => {
		if (copy.volume <= 0.05) {
			clearInterval(timer);
			copy.pause();
		} else {
			copy.volume -= 0.05;
		}
	}, 20);
}

// The sound of a card being played on this row ("close", "ranged" or "siege").
export function playRowSound(row) {
	playSound(ROW_SOUNDS[row]);
}

// The "card" sound when the mouse moves onto a card in this zone (your hand, the redraw window).
// It listens to the mouse moving, not to "the mouse is over a new element": the board is drawn again after every
// move, which puts new elements under a mouse that isn't moving, and that shouldn't make a sound.
// It remembers the card, because a card rises under the mouse: the mouse can slip off its bottom edge and back.
export function setupHoverSound(zone) {
	let hovered = null; // the uid of the card the mouse was on last
	zone.addEventListener("mousemove", (event) => {
		const el = event.target.closest(".card");
		if (!el || el.dataset.uid === hovered) return;
		hovered = el.dataset.uid;
		playSound("card");
	});
	zone.addEventListener("mouseleave", () => {
		hovered = null;
	});
}

// ---------- Music ----------
// HOW ONE TRACK BECOMES ANOTHER (2026-12-01), the way game soundtracks do it:
//   1. The old track fades out slowly (FADES.out), with a smooth curve: no "poof".
//   2. While it's fading, before it's silent, the new track starts very quietly (FADES.overlap after the old one began
//      to fade) and rises (FADES.in). The two only overlap in the old one's quiet end, so two songs in different keys
//      never clash, and there's never a hole of silence either.
//   3. The same list on the next screen (menu -> deck builder -> lobby) isn't a change: it just keeps playing.
// Each track gets its own player, so an old one can finish fading while the new one is already rising.
// The curves are "equal power" (a quarter of a sine wave): the usual crossfade curve in audio software, it sounds
// even all the way through instead of dipping in the middle.

// TO CHANGE THE FEEL: the seconds below.
const FADES = {
	out: 2.5, // the old track fades out in this long
	in: 3.0, // the new track rises in this long
	overlap: 1.5, // the new track starts this long after the old one began fading (less = more overlap)
	stop: 2.0, // stopMusic (the codex's quiet moment): the music fades to silence in this long
	nextTrack: 1.0, // the next track of the same list (a track ended): it rises in this long
	settings: 0.6, // music turned on/off or louder/quieter with the buttons
};

let music = newPlayer(); // the player of the track you hear now
const fading = new Set(); // old players still fading out
let list = null; // the name of the list playing now ("menu", "mesopotamia", ...)
let titleWaiting = false; // "Click to start" is showing: the menu music waits for that click (playTitleMusic)
let startTimer = null; // the new track's start, waiting for FADES.overlap

function newPlayer() {
	const player = new Audio();
	// The end of a track: another one of the same list, picked at random.
	player.addEventListener("ended", () => {
		if (player === music) startTrack(false, FADES.nextTrack);
	});
	player.addEventListener("error", () => {
		if (!player.src || player !== music) return;
		console.warn(`No music file at ${decodeURI(new URL(player.src).pathname)}. Put one there, or change MUSIC in js/ui/audio.js.`);
	});
	return player;
}

// screens.js calls this every time a screen is shown.
export function playScreenMusic(screenId) {
	if (SCREEN_MUSIC[screenId]) playMusic(SCREEN_MUSIC[screenId]);
}

// THE DECIDING ROUND (2026-12-04, Hamza): a faction with a list here gets it when both players are down to their last
// life. Only the Monsters for now. To give another faction one: add a MUSIC list, then a line here.
const DECIDER_MUSIC = { monsters: "monsters_decider" };
// Its transition is slower and darker than the usual one: the old theme sinks away over 4 s, and "The Great Old
// Enemy" comes in under it 1 s later. Its own first seconds are quiet (it builds up by itself), so it only needs 1.5 s
// to rise: the drop into the new track lands while the round's result is still on the screen.
const DECIDER_FADES = { out: 4.0, overlap: 1.0, in: 1.5 };

// match-flow.js calls this when a match starts, with your faction's id ("mesopotamia"), and again with decider = true
// when a round ends 1-1 in lives (and when an online match is reloaded in the deciding round).
// THE EASTER EGG STAYS (Hamza 2026-12-05): when the match started with the faction's Easter egg track (RARE_MUSIC,
// 1 in 10), it stays on for the whole match (it loops, see startTrack): the last-life music never replaces it.
export function playFactionMusic(faction, decider = false) {
	if (decider && DECIDER_MUSIC[faction]) {
		const rare = RARE_MUSIC[faction];
		if (list === faction && rare && music.src.endsWith(rare.file)) return;
		return playMusic(DECIDER_MUSIC[faction], DECIDER_FADES);
	}
	playMusic(MUSIC[faction] ? faction : "match");
}

// Plays a list of MUSIC by its name, with the transition above. Nothing happens if that list is already playing
// (Play again keeps the music). playMusic(null) = silence (stopMusic). fades: other seconds for this one change
// ({ out, overlap, in }, like FADES), or left out for the usual ones.
export function playMusic(name, fades = FADES) {
	if (name === list) return;
	list = name;
	clearTimeout(startTimer);
	startTimer = null;
	const wasPlaying = !music.paused && music.volume > 0.01;
	fadeOut(music, name ? fades.out : FADES.stop);
	music = newPlayer();
	if (!name) return;
	// Something was still audible: the new track comes in under its quiet end. Silence before: it starts at once.
	if (wasPlaying) {
		startTimer = setTimeout(() => {
			startTimer = null;
			startTrack(false, fades.in);
		}, fades.overlap * 1000);
	}
	else startTrack(false, fades.in);
}

// Silence: the music playing now fades out, and nothing comes after it (the codex's quiet moment before its own
// music). The next playMusic or screen with music starts again.
export function stopMusic() {
	playMusic(null);
}

// THE TITLE (main-menu.js). waitForTitle: "Click to start" is showing, so the menu music stays silent until the click
// (otherwise a browser that allows sound at once would play the build-up too early). playTitleMusic: the click: the
// menu track from its very first second, build-up included (the build-up is its own fade-in).
export function waitForTitle() {
	titleWaiting = true;
	if (list === "menu") music.pause();
}
export function playTitleMusic() {
	titleWaiting = false;
	list = "menu";
	clearTimeout(startTimer);
	startTimer = null;
	startTrack(true, 0.3);
}

// Calls `callback` the moment the real music starts after its build-up (MUSIC_INTRO): the title shows the game's name
// then. At once if there's nothing to wait for (music off, a track without a build-up); and never more than a
// moment late if the file is missing or slow to load.
export function whenMusicHits(callback) {
	const hit = MUSIC_INTRO[decodeURI(music.src).split("/").pop()];
	if (!settings.music || !hit) return callback();
	const begun = performance.now();
	(function check() {
		const waited = (performance.now() - begun) / 1000;
		const playing = !music.paused && !music.error;
		if ((playing && music.currentTime >= hit) || (!playing && waited > 0.5) || waited > hit + 1.5) return callback();
		requestAnimationFrame(check);
	})();
}

// A track of the list, picked at random, rising from silence in `rise` seconds. withIntro = from the file's first
// second, its build-up included (only the title asks for that); otherwise a track with a build-up starts where its
// real music starts (MUSIC_INTRO).
function startTrack(withIntro = false, rise = FADES.nextTrack) {
	const files = MUSIC[list] || [];
	if (files.length === 0 || !settings.music || (list === "menu" && titleWaiting)) return music.pause();
	// The list's Easter egg, once in a while (RARE_MUSIC above); otherwise one of the list, each with the same chance.
	const rare = RARE_MUSIC[list];
	const file = rare && Math.random() < rare.chance ? rare.file : files[Math.floor(Math.random() * files.length)];
	music.src = `assets/audio/music/${file}`;
	// Where it starts: once the file is ready (a time set before that is forgotten when the same file starts again).
	const startAt = withIntro ? 0 : MUSIC_INTRO[file] || 0;
	if (startAt) {
		const player = music;
		player.addEventListener("loadedmetadata", () => {
			if (player.src.endsWith(file)) player.currentTime = startAt;
		}, { once: true });
	}
	// A list of one: the same track again, with no gap. Not with an Easter egg: each new start rolls the dice again.
	// Not with a build-up either: the next time round starts after it (the "ended" above starts it again).
	// The Easter egg itself loops (2026-12-05): once it's picked, it stays for the whole match.
	music.loop = (files.length === 1 && !rare && !MUSIC_INTRO[file]) || Boolean(rare && file === rare.file);
	music.volume = 0;
	const player = music;
	player.play().then(() => fade(player, settings.musicVolume, rise)).catch(() => {}); // blocked before the first click: see below
}

// An old player: down to silence, then it stops for good.
function fadeOut(player, seconds) {
	if (player.paused) return player.pause();
	fading.add(player);
	fade(player, 0, seconds, () => {
		player.pause();
		fading.delete(player);
	});
}

// Browsers don't play anything before the player clicks or presses a key on the page. So the music is started
// again at the first click ("Click to start" is one) or key.
for (const type of ["pointerdown", "keydown"]) {
	document.addEventListener(type, () => {
		if (settings.music && music.paused && list && !music.error && !startTimer) startTrack(false, FADES.in);
	});
}

// The tab is hidden or the window minimized: the music waits, and goes on where it stopped when you come back.
// (A track that was fading out just stops: it was on its way out anyway.)
document.addEventListener("visibilitychange", () => {
	if (document.hidden) {
		music.pause();
		for (const player of fading) {
			player.pause();
			fading.delete(player);
		}
	} else if (settings.music && list && music.src) music.play().catch(() => {});
});

// Slides a player's volume to `target` (0 = silent, 1 = full) in `seconds`, along an equal-power curve, then calls
// `done`. A new fade on the same player replaces the one it had.
const fadeTimers = new Map();
function fade(player, target, seconds, done) {
	clearInterval(fadeTimers.get(player));
	const from = player.volume;
	const begun = performance.now();
	const timer = setInterval(() => {
		const p = Math.min(1, (performance.now() - begun) / 1000 / Math.max(seconds, 0.01));
		player.volume = target > from
			? from + (target - from) * Math.sin((p * Math.PI) / 2) // rising: quick at first, gentle at the top
			: target + (from - target) * Math.cos((p * Math.PI) / 2); // falling: gentle at first, then away
		if (p < 1) return;
		clearInterval(timer);
		fadeTimers.delete(player);
		if (done) done();
	}, 20);
	fadeTimers.set(player, timer);
}
