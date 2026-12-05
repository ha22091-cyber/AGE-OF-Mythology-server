// ONLINE PLAY (2026-11-22): the lobby (open games, live games, players online, the leaderboard) and the moves of an
// online match, in Firestore. The screens (js/ui/lobby.js, js/ui/online-match.js) only call the functions here;
// they never use Firebase directly. Like everything in js/net/, this is NOT part of the rules engine (core/).
// A PHP/MySQL version for the classroom (docs/multiplayer-plan.md, "XAMPP path") can later offer the same functions.
//
// WHY ONLY MOVES TRAVEL: the engine is deterministic. The same seed + the same two decks + the same moves in the same
// order give the same match on both computers (core/random.js). So the host picks the seed, each player brings a
// deck, and after that only move objects like { type: "play", seat: "p2", uid: 17 } are sent.
// Both computers apply EVERY move (their own too) only when it comes back from the database, in the database's
// order: then both see the moves in the same order, even when both players redraw at the same time.
//
// WHAT'S STORED (the rules that guard it: firebase/firestore.rules):
//   matches/{id}            one per match, from "Host a match" on:
//     status        "waiting" (in the open games) -> "playing" (someone joined) -> "over"
//     host, guest   { uid, nickname, wins, deck }   the host plays p1, the guest p2. deck = a deck list, with
//                   its cards also as one numbered list (deck.order, 2026-11-30): the cards are made from that
//     players       [host uid, guest uid]           who may send moves
//     seed          where the match's random numbers start (core/random.js), picked by the host
//     moveCount     how many moves the log has; the next move gets this number
//     rounds        the finished rounds' scores, for the lobby's live games (the host's screen writes them)
//     winner        "p1", "p2" or "draw", once it's over
//     createdAt, lastSeen (the host is still there, every minute while waiting), startedAt, lastMoveAt, endedAt
//     p1Reported, p2Reported   that player's win or loss has been counted in players/{uid}
//   matches/{id}/moves/{n}  the log: { n, seat, move, by, at }, n = 0, 1, 2...
//   CLEAN-UP (2026-11-30): a match and its moves are DELETED once both players' results are counted, and a match
//   left behind (nobody played it for a day) is deleted by one of its players the next time they open the lobby.
//   So the database doesn't fill up (Firebase's free plan). See "Cleaning up", at the end of this file.
//   presence/{uid}          { nickname, watching, lastSeen }: who's in the lobby (refreshed every minute) -> "players
//                           online"; watching = the id of the match they watch, or null -> its viewers
//   decks/{uid}             { faction, decks, updatedAt }: YOUR SAVED DECKS (2026-11-29), so they follow your account
//                           to any computer. faction = the one you play; decks = faction id -> { leader, cards }.
//                           Only you can read or write yours.
import { auth, db } from "./firebase.js";
import {
	collection, doc, addDoc, getDoc, getDocs, deleteDoc, updateDoc, setDoc, onSnapshot, runTransaction,
	query, where, orderBy, limit, getCountFromServer, serverTimestamp, increment, Timestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { newSeed } from "../core/random.js";
import { deckOrder } from "../core/deck.js";

// SERVER VERSION (2026-12-05): slower timers, fewer writes, so more students fit in the free Firebase plan.
export const WAITING_GONE_MS = 5 * 60 * 1000; // a waiting game whose host hasn't been seen for this long is hidden (closed tab)
export const PLAYING_GONE_MS = 15 * 60 * 1000; // a match with no move for this long is hidden from the live games
export const HEARTBEAT_MS = 2 * 60 * 1000; // how often a waiting HOST says "still here"
export const PRESENCE_MS = 3 * 60 * 1000; // how often someone in the LOBBY says "I'm here"
const ONLINE_MS = 7 * 60 * 1000; // someone seen in the lobby this recently counts as online

const matches = collection(db, "matches");
const matchRef = (id) => doc(db, "matches", id);
const movesOf = (id) => collection(db, "matches", id, "moves");
const uid = () => auth.currentUser && auth.currentUser.uid;

// A time from Firestore in milliseconds (0 while the server hasn't filled it in yet).
export const ms = (time) => (time && time.toMillis ? time.toMillis() : 0);

// The player as the match stores them. deck: a deck list { name, faction, leader, cards }. The deck also carries
// the game's version (see gameVersion below): there, the database rules let it in without being changed.
// The deck also carries `order` (2026-11-30): its cards as one numbered list, like ["archer", "archer", "roc"...].
// Card #1 is the first id, #2 the second, and so on. A list keeps its order in the database (a deck's `cards`, an
// object, doesn't promise to), so both screens, and every reload, make the very same cards with the same numbers
// from it (core/deck.js, buildDeck).
function seatOf(player, deck, version) {
	return { uid: player.uid, nickname: player.nickname, wins: player.wins || 0, deck: { ...plain(deck), order: deckOrder(deck), version } };
}

// THE GAME'S VERSION (2026-11-29). Both computers must run the SAME rules (the files in core/): with other card
// numbers or other rules, the same seed and the same moves give two different matches, and the sync check says
// "The two screens don't agree". That happens when one player opens the game from another link (the GitHub Pages
// site with last week's upload, and the other one from the PC with Live Server), or with an old copy in the cache.
// So each player's version goes into the match, and a match with two different versions doesn't start.
// The version is worked out from the rules files themselves (a short "fingerprint" of their text), so nobody has to
// remember to change a number: change one letter in core/ and the version changes. (Windows saves line ends as
// \r\n and GitHub as \n: those are ignored, so the same files give the same version everywhere.)
// (perks.js too: the faction perks are rules. A new rules file in core/ goes in this list.)
// v1.2: also ui/match-flow.js. It isn't rules, but it holds the online sync check (summaryOf) and the turn timer: two
// screens with different copies of it could warn "The two screens don't agree" when they really do agree.
const RULES_FILES = [
	"../core/game.js", "../core/abilities.js", "../core/cards.js", "../core/create-card.js", "../core/deck.js",
	"../core/factions.js", "../core/perks.js", "../core/random.js", "../ui/match-flow.js",
];
let version = null;

export function gameVersion() {
	if (!version) {
		version = Promise.all(
			RULES_FILES.map(async (file) => {
				const response = await fetch(new URL(file, import.meta.url));
				if (!response.ok) throw new Error(`The game's file ${file.slice(3)} couldn't be loaded.`);
				return response.text();
			})
		).then((texts) => fingerprint(texts.join("\n").replace(/\r/g, "")));
		version.catch(() => (version = null)); // a network problem: try again next time
	}
	return version;
}

// A text turned into 8 letters and digits (the "FNV-1a" hash): the same text always gives the same 8, and a
// different text almost surely others. Like a fingerprint, it can't be turned back into the text.
function fingerprint(text) {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, "0");
}

// What the player is told when the two versions differ.
export const OTHER_VERSION =
	"You and your opponent aren't playing the same version of the game, so your two screens would show two different matches. Both players: open the game from the same link, press Ctrl+F5, and start a new match.";

// Firestore refuses `undefined` (a move like { type: "play", row: undefined }): this keeps only real values.
const plain = (value) => JSON.parse(JSON.stringify(value));

// TWO PLAYERS WRITING AT THE SAME MOMENT (both redraw at once, both screens end the match): a transaction reads,
// then writes. If the other player's write landed in between, the database may answer "not allowed" (its rules now
// see the newer match: that move number is taken) instead of "try again". So: try again, reading afresh, a few times.
async function retried(transaction) {
	for (let attempt = 1; ; attempt++) {
		try {
			return await runTransaction(db, transaction);
		} catch (error) {
			if (error.code !== "permission-denied" || attempt === 5) throw error;
			await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
		}
	}
}

// ---------- The lobby ----------

// HOST A MATCH: a new match, waiting in the open games. Gives back its id.
export async function hostGame(player, deck) {
	const mine = await gameVersion();
	const ref = await addDoc(matches, {
		status: "waiting",
		host: seatOf(player, deck, mine),
		guest: null,
		players: [player.uid],
		seed: newSeed(),
		moveCount: 0,
		rounds: [],
		winner: null,
		createdAt: serverTimestamp(),
		lastSeen: serverTimestamp(),
	});
	return ref.id;
}

// The host is still waiting (every HEARTBEAT_MS). Without it, the game disappears from the list after a while.
export function stillWaiting(id) {
	return updateDoc(matchRef(id), { lastSeen: serverTimestamp() });
}

// Cancel: the waiting match is deleted.
export function cancelGame(id) {
	return deleteDoc(matchRef(id));
}

// JOIN an open game. In a transaction: if two players click Join at the same moment, only one gets in.
// Throws an Error with a message for the player when the game is gone.
export async function joinGame(id, player, deck) {
	const mine = await gameVersion();
	await retried(async (t) => {
		const snapshot = await t.get(matchRef(id));
		const match = snapshot.data();
		if (!snapshot.exists() || match.status !== "waiting" || match.guest) throw new Error("Someone else joined this game first.");
		// (No time yet, while the server fills it in: not "gone".)
		const seen = ms(match.lastSeen);
		if (seen && Date.now() - seen > WAITING_GONE_MS) throw new Error("This game's host has left.");
		// The host runs another version of the game (another link, or an old copy): the match would split apart.
		if (match.host.deck.version !== mine) throw new Error(OTHER_VERSION);
		t.update(matchRef(id), {
			guest: seatOf(player, deck, mine),
			players: [match.host.uid, player.uid],
			status: "playing",
			startedAt: serverTimestamp(),
			lastMoveAt: serverTimestamp(),
		});
	});
}

// The open games and the matches being played, live: back(list) now and on every change. list = [{ id, ...the
// match }]. Gives back a function that stops listening.
export function watchLobby(back, onError) {
	return onSnapshot(
		query(matches, where("status", "==", "waiting")), // server version: waiting games only (a move costs no lobby read)
		(snapshot) => back(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
		onError
	);
}

// THE LIVE GAMES, asked for once (not live): the matches being played right now. One read per match.
export async function liveMatches() {
	const snapshot = await getDocs(query(matches, where("status", "==", "playing")));
	return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// THE LEADERBOARD: the n players with the most wins.
export async function topPlayers(n) {
	const snapshot = await getDocs(query(collection(db, "players"), orderBy("wins", "desc"), limit(n)));
	return snapshot.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

// A player's place on the leaderboard: 1 + how many players have more wins. (A count costs one read.)
export async function rankOf(wins) {
	const count = await getCountFromServer(query(collection(db, "players"), where("wins", ">", wins)));
	return count.data().count + 1;
}

// PLAYERS ONLINE: "I'm in the lobby" (call it every PRESENCE_MS), and how many were there lately.
// watching: the id of the match you're watching, or left out.
export function here(nickname, watching = null) {
	if (!uid()) return Promise.resolve(); // signed out in the meantime: nothing to say
	return setDoc(doc(db, "presence", uid()), { nickname, watching, lastSeen: serverTimestamp() });
}

export function gone() {
	if (!uid()) return Promise.resolve();
	return deleteDoc(doc(db, "presence", uid()));
}

export async function playersOnline() {
	const since = Timestamp.fromMillis(Date.now() - ONLINE_MS);
	const count = await getCountFromServer(query(collection(db, "presence"), where("lastSeen", ">=", since)));
	return count.data().count;
}

// How many people are watching a match (their presence says so). Someone whose tab closed without saying goodbye
// still counts until the match ends; fine for a counter.
export async function viewersOf(id) {
	const count = await getCountFromServer(query(collection(db, "presence"), where("watching", "==", id)));
	return count.data().count;
}

// ---------- Your saved decks ----------

// Your decks as saved under your account: { faction, decks }, or null if you never saved any.
export async function loadDecks() {
	const snapshot = await getDoc(doc(db, "decks", uid()));
	return snapshot.exists() ? snapshot.data() : null;
}

// Saves all your decks at once (each faction's deck, and the faction you play).
export function saveDecks(faction, decks) {
	return setDoc(doc(db, "decks", uid()), { faction, decks: plain(decks), updatedAt: serverTimestamp() });
}

// ---------- A match ----------

export async function loadMatch(id) {
	const snapshot = await getDoc(matchRef(id));
	return snapshot.exists() ? { id, ...snapshot.data() } : null;
}

// The match document, live (status, guest, rounds...). Gives back a function that stops listening.
export function watchMatch(id, back, onError) {
	return onSnapshot(matchRef(id), (snapshot) => back(snapshot.exists() ? { id, ...snapshot.data() } : null), onError);
}

// Which seats are Game Masters: read from each player's own record (players/{uid}.role, set only in the console),
// never from the match, which the players write themselves.
export async function gameMasters(match) {
	const isGM = async (player) => {
		if (!player) return false;
		const snapshot = await getDoc(doc(db, "players", player.uid));
		return snapshot.exists() && snapshot.data().role === "gm";
	};
	const [p1, p2] = await Promise.all([isGM(match.host), isGM(match.guest)]);
	return { p1, p2 };
}

// SEND A MOVE: it goes at the end of the log, number moveCount, in a transaction (two moves sent at the same moment
// get two different numbers, one after the other). The move is NOT applied here: it comes back through watchMoves,
// like the opponent's. A match that's over takes no more moves: then nothing is sent (no error: the move that ended
// it is on its way to this screen). Gives back true if the move was written, false if not (the match is over).
// The move may carry `sync` { at, state }, the sender's summary of the match (ui/match-flow.js, "the sync check").
export async function sendMove(id, move) {
	return retried(async (t) => {
		const snapshot = await t.get(matchRef(id));
		const match = snapshot.data();
		if (match.status !== "playing") return false;
		const n = match.moveCount;
		t.set(doc(movesOf(id), String(n)), { n, seat: move.seat, move: plain(move), by: uid(), at: serverTimestamp() });
		t.update(matchRef(id), { moveCount: n + 1, lastMoveAt: serverTimestamp() });
		return true;
	});
}

// THE MOVES, live and in order: back(moves) now (every move so far) and each time new ones come. moves = the whole
// list every time, [{ n, seat, move }...]: the caller remembers how many it has applied already.
// Firestore only sends the new moves over the network; the list is put together again on this computer.
// fromServer (2026-11-30): back(moves, fromServer). fromServer is false while the connection is lost: then the list
// comes from this computer's memory (Firestore keeps a copy), and new moves wait until the connection is back.
// Firestore reconnects BY ITSELF and then sends the moves that were missed, so the screen only has to say so.
export function watchMoves(id, back, onError) {
	return onSnapshot(
		query(movesOf(id), orderBy("n")),
		{ includeMetadataChanges: true }, // also tell when only the connection changed (no new move)
		(snapshot) => {
			const moves = snapshot.docs.map((d) => d.data());
			// Only a list with no gaps: 0, 1, 2... (a move missing in between would be applied out of order).
			const complete = moves.findIndex((m, i) => m.n !== i);
			back(complete === -1 ? moves : moves.slice(0, complete), !snapshot.metadata.fromCache);
		},
		onError
	);
}

// The scores of the finished rounds, for the lobby's live games list.
export function saveRounds(id, rounds) {
	return updateDoc(matchRef(id), { rounds: plain(rounds) });
}

// The match is over (both players' screens call this; only the first one changes anything). rounds: the scores of
// every round, the last one too.
export async function finishMatch(id, winner, rounds) {
	await retried(async (t) => {
		const snapshot = await t.get(matchRef(id));
		if (snapshot.data().status !== "playing") return;
		t.update(matchRef(id), { status: "over", winner: winner || "draw", rounds: plain(rounds), endedAt: serverTimestamp() });
	});
}

// Counts the match for this player: +1 win or +1 loss on players/{uid} (a draw counts for nobody), once. The
// match remembers it (p1Reported / p2Reported), so a reload of the end screen doesn't count it twice.
// result: "win", "loss" or "draw".
export async function reportResult(id, seat, result) {
	const flag = `${seat}Reported`;
	await retried(async (t) => {
		const snapshot = await t.get(matchRef(id));
		const match = snapshot.data();
		if (match.status !== "over" || match[flag]) return;
		if (result === "win") t.update(doc(db, "players", uid()), { wins: increment(1) });
		if (result === "loss") t.update(doc(db, "players", uid()), { losses: increment(1) });
		t.update(matchRef(id), { [flag]: true });
	});
}

// ---------- When something goes wrong (2026-11-30) ----------

// Firebase's errors come with a code ("unavailable", "permission-denied"...). explain() turns one into words for the
// player, and canRetry() says whether trying again in a moment may work (a network problem) or not (a refusal).
//
//   code                     what happened                                  try again?
//   unavailable, deadline... no internet, or Firebase can't be reached        yes, in a few seconds
//   resource-exhausted       the free plan's limit for today is used up      no (it resets once a day)
//   permission-denied        the database's rules said no                    no
//   unauthenticated          signed out                                      no
const RETRY_CODES = ["unavailable", "deadline-exceeded", "aborted", "internal", "cancelled", "unknown"];

export function canRetry(error) {
	if (!error) return false;
	if (RETRY_CODES.includes(error.code)) return true;
	// The browser's own "no internet" (a fetch that failed, like gameVersion's) has no code.
	return !error.code && /network|fetch|offline|load/i.test(String(error.message));
}

export function explain(error) {
	const code = error && error.code;
	if (code === "resource-exhausted") {
		return "The database's free limit for today is used up (Firebase's free plan). Online play works again after it resets, at midnight US Pacific time.";
	}
	if (code === "permission-denied") {
		return "The database refused this (permission denied). If the game was just updated, the database rules may need to be published again (firebase/README.md).";
	}
	if (code === "unauthenticated") return "You're not signed in any more. Go back to the menu and sign in again.";
	if (code === "not-found") return "This match isn't in the database any more.";
	if (canRetry(error)) return "No connection to the game's server. Check the internet.";
	return (error && error.message) || String(error);
}

// Runs task() and, while it fails with a network problem, tries again: after 1 s, 2 s, 4 s... (at most 10 s apart),
// for about a minute. waiting(attempt) is told before each new try (to show "Reconnecting..."). Any other error, or
// still no connection after the last try, is thrown.
export async function withRetries(task, waiting = () => {}, tries = 8) {
	for (let attempt = 1; ; attempt++) {
		try {
			return await task();
		} catch (error) {
			if (!canRetry(error) || attempt >= tries) throw error;
			waiting(attempt);
			await new Promise((resolve) => setTimeout(resolve, Math.min(1000 * 2 ** (attempt - 1), 10000)));
		}
	}
}

// ---------- Cleaning up (2026-11-30) ----------
//
// Firebase's free plan (Spark) has no server code (no Cloud Functions), so the players' own screens clean up:
//
//   match ends -> both screens count the result (p1Reported, p2Reported)
//              -> the screen that sees BOTH counted deletes the moves, then the match        (clearIfDone)
//   a match left behind (a closed tab, an internet cut): nothing for a day
//              -> one of its players opens the lobby -> it's deleted then                    (sweepMyOldMatches)
//
// The database rules (firebase/firestore.rules, "clearable") allow only these two cases, and only for a player of
// that match: a live match can never be deleted, and nobody can delete someone else's.
// Cost: one read and one delete per move, once per match (a match has about 50-120 moves). The free plan allows
// 50,000 reads and 20,000 deletes a day: a few hundred matches.
export const STALE_MS = 24 * 60 * 60 * 1000; // a match nobody played for this long is "left behind"
const BATCH = 20; // moves deleted per batch (a batch is one request to the database)

// Has this match been left behind? (The same test as the rules' "clearable", so the database agrees.)
export function isStale(match, now = Date.now()) {
	const old = (time) => ms(time) > 0 && now - ms(time) > STALE_MS;
	if (match.status === "waiting") return old(match.lastSeen);
	if (match.status === "playing") return old(match.lastMoveAt);
	if (match.status === "over") return old(match.endedAt);
	return false;
}

// Both players' results are counted: nothing is left to do with this match.
export const isDone = (match) => match.status === "over" && match.p1Reported === true && match.p2Reported === true;

// Deletes a match: first all its moves (the rules check the match while they're deleted), then the match itself.
export async function clearMatch(id) {
	for (;;) {
		const snapshot = await getDocs(query(movesOf(id), limit(100)));
		if (snapshot.empty) break;
		for (let i = 0; i < snapshot.docs.length; i += BATCH) {
			const batch = writeBatch(db);
			snapshot.docs.slice(i, i + BATCH).forEach((d) => batch.delete(d.ref));
			await batch.commit();
		}
	}
	await deleteDoc(matchRef(id));
}

// After your result is counted (online-match.js): if the other player's is too, the match is deleted. If not, the
// other player's screen does it when theirs is counted. (Both at the same moment: the second one just fails, quietly.)
export async function clearIfDone(id) {
	const match = await loadMatch(id);
	if (match && isDone(match)) await clearMatch(id);
}

// When you open the lobby: your own matches that are done or left behind are deleted (at most 5, and at most once
// every 6 hours on this computer, so it costs almost nothing). Errors are only written in the Console: it's tidying.
const SWEEP_EVERY_MS = 24 * 60 * 60 * 1000; // server version: once a day
export async function sweepMyOldMatches() {
	const me = uid();
	if (!me) return 0;
	const key = `aom-swept-${me}`;
	try {
		if (Date.now() - Number(localStorage.getItem(key) || 0) < SWEEP_EVERY_MS) return 0;
		localStorage.setItem(key, String(Date.now()));
	} catch {} // (a private window may refuse localStorage: then it sweeps every time, still cheap)
	const snapshot = await getDocs(query(matches, where("players", "array-contains", me)));
	const old = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).filter((m) => isDone(m) || isStale(m));
	let cleared = 0;
	for (const match of old.slice(0, 20)) {
		try {
			await clearMatch(match.id);
			cleared++;
		} catch (error) {
			console.warn("An old match couldn't be cleared:", match.id, error);
		}
	}
	return cleared;
}
