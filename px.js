/*
 * The Meta Pixel on mybud.life (2026-12-07) - one place for the id and the rules.
 *
 * Why it exists: the Instagram ads open this site, and Meta can only aim them
 * at people who START the health assessment if the site says when somebody
 * does. The pages call window.budTrack(name, params, eventID) at four moments:
 *   ViewContent           tapped "Start the assessment" (a fallback event)
 *   Lead                  name and phone saved - the owner's "started"
 *   CompleteRegistration  the assessment submitted
 *   Purchase              a plan paid for (value + currency)
 * Bud's server (voice-eval/bud, app/services/meta_capi.py) sends the last three
 * too, with the phone hashed, under the SAME event ids (lead-<aid>, done-<aid>,
 * the Razorpay link id), so Meta counts each once.
 *
 * Nothing about anybody's health may reach Meta - its terms forbid it in any
 * form - so:
 *   - only those four standard names, and only value and currency;
 *   - automatic events OFF (autoConfig): the answer options are buttons, and
 *     the pixel records the text of tapped buttons by default;
 *   - loaded with `defer`, after each page has cleaned its own URL (?goal=,
 *     ?t=, Razorpay's return), and Meta's "core setup" strips the rest.
 *
 * Off: anywhere but mybud.life, while PIXEL_ID is empty, and for an existing
 * Bud user who came from their WhatsApp link (a `t` in the URL, a `t` in the
 * assessment's saved state, or the bud-px-off flag those set) - they are not
 * an ad's result.
 */
(function () {
  'use strict';

  // The dataset id from Meta Events Manager (Bud Health ad account, dataset
  // "mybud.life", created 2026-12-07). Not a secret: every page that loads a
  // pixel shows it. Empty means off.
  var PIXEL_ID = '3707420056097986';
  var NAMES = { ViewContent: 1, Lead: 1, CompleteRegistration: 1, Purchase: 1 };

  window.budTrack = function () {};

  if (!PIXEL_ID || !/(^|\.)mybud\.life$/.test(location.hostname)) return;
  try {
    if (/[?&]t=/.test(location.search)) { sessionStorage.setItem('bud-px-off', '1'); return; }
    if (sessionStorage.getItem('bud-px-off')) return;
    var saved = JSON.parse(sessionStorage.getItem('bud-assessment-v1') || 'null');
    if (saved && saved.t) return;
  } catch (e) {}

  // Meta's own loader, as Events Manager gives it.
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  window.fbq('set', 'autoConfig', false, PIXEL_ID);
  window.fbq('init', PIXEL_ID);
  window.fbq('track', 'PageView');

  window.budTrack = function (name, params, eventID) {
    if (!NAMES[name]) return;
    var p = {};
    if (params && typeof params.value === 'number' && isFinite(params.value)) p.value = params.value;
    if (params && /^[A-Z]{3}$/.test(String(params.currency || ''))) p.currency = params.currency;
    if (eventID) window.fbq('track', name, p, { eventID: String(eventID) });
    else window.fbq('track', name, p);
  };
})();
