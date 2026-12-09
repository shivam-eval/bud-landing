/*
 * Where a visitor came from (2026-12-09) - for the owner's "did they come
 * from ChatGPT, our Instagram, Reddit or an ad?".
 *
 * Runs once at the start of each visit (the first page of a browser tab),
 * BEFORE the page tidies its own address - so it is loaded without `defer`.
 * It names the source from, in order: the tags on our own links (our Meta
 * ads carry utm_medium=paid and the ad's id), the site that linked here, and
 * the app the page opened inside. It keeps two visits in this browser for 90
 * days - the FIRST and the LATEST - and the assessment sends both with every
 * save (window.budSource()). Bud's server (app/services/web_source.py) keeps
 * only the source names it knows: add a new one in BOTH files.
 *
 * Nothing here is a URL or a search: a visit is a source name, the linking
 * site's bare host when it is one we do not name, our own ad and campaign
 * ids, and the day.
 *
 * X, Threads and YouTube are named from their links (t.co, l.threads.com,
 * youtube.com), their Android apps and, for Threads, its in-app browser.
 *
 * The Instagram bio links to plain https://mybud.life (owner, 2026-12-09), so
 * a visit from inside Instagram that is not an ad reads "instagram" - bio,
 * story or DM, which look the same from here.
 */
(function () {
  'use strict';

  // Every source this file can name. Bud's server keeps these and no others
  // (LABELS in app/services/web_source.py): add one in BOTH.
  var SOURCES = [
    'instagram_ad', 'facebook_ad', 'google_ad', 'ad',
    'instagram', 'facebook', 'meta',
    'chatgpt', 'perplexity', 'gemini', 'claude', 'copilot',
    'google', 'bing', 'duckduckgo',
    'reddit', 'linkedin', 'x', 'threads', 'youtube', 'whatsapp', 'whatsapp_link', 'email',
    'other', 'direct'
  ];

  var KEY = 'bud-src-v1';
  var SEEN = 'bud-src-seen';
  var DAYS = 90;

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && typeof v === 'object' ? v : null;
    } catch (e) { return null; }
  }
  window.budSource = function () {
    var v = read();
    if (!v || !v.first) return undefined;
    return { first: v.first, last: v.last || undefined };
  };

  // Once per tab: a reload or a click to another of our pages is the same
  // visit, not a new one.
  try {
    if (sessionStorage.getItem(SEEN)) return;
    sessionStorage.setItem(SEEN, '1');
  } catch (e) { return; }

  var params = new URLSearchParams(location.search);
  function param(name) { return (params.get(name) || '').trim().toLowerCase(); }

  // Hosts and Android app ids we name. The first match wins.
  var HOSTS = [
    [/(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/, 'chatgpt'],
    [/(^|\.)perplexity\.ai$/, 'perplexity'],
    [/^(gemini|bard)\.google\.com$/, 'gemini'],
    [/(^|\.)claude\.ai$/, 'claude'],
    [/^copilot\.microsoft\.com$/, 'copilot'],
    [/(^|\.)mail\.google\.com$|(^|\.)outlook\.(live|office)\.com$/, 'email'],
    [/(^|\.)google\.[a-z.]+$/, 'google'],
    [/(^|\.)bing\.com$/, 'bing'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
    [/(^|\.)(reddit\.com|redd\.it)$|^reddit\.app\.link$/, 'reddit'],
    [/(^|\.)threads\.(net|com)$/, 'threads'],
    [/(^|\.)instagram\.com$/, 'instagram'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
    [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
    [/^(t\.co|(www\.|mobile\.)?(x|twitter)\.com)$/, 'x'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
    [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp']
  ];
  var APPS = {
    'com.openai.chatgpt': 'chatgpt',
    'ai.perplexity.app.android': 'perplexity',
    'com.google.android.apps.bard': 'gemini',
    'com.anthropic.claude': 'claude',
    'com.google.android.googlequicksearchbox': 'google',
    'com.google.android.gm': 'email',
    'com.reddit.frontpage': 'reddit',
    'com.instagram.barcelona': 'threads',
    'com.instagram.android': 'instagram',
    'com.facebook.katana': 'facebook',
    'com.facebook.lite': 'facebook',
    'com.linkedin.android': 'linkedin',
    'com.twitter.android': 'x',
    'com.google.android.youtube': 'youtube',
    'com.whatsapp': 'whatsapp',
    'com.whatsapp.w4b': 'whatsapp'
  };
  // utm_source values we name.
  var TAGS = {
    'chatgpt.com': 'chatgpt', chatgpt: 'chatgpt', openai: 'chatgpt',
    perplexity: 'perplexity', 'perplexity.ai': 'perplexity',
    gemini: 'gemini', claude: 'claude', copilot: 'copilot',
    google: 'google', bing: 'bing', reddit: 'reddit',
    instagram: 'instagram', ig: 'instagram', facebook: 'facebook', fb: 'facebook',
    linkedin: 'linkedin', twitter: 'x', x: 'x', threads: 'threads', 'threads.net': 'threads',
    youtube: 'youtube', yt: 'youtube',
    whatsapp: 'whatsapp', email: 'email', newsletter: 'email'
  };
  var PAID = /^(paid|paid_social|paidsocial|cpc|ppc|cpm|ads?|display)$/;

  function byHost(host) {
    for (var i = 0; i < HOSTS.length; i++) if (HOSTS[i][0].test(host)) return HOSTS[i][1];
    return '';
  }
  function bareHost(host) { return host.replace(/^www\./, ''); }

  function classify() {
    var ua = navigator.userAgent || '';
    var ref = document.referrer || '';
    var src = param('utm_source');
    var medium = param('utm_medium');
    var v = {};

    // 1. Our own tags. A Bud user's WhatsApp link first: they are not a visitor.
    if (params.get('t')) return { s: 'whatsapp_link' };
    if (PAID.test(medium) || params.get('gclid')) {
      var paid = params.get('gclid') ? 'google'
        : /^(ig|instagram)$/.test(src) ? 'instagram'
        : /^(fb|facebook|meta)$/.test(src) ? (/Instagram/.test(ua) ? 'instagram' : 'facebook')
        : src === 'google' ? 'google' : '';
      v.s = paid ? paid + '_ad' : 'ad';
      var ad = param('utm_content'), camp = param('utm_campaign');
      if (/^\d{5,25}$/.test(ad)) v.ad = ad;
      if (/^\d{5,25}$/.test(camp)) v.c = camp;
      return v;
    }
    if (src) {
      if (Object.prototype.hasOwnProperty.call(TAGS, src)) return { s: TAGS[src] };
      var tagged = byHost(src);
      if (tagged) return { s: tagged };
    }

    // 2. The page that linked here.
    var host = '';
    if (/^android-app:\/\//.test(ref)) {
      var app = ref.replace(/^android-app:\/\//, '').split('/')[0].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(APPS, app)) return { s: APPS[app] };
    } else if (ref) {
      try { host = new URL(ref).hostname.toLowerCase(); } catch (e) { host = ''; }
    }
    if (host) {
      // Our own pages: not a new visit.
      if (host === location.hostname || /(^|\.)mybud\.life$/.test(host)) return null;
      var named = byHost(host);
      if (named) return { s: named };
    }

    // 3. The app the page opened inside, when it said nothing else.
    if (/Barcelona|Threads/.test(ua)) return { s: 'threads' };
    if (/Instagram/.test(ua)) return { s: 'instagram' };
    if (/FBAN|FBAV|FB_IAB/.test(ua)) return { s: 'facebook' };
    if (/LinkedInApp/.test(ua)) return { s: 'linkedin' };
    if (/Reddit/.test(ua)) return { s: 'reddit' };
    if (params.get('fbclid')) return { s: 'meta' };

    if (host) return { s: 'other', h: bareHost(host).slice(0, 80) };
    if (src && /^[a-z0-9.-]{3,80}$/.test(src)) return { s: 'other', h: src };
    return { s: 'direct' };
  }

  try {
    var visit = classify();
    if (!visit || SOURCES.indexOf(visit.s) < 0) return;
    var now = new Date();
    visit.at = now.toISOString().slice(0, 10);
    var kept = read();
    var fresh = !kept || !kept.first || !kept.first.at ||
      (now - new Date(kept.first.at)) / 86400000 > DAYS;
    var next = fresh ? { first: visit } : { first: kept.first, last: visit };
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {}
})();
