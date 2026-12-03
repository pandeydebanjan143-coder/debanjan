// EDIT HERE, save, then refresh the browser.
const CONFIG = {
  text: "iloveyou",        // word that builds the portrait
  title: "I Love You",     // heading under the portrait
  footer: "DEBANJAN'S CREATION",
  columns: 160,            // more = sharper photo, fewer = bigger readable words
  brightness: 2.0,         // 1 = original
  softPhoto: 0.65,         // faint real photo behind words (0 = words only)
  color: "#ffffff",        // word colour, e.g. "#ff4d6d" for pink
  animate: true,           // words fly in on load
  assembleSeconds: 5,      // time to build the face
  shineSeconds: 5,         // time for one light sweep
  shineColor: "#999999",   // sweep strength / colour ("#000000" = off)
  hearts: 25,              // floating hearts (0 = off)
  heartColor: "#ff3b6b",

  // ----- cinematic world -----
  particles: 110,          // golden / colourful floating particles
  musicFile: "",           // your own song, e.g. "audio/song.mp3" (empty = soft built-in melody)
  musicVolume: 0.5,        // 0 to 1
  surpriseMessage: "Every rose in this garden grew for you."
};
