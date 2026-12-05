// Every ability, by id: the name players see, what it does, and the code that makes it happen.
// The code only changes the match state (where cards are, who sees what); the board redraws itself after.
// DRAFT names and descriptions from your idea list in docs/rules.md: rename them to fit the theme.
//
// How the engine (core/game.js) uses these:
//   onPlay(match, card, seat, row, target)
//                                  when a card is played, or a leader uses its ability.
//                                  The engine has already taken the card out of the hand, and put a unit on its row
//                                  (a spy on the opponent's row). A special card is placed by its onPlay.
//                                  match = the whole match (core/game.js), seat = "p1" or "p2" (who played it),
//                                  row = the row the player chose (only for chooseRow: the horn)
//                                  target = the card on the board the player chose (only for targetsOwnUnit: the decoy)
//   onChoose(match, chosen, seat)  for abilities where the player picks a card first (Resurrection). onPlay sets
//                                  match.choice = { seat, ability, from, cards }:
//                                    seat     who must choose
//                                    ability  whose onChoose is called with the chosen card
//                                    from     the pile the cards are in: "discard" (it could be "deck", "hand")
//                                    cards    the uids that can be chosen
//                                  The turn waits. The player sends { type: "choose", seat, uid }, and the engine
//                                  empties match.choice and calls onChoose (core/game.js).
//   onTurnStart(match, card, side, turn)
//                                  for a card lying on the board: called at the start of every turn.
//                                  side = the side it lies on, turn = whose turn starts (the Old Man's squeeze)
//   onDestroyed(match, card, side) when the card is destroyed: burned by Scorch or sacrificed for a wish, NOT
//                                  the end of the round (the Royal Scribe draws a card). See destroy, below.
// Settings the engine and the board read:
//   goesToOpponent: true           the unit goes on the opponent's row (the spy)
//   chooseRow: true                the player picks one of their rows for it, beside the row (the horn)
//   rows: ["close", "ranged"]      the player picks which of these rows the unit goes on (Agile)
//   targetsOwnRow: true            the player picks one of their rows for it to act on (Transformation)
//   targetsOwnUnit: true           the player picks a unit on one of their rows (the decoy)
//   targetsEnemyUnit: true         the player picks a unit on the opponent's side (Possessed, the Old Man).
//                                  enemyRows: only on these rows. With no card picked, it takes the strongest.
//                                  canTarget(card, target): false for a unit it may not pick (the Old Man: one he
//                                  already rode)
//   playsAnywhere: true            a special card with nothing to pick: any of your rows plays it (Scorch)
//   luresWeakest: true             the player clicks one of the opponent's weakest units (Lured Away, Majnoon)
//   targetsSleeper: true           the player picks a card on their rows that needs activation (Tablet of Destinies)
//   activate(match, unit, row)     on a unit's ability: what happens when it's activated (the Mimic)
//   clearsWeather: true            played on the weather box (Clear Weather)
//   needsWish: true                the player picks a wish and the units that pay for it (the Genie)
//   weatherRow: "close"            the row a weather card hits
//   modes: { id: { name, ... } }   a leader whose move picks a mode and a row (the Red King)
//   choices(match, seat, row)      a leader whose move picks a row and one of the ids this gives back (Scheherazade)
//
// Fields a card can carry during a match (they're not in cards.js; they go away when it leaves the board):
//   boost      a number added to its power at the very end (Possessed steals with it, the Old Man squeezes)
//   ridesOn    the Old Man: the uid of the card he rides on; squeezed: how much he took from it so far
//   rode       the Old Man: every uid he has ridden (kept in the hand after a Decoy, forgotten in the discard pile)
// Two optional fields in cards.js (only on the cards that need them):
//   summons         Avenger: the id of the card that takes its place
//   transformsInto  Mimic: the id of its true form
import { randomInt } from "./random.js";
import { CARDS, ROWS } from "./cards.js";

export const ABILITIES = {
	// SUMMON (Gwent's Muster): the card calls every unit of its group (the `group` field in cards.js) out of your
	// hand and your deck, each onto its own row. One card played, the whole group on the board.
	// The cards it brings don't use their own ability: they were called, not played.
	summon: {
		name: "Summon",
		description: "Also plays every card with the same group from your hand and your deck.",
		onPlay(match, card, seat) {
			summonGroup(match, card, seat);
		},
	},

	// PACK (the Ghouls): calls every card with the same group from your hand and deck, and doubles every member's
	// power only while the ENTIRE group from cards.js is on your board together (miss even one, and none get buffed).
	pack: {
		name: "Pack",
		description: "Calls every card with the same group from your hand and your deck. If the whole group is on your board together, each counts double.",
		onPlay(match, card, seat) {
			summonGroup(match, card, seat);
		},
	},

	// RESURRECTION (Gwent's Medic): you choose a unit in your discard pile, and it is played at once, as if from
	// your hand. So its own ability happens too: a spy goes to your opponent's side and draws you 2 cards, a
	// Summon card brings its group, and a Resurrection card lets you choose again.
	// Only units can come back (no special cards). A spy your opponent played on your side lies in YOUR discard
	// pile after the round, so you can bring it back and send it to their side.
	// With no unit in your discard pile, nothing happens: the card is just a unit on its row.
	// It's a move in two steps: onPlay asks for the choice (match.choice), and the turn waits. The player then
	// sends { type: "choose", seat, uid }, and the engine calls onChoose with the chosen card.
	resurrection: {
		name: "Resurrection",
		description: "Choose a unit card from your discard pile: it is played at once, and its ability happens too.",
		onPlay(match, card, seat) {
			// Water of Life also lifts a curse (Wailing Heads) from the row it lands on (Hamza 2026-12-02).
			if (card.id === "water_of_life") liftCurse(match, seat, card.row);
			const units = match[seat].discard.filter(isTargetableUnit);
			if (units.length > 0) {
				match.choice = { seat: seat, ability: "resurrection", from: "discard", cards: units.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, seat) {
			const discard = match[seat].discard;
			discard.splice(discard.indexOf(chosen), 1);
			comeIntoPlay(match, chosen, seat);
		},
	},

	// GRAVEROBBER (Al-Sa'luwa): like Resurrection, but steals a unit from your OPPONENT'S discard pile and plays
	// it onto your side at once (its ability happens for you too). Legendary units can't be stolen.
	graverobber: {
		name: "Graverobber",
		description: "Choose a unit card from your opponent's discard pile: it is played on your side at once, and its ability happens too.",
		onPlay(match, card, seat) {
			const units = match[other(seat)].discard.filter(isTargetableUnit);
			if (units.length > 0) {
				match.choice = {
					seat: seat,
					owner: other(seat),
					ability: "graverobber",
					from: "discard",
					cards: units.map((c) => c.uid),
				};
			}
		},
		onChoose(match, chosen, seat) {
			const discard = match[other(seat)].discard;
			discard.splice(discard.indexOf(chosen), 1);
			chosen.owner = seat;
			comeIntoPlay(match, chosen, seat);
		},
	},

	// SHAPESHIFT (v1.1, Hamza 2026-11-30; until v1.1 the id was wrongly "mimic"): when it's played, with no
	// activation, you choose a non-legendary unit on your OPPONENT'S side of the board. This card turns into a copy
	// of it, on your side, with +2 power, and the copied card's ability happens. The opponent's card stays where it is.
	// A Legendary Shapeshift (Tantal) keeps its Legendary immunity after the change. Other Shapeshifts can't be picked.
	// Units on a row the opponent protected with the Seven-Eyed Bead can't be copied either (Hamza 2026-12-06: "it's
	// protected"; isShielded, below). Nobody left to copy: nothing happens, the card stays itself.
	shapeshift: {
		name: "Shapeshift",
		description: "Choose a non-legendary unit on your opponent's side (not on a row the Seven-Eyed Bead protects): this card turns into a copy of it with +2 power, and its ability happens.",
		onPlay(match, card, seat) {
			const valid = (c) => isTargetableUnit(c) && c.ability !== "shapeshift" && !isShielded(match, c);
			const units = ROWS.flatMap((row) => match[other(seat)].rows[row].filter(valid));
			if (units.length > 0) {
				match.choice = {
					seat: seat,
					owner: other(seat),
					ability: "shapeshift",
					from: "board",
					sourceUid: card.uid,
					cards: units.map((c) => c.uid),
				};
			}
		},
		onChoose(match, chosen, seat, choice) {
			const source = findUnit(match, seat, choice.sourceUid);
			if (!source) return;
			const oldRow = match[seat].rows[source.row];
			const idx = oldRow.indexOf(source);
			if (idx !== -1) oldRow.splice(idx, 1);
			const keepLegendary = Boolean(source.legendary);
			const copiedRow = chosen.row;
			const copiedPower = chosen.power + 2;
			delete source.transformsInto;
			delete source.summons;
			delete source.images;
			delete source.boost;
			delete source.ridesOn;
			delete source.squeezed;
			delete source.rode;
			const template = CARDS[chosen.id] || chosen;
			Object.assign(source, template, {
				id: chosen.id,
				uid: source.uid,
				owner: seat,
				faction: source.faction,
				row: copiedRow,
				power: copiedPower,
				image: chosen.image ?? template.image ?? "",
			});
			if (keepLegendary) source.legendary = true;
			else delete source.legendary;
			comeIntoPlay(match, source, seat, copiedRow);
		},
	},

	spy: {
		name: "Spy",
		description: "Goes to your opponent's side of the board and draws you 2 cards.",
		goesToOpponent: true, // the engine puts it on their row: its power counts for them
		onPlay(match, card, seat) {
			const player = match[seat];
			player.hand.push(...player.deck.splice(0, 2)); // the top 2 cards of your deck
		},
	},

	// REVEAL: you see ONE card of your opponent's hand, picked at random. Not the whole hand: that was too strong
	// (your call, 2026-11-15). The card stays face up for you, in their hand on the board, for as long as they hold
	// it. It works like the Genie's wish for sight (seeCards, below).
	// It's for a LEADER (or a legendary card, once they exist), not a normal unit: the card check
	// (create-card.js) says so if a unit gets it.
	reveal: {
		name: "Reveal",
		description: "You see one card of your opponent's hand, picked at random. It stays face up for you while they hold it.",
		onPlay(match, card, seat) {
			seeCards(match, seat, 1);
		},
	},

	steal: {
		name: "Steal",
		description: "Takes the top card of your opponent's deck into your hand.",
		onPlay(match, card, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},

	// PICKPOCKET (Zamanak, Kurds; Hamza 2026-12-05: "you play it at your side, but you're gonna get 2 cards from your
	// opponent's deck"): a unit. When it's played, the top 2 cards of your opponent's deck go into your hand, and are
	// yours now (like the Tablets of Destiny, on a unit). The deck order is the match's own, so online stays in step.
	pickpocket: {
		name: "Pickpocket",
		description: "When played, take the top 2 cards of your opponent's deck into your hand.",
		onPlay(match, card, seat) {
			const stolen = match[other(seat)].deck.splice(0, 2);
			for (const c of stolen) c.owner = seat;
			match[seat].hand.push(...stolen);
		},
	},

	// THE HORN: a special card. You choose one of your rows; it goes in the slot beside that row, and every unit
	// in that row counts double (see powerOf below). One horn per row.
	horn: {
		name: "Horn",
		description: "Choose one of your rows: every unit in it counts double. One horn per row.",
		chooseRow: true,
		onPlay(match, card, seat, row) {
			match[seat].horns[row] = card;
		},
	},

	// THE BUFF: a unit that lifts the other units in its row: each of them counts +1, in any weather (see powerOf
	// below). Two buff units: +2, and so on. Nothing happens at the moment it's played, so its onPlay is empty.
	buff: {
		name: "Buff",
		description: "Every other unit in this row counts +1, even in bad weather.",
		onPlay() {},
	},

	// RALLY (Kawa the Blacksmith, Hamza 2026-12-04): a stronger Buff. Every other unit in its row counts +2, in any
	// weather. Like the Buff, nothing happens at the moment it's played: the +2 is in powerOf.
	rally: {
		name: "Rally",
		description: "Every other unit in this row counts +2, even in bad weather.",
		onPlay() {},
	},

	// THE BOND (Gwent's Tight Bond, the handshake): bond cards of the same group (the `group` field in cards.js)
	// make each other stronger while they share a row. Two of them: each counts double. Three: each counts triple.
	// So three 4s are worth 4 x 3 + 4 x 3 + 4 x 3 = 36. Nothing happens at the moment one is played: the counting
	// is in powerOf below.
	bond: {
		name: "Bond",
		description: "With other Bond cards of the same group in its row, each counts its power times how many they are: two count double, three count triple.",
		onPlay() {},
	},

	// PANTHEON (the gods, Hamza 2026-12-01): like the Bond (the handshake), but the gods don't have to share a row and
	// need no group. Every Pantheon card on your side of the board, on ANY row, counts its power times how many
	// Pantheon cards you have there: two gods count double, three count triple. So a 6 and a 7 together are worth
	// 12 + 14 = 26. When a god leaves the board, the others count less again. The counting is in powerOf below.
	pantheon: {
		name: "Pantheon",
		description: "Every Pantheon god on your side, on any row, counts its power times how many Pantheon gods you have: two count double, three count triple.",
		onPlay() {},
	},

	// DIVINE TRIAD (Anu, Hamza 2026-12-02): Anu, the head of the triad of great gods (Anu, Enlil, Enki). While Anu is
	// on your board, each of the three that is on your board (any row) counts its power times how many of them are
	// there: Anu + one more = each counts double, all three = each counts triple. Anu alone: no change.
	// Enlil and Enki keep their own abilities too. The maths is in powerOf (TRIAD, below), like Pantheon.
	triad: {
		name: "Divine Triad",
		description: "While Anu is on your board, Anu, Enlil and Enki each count times how many of the three you have there: two count double, three count triple. Anu also gets +1 for each of Enlil, Enki and Shamash on your board.",
		onPlay() {},
	},

	// NIGHT VANGUARD (Kurds, Hamza 2026-12-02, from his Kurdish file): a Horseman of Mariwan with it counts +1 for
	// every OTHER Horseman of Mariwan on your side, on any row (MARIWAN, below). The maths is in powerOf.
	vanguard: {
		name: "Night Vanguard",
		description: "+1 power for every other Horseman of Mariwan on your side of the board.",
		onPlay() {},
	},

	// SLEIGHT OF HAND (Kurds, Hamza 2026-12-02; "Pilfer" in his Kurdish file, renamed): when played, your opponent's
	// WEAKEST unit (legendary units can't be robbed) loses 2 power, and this card gains 2. If several are equally weak,
	// the match's own random numbers pick one, so both computers agree online. The amount is fixed when it's played
	// (boosts, like Possessed). Nobody on their side: it's just a unit.
	pilfer: {
		name: "Sleight of Hand",
		description: "When played, your opponent's weakest unit loses 2 power and this card gains 2.",
		onPlay(match, card, seat) {
			const side = other(seat);
			const weakest = weakestUnits(match, side);
			if (weakest.length === 0) return;
			const victim = weakest[randomInt(match, weakest.length)];
			if (isShielded(match, victim)) return; // the Seven-Eyed Bead's row: blocked
			const taken = Math.min(PILFER_AMOUNT, powerOf(match, victim, side)); // can't take more than it has
			victim.boost = (victim.boost || 0) - taken;
			card.boost = (card.boost || 0) + taken;
		},
	},

	// VOW OF VENGEANCE (Al-Zir Salim, Hamza's "arab short" file, 2026-12-05). Two parts:
	//   1. When played: if you had fewer units on the board than your opponent (counted before he came), your
	//      opponent's strongest unit takes 3 damage (legendary units and the Bead's row are safe). At 0 power it is
	//      destroyed, like the Red King's fire.
	//   2. While he is on the board, he gains +1 (VOW_GAIN) for EVERY other unit on his side that is destroyed, on
	//      any row (Hamza 2026-12-05): a Scorch that burns 3 of your units is +3, a Genie's wish that sacrifices
	//      your units is +1 for each, the Three Apples, fire... The end of a round is
	//      not destroying: see destroy (below). It goes by the ABILITY, not the card, so a copy works the same: a
	//      Shapeshifter that turned into him, a Corpse Eater that ate him, Al-Zir lured over by Majnoon (he is
	//      on YOUR side then, so he avenges YOUR units).
	vow: {
		name: "Vow of Vengeance",
		description: "When played, if you have fewer units on the board than your opponent, their strongest unit takes 3 damage. Gains +1 power for every other unit on your side that is destroyed.",
		onPlay(match, card, seat) {
			const side = other(seat);
			const mine = unitCount(match, seat) - 1; // he is already on his row: count the board before he came
			if (mine >= unitCount(match, side)) return;
			const skip = ROWS.flatMap((r) => match[side].rows[r]).filter((c) => isShielded(match, c)).map((c) => c.uid);
			const victim = strongestUnit(match, side, ROWS, skip);
			if (!victim) return;
			victim.boost = (victim.boost || 0) - VOW_DAMAGE;
			if (powerOf(match, victim, side) <= 0) {
				const cards = match[side].rows[victim.row];
				cards.splice(cards.indexOf(victim), 1);
				destroy(match, victim, side);
			}
		},
	},

	// WAILING HEADS (the Waq-Waq Tree, Hamza 2026-12-02): a CURSE on your opponent's row facing it (CURSE_ROW, siege).
	// It counts down CURSE_DELAY of their turns (the countdown shows on the row): from then on, at the start of each of their turns
	// every unit in that row loses 1 power (never below 0; legendary units are safe). It lasts while the tree is on the
	// board. Two things lift it: Water of Life played on that row, or the Seven-Eyed Bead (liftCurse, below).
	// The countdown is kept on the tree's card (curseRow, curseWait): plain data, so both computers agree online.
	wailing: {
		name: "Wailing Heads",
		description: "Curses your opponent's siege row. After 2 of their turns, every unit in it loses 1 power at the start of each of their turns. Water of Life or the Seven-Eyed Bead lifts the curse.",
		onPlay(match, card) {
			card.curseRow = CURSE_ROW;
			card.curseWait = CURSE_DELAY;
		},
		onTurnStart(match, card, side, turn) {
			if (turn === side || !card.curseRow) return; // only at the start of the cursed player's turns
			// The countdown: one less at each of their turns; at 0 it bites, that turn and every turn after.
			if (card.curseWait > 0) {
				card.curseWait--;
				if (card.curseWait > 0) return;
			}
			for (const unit of match[turn].rows[card.curseRow]) {
				if (isTargetableUnit(unit) && !isShielded(match, unit) && powerOf(match, unit, turn) > 0) unit.boost = (unit.boost || 0) - 1;
			}
		},
	},

	// THE SEVEN-EYED BEAD (Hamza 2026-12-02): a special card, the Iraqi blue charm against the evil eye. Pick one of
	// your rows: every curse on it is lifted (Wailing Heads). Then the bead goes to your discard pile.
	// Since 2026-12-03 it also wakes paralysed units (al-Jathoom) and thaws frozen ones (Geshtinanna) in that row.
	// THE WARD (Hamza 2026-12-04: "it should protect the whole row from any attack... he can try to attack, but it will
	// block the attack"): the ROW is warded until the round ends (player.wards), so units played there later are safe
	// too. The opponent may still aim at them, but every attack on that row does nothing: see isShielded, below.
	bead: {
		name: "Seven-Eyed Bead",
		description: "Pick one of your rows: every curse on it is lifted (Wailing Heads, paralysis, frost, the Three Apples), and until the round ends it is protected: every attack on its units is blocked (weather still counts).",
		targetsOwnRow: true,
		onPlay(match, card, seat, row) {
			liftCurse(match, seat, row);
			const wards = match[seat].wards || [];
			if (!wards.includes(row)) match[seat].wards = [...wards, row];
			match[seat].discard.push(card);
		},
	},

	// PARALYSE (al-Jathoom, Hamza 2026-12-03): the sleep-paralysis demon sits on a sleeper's chest. Pick a unit on your
	// opponent's side (not a legendary one): it is paralysed and counts 0 while it stays on the board. The
	// Seven-Eyed Bead (or Water of Life) played on its row wakes it, and units warded by the Bead can't be picked.
	// With nothing picked (brought back by Resurrection), it sits on their strongest unit that it may pick.
	// The mark is a plain field on the unit (paralyzed), so both computers agree online.
	paralyze: {
		name: "Paralyse",
		description: "Pick a unit on your opponent's side: it is paralysed and counts 0 while it stays on the board. The Seven-Eyed Bead wakes it, and protects units from it.",
		targetsEnemyUnit: true,
		canTarget: (card, target) => !target.paralyzed,
		onPlay(match, card, seat, row, target) {
			const side = other(seat);
			const skip = ROWS.flatMap((r) => match[side].rows[r]).filter((c) => c.paralyzed).map((c) => c.uid);
			const victim = target || strongestUnit(match, side, ROWS, skip);
			if (victim && !isShielded(match, victim)) victim.paralyzed = true; // the Bead's row: blocked
		},
	},

	// THE THREE APPLES (Hamza 2026-12-03): a special card from the Arabian Nights tale of the same name, where three
	// apples lead to a murder. Pick a unit on your opponent's side (not a legendary one): it is DOOMED. At the start of
	// each of its owner's turns the countdown drops by one, and at 0 the unit is destroyed (DOOM_DELAY: it dies at the
	// start of their 3rd turn, so they get 2 turns to use it or save it). If its owner has passed, the countdown runs on
	// your turns instead. The Seven-Eyed Bead (or Water of Life) on its row lifts the doom. If the round ends first, the
	// unit leaves the board normally and the doom is gone. Then the apples go to your discard pile.
	// The countdown is a plain field on the unit (doomWait), so both computers agree online.
	doom: {
		name: "The Three Apples",
		description: "Pick a unit on your opponent's side: it is doomed, and is destroyed at the start of their 3rd turn from now. The Seven-Eyed Bead saves it.",
		targetsEnemyUnit: true,
		needsTarget: true, // a special card: with no unit to pick it can't be played (Throw away is offered)
		canTarget: (card, target) => !target.doomWait,
		onPlay(match, card, seat, row, target) {
			if (target && !isShielded(match, target)) target.doomWait = DOOM_DELAY; // the Bead's row: blocked
			match[seat].discard.push(card);
		},
	},

	// FREEZE (Geshtinanna, Hamza 2026-12-03): while she is in the underworld, the land above is in winter. A HAILSTORM
	// (Hamza's pick): every unit NOW on the ranged and siege rows, on BOTH sides, freezes: it counts as power 1, like
	// weather, until it leaves the board (units played there later are not frozen; Geshtinanna herself isn't).
	// Clear Weather thaws every frozen unit; so does the Seven-Eyed Bead, on its row. Legendary units don't freeze.
	// THE FROST NEEDS HER (Hamza 2026-12-06: "if this card is removed from the board, the ability also should be
	// disabled"): each frozen unit remembers who froze it (frozen = her uid). When she leaves the board (burned by a
	// Scorch, taken back by a Decoy, ...), every unit she froze thaws at once (isFrozen and thawFrost, below). If she is
	// lured to the other side she is still on the board, so the frost stays.
	freeze: {
		name: "Hailstorm",
		description: "Every unit now on the ranged and siege rows, on both sides, freezes: it counts as power 1 while this card stays on the board. Clear Weather or the Seven-Eyed Bead thaws it.",
		onPlay(match, card) {
			for (const side of ["p1", "p2"]) {
				for (const row of FREEZE_ROWS) {
					for (const unit of match[side].rows[row]) if (unit !== card && isTargetableUnit(unit) && !isShielded(match, unit)) unit.frozen = card.uid;
				}
			}
		},
	},


	// SONG OF THE COURT (Layla and Abu Nuwas, Arabs; Hamza 2026-12-02): Gwent's Dandelion. While the card is on a row, every OTHER unit in
	// that row on her side counts double, like a horn (not herself). It doesn't stack with a horn: double once at most.
	// The maths is in powerOf.
	muse: {
		name: "Song of the Court",
		description: "Every other unit in this card's row counts double while this card is there, like a horn (not on top of one).", // no "she": Abu Nuwas has it too (Hamza 2026-12-06)
		onPlay() {},
	},

	// THE WISH (the Genie): a special card with no power. You choose one of the wishes (WISHES, below) and pay for
	// it by sacrificing units from your own rows: the power they show on the board must add up to the wish's cost
	// or more. Then the wish comes true.
	// BURNT, NOT DISCARDED (Hamza, 2026-12-01): the sacrificed units burn and the Genie vanishes: none of them goes to
	// the discard pile, so nothing can bring them back (destroy with burned = true). What happens when a unit is
	// destroyed still happens (a Royal Scribe draws, a Fish calls its Kulullû). The screen: js/ui/genie-magic.js.
	// The move carries both choices: { type: "play", seat, uid, wish: "scorch", sacrifice: [12, 30] }.
	wish: {
		name: "Wish",
		description: "Choose a wish, then sacrifice units from your rows whose power adds up to its cost. The sacrificed units burn and the Genie vanishes. The wish comes true.",
		needsWish: true, // the move says which wish, and which units pay for it
		onPlay(match, card, seat, row, target, wish) {
			const player = match[seat];
			for (const unit of wish.sacrifice) {
				const cards = player.rows[unit.row];
				cards.splice(cards.indexOf(unit), 1);
				destroy(match, unit, seat, true); // burned: out of the game
			}
			// The Genie is used up and vanishes: it goes to no pile.
			WISHES[wish.id].grant(match, seat);
		},
	},

	// THE DECOY: a special card. You choose a unit on one of your rows: the decoy takes its place, and the unit goes
	// back to your hand, so you can play it again and use its ability again (a spy draws 2 more cards).
	// A Summon card played again only plays the related cards still in your hand or deck. The ones it brought the
	// first time are already on the board, so usually nothing more comes.
	// The decoy itself counts 0 and gets nothing from buffs or the horn (powerOf). It goes to the discard pile
	// with the rest of the row when the round ends.
	decoy: {
		name: "Decoy",
		description: "Choose a unit on one of your rows: it goes back to your hand, and the decoy takes its place.",
		targetsOwnUnit: true, // the move says which card: { type: "play", seat, uid, target: the unit's uid }
		onPlay(match, card, seat, row, target) {
			const player = match[seat];
			const cards = player.rows[target.row];
			cards.splice(cards.indexOf(target), 1, card); // the decoy takes the unit's exact spot in the row
			leaveBoard(match, target); // back in the hand: what happened to it on the board is over
			forgetMeal(target);
			player.hand.push(target);
			// v1.1 (Hamza, 2026-11-30): taking a Royal Scribe back with the Decoy counts too: its owner draws a card.
			if (target.ability === "scribe") player.hand.push(...player.deck.splice(0, 1)); // the player who takes it back draws
		},
	},

	// ---------- The second batch (2026-11-16) ----------

	// POSSESSED (Monsters only, the card check says so): a unit with its own power. You pick a unit on your
	// opponent's side: it loses HALF the power it counts with right now (rounded down, boosts included), and this card
	// gains that half. Example: their 6, doubled by a horn to 12, drops to 6, and this card gets +6.
	// The amount is fixed when it's played: if their horn goes away later, the +6 and the -6 stay.
	// With no card picked (brought back by Resurrection), it takes from their strongest unit.
	possess: {
		name: "Possessed",
		description: "Pick a unit on your opponent's side: it loses half its power (rounded down), and this card gains that half.",
		targetsEnemyUnit: true,
		onPlay(match, card, seat, row, target) {
			const side = other(seat);
			const victim = target || strongestUnit(match, side, ROWS);
			if (!victim || isShielded(match, victim)) return; // nothing on their side, or the Bead blocks it: just a unit
			const half = Math.floor(powerOf(match, victim, side) / 2);
			victim.boost = (victim.boost || 0) - half;
			card.boost = (card.boost || 0) + half;
		},
	},

	// THE OLD MAN OF THE SEA (Sindbad's fifth voyage), "the Burden": a unit with its own power. You pick a unit on
	// your opponent's CLOSE-COMBAT row, and he climbs on its back. At the start of each of your opponent's turns, that
	// unit loses 1 power (never below 0). While he rides it, its owner can't take it back with a Decoy.
	// HIS SQUEEZE ONLY LASTS WHILE HE'S ON THE BOARD (your call, 2026-11-16): when he leaves it (taken back with a
	// Decoy, burned by Scorch, sacrificed), the card he rode gets back every point he squeezed out of it (letGo, below).
	// Played again, he must climb on a card he hasn't ridden yet; he forgets them when he goes to the discard pile.
	// The squeezing also stops when your opponent passes (they get no more turns).
	// With no card picked (brought back by Resurrection), he climbs on their strongest close-combat unit.
	// Fields on his card: ridesOn (the uid he rides now), squeezed (how much he took from it), rode (every uid he rode).
	burden: {
		name: "The Burden",
		description: "Pick a unit on your opponent's close-combat row: he climbs on its back. It loses 1 power at the start of each of their turns, and can't be taken back with a Decoy. If he leaves the board, it gets its power back.",
		targetsEnemyUnit: true,
		enemyRows: ["close"],
		// Not a card he already rode.
		canTarget(card, target) {
			return !(card.rode || []).includes(target.uid);
		},
		onPlay(match, card, seat, row, target) {
			const rode = card.rode || [];
			const victim = target || strongestUnit(match, other(seat), ["close"], rode);
			card.ridesOn = victim ? victim.uid : null;
			card.squeezed = 0;
			if (victim) card.rode = [...rode, victim.uid];
		},
		onTurnStart(match, card, side, turn) {
			if (turn === side || !card.ridesOn) return; // only at the start of the other player's turns
			const victim = findUnit(match, turn, card.ridesOn);
			if (victim && !isShielded(match, victim) && powerOf(match, victim, turn) > 0) {
				victim.boost = (victim.boost || 0) - 1;
				card.squeezed++;
			}
		},
	},

	// AGILE (Gwent's Agile): a unit you can put on your close-combat row OR your ranged row. The move says which
	// ({ type: "play", seat, uid, row: "ranged" }). Its `row` in cards.js is where it goes when nobody chooses
	// (Summon, Resurrection).
	agile: {
		name: "Agile",
		description: "You choose: it goes on your close-combat row or your ranged row.",
		rows: ["close", "ranged"],
		onPlay() {},
	},

	// AVENGER (Gwent's Avenger): when this card leaves the board (at the end of the round, burned by Scorch,
	// sacrificed for a wish), the card named in its `summons` field appears on that card's own row, on the same side.
	// That card is new: it comes from nowhere, not from the deck. (See toDiscard, below.)
	avenger: {
		name: "Avenger",
		description: "When this card leaves the board, another card takes its place.",
		onPlay() {},
	},

	// MIMIC (Gwent's Berserker; until v1.1 wrongly called Shapeshifter): a unit that turns into its true form (its `transformsInto` field) when a
	// Transformation card is played on its row. Nothing happens when it's played.
	// A CARD THAT NEEDS ACTIVATION has an `activate` function: what happens when it's woken up by Ninkasi's Beer
	// (its whole row). Today only the Mimic has one. A new kind of
	// card that waits to be activated: give its ability an activate(match, unit, row), and Ninkasi's Beer works on it.
	mimic: {
		name: "Mimic",
		description: "Waits to be activated with Ninkasi's Beer: then it turns into its true form.",
		onPlay() {},
		activate(match, unit, row) {
			if (CARDS[unit.transformsInto]) becomeCard(unit, unit.transformsInto, row);
		},
	},

	// TRANSFORMATION, "Ninkasi's Beer" (Gwent's Mardroeme; until 2026-11-29 this was the Water of Life): a special card. You pick one of your rows: EVERY card in
	// it that needs activation is activated (a Mimic turns into its true form, and stays that form). Then the
	// card goes to your discard pile. (In Gwent it stays beside the row; ours is used once.)
	transform: {
		name: "Ninkasi's Beer",
		description: "Pick one of your rows: every card in it that needs activation is activated.",
		targetsOwnRow: true,
		onPlay(match, card, seat, row) {
			for (const unit of [...match[seat].rows[row]]) activateUnit(match, unit, row);
			match[seat].discard.push(card);
		},
	},

	// TABLETS OF DESTINY (Card Book #28, 2026-12-02): a special card (instant effect). You take the top 2 cards of
	// your opponent's deck into your hand (like Steal, twice), then the spell goes to your discard pile.
	destiny: {
		name: "Tablets of Destiny",
		description: "Take the top 2 cards of your opponent's deck into your hand.",
		playsAnywhere: true, // instant effect: play on any of your rows
		onPlay(match, card, seat) {
			const stolen = match[other(seat)].deck.splice(0, 2);
			for (const c of stolen) c.owner = seat;
			match[seat].hand.push(...stolen);
			match[seat].discard.push(card);
		},
	},

	// LURED AWAY (Majnoon, 2026-11-20, your idea): a special card. Your opponent's WEAKEST unit goes mad and walks
	// over to your side, onto the same row: its power now counts for you, and stops counting for them.
	// "Weakest" is the power it counts with right now (weather, horns, boosts included). If several are equally weak,
	// you pick which one (the move's target); with no pick (the AI's way, or brought back somehow), the match's own
	// random numbers pick, so both computers agree online. Only units: a Decoy on their row isn't lured.
	// It can't be played while your opponent has no unit on the board. Then the card burns (out of the game).
	// The lured unit keeps what happened to it (a Possessed's loss, an Old Man's squeeze). At the end of the round it
	// goes to YOUR discard pile, like a spy does on the side it lies on.
	lure: {
		name: "Lured Away",
		description: "The weakest unit on your opponent's side comes over to your side, on the same row, and its ability happens for you (a Spy: its points are yours, your opponent draws the 2 cards). If several are equally weak, you pick one. Then Majnoon burns.",
		luresWeakest: true, // the move may say which of the equally weak units: { ..., target: its uid }
		onPlay(match, card, seat, row, target) {
			const side = other(seat);
			const weakest = weakestUnits(match, side);
			const victim = target && weakest.includes(target) ? target : weakest[randomInt(match, weakest.length)];
			if (victim && !isShielded(match, victim)) { // the Bead's row: blocked, the unit stays
				const from = match[side].rows[victim.row];
				from.splice(from.indexOf(victim), 1);
				match[seat].rows[victim.row].push(victim);
				// v1.2 (bug fix): the lured unit is YOURS now, like a Graverobber's card. Before, it kept its old owner,
				// so a lured Royal Scribe that was then burned drew a card for your OPPONENT, and a lured Fish's
				// Kulullû was made as the opponent's card.
				victim.owner = seat;
				// An Old Man and the card he rides are now on the same side (he can only squeeze the OTHER side): he
				// lets go, and the card gets its power back. Before, the card stayed "ridden" for good, so no Decoy
				// could take it back.
				const rider = riderOf(match, victim); // your Old Man was riding the unit you lured
				if (rider && findUnit(match, seat, rider.uid)) release(match, rider);
				if (victim.ridesOn && findUnit(match, seat, victim.ridesOn)) release(match, victim); // you lured their Old Man
			}
			// The Majnoon card BURNS once used (Hamza, 2026-12-01): it goes to no discard pile, it's out of the game.
			// The screen shows it burning (js/ui/burn.js).
			// THE LURED UNIT'S ABILITY HAPPENS FOR YOU (Hamza, 2026-12-01), as if you had just played it there: a Spy
			// draws you 2 cards (and stays on YOUR side: Majnoon walked it over), Draw gives you 1, a Resurrection lets you
			// choose from your discard pile, Possessed takes from their strongest unit, a lured Old Man climbs on one of
			// their close-combat units... Only its onPlay runs: the unit is already where it should be.
			// A LURED SPY works the other way round (Hamza 2026-12-06: "it's kind of overpowered"): a spy's points count
			// for the side it lies on and the OTHER side draws. It lies on your side now, so you get its points and your
			// OPPONENT draws the 2 cards.
			const ability = victim && ABILITIES[victim.ability];
			if (ability) ability.onPlay(match, victim, victim.ability === "spy" ? side : seat, victim.row);
		},
	},

	// SCORCH (Gwent's Scorch): a special card. The strongest unit on the board is destroyed; if several are equally
	// strong, all of them, on both sides (scorch, below). Then the card goes to your discard pile.
	scorch: {
		name: "Scorch",
		description: "The strongest unit on the board is destroyed. If several are equally strong, all of them, on both sides.",
		playsAnywhere: true,
		onPlay(match, card, seat) {
			scorch(match);
			match[seat].discard.push(card);
		},
	},

	// MOUTH OF KUR (Monsters, Hamza 2026-12-02): a UNIT with Gwent's Scorch (like Gwent's unit cards with the skull).
	// When it's played, the strongest unit on the WHOLE board is destroyed; if several are equally strong, all of them,
	// on both sides (scorch, below). Legendary units are safe.
	// IT NEVER BURNS ITSELF (Hamza 2026-12-06: "the scourge doesn't really work with them"): before, the card was
	// already on its row and counted too, so with power 6 it was often the strongest unit and swallowed itself (on an
	// empty board, always): the card just vanished. Now it is left out, like the reference's unit Scorch: the fire
	// takes the strongest OTHER units. If nothing else is on the board, nothing burns and the card stays.
	// (Earlier the same day: a Scorch on their side only, then a row-only version: Hamza chose the classic Scorch.)
	// Its name is "Scorch" since 2026-12-02: Ušumgallu has it too.
	kur: {
		name: "Scorch",
		description: "When played, the strongest other unit on the board is destroyed. If several are equally strong, all of them, on both sides. This card never burns itself.",
		onPlay(match, card) {
			scorch(match, card);
		},
	},

	// CLEAR WEATHER (Gwent's Clear Weather): a special card. Every weather card leaves the board (to the discard pile
	// of whoever played it), then this card goes to your discard pile.
	clear: {
		name: "Clear Weather",
		description: "All the weather leaves the board, on both sides.",
		clearsWeather: true,
		onPlay(match, card, seat) {
			for (const w of match.weather) match[w.owner].discard.push(w);
			match.weather = [];
			// Geshtinanna's frost (2026-12-03) melts too.
			for (const side of ["p1", "p2"]) for (const r of ROWS) for (const c of match[side].rows[r]) delete c.frozen;
			match[seat].discard.push(card);
		},
	},

	// ---------- Old Mesopotamia (2026-11-24): not on any card yet, you'll give them to cards later ----------
	// The card check (create-card.js) says so if one goes on a card that isn't a Mesopotamia unit.

	// AN EYE FOR AN EYE (Hammurabi's law): a unit. When it's played, the strongest enemy unit in the SAME row on your
	// opponent's side, if it's stronger than this card, is lowered to this card's power.
	// Example: you play a 5 on your close-combat row, and their close-combat row has a 9: the 9 drops to 5 (-4).
	// "Power" is what both count with right now (weather, horns, buffs included). Like Possessed, the loss is fixed
	// when it's played (a boost of -4): if their horn goes away later, the -4 stays.
	// It picks by itself (no click needed): the strongest one. If several are equally strong, the first in the row.
	eye: {
		name: "An Eye for an Eye",
		description: "The strongest enemy unit in this card's row, if it's stronger than this card, is lowered to this card's power.",
		onPlay(match, card, seat) {
			const side = other(seat);
			const victim = strongestUnit(match, side, [card.row]);
			if (!victim || isShielded(match, victim)) return; // nothing there, or the Bead blocks it: just a unit
			const mine = powerOf(match, card, seat);
			const theirs = powerOf(match, victim, side);
			if (theirs > mine) victim.boost = (victim.boost || 0) - (theirs - mine);
		},
	},

	// ROYAL SCRIBE: a unit. When it's DESTROYED (burned by Scorch, sacrificed for a wish) or TAKEN BACK BY THE DECOY
	// (v1.1), the player who owns it draws the top card of their deck. Any faction may use it since v1.1. Leaving the board at the end of a round is not being destroyed: no card then.
	// (The engine calls onDestroyed: see destroy, below.)
	scribe: {
		name: "Royal Scribe",
		description: "When this card is destroyed (Scorch, a sacrifice) or taken back by a Decoy, its owner draws a card.",
		onPlay() {},
		onDestroyed(match, card) {
			const owner = match[card.owner];
			if (owner) owner.hand.push(...owner.deck.splice(0, 1)); // nothing happens if their deck is empty
		},
	},

	// DRAW (Nineveh Scribes, Hamza 2026-12-01): a unit. When it's played, its owner draws the top card of their deck.
	// It stays on your own side (a Spy draws 2 but goes to your opponent's side). Brought back by Resurrection, or
	// played again after a Decoy, it draws again. Not the Royal Scribe above: that one draws when it's DESTROYED.
	draw: {
		name: "Draw",
		description: "When you play this card, you draw one card from your deck.",
		onPlay(match, card, seat) {
			const player = match[seat];
			player.hand.push(...player.deck.splice(0, 1)); // nothing happens if the deck is empty
		},
	},

	// LIBRARY OF THE WORLD (the House of Wisdom, Arabs, Hamza 2026-12-02): a special card. You draw 2 cards from your
	// deck, then you choose 1 card from your whole hand and throw it away (it goes to your discard pile, so a
	// Resurrection can still bring it back). One card played, two drawn, one thrown: your hand gets BETTER, not bigger.
	// With an empty deck nothing is drawn, and you still throw one away if you hold any card.
	library: {
		name: "Library of the World",
		description: "Draw 2 cards from your deck, then choose 1 card in your hand to throw away.",
		playsAnywhere: true, // nothing to pick when it's played: any of your rows plays it
		onPlay(match, card, seat) {
			const player = match[seat];
			match[seat].discard.push(card);
			player.hand.push(...player.deck.splice(0, 2)); // fewer if the deck is almost empty
			if (player.hand.length > 0) {
				match.choice = { seat: seat, ability: "library", from: "hand", cards: player.hand.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, seat) {
			const hand = match[seat].hand;
			hand.splice(hand.indexOf(chosen), 1);
			match[seat].discard.push(chosen);
		},
	},

	// HANGING GARDENS: a unit. While it's on a row, weather doesn't hurt THAT row on ITS side: every card there (the
	// Gardens too) counts its full power again. The opponent's row with the same name still suffers the weather.
	// When the Gardens leave the board, the weather hits that row again. Nothing happens at the moment it's played:
	// the healing is in powerOf (below).
	gardens: {
		name: "Hanging Gardens",
		description: "Weather doesn't hurt this row on your side: every card in it keeps its full power.",
		onPlay() {},
	},

	// ROYAL COMMAND (Sargon the Great, Card Book 2026-12-01): the unit directly on his LEFT and the one directly on his
	// RIGHT in his row (on the board, cards sit in the row's order: a new card goes on the right end) each count +2 while
	// he's there, even in bad weather, like a buff. Nothing happens at the moment he's played: the +2 is in powerOf.
	// Sargon is legendary, so he gets nothing from it himself. A legendary neighbour is immune to it too.
	royal_command: {
		name: "Royal Command",
		description: "The unit directly to his left and the unit directly to his right in his row each get +2 power while he is on the board.",
		onPlay() {},
	},

	// ---------- From the Card Book (2026-11-30) ----------

	// CORPSE EATER (Ghoul - Corpse Eater): choose a unit WITH AN ABILITY in YOUR discard pile (v1.1, Hamza
	// 2026-11-30; a LEGENDARY Corpse Eater may also pick from your opponent's discard pile). The Ghoul
	// eats it: it copies that ability and the ability happens at once, as if the Ghoul had been played with it.
	// The Ghoul keeps its OWN power and row. The eaten card is removed from the game (nobody can bring it back).
	// No such card there: nothing happens. Legendary units, Shapeshifts and other Corpse Eaters can't be eaten.
	// A copied Spy draws you 2 cards, but the Ghoul stays on your side. When the Ghoul leaves the board it forgets
	// the meal and is a Corpse Eater again (forgetMeal, below).
	corpse_eater: {
		name: "Corpse Eater",
		description: "Choose a unit with an ability in your discard pile (either discard pile if Legendary): this card copies its ability, which happens at once. It keeps its own power. The eaten card is removed from the game.",
		onPlay(match, card, seat) {
			const edible = (c) => isTargetableUnit(c) && ABILITIES[c.ability] && !["shapeshift", "corpse_eater", "lovers"].includes(c.ability);
			const own = match[seat].discard.filter(edible);
			const enemy = card.legendary ? match[other(seat)].discard.filter(edible) : [];
			const units = [...own, ...enemy];
			if (units.length > 0) {
				match.choice = {
					seat: seat,
					owner: card.legendary ? "both" : seat,
					ability: "corpse_eater",
					from: "discard",
					sourceUid: card.uid,
					cards: units.map((c) => c.uid),
				};
			}
		},
		onChoose(match, chosen, seat, choice) {
			const discard = match[seat].discard.includes(chosen) ? match[seat].discard : match[other(seat)].discard;
			discard.splice(discard.indexOf(chosen), 1); // eaten: out of the game
			const ghoul = findUnit(match, seat, choice.sourceUid);
			if (!ghoul) return;
			ghoul.ate = chosen.id;
			ghoul.ability = chosen.ability;
			ghoul.group = chosen.group || "";
			if (chosen.summons) ghoul.summons = chosen.summons;
			if (chosen.transformsInto) ghoul.transformsInto = chosen.transformsInto;
			ABILITIES[chosen.ability].onPlay(match, ghoul, seat, ghoul.row);
		},
	},

	// LOVERS (v1.1, Hamza 2026-11-30; first pair: Antarah and Abla): a SIDE ability. A card with a `lover` field
	// (the id of its partner in cards.js) counts DOUBLE while its partner is on the same side of the board, on any
	// row (a siege unit and a close-combat unit can be lovers). Both cards name each other, so both count double.
	// When one leaves the board (Scorch, Decoy, the end of the round), the other is single again. The doubling is
	// in powerOf (below). It sits NEXT TO the card's main ability: Abla has Resurrection AND Lovers. A card whose
	// only ability is Lovers (Antarah) has ability: "lovers". This entry gives the name, the words and the icon.
	lovers: {
		name: "Lovers",
		description: "While its partner is on your side of the board (any row), both cards count double.",
		onPlay() {},
	},

	// WEATHER: every weather ability works the same way; only the name and the row are different.
	// To add one, copy a block and change name, description and weatherRow. (The picture on the row: css/weather.css.)
	// One weather per row: while it's there, the engine won't let another one on that row be played.
	sunstroke: {
		name: "Sunstroke",
		description: "Every close-combat card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "close",
		onPlay: weather,
	},

	sandstorm: {
		name: "Sandstorm",
		description: "Every ranged card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "ranged",
		onPlay: weather,
	},

	rain: {
		name: "Rain",
		description: "Every siege card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "siege",
		onPlay: weather,
	},

	// CRIMSON FLAME (The Red King, leader): ignite an enemy row you choose for 3 turns: at the start of each of their
	// turns, every targetable unit there takes 1 fire damage (startOfTurn). Whenever a unit is destroyed by fire (power
	// drops to 0), your strongest unit on the board gains +1 boost (dealFireDamage).
	// ONE ABILITY ONLY since 2026-12-04 (Hamza): Scorching Embers stays; the other mode, Crimson Barrage (6 spread fire
	// damage at once), was removed. Its code ("spread" below, its animation) is still there but nothing starts it now.
	crimson_flame: {
		name: "Crimson Flame",
		description: "Set an enemy row on fire for 3 turns: each unit there takes 1 damage at the start of their turns. Your strongest unit gains +1 for each unit the fire destroys.",
		leaderOnly: true,
		modes: {
			embers: {
				name: "Scorching Embers",
				description: "Ignite one enemy row for 3 turns: each unit there takes 1 damage at the start of their turn. Your strongest unit gains +1 for every unit destroyed.",
			},
		},
		onPlay(match, card, seat, row, target, wish, mode) {
			const enemy = other(seat);
			if (mode === "spread") {
				for (let i = 0; i < 6; i++) {
					const alive = match[enemy].rows[row].filter(isTargetableUnit);
					if (alive.length === 0) break;
					const victim = alive[randomInt(match, alive.length)];
					dealFireDamage(match, victim, enemy, 1, seat);
				}
			} else if (mode === "embers") {
				match[enemy].embers[row] = { turns: 3, by: seat };
			}
		},
	},

	// CALL THE STORM (Enlil, Hamza 2026-12-02): a unit. When it's played, one weather card from your deck, picked at
	// random among the ones whose row has no weather yet, is played at once for free (it hits both sides, like any
	// weather). With no such card in your deck, nothing happens: Enlil is just a unit.
	call_storm: {
		name: "Call the Storm",
		description: "When you play this card, a random weather card from your deck is played at once, for free.",
		onPlay(match, card, seat) {
			const deck = match[seat].deck;
			const storms = deck.filter((c) => {
				const ability = ABILITIES[c.ability];
				return c.type === "special" && ability && ability.weatherRow && !weatherOn(match, ability.weatherRow);
			});
			if (storms.length === 0) return;
			const storm = storms[randomInt(match, storms.length)];
			deck.splice(deck.indexOf(storm), 1);
			weather(match, storm);
		},
	},

	// KING OF THE WIND DEMONS (Pazuzu, the Monsters' leader, Hamza 2026-12-05: "like Gwent"): like Foltest's leader
	// in Gwent, a Sandstorm card is taken from your deck and played at once, for free. No Sandstorm left in your deck
	// (or one already on the board): nothing happens, and the leader is still used up.
	pazuzu_storm: {
		name: "King of the Wind Demons",
		description: "Take a Sandstorm card from your deck and play it at once. If there's none in your deck, nothing happens.",
		onPlay(match, card, seat) {
			const deck = match[seat].deck;
			const storm = deck.find((c) => c.ability === "sandstorm");
			if (!storm || weatherOn(match, ABILITIES.sandstorm.weatherRow)) return;
			deck.splice(deck.indexOf(storm), 1);
			weather(match, storm);
		},
	},

	// CLEAR THE SKIES (Enki, Hamza 2026-12-02): a unit. When it's played, all the weather leaves the board, on both
	// sides, like the Clear Weather card (each weather card goes to its owner's discard pile). Enki stays on his row.
	clear_skies: {
		name: "Clear the Skies",
		description: "When you play this card, all the weather leaves the board, on both sides.",
		onPlay(match) {
			for (const w of match.weather) match[w.owner].discard.push(w);
			match.weather = [];
		},
	},

	// SOVEREIGN LIGHT (Ahura Mazda, the Kurds' second leader; Hamza 2026-12-05: "this guy can remove any weather or some
	// kind of spell that is on the board"). Once per match, two things at once:
	//   1. All the weather leaves the board, on both sides, like the Clear Weather card (frost melts too).
	//   2. Every curse on YOUR side is lifted, on all three rows, like the Seven-Eyed Bead (Wailing Heads, paralysis,
	//      the Three Apples' doom). No ward, though. Your own curses on the opponent stay.
	// No row or mode to pick: the move is just { type: "leader", seat }.
	sovereign_light: {
		name: "Sovereign Light",
		description: "All the weather leaves the board, on both sides, and every curse on your side is lifted (Wailing Heads, paralysis, frost, the Three Apples).",
		leaderOnly: true,
		onPlay(match, card, seat) {
			for (const w of match.weather) match[w.owner].discard.push(w);
			match.weather = [];
			for (const side of ["p1", "p2"]) for (const r of ROWS) for (const c of match[side].rows[r]) delete c.frozen;
			for (const r of ROWS) liftCurse(match, seat, r);
		},
	},

	// KING OF URUK (Gilgamesh, Mesopotamia's leader; Hamza 2026-12-02): once per match, two things at once.
	//   1. A Blessing of Battle (our horn card) is placed beside your CLOSE COMBAT row (leaderHorn, below): every unit
	//      in it counts double until the round ends. Already a horn there: it stays, a row is doubled once at most.
	//   2. ENKIDU comes straight out of your deck onto your close combat row (if he is still in your deck).
	// No row or mode to pick: the move is just { type: "leader", seat }.
	king_of_uruk: {
		name: "King of Uruk",
		description: "A Blessing of Battle is placed beside your close combat row (every unit in it counts double until the round ends), and Enkidu comes out of your deck onto it.",
		leaderOnly: true,
		onPlay(match, card, seat) {
			const player = match[seat];
			leaderHorn(match, seat, "close");
			const enkidu = player.deck.find((c) => c.id === "enkidu");
			if (enkidu) {
				player.deck.splice(player.deck.indexOf(enkidu), 1);
				comeIntoPlay(match, enkidu, seat, "close");
			}
		},
	},

	// CALL TO WAR (Ishtar, Mesopotamia's second leader, and Salah ad-Din, the Kurds'; Hamza 2026-12-02): like Gwent's
	// leaders with the Commander's Horn. Once per match, choose one of YOUR rows with no horn yet: a Blessing of Battle
	// is placed beside it (leaderHorn, below), so every unit in it counts double until the round ends.
	// The move: { type: "leader", seat, row: "siege" }. ownRows: the screen and the AI offer the player's three rows.
	call_to_war: {
		name: "Call to War",
		description: "Choose one of your rows with no horn: a Blessing of Battle is placed beside it, so every unit in it counts double until the round ends.",
		leaderOnly: true,
		ownRows: true,
		onPlay(match, card, seat, row) {
			leaderHorn(match, seat, row);
		},
	},

	// A THOUSAND AND ONE NIGHTS (Scheherazade, Arabs' leader; Hamza 2026-12-01): a story told by choice. You choose a
	// ROW, then one of up to 3 ABILITIES found on the units still in your deck that fit that row (taleChoices, below).
	// A unit from your deck with that ability, for that row, comes out and is played there at once: its ability
	// happens (a spy goes to the other side and draws 2, a Resurrection lets you choose...). If several cards fit, the
	// match's own random numbers pick one, so its power is a secret until it lands, and both computers pick the same
	// card online. The move: { type: "leader", seat, row: "close", mode: "spy" } (mode = the chosen ability's id).
	tale: {
		name: "A Thousand and One Nights",
		description: "Choose a row, then one of 3 abilities found on the units in your deck: a random unit from your deck with that ability, for that row, is played there at once. Its power is a secret until it lands.",
		leaderOnly: true,
		choices: taleChoices, // the engine, the screen and the AI ask it which abilities a row offers
		onPlay(match, card, seat, row, target, wish, mode) {
			const player = match[seat];
			const fits = player.deck.filter((c) => fitsTale(c, row) && c.ability === mode);
			if (fits.length === 0) return;
			const unit = fits[randomInt(match, fits.length)];
			player.deck.splice(player.deck.indexOf(unit), 1);
			comeIntoPlay(match, unit, seat, row); // the row is passed on: an Agile card takes the chosen row
		},
	},
};

// SCHEHERAZADE'S CHOICES: the abilities a row offers, at most TALE_CHOICES of them. They're the abilities of the units
// in the player's DECK (not the hand) that can go on that row (fitsTale). With more than 3, 3 are picked at random,
// but WITHOUT moving the match's seed: the pick uses a copy of it ("peek"). So the screen can show the choices before
// any move is made, both computers show the same ones online, and opening the window again shows them again (no
// rerolling). Each row gets its own pick. Sorted by id, so the order is the same everywhere.
const TALE_CHOICES = 3;
export function taleChoices(match, seat, row) {
	const found = [...new Set(match[seat].deck.filter((c) => fitsTale(c, row)).map((c) => c.ability))].sort();
	const peek = { seed: (match.seed ^ Math.imul(ROWS.indexOf(row) + 1, 0x9e3779b9)) | 0 };
	while (found.length > TALE_CHOICES) found.splice(randomInt(peek, found.length), 1);
	return found;
}

// A deck card Scheherazade's tale can bring to this row: a unit with an ability, whose row is this one (or an Agile
// card that may go there).
function fitsTale(card, row) {
	const ability = card.type === "unit" && ABILITIES[card.ability];
	return Boolean(ability) && (card.row === row || Boolean(ability.rows && ability.rows.includes(row)));
}

// THE GENIE'S WISHES. Each one has a name, what it does, its cost (the power you must sacrifice), its picture and the
// code that makes it come true. SAMPLE costs: change the numbers freely. To add a wish, copy a block.
// image: the picture's file name in assets/wishes/, shown at the top of the wish's button in the wish window
// (js/ui/wish.js). Empty (""): a placeholder frame shows instead. About 3:2, like 600 x 400.
// The first two do what the Reveal and Steal abilities do; the third is Gwent's Scorch.
export const WISHES = {
	sight: {
		name: "Wish for sight",
		description: "You see one card of your opponent's hand, picked at random. It stays face up for you while they hold it.",
		cost: 2,
		image: "",
		grant(match, seat) {
			seeCards(match, seat, 1);
		},
	},
	steal: {
		name: "Wish for plunder",
		description: "You take the top card of your opponent's deck into your hand.",
		cost: 4,
		image: "",
		grant(match, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},
	scorch: {
		name: "Wish for fire",
		description: "The strongest unit on the board is destroyed. If several are equally strong, all of them, on both sides.",
		cost: 6,
		image: "",
		grant(match) {
			scorch(match);
		},
	},
};

// SEEING SINGLE CARDS: `seat` gets to see `count` cards of the opponent's hand, picked at random among the ones
// it can't see yet. Their uids go in player.seenCards, and the board shows those cards face up in the
// opponent's hand for as long as they're held. Nothing in the game shows the WHOLE hand any more (2026-11-15).
// Reveal and the Genie's wish for sight show 1; a leader ability can call this with 2.
// The picking uses the match's own random numbers (random.js), so it's the same card on both computers online.
// Gives back the cards that were shown.
export function seeCards(match, seat, count) {
	const player = match[seat];
	const hidden = match[other(seat)].hand.filter((c) => !player.seenCards.includes(c.uid));
	const shown = [];
	while (shown.length < count && hidden.length > 0) {
		const card = hidden.splice(randomInt(match, hidden.length), 1)[0];
		player.seenCards.push(card.uid);
		shown.push(card);
	}
	return shown;
}

// SCORCH: the strongest unit on the board goes to its side's discard pile. Several equally strong: all of them.
// "Strongest" is the power a card counts with right now (weather, bonds, buffs and horns included), and it can
// be your own card: the fire doesn't take sides. Gives back the cards it destroyed.
// spare (2026-12-06): a card the fire leaves out, the unit that casts it (Mouth of Kur, Ušumgallu): it never burns itself.
export function scorch(match, spare = null) {
	const units = []; // every targetable unit on the board: { card, seat, power }
	for (const seat of ["p1", "p2"]) {
		for (const row of Object.values(match[seat].rows)) {
			for (const card of row) {
				if (card !== spare && isTargetableUnit(card)) units.push({ card: card, seat: seat, power: powerOf(match, card, seat) });
			}
		}
	}
	if (units.length === 0) return [];
	const highest = Math.max(...units.map((u) => u.power));
	// The Seven-Eyed Bead's row: its strongest units are aimed at too, but the fire is blocked (they stay).
	const burned = units.filter((u) => u.power === highest && !isShielded(match, u.card));
	// All of them leave first, then each goes to the discard pile: an Avenger's new card must not be burned too.
	for (const { card, seat } of burned) {
		const cards = match[seat].rows[card.row];
		cards.splice(cards.indexOf(card), 1);
	}
	for (const { card, seat } of burned) destroy(match, card, seat);
	return burned.map((u) => u.card);
}

// A CARD IS DESTROYED (burned by Scorch, sacrificed for a wish): it goes to the discard pile like any card leaving
// the board (toDiscard, below), then its ability's onDestroyed happens, if it has one (the Royal Scribe draws).
// The end of a round is NOT destroying: core/game.js calls toDiscard directly then.
// The caller has already taken it off its row.
// burned (2026-12-01, Hamza): the card is BURNT AWAY instead: everything else happens the same (a Royal Scribe still
// draws, a Fish still calls its Kulullû), but the card goes to no discard pile: it's out of the game for good, so
// nothing (Resurrection, Graverobber, Corpse Eater) can bring it back. The Genie's sacrificed units burn like this.
export function destroy(match, card, side, burned = false) {
	const ability = ABILITIES[card.ability]; // read first: a Corpse Eater forgets its meal in toDiscard
	toDiscard(match, card, side, burned);
	if (ability && ability.onDestroyed) ability.onDestroyed(match, card, side);
	// Vow of Vengeance: every unit with that ability still on this side gains VOW_GAIN (+1): Al-Zir Salim, or a card
	// that copied him (Shapeshift, Corpse Eater). The destroyed card is off the board already, so he never counts himself.
	if (card.type === "unit") {
		for (const row of ROWS) {
			for (const avenger of match[side].rows[row]) {
				if (avenger.ability === "vow") avenger.boost = (avenger.boost || 0) + VOW_GAIN;
			}
		}
	}
}

// A CARD LEAVES THE BOARD for the discard pile on `side` (the side it lay on). Every way a unit leaves the board
// comes through here: the end of the round (core/game.js), Scorch, a wish's sacrifice. The caller has already taken
// it off its row. Here:
//   - what happened to it on the board is forgotten (leaveBoard), so Resurrection brings back a fresh card. The Old
//     Man also forgets which cards he rode
//   - an Avenger calls its card: a new card, on that card's own row, same side
export function toDiscard(match, card, side, burned = false) {
	leaveBoard(match, card);
	delete card.rode;
	if (!burned) match[side].discard.push(card); // burned: out of the game (see destroy)
	if (card.ability === "avenger" && CARDS[card.summons]) {
		const comer = makeCard(match, card.summons, card.owner);
		match[side].rows[comer.row].push(comer);
	}
	forgetMeal(card);
}

// A Corpse Eater that ate a card goes back to its own ability (and group, summons, transformsInto) from cards.js.
function forgetMeal(card) {
	if (!card.ate) return;
	delete card.ate;
	const data = CARDS[card.id] || {};
	card.ability = data.ability || "";
	card.group = data.group || "";
	if (data.summons) card.summons = data.summons;
	else delete card.summons;
	if (data.transformsInto) card.transformsInto = data.transformsInto;
	else delete card.transformsInto;
}

// A card leaves the board (back to the hand, or to the discard pile): what it got there is taken away. If it's the
// Old Man, he lets go first, and the card he rode gets its power back.
function leaveBoard(match, card) {
	letGo(match, card);
	delete card.boost;
	delete card.ridesOn;
	delete card.squeezed;
	delete card.curseRow; // Wailing Heads: the curse ends when the tree leaves (or stays for a new round)
	delete card.curseWait;
	delete card.paralyzed; // al-Jathoom's paralysis, the Bead's ward and Geshtinanna's frost (2026-12-03)
	delete card.warded;
	delete card.frozen;
	delete card.doomWait; // the Three Apples' doom (2026-12-03)
	const ability = ABILITIES[card.ability];
	if (ability && ability.rows && CARDS[card.id]) card.row = CARDS[card.id].row;
}

// A unit STAYS on the board for the next round (the Monsters' perk, core/perks.js): like leaving the board, what it
// got this round is taken away (boosts, losses, the Old Man's ride), but it stays on the row it's on.
export function stayOnBoard(match, card) {
	letGo(match, card);
	delete card.boost;
	delete card.ridesOn;
	delete card.squeezed;
	delete card.curseRow; // Wailing Heads: the curse ends when the tree leaves (or stays for a new round)
	delete card.curseWait;
	delete card.paralyzed; // al-Jathoom's paralysis, the Bead's ward and Geshtinanna's frost (2026-12-03)
	delete card.warded;
	delete card.frozen;
	delete card.doomWait; // the Three Apples' doom (2026-12-03)
}

// The Old Man lets go: the card he rides gets back every point he squeezed out of it, if it's still on the board.
// (Not what Possessed took from it: that's a separate amount, and stays.)
function letGo(match, card) {
	if (!card.ridesOn || !card.squeezed) return;
	for (const side of ["p1", "p2"]) {
		const victim = findUnit(match, side, card.ridesOn);
		if (!victim) continue;
		victim.boost = (victim.boost || 0) + card.squeezed;
		if (victim.boost === 0) delete victim.boost;
	}
}

// The Old Man gets off the card he rides (it gets back what he squeezed) and rides nobody now. He still remembers
// that he rode it (rode), like after a Decoy. (v1.2, Lured Away)
function release(match, oldMan) {
	letGo(match, oldMan);
	oldMan.ridesOn = null;
	oldMan.squeezed = 0;
}

// The pile a pending match.choice picks from (usually the chooser's own, opponent's for Graverobber, or both for Legendary Shapeshift).
export function choicePile(match, choice) {
	// Shapeshift picks from the cards on a side's rows (v1.1).
	if (choice.from === "board") return ROWS.flatMap((row) => match[choice.owner || choice.seat].rows[row]);
	if (choice.owner === "both") {
		return [...match[choice.seat][choice.from], ...match[other(choice.seat)][choice.from]];
	}
	return match[choice.owner || choice.seat][choice.from];
}

// A normal unit that abilities, weather, Scorch, Decoy, and sacrifices can affect (not a decoy or a legendary hero).
export function isTargetableUnit(card) {
	return Boolean(card) && card.type === "unit" && !card.legendary;
}

// THE SEVEN-EYED BEAD'S WARD (Hamza 2026-12-04): is this unit on a row its owner protected with the Bead this round?
// Then every attack on it is blocked: Scorch, paralysis, the Three Apples, Possessed, the Old Man's squeeze, Sleight of
// Hand, Lured Away, An Eye for an Eye, the Wailing Heads' curse, the Hailstorm and the Red King's fire. Weather is not
// an attack: it still counts. The wards are a plain list of rows on the player (wards), so both computers agree online.
export function isShielded(match, card) {
	for (const seat of ["p1", "p2"]) {
		for (const row of match[seat].wards || []) if (match[seat].rows[row].includes(card)) return true;
	}
	return false;
}

// A LEADER'S HORN (Hamza 2026-12-05: a leader that doubles a row has to call our horn card): a NEW Blessing of
// Battle is put in the slot beside that row, as if it had been played there, so both players see the horn and the
// card view shows it. It works like any horn (powerOf). It isn't taken from the deck (the reference's leaders do
// the same, gwent.js leaderHorn), so at the end of the round it just leaves the board: it doesn't go to the discard
// pile (fromLeader, game.js). A row that already has a horn keeps its own: a row is doubled once at most.
function leaderHorn(match, seat, row) {
	if (match[seat].horns[row]) return;
	const horn = makeCard(match, "inanna_blessing", seat);
	horn.fromLeader = true;
	match[seat].horns[row] = horn;
}

// A new card for the match, from its id in cards.js, numbered like every other card (match.nextUid).
// The same as createCard in create-card.js: that file can't be imported here, because it imports this one.
function makeCard(match, id, owner) {
	const data = CARDS[id];
	const card = { ...data, id: id, uid: match.nextUid++, owner: owner };
	if (Array.isArray(data.images) && data.images.length > 0) {
		card.image = data.images[randomInt(match, data.images.length)];
	}
	return card;
}

// A card turns into another card from cards.js (Transformation). It keeps who it is in the match (its uid, its
// owner) and the row it's on, so it stays where it is; everything else becomes the new card's.
function becomeCard(card, id, row) {
	delete card.transformsInto;
	delete card.summons;
	// v1.2: also what only the OLD card had (a Legendary mark, several pictures), so it can't stick to the new one.
	delete card.legendary;
	delete card.images;
	Object.assign(card, CARDS[id], { id: id, row: row });
}

// The strongest unit on `side`'s rows (only these rows), by the power it counts with now, leaving out the uids in
// `skip`. null when there's none. Legendary units are immune to enemy targeting abilities.
function strongestUnit(match, side, rows, skip = []) {
	let best = null;
	for (const row of rows) {
		for (const card of match[side].rows[row]) {
			if (!isTargetableUnit(card) || skip.includes(card.uid)) continue;
			if (!best || powerOf(match, card, side) > powerOf(match, best, side)) best = card;
		}
	}
	return best;
}

// Does this card wait to be activated? (Its ability has an activate function: the Mimic.)
export function needsActivation(card) {
	const ability = ABILITIES[card.ability];
	return card.type === "unit" && Boolean(ability && ability.activate);
}

// The cards on `seat`'s rows that wait to be activated (what the Tablet of Destinies can pick).
export function sleepers(match, seat) {
	return ROWS.flatMap((row) => match[seat].rows[row].filter(needsActivation));
}

// Wakes one card up, if it waits to be activated.
function activateUnit(match, unit, row) {
	if (needsActivation(unit)) ABILITIES[unit.ability].activate(match, unit, row);
}

// The weakest units on `side`'s rows, by the power they count with now: all the ones that share the lowest power
// (several when they tie), in row order. [] when there's no unit. (Lured Away, the screen and the AI use it.)
export function weakestUnits(match, side) {
	const units = ROWS.flatMap((row) => match[side].rows[row].filter(isTargetableUnit));
	if (units.length === 0) return [];
	const lowest = Math.min(...units.map((c) => powerOf(match, c, side)));
	return units.filter((c) => powerOf(match, c, side) === lowest);
}

// The unit with this uid on `side`'s rows, or undefined.
function findUnit(match, side, uid) {
	for (const row of ROWS) {
		const card = match[side].rows[row].find((c) => c.uid === uid && c.type === "unit");
		if (card) return card;
	}
}

// The Old Man riding this card, or null.
export function riderOf(match, card) {
	for (const side of ["p1", "p2"]) {
		for (const row of ROWS) {
			const rider = match[side].rows[row].find((c) => c.ridesOn === card.uid);
			if (rider) return rider;
		}
	}
	return null;
}

// Is the Old Man riding this card? (Then its owner can't take it back with a Decoy.)
export function isRidden(match, card) {
	return Boolean(riderOf(match, card));
}

// THE START OF A TURN (core/game.js calls this when `turn` gets the turn): every card on the board whose ability
// does something then (onTurnStart) does it, and any Scorching Embers on `turn`'s rows burn for 1 damage.
export function startOfTurn(match, turn) {
	for (const side of ["p1", "p2"]) {
		for (const row of ROWS) {
			for (const card of [...match[side].rows[row]]) {
				const ability = ABILITIES[card.ability];
				if (ability && ability.onTurnStart) ability.onTurnStart(match, card, side, turn);
			}
		}
	}
	// THE THREE APPLES: a doomed unit's countdown drops at the start of its owner's turns (or of every turn, once its
	// owner has passed); at 0 it is destroyed.
	for (const side of ["p1", "p2"]) {
		if (side !== turn && !match[side].passed) continue;
		for (const row of ROWS) {
			for (const unit of [...match[side].rows[row]]) {
				if (!unit.doomWait) continue;
				unit.doomWait--;
				if (unit.doomWait > 0) continue;
				const list = match[side].rows[row];
				list.splice(list.indexOf(unit), 1);
				destroy(match, unit, side);
			}
		}
	}
	for (const row of ROWS) {
		const ember = match[turn].embers && match[turn].embers[row];
		if (!ember) continue;
		for (const unit of [...match[turn].rows[row]]) {
			dealFireDamage(match, unit, turn, 1, ember.by);
		}
		ember.turns--;
		if (ember.turns <= 0) match[turn].embers[row] = null;
	}
}

// Fire damage from Crimson Flame: lowers boost by `amount`. If the unit's power drops to 0, it is destroyed and
// `attackerSeat`'s strongest targetable unit gains +1 boost.
function dealFireDamage(match, unit, side, amount, attackerSeat) {
	if (!isTargetableUnit(unit) || isShielded(match, unit)) return false; // the Bead's row: the fire is blocked
	unit.boost = (unit.boost || 0) - amount;
	if (powerOf(match, unit, side) <= 0) {
		const cards = match[side].rows[unit.row];
		const idx = cards.indexOf(unit);
		if (idx !== -1) cards.splice(idx, 1);
		destroy(match, unit, side);
		const champ = strongestUnit(match, attackerSeat, ROWS);
		if (champ) champ.boost = (champ.boost || 0) + 1;
		return true;
	}
	return false;
}

// A CARD COMES INTO PLAY for `seat`: a unit goes on its row (a spy: on the opponent's row), then its ability
// happens. A special card is placed by its ability's onPlay (the horn beside a row, weather in the weather box).
// Used when a card is played from the hand (core/game.js), and when one comes back from the discard pile
// (Resurrection, above). row, target and wish: only for cards that need them (the horn's row, the decoy's unit,
// the Genie's wish as { id, sacrifice: the units that pay for it }).
export function comeIntoPlay(match, card, seat, row, target, wish, mode) {
	const ability = ABILITIES[card.ability];
	// Agile: it goes on the row the player chose, and from now on that's its row.
	if (card.type === "unit" && ability && ability.rows && ability.rows.includes(row)) card.row = row;
	if (card.type === "unit") {
		const side = ability && ability.goesToOpponent ? other(seat) : seat;
		match[side].rows[card.row].push(card);
	}
	if (ability) ability.onPlay(match, card, seat, row, target, wish, mode);
}

// Shared by every weather ability: the card goes in the weather box. Its effect is in powerOf (below),
// and the engine empties the weather box when the round ends.
function weather(match, card) {
	match.weather.push(card);
}

// The weather card hitting this row right now, if there is one. It hits that row on both sides of the board.
export function weatherOn(match, row) {
	return match.weather.find((w) => ABILITIES[w.ability].weatherRow === row);
}

// The power a card on a row counts with right now. seat = whose row it's on ("p1" or "p2"). In this order:
//   1. weather on its row: it drops to 1 (not while Hanging Gardens are in that row on its side)
//   2. a bond card: times the number of bond cards of its group in the row (itself included)
//   3. buff units in its row: +1 for each one (a buff unit doesn't count itself)
//   (Pack and Lovers double it right after the bond, before the buffs.)
//   4. a horn on its row: double all of that
//   5. its boost (Possessed, the Old Man): added at the very end. It never goes below 0
// So in a sandstorm with 2 buff units in the row, an archer counts 1 + 2 = 3, and with a horn 3 x 2 = 6.
// Steps 1 to 4 are Gwent's order. Step 5 comes last so a stolen amount stays the same whatever happens later.
// The three great gods of the Divine Triad (Anu's ability): their card ids in cards.js.
const TRIAD = ["anu", "enlil", "enki"];
// The gods who lift Anu (2026-12-04, Hamza): for each of them on your board (any row), Anu counts +1. Add a card id here
// to make another god count.
const ANU_GODS = ["enlil", "enki", "shamash"];
// The Horsemen of Mariwan (Kurds), for Night Vanguard: every card id that is one of the twelve riders.
const MARIWAN = ["salim_si_tanga", "jawamer_agha", "zulal_agha", "mahmoud_beg", "dara_agha", "mariwan_1", "mariwan_2", "mariwan_3", "mariwan_4", "mariwan_5", "mariwan_6", "mariwan_7"];
const PILFER_AMOUNT = 2; // Sleight of Hand: how much it steals (change freely)
const VOW_DAMAGE = 3; // Vow of Vengeance (Al-Zir Salim): the damage when he is played behind on the board
const VOW_GAIN = 1; // Vow of Vengeance: what he gains for each unit on his side that is destroyed (Hamza 2026-12-05)

// How many units lie on `seat`'s rows (any unit: a spy the opponent put there counts for this side too).
function unitCount(match, seat) {
	return ROWS.reduce((sum, row) => sum + match[seat].rows[row].filter((c) => c.type === "unit").length, 0);
}
const FREEZE_ROWS = ["ranged", "siege"]; // Geshtinanna's hailstorm (2026-12-03)

// Is this unit frozen right now? Only while the card that froze it (its uid is in card.frozen) is still on the board,
// on either side (2026-12-06, Hamza: the frost ends when Geshtinanna is removed).
export function isFrozen(match, card) {
	if (!card.frozen) return false;
	return ["p1", "p2"].some((side) => ROWS.some((row) => match[side].rows[row].some((c) => c.uid === card.frozen)));
}

// Thaws every unit whose Geshtinanna has left the board. The engine calls it after every move (core/game.js), so a
// Geshtinanna taken back by a Decoy and played again only freezes what is on the rows then.
export function thawFrost(match) {
	for (const side of ["p1", "p2"]) {
		for (const row of ROWS) for (const c of match[side].rows[row]) if (c.frozen && !isFrozen(match, c)) delete c.frozen;
	}
}
const DOOM_DELAY = 3; // The Three Apples: the doomed unit is destroyed at the start of its owner's 3rd turn (change freely)
const CURSE_ROW = "siege"; // Wailing Heads: the opponent's row it curses (the row facing the Waq-Waq Tree)
const CURSE_DELAY = 3; // Wailing Heads: the curse first bites at the start of their 3rd turn after it (2 safe turns; change freely)

// The curse on `seat`'s `row`: the card that cursed it (on the other side), or null. The board shows its countdown.
export function curseOn(match, seat, row) {
	for (const r of ROWS) {
		const caster = match[other(seat)].rows[r].find((c) => c.curseRow === row);
		if (caster) return caster;
	}
	return null;
}

// Lifts every curse on `seat`'s `row` (Water of Life, the Seven-Eyed Bead). Points already lost stay lost.
export function liftCurse(match, seat, row) {
	// Paralysis and frost on the units of that row go too (2026-12-03).
	for (const unit of match[seat].rows[row] || []) {
		delete unit.paralyzed;
		delete unit.frozen;
		delete unit.doomWait; // the Three Apples' doom (2026-12-03)
	}
	for (const r of ROWS) {
		for (const c of match[other(seat)].rows[r]) {
			if (c.curseRow === row) {
				delete c.curseRow;
				delete c.curseWait;
			}
		}
	}
}

export function powerOf(match, card, seat) {
	if (card.type !== "unit") return 0; // a decoy on a row counts nothing
	if (card.legendary) return card.power; // legendary units are immune to weather, buffs, horns, and boosts
	if (card.paralyzed) return 0; // al-Jathoom (2026-12-03): a paralysed unit counts nothing
	const row = match[seat].rows[card.row];
	// Hanging Gardens in this row: the weather doesn't hurt it (step 1 is skipped).
	const sheltered = row.some((c) => c.ability === "gardens");
	// Geshtinanna's frost (card.frozen, 2026-12-03) works like weather on that one card, while she is on the board.
	let power = (weatherOn(match, card.row) || isFrozen(match, card)) && !sheltered ? Math.min(1, card.power) : card.power;
	if (card.ability === "bond") {
		power *= row.filter((c) => c.ability === "bond" && c.group === card.group).length;
	}
	// Pantheon: like the bond, but every god on this side counts, on any row.
	if (card.ability === "pantheon") {
		power *= ROWS.flatMap((r) => match[seat].rows[r]).filter((c) => c.ability === "pantheon").length;
	}
	// Divine Triad: with Anu on the board, each of the three great gods there counts times their number.
	if (TRIAD.includes(card.id)) {
		const onBoard = ROWS.flatMap((r) => match[seat].rows[r]);
		if (onBoard.some((c) => c.ability === "triad")) {
			power *= new Set(onBoard.filter((c) => TRIAD.includes(c.id)).map((c) => c.id)).size;
		}
	}
	if (card.ability === "pack" && hasFullGroup(match, seat, card.group)) {
		power *= 2;
	}
	if (card.lover && hasPartner(match, seat, card)) power *= 2; // Lovers (v1.1)
	// Night Vanguard: +1 for every other Horseman of Mariwan on this side (any row).
	if (card.ability === "vanguard") {
		power += ROWS.flatMap((r) => match[seat].rows[r]).filter((c) => c !== card && c.type === "unit" && MARIWAN.includes(c.id)).length;
	}
	for (const c of row) {
		if (c.ability === "buff" && c !== card) power++;
		if (c.ability === "rally" && c !== card) power += 2; // Rally (Kawa): +2 instead of +1
	}
	// Anu (2026-12-04, Hamza): +1 for each other great god on your board (ANU_GODS), like a buff.
	if (card.ability === "triad") {
		power += ROWS.flatMap((r) => match[seat].rows[r]).filter((c) => ANU_GODS.includes(c.id)).length;
	}
	// Royal Command (Sargon): +2 for each commander right beside it in the row.
	const at = row.indexOf(card);
	for (const c of [row[at - 1], row[at + 1]]) {
		if (at !== -1 && c && c.ability === "royal_command") power += 2;
	}
	// A horn (played, or placed by a leader: Gilgamesh, Ishtar, Salah ad-Din): double, once (no stacking).
	// Oraib's song (muse, like Gwent's Dandelion): the OTHER units in her row double too. Still once at most.
	const sung = card.ability !== "muse" && match[seat].rows[card.row].some((c) => c.ability === "muse");
	if (match[seat].horns[card.row] || sung) power *= 2;
	return Math.max(0, power + (card.boost || 0));
}

// Calls every card with the same `group` out of `seat`'s hand and deck onto its row.
function summonGroup(match, card, seat) {
	if (!card.group) return;
	const player = match[seat];
	for (const pile of [player.hand, player.deck]) {
		const related = pile.filter((c) => c.group === card.group && c.row);
		for (const c of related) move(c, pile, player.rows[c.row]);
	}
}

// Lovers (v1.1): is the card's partner (its `lover` field, a card id) on a row on `seat`'s side?
function hasPartner(match, seat, card) {
	return ROWS.some((r) => match[seat].rows[r].some((c) => c.id === card.lover && c.type === "unit" && c !== card));
}

// True when every card in cards.js belonging to `group` is currently on `seat`'s side of the board.
function hasFullGroup(match, seat, group) {
	if (!group) return false;
	const needed = Object.entries(CARDS).filter(([, c]) => c.group === group).map(([id]) => id);
	if (needed.length === 0) return false;
	const onBoard = new Set(ROWS.flatMap((r) => match[seat].rows[r].map((c) => c.id)));
	return needed.every((id) => onBoard.has(id));
}

// The other seat: "p2" for "p1", "p1" for "p2".
export function other(seat) {
	return seat === "p1" ? "p2" : "p1";
}

// Takes a card out of one pile and puts it at the end of another (piles are arrays: deck, hand, a row, ...).
function move(card, from, to) {
	from.splice(from.indexOf(card), 1);
	to.push(card);
}
