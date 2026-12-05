// YOUR FIREBASE PROJECT'S ADDRESS: paste the firebaseConfig block from the Firebase console here.
// Where to find it: console.firebase.google.com > your project > the gear (Project settings) > "Your apps".
// No app there yet? Click the </> button ("Web"), give it a nickname, DON'T tick Firebase Hosting, Register.
// Firebase then shows a block that starts with   const firebaseConfig = {   : copy the lines INSIDE the { }
// and replace the PASTE_... lines below with them (keep "export const firebaseConfig = {" and the "};").
//
// Is it secret? No. These values only say WHICH project to talk to; every website using Firebase shows them to
// its visitors. What protects the data are the Firestore rules (set in the console), not this file. So it's fine
// in the GitHub repository, and fine to paste in the chat.
//
// Then open firebase-test.html with Live Server: it checks the connection and says what's missing.
// SERVER VERSION (2026-12-05): its own Firebase project, aom-server (not the main game's age-of-mythology).
export const firebaseConfig = {
	apiKey: "AIzaSyD7IhvFO-fKAPMDixhRXlQ9tkRY9Gsg5nk",
	authDomain: "aom-server.firebaseapp.com",
	projectId: "aom-server",
	storageBucket: "aom-server.firebasestorage.app",
	messagingSenderId: "1093375032580",
	appId: "1:1093375032580:web:e4d59bf4a69cb04059a451",
};
