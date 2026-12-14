/* CINEVERSE admin.js — the admin console (titles, posters, members).
   Only downloaded for signed-in admins. The REAL protection is in the database (Row Level Security + is_admin()),
   so even if someone copied this file they could not change anything. */
(function () {
  "use strict";
  var A = window.CVAuth;
  var root = document.getElementById("admin-app");
  if (!A || !A.sb || !root) return;
  var sb = A.sb;

  var CATS = [["anime", "Anime", "series"], ["movies", "Movies", "movie"], ["cartoons", "Cartoons", "movie"], ["donghua", "Donghua", "series"], ["kdrama", "K-Dramas", "series"]];
  var GENRES = [["action", "Action"], ["fantasy", "Fantasy"], ["adventure", "Adventure"], ["comedy", "Comedy"], ["drama", "Drama"], ["thriller", "Thriller"], ["scifi", "Sci-Fi"], ["sports", "Sports"], ["family", "Family"]];
  var STORE = "/object/public/posters/";
  var rows = [], hasVid = {}, members = null, tmdbKey = "", tab = "titles", filter = "all", q = "", shown = 50, draft = null;

  function $(s, r) { return (r || root).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70); }
  function catName(c) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === c) return CATS[i][1]; return c; }
  function note(el, text, kind) { if (el) { el.textContent = text || ""; el.className = "adm-msg" + (kind ? " " + kind : ""); } }
  function thumb(u) { return /image\.tmdb\.org\/t\/p\/w\d+\//.test(u) ? u.replace(/\/t\/p\/w\d+\//, "/t/p/w185/") : u; }
  function pathOf(u) { var i = (u || "").indexOf(STORE); return i >= 0 ? decodeURIComponent(u.slice(i + STORE.length)) : ""; }
  function dropFiles(paths) { paths = paths.filter(Boolean); if (paths.length) sb.storage.from("posters").remove(paths).then(function () {}); }

  /* keep the public site's saved copy in step, so the admin sees changes straight away */
  function syncCache() {
    try {
      localStorage.setItem("cv_titles", JSON.stringify(rows.map(function (r) {
        return { id: r.id, cat: r.cat, type: r.type, title: r.title, genres: r.genres || [], synopsis: r.synopsis || "", image: r.image || "",
                 year: r.year || undefined, featured: !!r.featured, mature: !!r.mature, added: r.created_at || "" };
      })));
    } catch (e) {}
  }

  function load() {
    return sb.from("titles").select("*").order("sort", { ascending: true }).order("title", { ascending: true }).limit(2000).then(function (r) {
      if (r.error) { rows = []; return r.error; }
      rows = r.data || []; syncCache();
      return sb.from("media").select("title_id").limit(5000).then(function (m) {
        hasVid = {}; (m.data || []).forEach(function (x) { hasVid[x.title_id] = 1; }); return null;
      });
    });
  }

  /* ---------- shell ---------- */
  function shell() {
    root.innerHTML =
      '<div class="adm-tabs" role="tablist"><button type="button" data-tab="titles">Titles</button><button type="button" data-tab="members">Members</button><button type="button" data-tab="ads">Ads</button></div>' +
      '<div id="adm-panel"></div>';
    $(".adm-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      tab = b.getAttribute("data-tab"); draw();
    });
  }
  function draw() {
    $$(".adm-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === tab); });
    if (tab === "titles") titlesTab(); else if (tab === "members") membersTab(); else adsTab();
  }

  /* ---------- titles tab ---------- */
  function stats() {
    var f = rows.filter(function (r) { return r.featured; }).length, nopic = rows.filter(function (r) { return !r.image; }).length;
        return '<div class="adm-stats"><div class="adm-stat"><b>' + rows.length + '</b><span>Titles</span></div><div class="adm-stat"><b>' + f + '</b><span>Featured</span></div>' +
      '<div class="adm-stat"><b>' + Object.keys(hasVid).length + '</b><span>With video</span></div><div class="adm-stat"><b>' + nopic + '</b><span>Need a poster</span></div></div>';
  }
  function visible() {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter(function (r) {
      if (filter === "nopic" && r.image) return false;
      if (filter === "featured" && !r.featured) return false;
      if (filter !== "all" && filter !== "nopic" && filter !== "featured" && r.cat !== filter) return false;
      var hay = (r.title + " " + r.cat + " " + (r.genres || []).join(" ")).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
  }
  function listHtml() {
    var list = visible(), part = list.slice(0, shown);
    if (!list.length) return '<div class="adm-list"><div class="adm-row"><span></span><div><b>Nothing here yet</b><small>Tap “＋ Add title”, or “Import starter catalogue” to bring in the titles from catalogue.js.</small></div></div></div>';
    return '<div class="adm-list">' + part.map(function (r) {
      return '<div class="adm-row"><span>' + (r.image ? '<img loading="lazy" decoding="async" alt="" src="' + esc(thumb(r.image)) + '">' : '<span class="noimg"></span>') + '</span>' +
        '<div><b>' + esc(r.title) + (r.featured ? '<span class="badge">FEATURED</span>' : "") + (hasVid[r.id] ? '<span class="badge" style="background:var(--violet)">VIDEO</span>' : "") + '</b><small>' + esc(catName(r.cat)) + " · " + (r.type === "series" ? "Series" : "Film") + (r.year ? " · " + r.year : "") + (r.image ? "" : " · no poster") + '</small></div>' +
        '<div class="acts"><button type="button" class="btn" data-edit="' + esc(r.id) + '">Edit</button><button type="button" class="btn danger" data-del="' + esc(r.id) + '">Delete</button></div></div>';
    }).join("") + "</div>" + (list.length > shown ? '<div class="adm-actions"><button type="button" class="btn" id="adm-more">Show more (' + (list.length - shown) + ' left)</button></div>' : "");
  }
  function titlesTab() {
    var p = $("#adm-panel");
    p.innerHTML = stats() +
      '<div id="adm-formbox"></div>' +
      '<div class="adm-bar"><input id="adm-q" type="search" placeholder="Search your titles…" value="' + esc(q) + '" autocomplete="off">' +
      '<select id="adm-filter" class="adm-in" style="width:auto"><option value="all">All</option><option value="nopic">Need a poster</option><option value="featured">Featured</option>' +
      CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("") + '</select>' +
      '<button type="button" class="btn primary" id="adm-add">＋ Add title</button></div>' +
      '<p class="adm-msg" id="adm-note" role="status"></p><div id="adm-list">' + listHtml() + "</div>" +
      '<div class="adm-actions" style="margin-top:22px"><button type="button" class="btn" id="adm-import">Import starter catalogue</button><button type="button" class="btn" id="adm-dl">Download catalogue.js backup</button></div>' +
      '<p class="adm-help">Changes appear on the live site straight away. “Import starter catalogue” copies the titles from your catalogue.js into the database (it never overwrites titles you already have). The backup file is optional — it is only the emergency copy the site shows if the database is ever unreachable.</p>';
    $("#adm-filter").value = filter;
    if (draft) form();
    $("#adm-q").addEventListener("input", function (e) { q = e.target.value; shown = 50; refreshList(); });
    $("#adm-filter").addEventListener("change", function (e) { filter = e.target.value; shown = 50; refreshList(); });
    $("#adm-add").addEventListener("click", function () { openForm(null); });
    $("#adm-import").addEventListener("click", importStarter);
    $("#adm-dl").addEventListener("click", downloadSnapshot);
    p.addEventListener("click", listClicks);
  }
  function refreshList() { var l = $("#adm-list"); if (l) l.innerHTML = listHtml(); var s = $(".adm-stats"); if (s) s.outerHTML = stats(); }
  function listClicks(e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "adm-more") { shown += 50; refreshList(); return; }
    var ed = b.getAttribute("data-edit"), del = b.getAttribute("data-del");
    if (ed) openForm(ed);
    if (del) removeTitle(del);
  }

  function removeTitle(id) {
    var r = rows.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    if (!window.confirm("Delete “" + r.title + "” from CineVerse? This cannot be undone.")) return;
    sb.from("titles").delete().eq("id", id).then(function (res) {
      if (res.error) return note($("#adm-note"), "Couldn’t delete: " + res.error.message, "err");
      dropFiles([pathOf(r.image)]);
      rows = rows.filter(function (x) { return x.id !== id; }); syncCache(); refreshList();
      note($("#adm-note"), "Deleted “" + r.title + "”.", "ok");
    });
  }

  /* ---------- add / edit form ---------- */
  function openForm(id) {
    var r = id ? rows.filter(function (x) { return x.id === id; })[0] : null;
    draft = r ? { isNew: false, orig: r.image || "", uploaded: [], media: [], origEps: [], d: JSON.parse(JSON.stringify(r)) }
              : { isNew: true, orig: "", uploaded: [], media: [], origEps: [], d: { id: "", cat: "movies", type: "movie", title: "", genres: [], synopsis: "", image: "", year: null, featured: false, mature: false } };
    form();
    if (r) sb.from("media").select("ep,name,url").eq("title_id", r.id).order("ep", { ascending: true }).then(function (m) {
      if (!draft || draft.d.id !== r.id) return;
      draft.media = (m.data || []).map(function (x) { return { ep: x.ep, name: x.name || "", url: x.url }; });
      draft.origEps = draft.media.map(function (x) { return x.ep; }); paintMedia();
    });
    var box = $("#adm-formbox"); if (box && box.scrollIntoView) box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function form() {
    var d = draft.d, box = $("#adm-formbox"); if (!box) return;
    box.innerHTML =
      '<form class="adm-form" id="adm-form" novalidate><h3>' + (draft.isNew ? "Add a title" : "Edit title") + '</h3><div class="adm-grid">' +
      '<div><div class="adm-poster" id="adm-pp">No poster yet</div>' +
      '<div class="adm-actions"><label class="btn" style="cursor:pointer">Upload image<input type="file" id="adm-file" accept="image/*" hidden></label><button type="button" class="btn" id="adm-clear">Remove</button></div></div>' +
      '<div><div class="adm-fields">' +
      '<label class="full"><span>Title</span><input type="text" id="f-title" maxlength="200" autocomplete="off"></label>' +
      '<label><span>Category</span><select id="f-cat">' + CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("") + '</select></label>' +
      '<label><span>Type</span><select id="f-type"><option value="movie">Movie / film</option><option value="series">Series (episodes)</option></select></label>' +
      '<label><span>Year</span><input type="number" id="f-year" min="1900" max="2100" inputmode="numeric"></label>' +
      '<label><span>Poster link (optional)</span><input type="url" id="f-image" placeholder="https://…" autocomplete="off"></label>' +
      '<div class="full"><span class="adm-lbl">Genres</span><div class="adm-genres" id="f-genres">' + GENRES.map(function (g) { return '<button type="button" data-g="' + g[0] + '">' + g[1] + "</button>"; }).join("") + '</div></div>' +
      '<label class="full"><span>Description</span><textarea id="f-syn" maxlength="2000"></textarea></label>' +
      '<div class="full adm-checks"><label><input type="checkbox" id="f-feat"> Show on the home page (featured)</label><label><input type="checkbox" id="f-mature"> 18+ only</label></div>' +
      '<div class="full"><span class="adm-lbl">Video</span><div class="adm-vid" id="f-media"></div>' +
      '<p class="adm-help">Paste a link from YouTube, Vimeo, Dailymotion, Internet Archive or Google Drive, a direct .mp4 / .webm file, or an .m3u8 stream. Only add videos you own or are licensed to show.</p></div>' +
      '</div>' +
      '<div class="adm-tmdb"><span class="adm-lbl">Find poster &amp; details on TMDB</span>' +
      '<div class="adm-bar" style="margin:0"><input type="password" id="f-tkey" placeholder="TMDB key (kept only until you close this page)" autocomplete="off" style="flex:1;min-width:160px"><button type="button" class="btn" id="f-tfind">Search</button></div>' +
      '<div class="adm-results" id="f-tres"></div></div>' +
      '<p class="adm-msg" id="f-msg" role="status"></p>' +
      '<div class="adm-actions"><button type="submit" class="btn primary" id="f-save">Save title</button><button type="button" class="btn" id="f-cancel">Cancel</button></div>' +
      '</div></div></form>';
    $("#f-title").value = d.title; $("#f-cat").value = d.cat; $("#f-type").value = d.type; $("#f-year").value = d.year || "";
    $("#f-image").value = d.image || ""; $("#f-syn").value = d.synopsis || ""; $("#f-feat").checked = !!d.featured; $("#f-mature").checked = !!d.mature; $("#f-tkey").value = tmdbKey;
    paintGenres(); paintPoster(); paintMedia();

    $("#f-title").addEventListener("input", function (e) { d.title = e.target.value; });
    $("#f-cat").addEventListener("change", function (e) {
      d.cat = e.target.value;
      for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === d.cat && draft.isNew) { d.type = CATS[i][2]; $("#f-type").value = d.type; }
    });
    $("#f-type").addEventListener("change", function (e) {
      d.type = e.target.value; var m = draft.media;
      draft.media = d.type === "movie" ? (m.length ? [{ ep: 0, name: "", url: m[0].url }] : [])
                                       : m.map(function (x, i) { return { ep: x.ep || i + 1, name: x.name, url: x.url }; });
      paintMedia();
    });
    $("#f-year").addEventListener("input", function (e) { d.year = parseInt(e.target.value, 10) || null; });
    $("#f-syn").addEventListener("input", function (e) { d.synopsis = e.target.value; });
    $("#f-feat").addEventListener("change", function (e) { d.featured = e.target.checked; });
    $("#f-mature").addEventListener("change", function (e) { d.mature = e.target.checked; });
    $("#f-image").addEventListener("input", function (e) { d.image = e.target.value.trim(); paintPoster(); });
    $("#f-genres").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var g = b.getAttribute("data-g"), i = d.genres.indexOf(g);
      if (i >= 0) d.genres.splice(i, 1); else d.genres.push(g); paintGenres();
    });
    $("#adm-file").addEventListener("change", uploadPoster);
    $("#adm-clear").addEventListener("click", function () { d.image = ""; $("#f-image").value = ""; paintPoster(); });
    $("#f-tfind").addEventListener("click", tmdbSearch);
    $("#f-tkey").addEventListener("input", function (e) { tmdbKey = e.target.value.trim(); });
    $("#f-cancel").addEventListener("click", closeForm);
    $("#adm-form").addEventListener("submit", function (e) { e.preventDefault(); save(); });
  }
  function closeForm() { if (draft) dropFiles(draft.uploaded.map(function (u) { return u.path; })); draft = null; var b = $("#adm-formbox"); if (b) b.innerHTML = ""; }
  function paintMedia() {
    var box = $("#f-media"); if (!box) return;
    if (draft.d.type === "movie") {
      box.innerHTML = '<input type="url" id="m-one" placeholder="https://… video link" autocomplete="off">';
      $("#m-one").value = draft.media.length ? draft.media[0].url : "";
      $("#m-one").addEventListener("input", function (e) { var v = e.target.value.trim(); draft.media = v ? [{ ep: 0, name: "", url: v }] : []; });
      return;
    }
    box.innerHTML = draft.media.map(function (m, i) {
      return '<div class="adm-eprow" data-i="' + i + '"><input type="number" min="1" max="5000" class="m-ep" aria-label="Episode number" value="' + esc(m.ep) + '"><input type="text" class="m-name" maxlength="200" placeholder="Episode name (optional)" value="' + esc(m.name) + '"><input type="url" class="m-url" placeholder="https://… video link" value="' + esc(m.url) + '"><button type="button" class="btn danger" data-rm="' + i + '">✕</button></div>';
    }).join("") + '<div class="adm-actions"><button type="button" class="btn" id="m-add">＋ Add episode</button></div>';
    box.oninput = function (e) {
      var row = e.target.closest(".adm-eprow"); if (!row) return; var m = draft.media[+row.getAttribute("data-i")];
      if (e.target.classList.contains("m-ep")) m.ep = parseInt(e.target.value, 10) || 0;
      if (e.target.classList.contains("m-name")) m.name = e.target.value;
      if (e.target.classList.contains("m-url")) m.url = e.target.value.trim();
    };
    box.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.id === "m-add") { var mx = draft.media.reduce(function (a, x) { return Math.max(a, x.ep); }, 0); draft.media.push({ ep: mx + 1, name: "", url: "" }); paintMedia(); }
      if (b.hasAttribute("data-rm")) { draft.media.splice(+b.getAttribute("data-rm"), 1); paintMedia(); }
    };
  }
  function paintGenres() { $$("#f-genres button").forEach(function (b) { b.classList.toggle("on", draft.d.genres.indexOf(b.getAttribute("data-g")) >= 0); }); }
  function paintPoster() {
    var p = $("#adm-pp"); if (!p) return; var u = draft.d.image;
    if (u && /^https:\/\//i.test(u)) { p.style.backgroundImage = 'url("' + thumb(u).replace(/"/g, "%22") + '")'; p.textContent = ""; }
    else { p.style.backgroundImage = "none"; p.textContent = "No poster yet"; }
  }

  /* ---------- poster upload (shrunk in the browser first, so it stays small and fast) ---------- */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 500 / img.naturalWidth), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) {
          if (b && b.type === "image/webp") return res(b);
          c.toBlob(function (b2) { b2 ? res(b2) : rej(new Error("Could not convert that image.")); }, "image/jpeg", 0.85);
        }, "image/webp", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error("That file isn’t an image.")); };
      img.src = u;
    });
  }
  function uploadPoster(e) {
    var f = e.target.files && e.target.files[0], m = $("#f-msg"); if (!f) return;
    note(m, "Preparing image…");
    shrink(f).then(function (blob) {
      if (blob.size > 500000) throw new Error("Image is still too big. Try a smaller picture.");
      var ext = blob.type === "image/webp" ? "webp" : "jpg", path = (slug(draft.d.title) || "poster") + "-" + Date.now().toString(36) + "." + ext;
      note(m, "Uploading…");
      return sb.storage.from("posters").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false }).then(function (r) {
        if (r.error) throw new Error(r.error.message);
        var url = sb.storage.from("posters").getPublicUrl(path).data.publicUrl;
        draft.uploaded.push({ path: path, url: url }); draft.d.image = url;
        $("#f-image").value = url; paintPoster(); note(m, "Poster uploaded. Don’t forget to Save.", "ok");
      });
    }).catch(function (err) { note(m, err.message || "Upload failed.", "err"); }).then(function () { e.target.value = ""; });
  }

  /* ---------- TMDB lookup ---------- */
  function tmdbGet(path, params) {
    var url = "https://api.themoviedb.org/3" + path + "?" + new URLSearchParams(params).toString(), opt = {};
    if (tmdbKey.length > 60) opt.headers = { Authorization: "Bearer " + tmdbKey }; else url += "&api_key=" + encodeURIComponent(tmdbKey);
    return fetch(url, opt).then(function (r) { if (r.status === 401) throw new Error("TMDB didn’t accept that key."); if (!r.ok) throw new Error("TMDB search failed (" + r.status + ")."); return r.json(); });
  }
  function tmdbSearch() {
    var m = $("#f-msg"), d = draft.d;
    if (!d.title.trim()) return note(m, "Type the title first, then search.", "err");
    if (!tmdbKey) return note(m, "Paste your TMDB key first.", "err");
    note(m, "Searching TMDB…");
    var tv = d.type === "series";
    tmdbGet(tv ? "/search/tv" : "/search/movie", { query: d.title.trim(), include_adult: "false" }).then(function (j) {
      var list = (j.results || []).slice(0, 12);
      if (!list.length) return note(m, "TMDB found nothing for that title.", "err");
      note(m, "Tap the right one to use its poster, year and description.", "ok");
      $("#f-tres").innerHTML = list.map(function (x, i) {
        var nm = x.title || x.name || "", yr = (x.release_date || x.first_air_date || "").slice(0, 4);
        return '<button type="button" data-i="' + i + '">' + (x.poster_path ? '<img alt="" loading="lazy" src="https://image.tmdb.org/t/p/w185' + esc(x.poster_path) + '">' : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">') + "<span>" + esc(nm) + (yr ? " (" + yr + ")" : "") + "</span></button>";
      }).join("");
      $("#f-tres").onclick = function (ev) {
        var b = ev.target.closest("button"); if (!b) return; var x = list[+b.getAttribute("data-i")]; if (!x) return;
        if (x.poster_path) { d.image = "https://image.tmdb.org/t/p/w500" + x.poster_path; $("#f-image").value = d.image; paintPoster(); }
        var yr = parseInt((x.release_date || x.first_air_date || "").slice(0, 4), 10);
        if (yr && !d.year) { d.year = yr; $("#f-year").value = yr; }
        if (x.overview && !d.synopsis.trim()) { d.synopsis = x.overview; $("#f-syn").value = x.overview; }
        note($("#f-msg"), "Applied. Check the details, then Save.", "ok");
      };
    }).catch(function (err) { note(m, err.message, "err"); });
  }

  /* ---------- save ---------- */
  function save() {
    var d = draft.d, m = $("#f-msg"), btn = $("#f-save");
    d.title = d.title.trim();
    if (!d.title) return note(m, "Give the title a name.", "err");
    if (d.image && !/^https:\/\//i.test(d.image)) return note(m, "The poster link must start with https://", "err");
    var vids = draft.media.filter(function (x) { return x.url; }), seen = {};
    for (var vi = 0; vi < vids.length; vi++) {
      if (!/^https:\/\//i.test(vids[vi].url)) return note(m, "Video links must start with https://", "err");
      if (d.type === "series" && (!(vids[vi].ep >= 1) || seen[vids[vi].ep])) return note(m, "Each episode needs its own number (1, 2, 3…).", "err");
      seen[vids[vi].ep] = 1;
    }
    var id = d.id;
    if (draft.isNew) {
      var base = slug(d.title) || "title", n = 2; id = base;
      while (rows.some(function (r) { return r.id === id; })) id = base + "-" + (n++);
    }
    var maxSort = rows.reduce(function (a, r) { return Math.max(a, r.sort || 0); }, 0);
    var row = { id: id, cat: d.cat, type: d.type, title: d.title, genres: d.genres, synopsis: (d.synopsis || "").trim(), image: d.image || "",
                year: d.year || null, featured: !!d.featured, mature: !!d.mature };
    if (draft.isNew) row.sort = maxSort + 10;
    btn.disabled = true; note(m, "Saving…");
    sb.from("titles").upsert(row, { onConflict: "id" }).then(function (r) {
      btn.disabled = false;
      if (r.error) return note(m, "Couldn’t save: " + r.error.message, "err");
      var keep = row.image, junk = draft.uploaded.filter(function (u) { return u.url !== keep; }).map(function (u) { return u.path; });
      if (draft.orig && draft.orig !== keep) junk.push(pathOf(draft.orig));
      dropFiles(junk);
      var mrows = vids.map(function (x) { return { title_id: id, ep: d.type === "movie" ? 0 : x.ep, name: (x.name || "").trim(), url: x.url }; });
      var gone = draft.origEps.filter(function (e) { return !mrows.some(function (x) { return x.ep === e; }); });
      var jobs = [];
      if (mrows.length) jobs.push(sb.from("media").upsert(mrows, { onConflict: "title_id,ep" }).then(function (x) { return x.error; }));
      gone.forEach(function (e) { jobs.push(sb.from("media").delete().eq("title_id", id).eq("ep", e).then(function (x) { return x.error; })); });
      Promise.all(jobs).then(function (errs) {
        var bad = errs.filter(Boolean)[0];
        if (bad) note($("#adm-note"), "Title saved, but the video didn’t: " + bad.message + " (did you run video-setup.sql?)", "err");
      });
      if (mrows.length) hasVid[id] = 1; else delete hasVid[id];
      var i = -1; rows.forEach(function (x, k) { if (x.id === id) i = k; });
      var merged = Object.assign({}, i >= 0 ? rows[i] : { created_at: new Date().toISOString() }, row);
      if (i >= 0) rows[i] = merged; else rows.push(merged);
      rows.sort(function (a, b) { return (a.sort - b.sort) || a.title.localeCompare(b.title); });
      syncCache(); draft = null; titlesTab();
      if (!$("#adm-note").textContent) note($("#adm-note"), "Saved “" + row.title + "”. It’s live on the site.", "ok");
    });
  }

  /* ---------- import / backup ---------- */
  function importStarter() {
    var src = window.CATALOGUE || [], m = $("#adm-note");
    if (!src.length) return note(m, "catalogue.js has no titles to import.", "err");
    if (!window.confirm("Copy " + src.length + " titles from catalogue.js into the database? Titles you already have are left alone.")) return;
    var out = [];
    src.forEach(function (t, i) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(t.id || "")) return;
      out.push({ id: t.id, cat: t.cat, type: t.type || "movie", title: t.title, genres: t.genres || [], synopsis: t.synopsis || "",
                 image: /^https:\/\//i.test(t.image || "") ? t.image : "", year: t.year || null, featured: !!t.featured, mature: !!t.mature, sort: (i + 1) * 10 });
    });
    note(m, "Importing…");
    var chain = Promise.resolve(), failed = null;
    for (var k = 0; k < out.length; k += 50) (function (chunk) {
      chain = chain.then(function () {
        if (failed) return;
        return sb.from("titles").upsert(chunk, { onConflict: "id", ignoreDuplicates: true }).then(function (r) { if (r.error) failed = r.error; });
      });
    })(out.slice(k, k + 50));
    chain.then(load).then(function () {
      if (failed) return note($("#adm-note"), "Import stopped: " + failed.message, "err");
      titlesTab(); note($("#adm-note"), "Imported. You now have " + rows.length + " titles in the database.", "ok");
    });
  }
  function downloadSnapshot() {
    var list = rows.map(function (r) {
      var o = { id: r.id, cat: r.cat, type: r.type, title: r.title, genres: r.genres || [], synopsis: r.synopsis || "", image: r.image || "" };
      if (r.year) o.year = r.year; if (r.featured) o.featured = true; if (r.mature) o.mature = true; return o;
    });
    var text = "/* CINEVERSE CATALOGUE — backup copy made " + new Date().toISOString().slice(0, 10) + " from the admin page.\n   The live site reads titles from the database; this file is only the emergency fallback. */\nwindow.CATALOGUE = " + JSON.stringify(list, null, 1) + ";\n";
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); a.download = "catalogue.js";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ---------- members tab ---------- */
  function membersTab() {
    var p = $("#adm-panel");
    p.innerHTML = '<p class="adm-msg" id="adm-note">Loading members…</p><div id="adm-mem"></div>';
    sb.rpc("admin_list_users").then(function (r) {
      if (r.error) return note($("#adm-note"), "Couldn’t load members. Did you run admin-tools.sql? (" + r.error.message + ")", "err");
      members = r.data || []; note($("#adm-note"), members.length + " member" + (members.length === 1 ? "" : "s"), "");
      $("#adm-mem").innerHTML = '<div class="adm-list">' + members.map(function (u) {
        return '<div class="adm-row"><span class="noimg" style="height:44px"></span><div><b>' + esc(u.display_name || u.email.split("@")[0]) + (u.is_admin ? '<span class="badge">ADMIN</span>' : "") + "</b><small>" + esc(u.email) + " · " + esc(u.plan) + " · joined " + esc((u.created_at || "").slice(0, 10)) + "</small></div>" +
          '<div class="acts">' + (u.is_admin ? "" : '<button type="button" class="btn" data-plan="' + esc(u.id) + '" data-to="' + (u.plan === "premium" ? "free" : "premium") + '">' + (u.plan === "premium" ? "Make Free" : "Make Premium") + "</button>") + "</div></div>";
      }).join("") + "</div>";
      $("#adm-mem").onclick = function (e) {
        var b = e.target.closest("button[data-plan]"); if (!b) return;
        b.disabled = true;
        sb.rpc("admin_set_plan", { target: b.getAttribute("data-plan"), new_plan: b.getAttribute("data-to") }).then(function (res) {
          if (res.error) { b.disabled = false; return note($("#adm-note"), "Couldn’t change plan: " + res.error.message, "err"); }
          membersTab();
        });
      };
    });
  }

  /* ---------- ads tab ---------- */
  function adsTab() {
    $("#adm-panel").innerHTML = '<div class="adm-form"><h3>Ads</h3><p class="lead" style="margin:0 0 10px">Ad slots are already placed across the site (home, browse pages, details, player, sticky bottom). Free members see them; Premium members and admins never do.</p>' +
      '<p class="adm-help">Once you pick an ad network (and have TMDB’s commercial licence), the network’s code goes inside the slots marked <code>data-ad-slot</code>. Campaign tools will live here.</p></div>';
  }

  /* ---------- go ---------- */
  shell();
  $("#adm-panel").innerHTML = '<p class="adm-msg">Loading…</p>';
  load().then(function (err) {
    if (err) {
      $("#adm-panel").innerHTML = '<div class="adm-form"><h3>One setup step left</h3><p class="lead">The titles table isn’t set up yet. In Supabase open <b>SQL Editor</b>, run the file <b>admin-tools.sql</b> once, then refresh this page.</p><p class="adm-msg err">' + esc(err.message || "") + "</p></div>";
      return;
    }
    draw();
  });
})();
