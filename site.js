/* CINEVERSE site.js — shared layout, catalogue rendering, search, details, watch, ad loader.
   Plain JavaScript, no build step. Works on GitHub Pages and by opening index.html directly. */
(function () {
  "use strict";
  var CFG = window.CV_CONFIG || {};
  var CFG_OK = !!(CFG.url && CFG.key && String(CFG.key).indexOf("PASTE") < 0);
  var CAT = window.CATALOGUE || [];          // built-in fallback list
  try { var _c = JSON.parse(localStorage.getItem("cv_titles") || "null"); if (_c && _c.length) CAT = _c; } catch (e) {}   // last list from the database
  var ROOT = document.body.getAttribute("data-root") || "";
  var PAGE = document.body.getAttribute("data-page") || "";
  var NAV = [["index.html","Home"],["discover.html","Discover"],["anime.html","Anime"],["movies.html","Movies"],
             ["cartoons.html","Cartoons"],["donghua.html","Donghua"],["kdrama.html","K-Dramas"],["series.html","Series"],["watchlist.html","Watchlist"]];
  var LABEL = {anime:"Anime",movies:"Movie",cartoons:"Cartoon",donghua:"Donghua",kdrama:"K-Drama"};
  var CATNAME = {anime:"Anime",movies:"Movies",cartoons:"Cartoons",donghua:"Donghua",kdrama:"K-Dramas"};
  var GENRE = {action:"Action",fantasy:"Fantasy",adventure:"Adventure",comedy:"Comedy",drama:"Drama",thriller:"Thriller",scifi:"Sci-Fi",sports:"Sports",family:"Family"};

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
  function byId(id) { for (var i = 0; i < CAT.length; i++) if (CAT[i].id === id) return CAT[i]; return null; }
  function imgSrc(p) { return /^https?:\/\//i.test(p) ? p : ROOT + p; }
  function imgSm(p, w) { return /image\.tmdb\.org\/t\/p\/w\d+\//.test(p) ? p.replace(/\/t\/p\/w\d+\//, "/t/p/w" + w + "/") : imgSrc(p); }   // smaller TMDB sizes = faster pages
  function genreText(t) { return t.genres.map(function (g) { return GENRE[g] || g; }).join(" · "); }
  function hue(t) { var h = 0, s = t.id; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function thumbVariant(t) { return ["", "alt", "glass"][hue(t) % 3]; }

  /* ---------- plan / ads (prototype only: real check comes with accounts) ---------- */
  function plan() {
    try {
      var q = param("plan");
      if (q === "premium" || q === "free") localStorage.setItem("cv_plan", q);
      return localStorage.getItem("cv_plan") === "premium" ? "premium" : "free";
    } catch (e) { return "free"; }
  }
  var PLAN = plan();
  document.documentElement.setAttribute("data-plan", PLAN);
  var ADS_ON = PLAN !== "premium";

  /* ---------- shared header / footer / anchor ad ---------- */
  function buildShell() {
    var nav = NAV.map(function (n) {
      return '<a class="' + (n[0] === PAGE ? "current" : "") + '" href="' + ROOT + n[0] + '">' + n[1] + "</a>";
    }).join("");
    var head = document.createElement("div");
    head.innerHTML =
      '<div class="aurora" aria-hidden="true"></div>' +
      '<header class="header wrap"><a class="logo" href="' + ROOT + 'index.html" aria-label="Cineverse home"><img class="logo-img" src="' + ROOT + 'logo.svg" alt="Cineverse"></a>' +
      '<input type="checkbox" id="nav-toggle" class="nav-toggle sr" aria-label="Toggle menu"><nav class="nav">' + nav + "</nav>" +
      '<div class="header-right"><a class="icon-btn" href="' + ROOT + 'discover.html?search=1" aria-label="Search">⌕</a>' +
      '<a class="header-action" href="' + ROOT + 'login.html">Sign in ↗</a>' +
      '<label class="menu-btn" for="nav-toggle" aria-label="Menu"><i></i><i></i><i></i></label></div></header>';
    while (head.firstChild) document.body.insertBefore(head.firstChild, document.body.firstChild);

    var foot = document.createElement("footer");
    foot.className = "footer wrap";
    foot.innerHTML = '<a class="logo" href="' + ROOT + 'index.html" aria-label="Cineverse home"><img class="logo-img small" src="' + ROOT + 'logo.svg" alt="Cineverse"></a><span>© ' + new Date().getFullYear() +
      ' CineVerse · Your next world awaits.</span><span class="foot-links"><a href="' + ROOT + 'about.html">About</a><a href="' + ROOT +
      'watchlist.html">Watchlist</a><a href="' + ROOT + 'subscription.html">Premium</a><a href="' + ROOT + 'advertise.html">Advertise</a><a href="' + ROOT + 'login.html">Sign in</a></span>';
    document.body.appendChild(foot);
    credit();

    if (ADS_ON && document.body.getAttribute("data-sticky") !== "off") {
      var s = document.createElement("div");
      s.innerHTML = '<input type="checkbox" id="ad-close" class="sr">' +
        '<!-- AD SLOT "sticky-bottom": anchor ad -->' +
        '<aside class="ad-sticky" data-ad-slot="sticky-bottom" aria-label="Advertisement"><span class="ad-tag">Advertisement</span>' +
        '<div class="ad-body"><b>Anchor ad · 728 × 90</b><a href="' + ROOT + 'subscription.html">Remove ads with Premium ↗</a></div>' +
        '<label class="ad-x" for="ad-close" aria-label="Close ad">✕</label></aside>';
      while (s.firstChild) document.body.appendChild(s.firstChild);
    }
  }

  function credit() {
    var foot = $(".footer"); if (!foot || $(".credit", foot)) return;
    if (!CAT.some(function (t) { return /image\.tmdb\.org/.test(t.image || ""); })) return;
    var c = document.createElement("span"); c.className = "credit";
    c.innerHTML = 'This product uses the <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a> API but is not endorsed or certified by TMDB.';
    foot.appendChild(c);
  }

  /* ---------- cards & grids ---------- */
  function card(t) {
    var img = t.image ? '<img src="' + esc(imgSm(t.image, 342)) + '" alt="' + esc(t.title) + ' poster" width="342" height="513" loading="lazy" decoding="async">' : "";
    return '<a class="title-card" href="' + ROOT + "details.html?id=" + encodeURIComponent(t.id) + '">' +
      '<div class="title-thumb ' + thumbVariant(t) + (t.image ? " has-img" : "") + '" style="--h:' + hue(t) + 'deg">' + img +
      '<span class="tag">' + LABEL[t.cat] + (t.mature ? " · 18+" : "") + '</span><b>' + (t.image ? "" : "POSTER COMING SOON") + "</b></div>" +
      '<div class="title-info"><h3>' + esc(t.title) + '</h3><div class="meta">' + genreText(t) + "</div></div></a>";
  }
  function adCard(slot) {
    return '<!-- AD SLOT "' + slot + '": native card ad -->' +
      '<aside class="title-card ad-card" data-ad-slot="' + slot + '" aria-label="Sponsored"><div class="title-thumb glass"><span class="tag tag-ad">Sponsored</span><b>NATIVE AD</b></div>' +
      '<div class="title-info"><h3>Sponsored title</h3><div class="meta">Ad slot · ' + slot + "</div></div></aside>";
  }
  function grid(list, slot, every) {
    var out = [];
    list.forEach(function (t, i) {
      out.push(card(t));
      if (ADS_ON && slot && (i + 1) % every === 0 && i + 1 < list.length) out.push(adCard(slot + "-" + ((i + 1) / every)));
    });
    return '<div class="title-grid">' + out.join("") + "</div>";
  }

  /* ---------- library pages (anime, movies, discover, series...) ---------- */
  function library(el) {
    var cat = el.getAttribute("data-cat") || "all";
    var type = el.getAttribute("data-type") || "";
    var base = CAT.filter(function (t) { return (cat === "all" || t.cat === cat) && (!type || t.type === type); });
    var useCats = cat === "all" || !!type;
    var state = el._state || (el._state = { q: (param("q") || "").toLowerCase(), f: "all", sort: "default" });
    var chips = [];
    if (useCats) {
      var seen = {};
      base.forEach(function (t) { seen[t.cat] = 1; });
      Object.keys(CATNAME).forEach(function (c) { if (seen[c]) chips.push(["c:" + c, CATNAME[c]]); });
    } else {
      var gs = {};
      base.forEach(function (t) { t.genres.forEach(function (g) { gs[g] = 1; }); });
      Object.keys(GENRE).forEach(function (g) { if (gs[g]) chips.push(["g:" + g, GENRE[g]]); });
    }
    el.innerHTML =
      '<div class="section-head"><div><div class="kicker">BROWSE LIBRARY</div><h2>' + esc(el.getAttribute("data-heading") || "Explore titles") +
      '</h2></div><span class="meta count" id="lib-count"></span></div>' +
      '<div class="toolbar"><label class="searchbar"><span aria-hidden="true">⌕</span><input id="lib-q" type="search" placeholder="Search titles, genres…" autocomplete="off" value="' + esc(state.q) + '"></label>' +
      '<label class="sortsel"><span class="sr">Sort</span><select id="lib-sort"><option value="default">Featured order</option><option value="new">Newest first</option><option value="az">A → Z</option><option value="za">Z → A</option></select></label></div>' +
      '<div class="chips" id="lib-chips" role="group" aria-label="Filter"><button type="button" data-f="all">All</button>' +
      chips.map(function (c) { return '<button type="button" data-f="' + c[0] + '">' + c[1] + "</button>"; }).join("") + "</div>" +
      '<div id="lib-grid"></div>';
    $("#lib-sort").value = state.sort;
    Array.prototype.forEach.call($("#lib-chips").children, function (x) { x.classList.toggle("on", x.getAttribute("data-f") === state.f); });

    function render() {
      var list = base.filter(function (t) {
        if (state.f !== "all") {
          var k = state.f.split(":");
          if (k[0] === "c" && t.cat !== k[1]) return false;
          if (k[0] === "g" && t.genres.indexOf(k[1]) < 0) return false;
        }
        if (state.q) {
          var hay = (t.title + " " + t.genres.join(" ") + " " + (CATNAME[t.cat] || "") + " " + t.synopsis).toLowerCase();
          return state.q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
        }
        return true;
      });
      if (state.sort === "new") list.sort(function (a, b) { return (b.added || "") < (a.added || "") ? -1 : 1; });
      if (state.sort === "az") list.sort(function (a, b) { return a.title.localeCompare(b.title); });
      if (state.sort === "za") list.sort(function (a, b) { return b.title.localeCompare(a.title); });
      $("#lib-count").textContent = list.length + (list.length === 1 ? " title" : " titles");
      $("#lib-grid").innerHTML = list.length ? grid(list, (cat === "all" ? "discover" : cat) + "-grid", 8)
        : '<div class="empty hud"><div class="empty-ico">∅</div><h2>No matches</h2><p class="meta">Try a different word or clear the filters.</p></div>';
    }
    $("#lib-q").addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
    $("#lib-sort").addEventListener("change", function (e) { state.sort = e.target.value; render(); });
    $("#lib-chips").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      state.f = b.getAttribute("data-f");
      Array.prototype.forEach.call($("#lib-chips").children, function (x) { x.classList.toggle("on", x === b); });
      render();
    });
    render();
    if (param("search") === "1") $("#lib-q").focus();
  }

  /* ---------- home: popular row ---------- */
  function popular(el) {
    var list = CAT.filter(function (t) { return t.featured; }).slice(0, 7);
    el.innerHTML = grid(list, "home-grid", 4);
  }
  function rail(kicker, h, list, href) {
    if (!list.length) return "";
    return '<section class="section rail-sec"><div class="section-head"><div><div class="kicker">' + kicker + '</div><h2>' + h + '</h2></div><a class="meta" href="' + ROOT + href + '">See all ↗</a></div>' +
      '<div class="rail">' + list.map(card).join("") + "</div></section>";
  }
  function rails(el) {
    var all = CAT.filter(function (t) { return t.added; }).sort(function (a, b) { return a.added < b.added ? 1 : -1; });
    var first = all.length ? Date.parse(all[all.length - 1].added) : 0;
    var fresh = all.filter(function (t) { return Date.parse(t.added) - first > 600000; }).slice(0, 12);   // skip the first bulk import
    var by = function (c) { return CAT.filter(function (t) { return t.cat === c; }).slice(0, 12); };
    el.innerHTML = rail("JUST ADDED", "Latest additions", fresh, "discover.html") + rail("ANIMATION", "Anime picks", by("anime"), "anime.html") +
      rail("CINEMA", "Movie night", by("movies"), "movies.html") + rail("FAMILY", "Cartoons &amp; animation", by("cartoons"), "cartoons.html");
  }
  function spotlight() {
    var box = $(".poster-art"); if (!box) return;
    var c = CAT.filter(function (t) { return t.featured && t.image; });
    if (!c.length) return;
    var t = c[Math.floor(Date.now() / 86400000) % c.length];
    if (box.getAttribute("data-t") === t.id) return;
    box.setAttribute("data-t", t.id); box.classList.add("spot-on");
    box.innerHTML = '<img class="spot" src="' + esc(imgSm(t.image, 342)) + '" alt="' + esc(t.title) + ' poster" width="342" height="513" decoding="async"><div class="spot-cap"><small>FEATURED</small><b>' + esc(t.title) + "</b></div>";
    box.onclick = function () { location.href = ROOT + "details.html?id=" + encodeURIComponent(t.id); };
  }

  /* ---------- details ---------- */
  function notFound(el) {
    el.innerHTML = '<div class="empty hud"><div class="empty-ico">?</div><h2>Title not found</h2><p class="meta">That link doesn’t match anything in the catalogue.</p><a class="btn primary" href="' + ROOT + 'discover.html">Browse everything →</a></div>';
  }
  function details(el) {
    var t = byId(param("id"));
    if (!t) return notFound(el);
    document.title = t.title + " | CineVerse";
    var poster = t.image ? '<img src="' + esc(imgSrc(t.image)) + '" alt="' + esc(t.title) + ' poster" width="500" height="750" decoding="async">' : "";
    var bd = t.image ? '<div class="detail-bd" style="background-image:url(\'' + esc(imgSm(t.image, 185)).replace(/'/g, "%27") + '\')" aria-hidden="true"></div>' : "";
    var eps = t.type === "series" ? '<p class="meta">Loading episodes…</p>' : "";
    var more = CAT.filter(function (x) { return x.cat === t.cat && x.id !== t.id; }).slice(0, 4);
    el.innerHTML = bd +
      '<div class="kicker">' + esc(LABEL[t.cat]).toUpperCase() + " · " + (t.type === "series" ? "SERIES" : "FILM") + "</div>" +
      '<section class="detail-layout section"><div><div class="detail-poster hud' + (t.image ? " has-img" : "") + '" style="--h:' + hue(t) + 'deg">' + poster + "</div></div><div>" +
      '<h1 class="page-title">' + esc(t.title) + '</h1><div class="chips static">' +
      '<span>' + LABEL[t.cat] + "</span>" + (t.year ? "<span>" + t.year + "</span>" : "") + t.genres.map(function (g) { return "<span>" + (GENRE[g] || g) + "</span>"; }).join("") + (t.mature ? "<span>18+</span>" : "") + "</div>" +
      '<p class="lead">' + esc(t.synopsis) + '</p><div class="hero-buttons"><a class="btn primary" href="' + ROOT + "watch.html?id=" + encodeURIComponent(t.id) + '">▶ Watch now</a>' +
      '<button type="button" class="btn" data-act="watchlist" data-id="' + esc(t.id) + '">＋ Add to watchlist</button><a class="btn" href="' + ROOT + 'downloads.html">⬇ Download options</a></div>' +
      '<div class="notice">Playback and downloads will only be enabled for titles CineVerse is authorized to distribute.</div></div></section>' +
      '<div class="two-col section"><section>' + (eps ? '<div class="section-head"><div><div class="kicker">SEASON 1</div><h2>Episodes</h2></div></div><div class="ep-list" id="ep-box">' + eps + "</div>" : "") +
      (more.length ? '<div class="section-head" style="margin-top:34px"><div><div class="kicker">KEEP EXPLORING</div><h2>More like this</h2></div></div><div class="title-grid more">' + more.map(card).join("") + "</div>" : "") +
      "</section><aside>" + adBlock("details-side", "rect", "Medium rectangle · 300 × 250") + adBlock("details-side-2", "rect", "Half page · 300 × 600") + "</aside></div>";
    var box = $("#ep-box");
    if (box) loadMedia(t.id).then(function (rows) {
      box.innerHTML = rows.length ? rows.map(function (m) {
        return '<a class="ep" href="' + ROOT + "watch.html?id=" + encodeURIComponent(t.id) + "&ep=" + m.ep + '"><span class="ep-n">' + (m.ep < 10 ? "0" : "") + m.ep + "</span><span>" + esc(m.name || "Episode " + m.ep) + '<small>Play episode</small></span><span class="ep-go">▶</span></a>';
      }).join("") : '<p class="meta">Episodes will appear here once they are added.</p>';
    });
  }
  var MEDIA = {};
  function loadMedia(id) {
    if (MEDIA[id]) return MEDIA[id];
    if (!CFG_OK || !window.fetch) return (MEDIA[id] = Promise.resolve([]));
    return (MEDIA[id] = fetch(CFG.url + "/rest/v1/media?select=ep,name,url&order=ep.asc&title_id=eq." + encodeURIComponent(id), { headers: { apikey: CFG.key } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }));
  }
  function adBlock(slot, kind, size) {
    if (!ADS_ON) return "";
    return '<!-- AD SLOT "' + slot + '" --><aside class="ad-slot ad-' + kind + '" data-ad-slot="' + slot + '" aria-label="Advertisement"><span class="ad-tag">Advertisement</span><div class="ad-body"><b>' + size + "</b><span>Ad slot · " + slot + "</span></div></aside>";
  }

  /* ---------- watch ---------- */
  function watch(el) {
    var t = byId(param("id"));
    if (!t) return notFound(el);
    if (el.querySelector("#player-box[data-ready]")) return;           // don't interrupt a video that is playing
    document.title = "Watching " + t.title + " | CineVerse";
    el.setAttribute("data-title-id", t.id);
    var want = parseInt(param("ep") || "", 10);
    el.setAttribute("data-ep", String(want > 0 ? want : 0));
    var up = CAT.filter(function (x) { return x.cat === t.cat && x.id !== t.id; }).slice(0, 4).map(function (x) {
      return '<a class="ep" href="' + ROOT + "watch.html?id=" + encodeURIComponent(x.id) + '"><span class="ep-n">▶</span><span>' + esc(x.title) + "<small>" + genreText(x) + "</small></span></a>";
    }).join("");
    el.innerHTML =
      '<div class="kicker" id="now-kicker">NOW PLAYING</div><h1 class="page-title">' + esc(t.title) + "</h1>" +
      '<div class="watch-layout"><div><div class="player-frame hud" id="player-box"><div class="player-msg"><b>▶</b><span>Loading…</span></div></div>' +
      (ADS_ON ? '<!-- AD SLOT "player-preroll": video ad (VAST/IMA) --><div class="preroll" data-ad-slot="player-preroll"><span class="ad-tag">Ad</span> Video ad space <a href="' + ROOT + 'subscription.html">Skip ads with Premium ›</a></div>' : "") +
      '<p class="lead">' + esc(t.synopsis) + '</p><div class="hero-buttons"><a class="btn" href="' + ROOT + "details.html?id=" + encodeURIComponent(t.id) + '">ⓘ Title details</a><button type="button" class="btn" data-act="watchlist" data-id="' + esc(t.id) + '">＋ Add to watchlist</button></div>' +
      adBlock("watch-below", "leaderboard", "Leaderboard · 728 × 90") + "</div>" +
      '<aside><div id="ep-side"></div><div class="side-title">More ' + esc(CATNAME[t.cat]) + '</div><div class="ep-list">' + up + "</div>" + adBlock("watch-side", "rect", "Medium rectangle · 300 × 250") + "</aside></div>";
    loadMedia(t.id).then(function (rows) {
      var box = $("#player-box"); if (!box) return;
      var cur = null;
      if (t.type === "series") { cur = rows.filter(function (m) { return m.ep === want; })[0] || rows[0] || null; }
      else cur = rows.filter(function (m) { return m.ep === 0; })[0] || rows[0] || null;
      if (t.type === "series" && rows.length) {
        $("#ep-side").innerHTML = '<div class="side-title">Episodes</div><div class="ep-list">' + rows.map(function (m) {
          return '<a class="ep' + (cur && m.ep === cur.ep ? " now" : "") + '" href="' + ROOT + "watch.html?id=" + encodeURIComponent(t.id) + "&ep=" + m.ep + '"><span class="ep-n">' + (m.ep < 10 ? "0" : "") + m.ep + "</span><span>" + esc(m.name || "Episode " + m.ep) + "</span></a>";
        }).join("") + "</div>";
      }
      if (cur) {
        $("#now-kicker").textContent = "NOW PLAYING" + (t.type === "series" ? " · EPISODE " + cur.ep : "");
        el.setAttribute("data-ep", String(cur.ep));
        box.setAttribute("data-ready", "1");
        var go = function () { window.CVPlayer.mount(box, cur.url, { title: t.title, poster: t.image ? imgSm(t.image, 500) : "" }); };
        if (window.CVPlayer) go(); else loadScript(ROOT + "player.js", go);
      } else {
        box.innerHTML = '<div class="player-msg"><b>▶</b><span>This title isn’t available to watch yet.<br><small>Check back soon.</small></span></div>';
      }
    });
  }

  window.CVUI = { card: card, grid: grid, byId: byId, esc: esc, genreText: genreText, ROOT: ROOT };

  /* ---------- go ---------- */
  function paint() {
    var lib = $("#library"); if (lib) library(lib);
    var pop = $("#popular"); if (pop) popular(pop);
    var rl = $("#rails"); if (rl) rails(rl);
    spotlight(); credit();
    var det = $("#details-root"); if (det) details(det);
    var wat = $("#watch-root"); if (wat) watch(wat);
    if (!ADS_ON) Array.prototype.forEach.call(document.querySelectorAll(".ad-slot,.ad-sticky"), function (n) { n.remove(); });
    document.dispatchEvent(new Event("cv:render"));
  }
  buildShell();
  paint();

  /* titles from the database: show the saved copy instantly, refresh quietly in the background */
  function rowToTitle(r) {
    return { id: r.id, cat: r.cat, type: r.type, title: r.title, genres: r.genres || [], synopsis: r.synopsis || "", image: r.image || "",
             year: r.year || undefined, featured: !!r.featured, mature: !!r.mature, added: r.created_at || "" };
  }
  if (CFG_OK && window.fetch) {
    fetch(CFG.url + "/rest/v1/titles?select=*&order=sort.asc,title.asc&limit=2000", { headers: { apikey: CFG.key } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        var list = rows.map(rowToTitle), changed = JSON.stringify(list) !== JSON.stringify(CAT);
        try { localStorage.setItem("cv_titles", JSON.stringify(list)); } catch (e) {}
        if (changed) { CAT = list; paint(); }
      }).catch(function () {});
  }

  /* accounts load AFTER the page is on screen so they never delay it */
  function loadScript(src, cb) { var x = document.createElement("script"); x.src = src; x.async = true; x.onload = cb; x.onerror = cb; document.body.appendChild(x); }
  function boot() {
    var go = function () { loadScript(ROOT + "account.js"); };
    if (CFG_OK && !window.supabase) loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js", go); else go();
  }
  var urgent = /^(login|register|forgot|reset|profile|watchlist|admin|details|watch)\.html$/.test(PAGE);
  if (urgent || document.readyState === "complete") boot();
  else window.addEventListener("load", function () { setTimeout(boot, 50); });
})();
