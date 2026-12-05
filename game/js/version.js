// THE GAME'S VERSION NUMBER (2026-11-30), shown on the main menu as "Version 1.0" (js/ui/main-menu.js showVersion).
//
// HOW TO COUNT, like a game's updates:
//   a small update (new music, a few cards, a fix)   -> +0.1    1.0 -> 1.1 -> 1.2 ...
//   a big update (a new faction, a new game mode)     -> +1.0    1.4 -> 2.0
// Change the number here before each push, and write what's new at the top of CHANGELOG.md (next to game/).
//
// This number is for people. Online matches don't use it: they compare the rules files' fingerprint
// (js/net/online.js gameVersion, the small "#813caf25" after the number), which changes by itself.
export const GAME_VERSION = "2.10";
