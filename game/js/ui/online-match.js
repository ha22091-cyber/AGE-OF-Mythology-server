// AN ONLINE MATCH (2026-11-22): index.html?match=<id> plays that match against the other player, on the SAME board
// as single player. The lobby (ui/lobby.js) opens it once both players are in.
// This file connects: it checks who's signed in, loads the match from the database (both decks and the seed), finds
// your seat (the host plays p1, the guest p2), then hands the match to ui/match-flow.js (startOnlineMatch) and feeds
// it every move of the log as it comes (receiveMove). Your own moves are sent with js/net/online.js (sendMove).
// At the end it counts your win or loss on your account.
// Reloading the page is safe: the moves so far are carried out again, and the match goes on where it was.
//
// CONNECTION PROBLEMS (2026-11-30): instead of a frozen screen, a red strip at the top says what's going on
// ("Connection lost, reconnecting..."). Firestore reconnects by itself and then sends the moves that were missed;
// they're carried out one after another, and the match goes on. A move YOU make while the connection is down is
// sent again until it gets through (it carries an id, so it's never sent twice). Only an error that waiting can't
// fix (the database's rules said no, today's free limit is used up) stops the match, with a message saying which.
//
//   internet cut ──> strip: "Connection lost, reconnecting..." ──> internet back ──> missed moves played ──> strip gone
//   reload (F5)  ──> the whole log is loaded and carried out at once ──> the match goes on where it was
import { startOnlineMatch, receiveMove } from "./match-flow.js";
import { showWarning } from "./warning.js";
import { showScreen } from "./screens.js";

const statusBox = document.getElementById("online-status");
export const LOBBY_PAGE = "index.html?lobby"; // the end screen's "Back to the lobby" (main.js)

export async function startOnline(id) {
	showScreen("board-screen");
	say("Connecting...");
	let net;
	let accounts;
	try {
		[net, accounts] = await Promise.all([import("../net/online.js"), import("../net/accounts.js")]);
	} catch {
		return stop("No connection", "Online play needs the internet (Firebase couldn't be reached).");
	}
	// Who's signed in. If the profile can't be loaded, say so instead of staying on "Connecting..." forever.
	// TWO WINDOWS OF THE SAME BROWSER SHARE ONE SIGN-IN: signing in as another player in one window signs this window
	// in as that player too. Then this screen would send moves for the wrong seat (refused) and the match would
	// seem stuck. So the listener stays on: if the account changes during the match, the match stops with a message.
	let answered = false;
	let playingAs = null;
	const { player, error } = await new Promise((resolve) => {
		accounts.onPlayerChange((player, error) => {
			if (!answered) {
				answered = true;
				return resolve({ player, error });
			}
			if (error) return; // a short network problem later on isn't an account change
			if (playingAs && (!player || player.uid !== playingAs)) {
				stop("Another account signed in", "This browser now uses a different account (in another tab or window). For two players on one PC, use two different browsers, or one normal and one private (incognito) window.");
			}
		});
	});
	playingAs = player && player.uid;
	if (error) return stop("No connection", "Your account couldn't be loaded. Check the internet and reload the page.");
	if (!player) return stop("Sign in first", "Go back to the menu and click Multiplayer.");
	// v1.2: the lobby of THIS tab noted who it played as (ui/lobby.js goToMatch). Someone else signed in now: another
	// tab changed the account before this page opened, so this tab would take the other player's seat.
	let lobbyPlayer = null;
	try {
		lobbyPlayer = sessionStorage.getItem("aom-match-player");
	} catch {}
	if (lobbyPlayer && lobbyPlayer !== player.uid) {
		return stop("Another account signed in", "This browser now uses a different account (in another tab or window). For two players on one PC, use two different browsers, or one normal and one private (incognito) window.");
	}

	// No internet just now: tried again for about a minute ("Connecting... (try 2)") before giving up.
	const retrying = (attempt) => say(`Connecting... (try ${attempt + 1})`);
	let data;
	try {
		data = await net.withRetries(() => net.loadMatch(id), retrying);
	} catch (error) {
		return stop("The match couldn't be loaded", net.explain(error));
	}
	if (!data) return stop("This match isn't here any more", "It was cancelled, or it's over and was cleared away. Go back to the lobby.");
	const seat = data.host.uid === player.uid ? "p1" : data.guest && data.guest.uid === player.uid ? "p2" : null;
	if (!seat) return stop("This isn't your match", "Only its two players can play it. (Watch it from the lobby.)");
	if (data.status === "waiting") return stop("Nobody has joined yet", "Go back to the lobby and wait there.");

	// Both players must run the same version of the game (js/net/online.js, gameVersion): otherwise the two screens
	// would play two different matches. Checked before the first move, so the match doesn't start at all.
	let mine;
	try {
		mine = await net.withRetries(() => net.gameVersion(), retrying);
	} catch (error) {
		return stop("The match couldn't be loaded", `${net.explain(error)} Reload the page to try again.`);
	}
	if (data.host.deck.version !== mine || data.guest.deck.version !== mine) {
		console.error("Different versions. Mine:", mine, "host:", data.host.deck.version, "guest:", data.guest.deck.version);
		return stop("Different versions of the game", net.OTHER_VERSION);
	}

	// The Game Master marks change what the engine allows, so both screens MUST have the same ones: if they can't be
	// read, the match doesn't start (guessing "no GM" on one computer only would split the two matches apart).
	let gm;
	try {
		gm = await net.withRetries(() => net.gameMasters(data), retrying);
	} catch (error) {
		return stop("The match couldn't be loaded", `${net.explain(error)} Reload the page to try again.`);
	}

	// The ids of the moves in the log so far (see send, below).
	const inLog = new Set();
	const setup = {
		players: {
			p1: { name: data.host.nickname, deck: data.host.deck, gm: gm.p1 },
			p2: { name: data.guest.nickname, deck: data.guest.deck, gm: gm.p2 },
		},
		seed: data.seed,
		seat: seat,
		// Your move goes out with an id (in its sync part, which the engine never sees). If the connection drops while
		// it's being sent, it's sent again once the connection is back, unless the log already has it (the first try
		// got through, only the answer was lost): so a move is never carried out twice.
		send: async (move) => {
			const sent = { ...move, sync: { ...move.sync, id: `${seat}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}` } };
			try {
				return await net.withRetries(
					() => (inLog.has(sent.sync.id) ? true : net.sendMove(id, sent)),
					() => connection("Connection lost, reconnecting... Your move will be sent when it's back."),
					12 // about 1.5 minutes of trying
				);
			} catch (error) {
				throw new Error(net.explain(error));
			}
		},
		// The host's screen writes the rounds' scores, for the lobby's live games. (The last round's go with the end.)
		onRound: (match) => {
			if (seat === "p1" && match.phase !== "matchEnd") net.saveRounds(id, match.rounds).catch(console.error);
		},
		// The end: the match is marked over, then your win or loss is counted (once, even after a reload).
		onEnd: async (match) => {
			const result = match.winner === seat ? "win" : match.winner ? "loss" : "draw";
			try {
				await net.withRetries(() => net.finishMatch(id, match.winner, match.rounds));
				await net.withRetries(() => net.reportResult(id, seat, result));
			} catch (error) {
				console.error(error);
				return showWarning("Your result wasn't saved", [net.explain(error)]);
			}
			// Both results counted: the match and its moves are deleted (js/net/online.js, "Cleaning up"). Only tidying:
			// if it fails, it's done later from the lobby.
			stopWatching();
			// Server version: no clean-up right after the match (fewer reads); the lobby's daily sweep deletes it.
		},
	};

	let delivered = -1; // how many moves of the log the screen has; -1: the match hasn't started on screen yet
	let stopWatching = () => {};
	let tries = 0; // listening again after an error

	// The moves, live. When the connection drops, Firestore keeps listening and catches up by itself once it's back
	// (fromServer false -> true). Only if the listening itself breaks (onError) is it started again here.
	const listen = () => {
		stopWatching = net.watchMoves(id, onMoves, (error) => {
			if (!net.canRetry(error) || ++tries > 8) {
				return stop("The connection to the match was lost", `${net.explain(error)} Reload the page to go on.`);
			}
			connection("Connection lost, reconnecting...");
			setTimeout(listen, Math.min(1000 * 2 ** tries, 15000));
		});
	};

	function onMoves(moves, fromServer) {
		if (!fromServer) return connection(navigator.onLine ? "Connection lost, reconnecting..." : "You're offline. The match goes on when the internet is back.");
		tries = 0;
		connection("");
		for (const m of moves) if (m.move.sync && m.move.sync.id) inLog.add(m.move.sync.id);
		if (delivered === -1) {
			// Started only from the database's own list, never from this computer's copy (it could miss moves).
			say("");
			// When the database wrote the last move (or started the match): your turn timer goes on from there after a
			// reload, instead of starting a fresh 3 minutes (v1.2, ui/match-flow.js TURN_LIMIT_MS).
			const last = moves[moves.length - 1];
			setup.lastMoveAt = last ? net.ms(last.at) : net.ms(data.lastMoveAt);
			try {
				startOnlineMatch(setup, moves.map((m) => m.move));
			} catch (error) {
				return stop("The match couldn't start", error.message); // e.g. a deck that breaks the deck rules
			}
			delivered = moves.length;
			return;
		}
		// The moves that came while you were away too: one after another, in the log's order.
		for (; delivered < moves.length; delivered++) receiveMove(moves[delivered].move);
	}

	window.addEventListener("offline", () => connection("You're offline. The match goes on when the internet is back."));
	listen();
}

// The red strip about the connection (under the blue one that says whose turn it is). "" hides it.
let connectionBox = null;
function connection(text) {
	if (!connectionBox) {
		connectionBox = document.createElement("div");
		connectionBox.id = "connection-status";
		statusBox.after(connectionBox);
	}
	connectionBox.textContent = text;
	connectionBox.hidden = !text;
}

function say(text) {
	statusBox.textContent = text;
	statusBox.hidden = !text;
}

// Something went wrong: the message, and the end screen's button takes you back to the lobby.
function stop(title, text) {
	say("");
	connection("");
	showWarning(title, [text]);
	document.getElementById("end-screen").hidden = false;
	document.getElementById("end-title").textContent = title;
	document.getElementById("end-text").textContent = text;
	document.getElementById("end-rounds").hidden = true;
}
