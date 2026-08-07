/**
 * Advocacy Mailer
 *
 * A weekly employee advocacy email. No app to log into, no accounts, no
 * database, no recurring cost. Runs entirely inside Google Workspace.
 *
 * Each person receives their own copy of a digest built from a Google Sheet.
 * Every post carries a Share button that opens a one-tap page: it copies the
 * text, records the share, and hands off to LinkedIn.
 *
 * Tabs used: Content, Shares, Roster, Config, Copy
 *
 * MIT licensed. See LICENSE.
 */

var SHEETS = {
  CONTENT: 'Content',
  SHARES: 'Shares',
  ROSTER: 'Roster',
  CONFIG: 'Config',
  COPY: 'Copy'
};

var MAX_VARIANTS = 5;
var TOKEN_LENGTH = 12;

/* ------------------------------------------------------------------ *
 * Handoff page
 * ------------------------------------------------------------------ */

/**
 * Renders the handoff page only. Nothing is recorded here on purpose:
 * corporate link scanners such as Defender Safe Links and Proofpoint
 * fetch every URL in an inbound email, which would log a share for
 * everybody the moment the digest arrived. The share is recorded from
 * the button press instead, which a scanner never performs.
 */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var cfg = getConfig();

  // Opening the /exec URL with no parameters shows a status page. Use it to
  // confirm the deployment is live and running the current code.
  if (!p.u && !p.p) {
    return HtmlService.createHtmlOutput(statusPage_(cfg))
      .setTitle('Advocacy status')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  var person = resolvePerson_(String(p.u || '').trim());
  var post = findPost_(String(p.p || '').trim());
  var copy = getCopy();

  // The template lives in a separate file, so a bad paste or a missing save
  // would otherwise render a blank page. If it produces nothing usable, fall
  // back to a self-contained page that still works.
  try {
    var t = HtmlService.createTemplateFromFile('Handoff');
    t.cfg = cfg;
    t.copy = copy;
    t.ok = !!(person && post);
    t.token = person ? person.token : '';
    t.postId = post ? post.id : '';
    t.postTitle = post ? post.title : '';
    t.shareText = (person && post) ? textFor_(person, post) : '';
    t.variants = (person && post) ? variantTexts_(post) : [];
    t.preselect = (person && post)
      ? variantFor_(person.email, post.id, post.variants.length) : 0;
    t.linkedInUrl = post ? linkedInUrl_(post) : 'https://www.linkedin.com/feed/';
    t.isLink = !!(post && post.linkUrl);
    t.imageUrl = post ? post.imageUrl : '';

    var out = t.evaluate();
    if (String(out.getContent()).replace(/\s/g, '').length < 200) {
      throw new Error('Handoff.html evaluated to an empty page.');
    }

    return out
      .setTitle('Share on LinkedIn')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setFaviconUrl(cfg.LogoURL || '');

  } catch (err) {
    return HtmlService.createHtmlOutput(
        fallbackSharePage_(cfg, copy, person, post, String(err && err.message || err)))
      .setTitle('Share on LinkedIn')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
}

/**
 * Works with no template file at all. Same behaviour as the styled page:
 * copies the text, records the share, opens LinkedIn.
 */
function fallbackSharePage_(cfg, copy, person, post, reason) {
  var green = cfg.BrandAccent || '#a67d66';

  if (!person || !post) {
    return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;' +
      'padding:48px 20px;color:#434445;line-height:21px;">' +
      '<h1 style="font-size:22px;color:#000;margin:0 0 12px;">' + esc_(copy.page_expired) + '</h1>' +
      '<p style="margin:0;">' + esc_(copy.page_expired_body) + '</p></div>';
  }

  var text = textFor_(person, post);
  var target = linkedInUrl_(post);

  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;' +
    'padding:40px 20px;color:#434445;font-size:15px;line-height:21px;">' +

    '<div style="font-weight:700;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:' +
    green + ';">' + esc_(copy.page_eyebrow) + '</div>' +

    '<h1 style="font-size:21px;line-height:27px;color:#000;margin:8px 0 0;">' + esc_(post.title) + '</h1>' +
    '<p style="margin:12px 0 0;">' + esc_(copy.page_lede) + '</p>' +

    (post.imageUrl
      ? '<div style="margin-top:20px;border:1px solid #E5E5E7;border-radius:4px;overflow:hidden;">' +
        '<img src="' + esc_(post.imageUrl) + '" alt="" style="display:block;width:100%;height:auto;"></div>' +
        '<a href="' + esc_(post.imageUrl) + '" download target="_blank" rel="noopener" ' +
        'style="display:block;margin-top:12px;padding:14px 20px;border:1px solid #E5E5E7;border-radius:4px;' +
        'text-align:center;text-decoration:none;color:#434445;font-weight:700;font-size:15px;">' +
        esc_(copy.page_image_button) + '</a>'
      : '') +

    (post.variants.length > 1
      ? '<p style="font-size:13px;color:#86878A;margin:24px 0 10px;">' + esc_(copy.page_pick) + '</p>' +
        '<div id="tabs" style="display:flex;gap:6px;"></div>'
      : '') +

    '<div id="copy" style="white-space:pre-wrap;background:#EEEEEE;border-left:2px solid ' + green +
    ';border-radius:4px;padding:20px 22px;margin-top:12px;">' + esc_(text) + '</div>' +

    '<button id="go" style="display:block;width:100%;margin-top:24px;padding:15px 20px;border:0;' +
    'border-radius:4px;background:' + green + ';color:#fff;font-family:inherit;font-weight:700;' +
    'font-size:15px;cursor:pointer;">' + esc_(copy.page_button) + '</button>' +

    '<p id="note" style="font-size:12px;line-height:17px;color:#86878A;margin-top:16px;">' +
    esc_(copy.page_note) + '</p>' +

    '<p style="font-size:11px;line-height:16px;color:#86878A;margin-top:32px;padding-top:16px;' +
    'border-top:1px solid #E5E5E7;">FALLBACK PAGE. Sharing works normally. ' +
    'To restore the styled version, repaste Handoff.html and redeploy a new version. ' +
    'Reason: ' + esc_(reason) + '</p>' +

    '<script>' +
    'var V=' + JSON.stringify(variantTexts_(post)) + ',U=' + JSON.stringify(target) +
    ',K=' + JSON.stringify(person.token) + ',P=' + JSON.stringify(post.id) +
    ',C=' + JSON.stringify(variantFor_(person.email, post.id, post.variants.length)) +
    ',L=' + JSON.stringify(copy.page_version) + ',done=false;' +
    'var ce=document.getElementById("copy"),tb=document.getElementById("tabs");' +
    'if(tb){V.forEach(function(t,i){var b=document.createElement("button");' +
    'b.textContent=L+" "+(i+1);b.style.cssText="flex:1;padding:10px 8px;border:1px solid #E5E5E7;' +
    'border-radius:4px;font-family:inherit;font-weight:700;font-size:12px;cursor:pointer;background:"' +
    '+(i===C?' + JSON.stringify(green) + ':"#fff")+";color:"+(i===C?"#fff":"#86878A");' +
    'b.onclick=function(){C=i;ce.textContent=V[i];Array.prototype.forEach.call(tb.children,function(n,j){' +
    'n.style.background=j===i?' + JSON.stringify(green) + ':"#fff";n.style.color=j===i?"#fff":"#86878A"});};' +
    'tb.appendChild(b)});ce.textContent=V[C];}' +
    'document.getElementById("go").addEventListener("click",function(){' +
    'var T=ce.textContent;' +
    'var ta=document.createElement("textarea");ta.value=T;ta.style.position="fixed";ta.style.opacity="0";' +
    'document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand("copy")}catch(e){}' +
    'document.body.removeChild(ta);' +
    'if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(T).then(function(){},function(){})}' +
    'var w=window.open(U,"_blank","noopener");if(!w){try{window.top.location.href=U}catch(e){}}' +
    'if(!done){done=true;google.script.run.logShare(K,P,C)}' +
    'this.textContent=' + JSON.stringify(copy.page_done) + ';' +
    'document.getElementById("note").textContent=ok?' + JSON.stringify(copy.page_done_note) +
    ':' + JSON.stringify(copy.page_copy_manual) + ';' +
    '});' +
    '<\/script></div>';
}

/** Plain diagnostic. Confirms the deployment is serving current code. */
function statusPage_(cfg) {
  var green = cfg.BrandAccent || '#a67d66';
  var roster = readRoster_().filter(function (r) { return r.active; });
  var withTokens = roster.filter(function (r) { return r.token; }).length;
  var posts = getContent();

  var postTable = posts.length
    ? '<p style="margin:28px 0 6px;font-weight:600;font-size:11px;letter-spacing:0.1em;' +
      'text-transform:uppercase;color:#86878A;">Posts and versions</p>' +
      '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
      posts.map(function (p) {
        var warn = p.variants.length < 2;
        return '<tr><td style="padding:6px 12px 6px 0;border-bottom:1px solid #E5E5E7;">' +
          esc_(p.id) + '</td>' +
          '<td style="padding:6px 12px 6px 0;border-bottom:1px solid #E5E5E7;color:#86878A;">' +
          (p.linkUrl ? 'link' : 'graphic') + (p.imageUrl ? ' + image' : '') + '</td>' +
          '<td align="right" style="padding:6px 0;border-bottom:1px solid #E5E5E7;font-weight:600;color:' +
          (warn ? '#D43D51' : '#000') + ';">' + p.variants.length +
          (warn ? ' version, no picker' : ' versions') + '</td></tr>';
      }).join('') + '</table>'
    : '';

  var sample = '';
  if (roster.length && posts.length) {
    var who = roster.filter(function (r) { return r.token; })[0];
    if (who) {
      var url = ScriptApp.getService().getUrl() + '?u=' + who.token + '&p=' + encodeURIComponent(posts[0].id);
      sample = '<p style="margin:24px 0 0;">Test a real share link:</p>' +
        '<p style="margin:8px 0 0;word-break:break-all;"><a href="' + url +
        '" style="color:' + green + ';">' + url + '</a></p>';
    }
  }

  var rows = [
    ['Deployment', 'Live'],
    ['Posts available', String(posts.length)],
    ['People on roster', String(roster.length)],
    ['People with a tracking ID', String(withTokens)],
    ['AppURL in Config', cfg.AppURL ? 'Set' : 'MISSING, share buttons will not track'],
    ['Handoff file', handoffStatus_()]
  ].map(function (r) {
    return '<tr><td style="padding:8px 24px 8px 0;color:#86878A;border-bottom:1px solid #E5E5E7;">' + r[0] +
      '</td><td style="padding:8px 0;border-bottom:1px solid #E5E5E7;font-weight:600;">' + r[1] + '</td></tr>';
  }).join('');

  return '<div style="font-family:Helvetica,Arial,sans-serif;font-weight:300;font-size:15px;' +
    'line-height:21px;color:#434445;max-width:560px;margin:0 auto;padding:48px 20px;">' +
    '<div style="font-weight:600;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:' +
    green + ';">Employee Advocacy</div>' +
    '<h1 style="font-weight:600;font-size:22px;color:#000;margin:8px 0 0;">Deployment is live</h1>' +
    '<p style="margin:12px 0 0;">This page is served by the current version of your script. If you can ' +
    'read it, the web app is deployed and reachable.</p>' +
    '<table style="width:100%;border-collapse:collapse;margin-top:24px;font-size:14px;">' + rows + '</table>' +
    postTable + sample + '</div>';
}

/**
 * Whether Handoff.html is present and evaluates to something. The status page
 * used to state this unconditionally, which meant it reported "Loaded" on the
 * exact deployment where a missing template was the problem.
 */
function handoffStatus_() {
  try {
    var t = HtmlService.createTemplateFromFile('Handoff');
    t.cfg = getConfig();
    t.copy = getCopy();
    t.ok = false;
    t.token = '';
    t.postId = '';
    t.postTitle = '';
    t.shareText = '';
    t.variants = [];
    t.preselect = 0;
    t.linkedInUrl = 'https://www.linkedin.com/feed/';
    t.isLink = false;
    t.imageUrl = '';
    return String(t.evaluate().getContent()).replace(/\s/g, '').length < 200
      ? 'Present but empty, repaste it'
      : 'Loaded';
  } catch (err) {
    return 'MISSING, the fallback page is being served';
  }
}

function linkedInUrl_(post) {
  return post.linkUrl
    ? 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(post.linkUrl)
    : 'https://www.linkedin.com/feed/?shareActive=true';
}

/* ------------------------------------------------------------------ *
 * Copy assignment
 * ------------------------------------------------------------------ */

function hashCode_(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

/**
 * Assigns each person a variant deterministically, so colleagues receive
 * different wording for the same post while any one person always sees
 * the same version. Nobody has to choose, and LinkedIn never sees fifty
 * identical posts.
 */
function variantFor_(email, postId, count) {
  if (count <= 1) return 0;
  return hashCode_(String(email).toLowerCase() + '|' + postId) % count;
}

/** Every version of a post, hashtags already appended. */
function variantTexts_(post) {
  return post.variants.map(function (v) {
    return post.hashtags ? v + '\n\n' + post.hashtags : v;
  });
}

function textFor_(person, post) {
  var body = post.variants[variantFor_(person.email, post.id, post.variants.length)];
  return post.hashtags ? body + '\n\n' + post.hashtags : body;
}

/* ------------------------------------------------------------------ *
 * Share logging
 * ------------------------------------------------------------------ */

/** Called from the handoff button. Each post counts once per person. */
function logShare(token, postId, variantIndex) {
  var person = resolvePerson_(token);
  if (!person) return { counted: false };

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return { counted: false };
  }

  try {
    var sh = sheet_(SHEETS.SHARES);
    var values = sh.getDataRange().getValues();

    for (var i = 1; i < values.length; i++) {
      if (String(values[i][1]).toLowerCase() === person.email.toLowerCase() &&
          String(values[i][3]) === String(postId)) {
        return { counted: false };
      }
    }

    var post = findPost_(postId);
    var v = Number(variantIndex);
    if (isNaN(v) || v < 0) {
      v = post ? variantFor_(person.email, postId, post.variants.length) : 0;
    }

    sh.appendRow([
      new Date(),
      person.email,
      person.name,
      String(postId),
      v + 1
    ]);
  } finally {
    lock.releaseLock();
  }

  return { counted: true };
}

/* ------------------------------------------------------------------ *
 * Roster
 * ------------------------------------------------------------------ */

function readRoster_() {
  return readTable_(SHEETS.ROSTER).map(function (r) {
    return {
      email: String(r.Email || '').trim(),
      name: String(r.Name || '').trim() || prettifyEmail_(r.Email),
      role: String(r.Role || '').trim().toLowerCase() || 'employee',
      token: String(r.Token || '').trim(),
      active: String(r.Active).toLowerCase() !== 'false' && String(r.Active).toLowerCase() !== 'no'
    };
  }).filter(function (r) { return r.email; });
}

function resolvePerson_(token) {
  if (!token) return null;
  var roster = readRoster_();
  for (var i = 0; i < roster.length; i++) {
    if (roster[i].token === token && roster[i].active) return roster[i];
  }
  return null;
}

/** Identifies who clicked. Nobody sees it or manages it. */
function makeToken_() {
  var alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  var out = '';
  for (var i = 0; i < TOKEN_LENGTH; i++) {
    out += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return out;
}

function generateMissingTokens() {
  var sh = sheet_(SHEETS.ROSTER);
  var values = sh.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });

  var emailCol = headers.indexOf('Email');
  var tokenCol = headers.indexOf('Token');
  if (emailCol < 0 || tokenCol < 0) {
    throw new Error('Roster needs Email and Token columns. Run Advocacy > Create tabs.');
  }

  var existing = {};
  values.slice(1).forEach(function (row) {
    if (row[tokenCol]) existing[String(row[tokenCol]).trim()] = true;
  });

  var made = 0;
  for (var i = 1; i < values.length; i++) {
    if (!values[i][emailCol] || String(values[i][tokenCol]).trim()) continue;
    var t;
    do { t = makeToken_(); } while (existing[t]);
    existing[t] = true;
    sh.getRange(i + 1, tokenCol + 1).setValue(t);
    made++;
  }
  return made;
}

function prettifyEmail_(email) {
  var local = String(email || '').split('@')[0].replace(/[._-]+/g, ' ');
  return local.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

function displayNameOf_(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Someone';
  if (parts.length === 1) return parts[0];
  return parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
}

/* ------------------------------------------------------------------ *
 * Content and config
 * ------------------------------------------------------------------ */

var CONFIG_VERSION = 14;

function getConfig() {
  var cacheKey = 'config_v' + CONFIG_VERSION;
  var cache = CacheService.getScriptCache();
  var hit = cache.get(cacheKey);
  if (hit) return JSON.parse(hit);

  var rows = readTable_(SHEETS.CONFIG);
  var cfg = {};
  rows.forEach(function (r) {
    if (r.Key) cfg[String(r.Key).trim()] = String(r.Value === undefined ? '' : r.Value).trim();
  });

  var defaults = {
    CompanyName: 'Your Company',
    LogoURL: '',
    BrandPrimary: '#000000',
    BrandAccent: '#a67d66',
    DigestSubject: 'New posts ready to share',
    ExecSubject: 'Advocacy: weekly summary',
    DigestDay: 'MONDAY',
    DigestHour: '8',
    TrackShares: 'yes',
    SenderName: '',
    LogoWidth: '120',
    LogoHeight: '24',
    LeaderboardScope: 'alltime',
    UseEmoji: 'yes',
    AppURL: ScriptApp.getService().getUrl() || ''
  };
  Object.keys(defaults).forEach(function (k) {
    if (!cfg[k]) cfg[k] = defaults[k];
  });

  cache.put(cacheKey, JSON.stringify(cfg), 300);
  return cfg;
}

function clearConfigCache() {
  CacheService.getScriptCache().removeAll(
    ['config', 'copy', 'config_v' + CONFIG_VERSION, 'copy_v' + COPY_DEFAULTS.length]);
  SpreadsheetApp.getUi().alert('Settings and wording reloaded.');
}

function tracking_(cfg) {
  return String(cfg.TrackShares).toLowerCase() !== 'no' && !!cfg.AppURL;
}

function getContent() {
  var rows = readTable_(SHEETS.CONTENT);
  var out = [];

  rows.forEach(function (r) {
    if (!r.PostID) return;
    if (String(r.Status || '').toLowerCase() === 'archived') return;

    var variants = [];
    for (var i = 1; i <= MAX_VARIANTS; i++) {
      var v = String(r['Variant' + i] || '').trim();
      if (v) variants.push(v);
    }
    if (!variants.length) return;

    out.push({
      id: String(r.PostID),
      title: String(r.Title || 'Untitled'),
      linkUrl: String(r.LinkURL || '').trim(),
      imageUrl: normalizeDriveUrl_(String(r.ImageURL || '').trim()),
      hashtags: String(r.Hashtags || '').trim(),
      publishSort: r.PublishDate ? new Date(r.PublishDate).getTime() : 0,
      variants: variants
    });
  });

  out.sort(function (a, b) { return b.publishSort - a.publishSort; });
  return out;
}

function findPost_(id) {
  if (!id) return null;
  var all = getContent();
  for (var i = 0; i < all.length; i++) {
    if (all[i].id === id) return all[i];
  }
  return null;
}

function normalizeDriveUrl_(url) {
  if (!url) return '';
  var m = url.match(/drive\.google\.com\/file\/d\/([^\/]+)/);
  if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200';
  var m2 = url.match(/[?&]id=([^&]+)/);
  if (m2 && url.indexOf('drive.google.com') > -1) {
    return 'https://drive.google.com/thumbnail?id=' + m2[1] + '&sz=w1200';
  }
  return url;
}

/* ------------------------------------------------------------------ *
 * Leaderboard
 * ------------------------------------------------------------------ */

function getLeaderboard() {
  var rows = readTable_(SHEETS.SHARES);
  var tz = Session.getScriptTimeZone();
  var thisMonth = Utilities.formatDate(new Date(), tz, 'yyyy-MM');

  var allTime = {}, monthly = {};

  rows.forEach(function (r) {
    if (!r.Email || !r.Timestamp) return;
    var email = String(r.Email).toLowerCase();
    var name = displayNameOf_(r.DisplayName || prettifyEmail_(email));

    allTime[email] = allTime[email] || { name: name, count: 0 };
    allTime[email].count++;

    if (Utilities.formatDate(new Date(r.Timestamp), tz, 'yyyy-MM') === thisMonth) {
      monthly[email] = monthly[email] || { name: name, count: 0 };
      monthly[email].count++;
    }
  });

  return {
    month: Utilities.formatDate(new Date(), tz, 'MMMM yyyy'),
    monthly: rank_(monthly),
    allTime: rank_(allTime)
  };
}

function rank_(map) {
  var list = Object.keys(map).map(function (k) {
    return { key: k, name: map[k].name, count: map[k].count };
  });
  list.sort(function (a, b) {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
  var rank = 0, prev = null;
  list.forEach(function (row, i) {
    if (row.count !== prev) { rank = i + 1; prev = row.count; }
    row.rank = rank;
  });
  return list;
}


/* ------------------------------------------------------------------ *
 * Editable wording
 *
 * Every sentence the tool sends lives in the Copy tab. Edit it there,
 * never in this file. Anything in {braces} is filled in automatically.
 * ------------------------------------------------------------------ */

var COPY_DEFAULTS = [
  ['preheader',         'This week\u2019s posts, ready to share.',                    'Grey preview line in the inbox list'],
  ['eyebrow',           'Employee Advocacy',                                          'Small green label at the top'],
  ['greeting',          'Hi {first},',                                                '{first} is their first name'],
  ['intro_one',         'One new post is ready to share.',                            'Used when there is a single post'],
  ['intro_many',        '{count} new posts are ready to share.',                      '{count} is spelled out under ten'],
  ['instruction',       'Tap Share on LinkedIn and the wording below is copied for you, ready to paste.', 'Shown when TrackShares is yes'],
  ['instruction_plain', 'Copy the wording below, then tap Share on LinkedIn and paste it in.',            'Shown when TrackShares is no'],
  ['label_link',        'Article link',                                               'Tag under a post that links to an article'],
  ['label_graphic',     'Graphic post',                                               'Tag under an image-only post'],
  ['button',            'Share on LinkedIn',                                          'Green button under every post'],
  ['variant_note',      '{n} versions to choose from on the next screen.',             'Line under the preview copy'],
  ['page_pick',         'Pick the version that sounds most like you.',                 'Instruction above the version tabs'],
  ['page_version',      'Version',                                                     'Label on the version tabs'],
  ['standings_header',  'Top sharers, all time',                                      'Heading above the leaderboard'],
  ['cheer_first',       '\uD83E\uDD47 Top of the board with {count} {shares}. Nice run.',        'Shown to whoever is in first'],
  ['cheer_second',      '\uD83E\uDD48 Number two with {count} {shares}. {gap} to take the lead.', 'Shown to second place'],
  ['cheer_third',       '\uD83E\uDD49 Number three with {count} {shares}. {gap} to move up.',     'Shown to third place'],
  ['cheer_ranked',      'You are number {rank} with {count} {shares}. {gap} to move up a place.',  'Everyone else on the board'],
  ['cheer_none',        'You are not on the board yet. One share puts you there.',     'Shown to anyone at zero'],
  ['gap_one',           'One more share',                                              'Fills {gap} when one away'],
  ['gap_many',          '{n} more shares',                                             'Fills {gap} otherwise'],
  ['footer',            'You receive this because you are on the advocacy list.', 'Small grey line at the bottom'],

  ['exec_intro',        'Where the program stands for {month}.',                      'Opening line of the exec summary'],
  ['exec_stat_1',       'Shares this month',                                          'Label under the first big number'],
  ['exec_stat_2',       'Employees sharing',                                          'Label under the second'],
  ['exec_stat_3',       'Participation',                                              'Label under the third'],
  ['exec_top_header',   'Most shared',                                                'Heading above the post table'],

  ['page_eyebrow',      'Ready to post',                                              'Green label on the share page'],
  ['page_lede',         'One tap copies this text and opens LinkedIn. Paste it into the box that appears.', 'Sentence under the headline'],
  ['page_button',       'Copy and open LinkedIn',                                     'The button on the share page'],
  ['page_note',         'Nothing is posted for you. You will see the wording in LinkedIn before anything goes out.', 'Reassurance under the button'],
  ['page_steps_link',   'LinkedIn builds the preview card from the article itself. Paste the text above it, then post.', 'Footnote for article posts'],
  ['page_steps_image',  'Save the image first, then attach it in LinkedIn and paste the text.', 'Footnote for graphic posts'],
  ['page_image_button', 'Save the image',                                             'Button shown when a post has an image'],
  ['page_done',         'Copied. Opening LinkedIn.',                                  'Button text after it is tapped'],
  ['page_done_note',    'The text is on your clipboard. Paste it into LinkedIn.',      'Replaces the note after tapping'],
  ['page_copy_manual',  'Select the text above and copy it, then paste it into LinkedIn.', 'Shown if the browser blocks the clipboard'],
  ['page_expired',      'This link has expired',                                       'Headline when a post was archived'],
  ['page_expired_body', 'The post may have been archived. Your next weekly email will have current ones.', 'Sentence under it']
];

function getCopy() {
  // The key carries the number of defaults. Adding a new line of wording
  // changes the key, so a cache written before that key existed can never
  // be served back. Without this, a new key reads as undefined for five
  // minutes after a code update.
  var cacheKey = 'copy_v' + COPY_DEFAULTS.length;
  var cache = CacheService.getScriptCache();
  var hit = cache.get(cacheKey);
  if (hit) return JSON.parse(hit);

  var c = {};
  COPY_DEFAULTS.forEach(function (row) { c[row[0]] = row[1]; });

  readTable_(SHEETS.COPY).forEach(function (r) {
    var k = String(r.Key || '').trim();
    var v = String(r.Text === undefined || r.Text === null ? '' : r.Text).trim();
    if (k && v) c[k] = v;
  });

  cache.put(cacheKey, JSON.stringify(c), 300);
  return c;
}

/** Replaces {tokens} with values. Unknown tokens are left alone. */
function fill_(text, vars) {
  if (text === undefined || text === null) return '';
  return String(text).replace(/\{(\w+)\}/g, function (whole, key) {
    return (vars && vars[key] !== undefined) ? String(vars[key]) : whole;
  });
}

/* ------------------------------------------------------------------ *
 * Email construction
 * ------------------------------------------------------------------ */

var M = {
  BODY: '#434445',
  GRAY: '#86878A',
  LINE: '#E5E5E7',
  WELL: '#EEEEEE',
  FONT: "'Work Sans',Helvetica,Arial,sans-serif"
};

function spellNumber_(n) {
  var w = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  return (n >= 0 && n <= 9) ? w[n] : String(n);
}

function emojiOn_(cfg) {
  return String(cfg.UseEmoji || '').toLowerCase() !== 'no';
}

/** Removes emoji when UseEmoji is off, so the brand guide can be honoured. */
function stripEmoji_(s) {
  return String(s)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{20E3}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function tone_(cfg, text) {
  return emojiOn_(cfg) ? text : stripEmoji_(text);
}

function esc_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function nl2br_(s) { return esc_(s).replace(/\n/g, '<br>'); }


/**
 * One place that sends mail.
 *
 * The display name is left off unless SenderName is filled in. Setting a
 * display name that differs from the owning account is the signature
 * impersonation filters such as IRONSCALES, Abnormal and Proofpoint look
 * for: a real internal address arriving under an unfamiliar name. Leaving
 * it off means the mail arrives as the account's own identity and matches
 * the profile the filter already trusts.
 *
 * Both a plain text and an HTML part are always sent. HTML-only mail
 * scores worse with nearly every spam filter.
 */
function send_(cfg, to, subject, html, plain) {
  var msg = {
    to: to,
    subject: subject,
    htmlBody: html,
    body: plain || htmlToPlain_(html)
  };
  if (cfg.SenderName) msg.name = cfg.SenderName;
  MailApp.sendEmail(msg);
}

function htmlToPlain_(html) {
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|table|h1|h2)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Readable plain text alternative, built from the same content. */
function digestPlain_(cfg, copy, posts, person, track) {
  var first = String(person.name).split(' ')[0];
  var n = posts.length;
  var lead = (n === 1) ? copy.intro_one
    : fill_(copy.intro_many, { count: spellNumber_(n).charAt(0).toUpperCase() + spellNumber_(n).slice(1) });

  var out = [fill_(copy.greeting, { first: first }), '', lead, ''];

  posts.forEach(function (post) {
    out.push('');
    out.push(post.title.toUpperCase());
    out.push('');
    out.push(textFor_(person, post));
    if (post.linkUrl) { out.push(''); out.push(post.linkUrl); }
    out.push('');
    out.push('- - -');
  });

  out.push('');
  out.push(copy.footer);
  return out.join('\n');
}

function shell_(cfg, inner, preheader) {
  var INK = cfg.BrandPrimary || '#000000';
  var logo = cfg.LogoURL
    ? '<img src="' + esc_(cfg.LogoURL) + '" alt="' + esc_(cfg.CompanyName) + '" ' +
      'width="' + esc_(cfg.LogoWidth || 120) + '" height="' + esc_(cfg.LogoHeight || 24) + '" ' +
      'style="display:block;border:0;width:' + esc_(cfg.LogoWidth || 120) + 'px;height:' +
      esc_(cfg.LogoHeight || 24) + 'px;">'
    : '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:16px;letter-spacing:-0.01em;color:' + INK + ';">' +
      esc_(cfg.CompanyName) + '</div>';

  // display:none only. White 1px text is a long-standing spam heuristic.
  var hidden = preheader
    ? '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">' + esc_(preheader) + '</div>'
    : '';

  return '<body style="margin:0;padding:0;background:#FFFFFF;-webkit-font-smoothing:antialiased;">' + hidden +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;">' +
    '<tr><td align="center" style="padding:40px 16px;">' +
    '<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" ' +
    'style="width:560px;max-width:100%;">' +
    '<tr><td style="padding:0 0 20px;border-bottom:2px solid ' + INK + ';">' + logo + '</td></tr>' +
    '<tr><td style="padding:28px 0 0;">' + inner + '</td></tr>' +
    '</table></td></tr></table></body>';
}

function eyebrow_(cfg, text) {
  return '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:11px;letter-spacing:0.1em;' +
    'text-transform:uppercase;color:' + (cfg.BrandAccent || '#a67d66') + ';">' + esc_(text) + '</div>';
}

function p_(html, top, size) {
  return '<div style="font-family:' + M.FONT + ';font-weight:300;font-size:' + (size || 15) + 'px;' +
    'line-height:' + (size === 13 ? 18 : 21) + 'px;color:' + M.BODY + ';padding-top:' +
    (top === undefined ? 12 : top) + 'px;">' + html + '</div>';
}

/** Table-based so Outlook renders the fill and the padding. */
function button_(cfg, href, label) {
  var green = cfg.BrandAccent || '#a67d66';
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">' +
    '<tr><td bgcolor="' + green + '" style="border-radius:4px;">' +
    '<a href="' + esc_(href) + '" target="_blank" style="display:inline-block;padding:13px 26px;' +
    'font-family:' + M.FONT + ';font-weight:600;font-size:14px;letter-spacing:0.02em;' +
    'color:#FFFFFF;text-decoration:none;border-radius:4px;">' + esc_(label) + '</a>' +
    '</td></tr></table>';
}

function footer_(cfg, copy) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
    'style="margin-top:40px;border-top:1px solid ' + M.LINE + ';"><tr><td style="padding-top:16px;">' +
    '<div style="font-family:' + M.FONT + ';font-weight:300;font-size:11px;line-height:16px;color:' +
    M.GRAY + ';">' + esc_(copy.footer) + '</div></td></tr></table>';
}

function postBlock_(cfg, copy, person, post, track, first) {
  var INK = cfg.BrandPrimary || '#000000';
  var green = cfg.BrandAccent || '#a67d66';
  var text = textFor_(person, post);

  var href = track
    ? cfg.AppURL + (cfg.AppURL.indexOf('?') > -1 ? '&' : '?') +
      'u=' + encodeURIComponent(person.token) + '&p=' + encodeURIComponent(post.id)
    : linkedInUrl_(post);

  var image = post.imageUrl
    ? '<img src="' + esc_(post.imageUrl) + '" alt="" width="560" ' +
      'style="display:block;width:100%;max-width:560px;height:auto;border-radius:4px;margin-top:18px;">'
    : '';

  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:' +
    (first ? 32 : 40) + 'px;' + (first ? '' : 'border-top:1px solid ' + M.LINE + ';') + '">' +
    '<tr><td style="padding-top:' + (first ? 0 : 32) + 'px;">' +

    '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:11px;letter-spacing:0.1em;' +
    'text-transform:uppercase;color:' + M.GRAY + ';">' +
    esc_(post.linkUrl ? copy.label_link : copy.label_graphic) + '</div>' +

    '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:19px;line-height:25px;' +
    'letter-spacing:-0.01em;color:' + INK + ';padding-top:8px;">' + esc_(post.title) + '</div>' +

    image +

    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
    'style="margin-top:18px;background:' + M.WELL + ';border-radius:4px;">' +
    '<tr><td style="padding:20px 22px;border-left:2px solid ' + green + ';border-radius:4px;">' +
    '<div style="font-family:' + M.FONT + ';font-weight:300;font-size:15px;line-height:22px;color:' +
    M.BODY + ';">' + nl2br_(text) + '</div></td></tr></table>' +

    (post.variants.length > 1
      ? '<div style="font-family:' + M.FONT + ';font-weight:300;font-size:12px;line-height:17px;color:' +
        M.GRAY + ';padding-top:10px;">' +
        esc_(fill_(copy.variant_note, { n: spellNumber_(post.variants.length) })) + '</div>'
      : '') +

    button_(cfg, href, copy.button) +

    '</td></tr></table>';
}

/** The reader's own row on whichever board is in use, or null. */
function myRow_(cfg, board, email) {
  var key = String(email || '').toLowerCase();
  var rows = boardRows_(cfg, board);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].key === key) return rows[i];
  }
  return null;
}

function boardRows_(cfg, board) {
  return String(cfg.LeaderboardScope || 'alltime').toLowerCase() === 'monthly'
    ? board.monthly
    : board.allTime;
}

var MEDALS = ['\uD83E\uDD47', '\uD83E\uDD48', '\uD83E\uDD49'];

/** How far behind the next place up, phrased for the cheer line. */
function gapText_(copy, rows, me) {
  if (!me || me.rank <= 1) return '';
  var above = null;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].rank < me.rank) above = rows[i];
  }
  if (!above) return '';
  var n = Math.max(1, above.count - me.count + 1);
  return n === 1 ? copy.gap_one : fill_(copy.gap_many, { n: n });
}

function cheerLine_(cfg, copy, rows, me) {
  if (!me) return tone_(cfg, copy.cheer_none);

  var vars = {
    rank: me.rank,
    count: me.count,
    shares: me.count === 1 ? 'share' : 'shares',
    gap: gapText_(copy, rows, me)
  };

  var key = me.rank === 1 ? 'cheer_first'
          : me.rank === 2 ? 'cheer_second'
          : me.rank === 3 ? 'cheer_third'
          : 'cheer_ranked';

  return tone_(cfg, fill_(copy[key], vars));
}

function standingsBlock_(cfg, copy, board, me) {
  var INK = cfg.BrandPrimary || '#000000';
  var green = cfg.BrandAccent || '#a67d66';
  var all = boardRows_(cfg, board);
  if (!all.length) return '';

  var top = all.slice(0, 5);

  // Keep the reader on the board even when they sit below the cut.
  var shown = top.slice();
  if (me && me.rank > 5) shown.push(me);

  var rows = shown.map(function (r, i) {
    var isMe = !!(me && r.key === me.key);
    var gapRow = (i === 5)
      ? '<tr><td colspan="3" style="padding:2px 0;color:' + M.GRAY +
        ';font-family:' + M.FONT + ';font-size:13px;">&middot;&middot;&middot;</td></tr>'
      : '';

    var badge = (r.rank <= 3 && emojiOn_(cfg))
      ? MEDALS[r.rank - 1]
      : String(r.rank);

    return gapRow + '<tr>' +
      '<td width="30" style="font-family:' + M.FONT + ';font-weight:600;font-size:14px;color:' +
      (r.rank <= 3 ? green : M.GRAY) + ';padding:9px 12px 9px 0;border-bottom:1px solid ' + M.LINE + ';">' +
      badge + '</td>' +
      '<td style="font-family:' + M.FONT + ';font-weight:' + (isMe ? '600' : '300') +
      ';font-size:14px;color:' + (isMe ? INK : M.BODY) + ';padding:9px 0;border-bottom:1px solid ' +
      M.LINE + ';">' + esc_(r.name) + (isMe ? ' <span style="color:' + green +
      ';font-size:11px;letter-spacing:0.08em;">YOU</span>' : '') + '</td>' +
      '<td align="right" style="font-family:' + M.FONT + ';font-weight:600;font-size:14px;color:' +
      INK + ';padding:9px 0;border-bottom:1px solid ' + M.LINE + ';">' + r.count + '</td>' +
      '</tr>';
  }).join('');

  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
    'style="margin-top:40px;border-top:1px solid ' + M.LINE + ';"><tr><td style="padding-top:28px;">' +
    eyebrow_(cfg, tone_(cfg, fill_(copy.standings_header, { month: board.month }))) +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">' +
    rows + '</table>' +
    '<div style="font-family:' + M.FONT + ';font-weight:300;font-size:14px;line-height:20px;color:' +
    M.BODY + ';padding-top:16px;">' + esc_(cheerLine_(cfg, copy, all, me)) + '</div>' +
    '</td></tr></table>';
}

function buildDigest_(cfg, posts, board, me, person, track) {
  var copy = getCopy();
  var first = String(person.name).split(' ')[0];
  var n = posts.length;

  var lead = (n === 1)
    ? copy.intro_one
    : fill_(copy.intro_many, { count: spellNumber_(n).charAt(0).toUpperCase() + spellNumber_(n).slice(1) });

  return shell_(cfg,
    eyebrow_(cfg, copy.eyebrow) +
    p_(esc_(fill_(copy.greeting, { first: first })), 18) +
    p_(esc_(lead) + ' ' + esc_(track ? copy.instruction : copy.instruction_plain)) +
    posts.map(function (post, i) { return postBlock_(cfg, copy, person, post, track, i === 0); }).join('') +
    standingsBlock_(cfg, copy, board, me) +
    footer_(cfg, copy),
    copy.preheader
  );
}

function buildExecDigest_(cfg, posts, board, person) {
  var copy = getCopy();
  var INK = cfg.BrandPrimary || '#000000';
  var green = cfg.BrandAccent || '#a67d66';
  var first = String(person.name).split(' ')[0];

  var staff = readRoster_().filter(function (r) { return r.active && r.role !== 'exec'; }).length;
  var rate = staff ? Math.round((board.monthly.length / staff) * 100) : 0;
  var total = board.monthly.reduce(function (n, r) { return n + r.count; }, 0);

  var stats = [
    [total, copy.exec_stat_1],
    [board.monthly.length, copy.exec_stat_2],
    [rate + '%', copy.exec_stat_3]
  ].map(function (c, i) {
    return '<td width="33%" valign="top" style="padding:0 12px 0 0;">' +
      '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:36px;line-height:40px;' +
      'letter-spacing:-0.015em;color:' + (i === 0 ? green : INK) + ';">' + c[0] + '</div>' +
      '<div style="font-family:' + M.FONT + ';font-weight:600;font-size:10px;letter-spacing:0.1em;' +
      'text-transform:uppercase;color:' + M.GRAY + ';padding-top:8px;">' + esc_(c[1]) + '</div></td>';
  }).join('');

  var counts = {};
  readTable_(SHEETS.SHARES).forEach(function (r) {
    if (r.PostID) counts[String(r.PostID)] = (counts[String(r.PostID)] || 0) + 1;
  });

  var max = 0;
  posts.forEach(function (p) { max = Math.max(max, counts[p.id] || 0); });

  var top = posts.map(function (p) { return { title: p.title, n: counts[p.id] || 0 }; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, 6)
    .map(function (r) {
      var w = max ? Math.max(2, Math.round((r.n / max) * 100)) : 0;
      return '<tr>' +
        '<td style="font-family:' + M.FONT + ';font-weight:300;font-size:14px;line-height:19px;color:' +
        M.BODY + ';padding:10px 12px 10px 0;border-bottom:1px solid ' + M.LINE + ';">' + esc_(r.title) + '</td>' +
        '<td width="110" style="padding:10px 12px 10px 0;border-bottom:1px solid ' + M.LINE + ';">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' +
        M.WELL + ';"><tr><td bgcolor="' + green + '" width="' + w + '%" style="height:8px;line-height:8px;font-size:0;">&nbsp;</td>' +
        '<td>&nbsp;</td></tr></table></td>' +
        '<td align="right" width="36" style="font-family:' + M.FONT + ';font-weight:600;font-size:14px;color:' +
        INK + ';padding:10px 0;border-bottom:1px solid ' + M.LINE + ';">' + r.n + '</td></tr>';
    }).join('');

  return shell_(cfg,
    eyebrow_(cfg, copy.eyebrow) +
    p_(esc_(fill_(copy.greeting, { first: first })), 18) +
    p_(esc_(fill_(copy.exec_intro, { month: board.month }))) +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px;"><tr>' +
      stats + '</tr></table>' +
    (top ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ' +
      'style="margin-top:40px;border-top:1px solid ' + M.LINE + ';"><tr><td style="padding-top:28px;">' +
      eyebrow_(cfg, copy.exec_top_header) +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">' +
      top + '</table></td></tr></table>' : '') +
    standingsBlock_(cfg, copy, board, null) +
    footer_(cfg, copy),
    copy.preheader
  );
}

/* ------------------------------------------------------------------ *
 * Sending
 * ------------------------------------------------------------------ */

function sendWeeklyDigest() {
  var cfg = getConfig();
  var track = tracking_(cfg);
  if (track) generateMissingTokens();

  var posts = getContent();
  var board = getLeaderboard();
  var roster = readRoster_().filter(function (r) { return r.active; });

  if (!roster.length) throw new Error('Roster is empty.');

  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  var fresh = posts.filter(function (p) { return p.publishSort >= cutoff.getTime(); });
  var featured = fresh.length ? fresh : posts.slice(0, 4);
  if (!featured.length) return;

  var subject = cfg.DigestSubject + ' (' + featured.length + ')';

  roster.forEach(function (person) {
    var exec = person.role === 'exec';
    if (exec) {
      send_(cfg, person.email, cfg.ExecSubject,
            buildExecDigest_(cfg, posts, board, person), null);
    } else {
      send_(cfg, person.email, subject,
            buildDigest_(cfg, featured, board, myRow_(cfg, board, person.email), person, track),
            digestPlain_(cfg, getCopy(), featured, person, track));
    }
  });
}

/** Sends this week's digest to you alone, so you can check it before Monday. */
function sendPreviewToMe() {
  var cfg = getConfig();
  var track = tracking_(cfg);
  if (track) generateMissingTokens();

  var posts = getContent();
  var board = getLeaderboard();
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  var fresh = posts.filter(function (p) { return p.publishSort >= cutoff.getTime(); });
  var featured = fresh.length ? fresh : posts.slice(0, 4);

  if (!featured.length) {
    SpreadsheetApp.getUi().alert('No posts to send. Add rows to the Content tab.');
    return;
  }

  var me = Session.getEffectiveUser().getEmail();
  var self = null;
  readRoster_().forEach(function (r) {
    if (r.email.toLowerCase() === me.toLowerCase()) self = r;
  });
  if (!self) self = { email: me, name: prettifyEmail_(me), role: 'employee', token: '', active: true };

  var t = track && !!self.token;
  send_(cfg, me, 'Preview: ' + cfg.DigestSubject,
        buildDigest_(cfg, featured, board, myRow_(cfg, board, me), self, t),
        digestPlain_(cfg, getCopy(), featured, self, t));

  SpreadsheetApp.getUi().alert('Preview sent to ' + me + '.');
}

/**
 * Sends the digest to an address you type in.
 *
 * Worth using before blaming the tool for a filter warning. A message from
 * your account to your own account is one of the strongest impersonation
 * signals there is, and it is exactly what the preview produces. Real
 * digests go to other people and often pass cleanly when a self-send does
 * not. Test with a colleague before escalating to IT.
 */
function sendTestToSomeone() {
  var ui = SpreadsheetApp.getUi();
  var res = ui.prompt('Send a test digest',
    'Email address to send to. Use a colleague, not yourself.', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;

  var to = res.getResponseText().trim();
  if (!to || to.indexOf('@') < 0) {
    ui.alert('That does not look like an email address.');
    return;
  }

  var cfg = getConfig();
  var track = tracking_(cfg);
  if (track) generateMissingTokens();

  var posts = getContent();
  var cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  var fresh = posts.filter(function (p) { return p.publishSort >= cutoff.getTime(); });
  var featured = fresh.length ? fresh : posts.slice(0, 4);

  if (!featured.length) {
    ui.alert('No posts to send. Add rows to the Content tab.');
    return;
  }

  var target = null;
  readRoster_().forEach(function (r) {
    if (r.email.toLowerCase() === to.toLowerCase()) target = r;
  });
  if (!target) {
    target = { email: to, name: prettifyEmail_(to), role: 'employee', token: '', active: true };
  }

  var t = track && !!target.token;
  var board = getLeaderboard();
  send_(cfg, to, cfg.DigestSubject,
        buildDigest_(cfg, featured, board, myRow_(cfg, board, to), target, t),
        digestPlain_(cfg, getCopy(), featured, target, t));

  ui.alert('Sent to ' + to + '. Ask them whether it was flagged.');
}

/* ------------------------------------------------------------------ *
 * Setup
 * ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Advocacy')
    .addItem('Create tabs', 'setupSheets')
    .addItem('Add missing settings', 'repairConfig')
    .addItem('Send me a preview', 'sendPreviewToMe')
    .addItem('Send a test to someone else', 'sendTestToSomeone')
    .addItem('Restore default wording', 'restoreDefaultCopy')
    .addSeparator()
    .addItem('Schedule weekly digest', 'installDigestTrigger')
    .addItem('Send digest to everyone now', 'sendWeeklyDigest')
    .addItem('Reload settings and wording', 'clearConfigCache')
    .addToUi();
}

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, SHEETS.CONTENT, [
    'PostID', 'Status', 'PublishDate', 'Title', 'LinkURL', 'ImageURL',
    'Variant1', 'Variant2', 'Variant3', 'Variant4', 'Variant5', 'Hashtags'
  ]);
  ensureSheet_(ss, SHEETS.SHARES, ['Timestamp', 'Email', 'DisplayName', 'PostID', 'VariantUsed']);
  ensureSheet_(ss, SHEETS.ROSTER, ['Email', 'Name', 'Role', 'Token', 'Active']);

  var copySheet = ensureSheet_(ss, SHEETS.COPY, ['Key', 'Text', 'What it is']);
  if (copySheet.getLastRow() < 2) {
    copySheet.getRange(2, 1, COPY_DEFAULTS.length, 3).setValues(COPY_DEFAULTS);
    copySheet.getRange(2, 1, COPY_DEFAULTS.length, 1)
      .setFontFamily('Roboto Mono').setFontSize(9).setFontColor('#86878A');
    copySheet.getRange(2, 3, COPY_DEFAULTS.length, 1).setFontColor('#86878A').setFontSize(9);
    copySheet.setColumnWidth(1, 150);
    copySheet.setColumnWidth(2, 480);
    copySheet.setColumnWidth(3, 260);
    copySheet.getRange(2, 2, COPY_DEFAULTS.length, 1).setWrap(true);
  }

  var cfg = ensureSheet_(ss, SHEETS.CONFIG, ['Key', 'Value']);
  if (cfg.getLastRow() < 2) {
    cfg.getRange(2, 1, 15, 2).setValues([
      ['CompanyName', 'Your Company'],
      ['LogoURL', ''],
      ['BrandPrimary', '#000000'],
      ['BrandAccent', '#a67d66'],
      ['DigestSubject', 'New posts ready to share'],
      ['ExecSubject', 'Advocacy: weekly summary'],
      ['DigestDay', 'MONDAY'],
      ['DigestHour', '8'],
      ['TrackShares', 'yes'],
      ['SenderName', ''],
      ['LogoWidth', '120'],
      ['LogoHeight', '24'],
      ['LeaderboardScope', 'alltime'],
      ['UseEmoji', 'yes'],
      ['AppURL', '']
    ]);
  }

  SpreadsheetApp.getUi().alert('Tabs are ready. Fill in Content, Roster and Config next.');
}

/** Puts every sentence back to how it shipped. Nothing else is touched. */
function restoreDefaultCopy() {
  var ui = SpreadsheetApp.getUi();
  var go = ui.alert('Replace all wording in the Copy tab with the defaults?', ui.ButtonSet.YES_NO);
  if (go !== ui.Button.YES) return;

  var sh = sheet_(SHEETS.COPY);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
  sh.getRange(2, 1, COPY_DEFAULTS.length, 3).setValues(COPY_DEFAULTS);
  CacheService.getScriptCache().removeAll(
    ['config', 'copy', 'config_v' + CONFIG_VERSION, 'copy_v' + COPY_DEFAULTS.length]);
  ui.alert('Wording restored.');
}

/**
 * Appends any Config or Copy key the sheet does not have yet.
 *
 * setupSheets only seeds these tabs when they are empty, so keys added in a
 * later version never appeared for anyone who had already run setup. Safe to
 * run any time. Existing rows are never touched.
 */
function repairConfig() {
  var ui = SpreadsheetApp.getUi();
  var added = 0;

  var cfgSheet = sheet_(SHEETS.CONFIG);
  var have = {};
  readTable_(SHEETS.CONFIG).forEach(function (r) {
    if (r.Key) have[String(r.Key).trim()] = true;
  });

  var wanted = [
    ['CompanyName', 'Your Company'], ['LogoURL', ''],
    ['BrandPrimary', '#000000'], ['BrandAccent', '#a67d66'],
    ['DigestSubject', 'New posts ready to share'],
    ['ExecSubject', 'Advocacy: weekly summary'],
    ['DigestDay', 'MONDAY'], ['DigestHour', '8'],
    ['TrackShares', 'yes'], ['SenderName', ''],
    ['LogoWidth', '120'], ['LogoHeight', '24'],
    ['LeaderboardScope', 'alltime'], ['UseEmoji', 'yes'],
    ['AppURL', '']
  ];

  wanted.forEach(function (row) {
    if (!have[row[0]]) { cfgSheet.appendRow(row); added++; }
  });

  var copySheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.COPY);
  if (copySheet) {
    var haveCopy = {};
    readTable_(SHEETS.COPY).forEach(function (r) {
      if (r.Key) haveCopy[String(r.Key).trim()] = true;
    });
    COPY_DEFAULTS.forEach(function (row) {
      if (!haveCopy[row[0]]) { copySheet.appendRow(row); added++; }
    });
  }

  CacheService.getScriptCache().removeAll(
    ['config', 'copy', 'config_v' + CONFIG_VERSION, 'copy_v' + COPY_DEFAULTS.length]);

  ui.alert(added === 0
    ? 'Nothing missing. Everything is already there.'
    : 'Added ' + added + ' missing rows. Check the Config and Copy tabs.');
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0 || String(sh.getRange(1, 1).getValue()).trim() === '') {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EEEEEE');
  sh.setFrozenRows(1);
  return sh;
}

function installDigestTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendWeeklyDigest') ScriptApp.deleteTrigger(t);
  });

  var cfg = getConfig();
  var day = ScriptApp.WeekDay[String(cfg.DigestDay || 'MONDAY').toUpperCase()] || ScriptApp.WeekDay.MONDAY;
  var hour = parseInt(cfg.DigestHour, 10);
  if (isNaN(hour)) hour = 8;

  ScriptApp.newTrigger('sendWeeklyDigest').timeBased().onWeekDay(day).atHour(hour).create();
  SpreadsheetApp.getUi().alert('Digest scheduled for ' + cfg.DigestDay + ' around ' + hour + ':00.');
}

/* ------------------------------------------------------------------ *
 * Sheet helpers
 * ------------------------------------------------------------------ */

function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('Missing tab: ' + name + '. Run Advocacy > Create tabs.');
  return sh;
}

function readTable_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return [];
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (h) { return String(h).trim(); });
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = {}, empty = true;
    for (var c = 0; c < headers.length; c++) {
      if (!headers[c]) continue;
      row[headers[c]] = values[i][c];
      if (values[i][c] !== '' && values[i][c] !== null) empty = false;
    }
    if (!empty) out.push(row);
  }
  return out;
}
