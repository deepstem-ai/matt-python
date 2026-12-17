/* ==========================================================================
   DeepDistrict.si — preferences bootstrap (load in <head>, before CSS paints)
   Sets <html lang>, data-theme-pref (auto|light|dark) and data-theme
   (light|dark) so there is no flash of the wrong language or colours.
   Preferences persist across visits only if the visitor consented to
   "preferences" storage; otherwise they last for the current tab session.
   ========================================================================== */
(function () {
  var CONSENT_KEY = "dd-consent";
  var CONSENT_VERSION = 5;           // bump when the cookie policy changes -> visitors are asked again
  var doc = document.documentElement;

  function get(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
  var consent = null;
  try { consent = JSON.parse(get("localStorage", CONSENT_KEY) || "null"); } catch (e) { consent = null; }
  var valid = consent && consent.v === CONSENT_VERSION && consent.expires > Date.now();
  var persist = !!(valid && consent.choices && consent.choices.preferences);
  function pref(k) { return persist ? get("localStorage", k) : get("sessionStorage", k); }

  var lang = pref("dd-lang");
  if (lang !== "th" && lang !== "en") lang = "en";             // English by default; the TH / EN switch remembers the choice
  var asked = (location.search.match(/[?&]lang=(th|en)\b/) || [])[1];   // r77.014: a link from LINE opens in the chat's language
  if (asked) { lang = asked; try { window.sessionStorage.setItem("dd-lang", asked); } catch (e) {} }
  doc.lang = lang;

  var theme = pref("dd-theme");
  if (theme !== "light" && theme !== "dark") theme = "auto";
  doc.setAttribute("data-theme-pref", theme);
  var dark = theme === "dark" || (theme === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  doc.setAttribute("data-theme", dark ? "dark" : "light");
  var pal = pref("dd-palette");                                    // r77.014: colour palette (classic = none)
  if (/^(academic|pastel|vibrant|cool|warm|ai|genz|kids|y2k)$/.test(pal || "")) doc.setAttribute("data-palette", pal);

  var look = pref("dd-look");                                       // r77.017: design theme (original = none)
  if (/^(clean|soft|bold|glass|editorial)$/.test(look || "")) doc.setAttribute("data-look", look);

  window.DD_PREFS = { CONSENT_KEY: CONSENT_KEY, CONSENT_VERSION: CONSENT_VERSION, SITE_VERSION: "6.5 r77.026" };
})();
