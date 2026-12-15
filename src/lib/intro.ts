// First visit: Hayya opens on the Sand to Stars journey once, then goes straight to the app.
// Stored on this device only.
const KEY = "hayya-intro-seen";

export function introSeen() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* storage unavailable: the intro simply shows again next time */
  }
}
