/* CINEVERSE account.js — sign up / sign in, profile, watchlist, watch history (Supabase).
   Needs js/config.js filled in and the SQL in supabase-setup.sql run once. */
(function () {
  "use strict";
  var cfg = window.CV_CONFIG || {};
  var UI = window.CVUI || {};
  var ROOT = document.body.getAttribute("data-root") || "";
  var configured = !!(cfg.url && cfg.key && String(cfg.key).indexOf("PASTE") < 0 && window.supabase);
  var sb = configured ? window.supabase.createClient(cfg.url, cfg.key) : null;
  var user = null, profile = null, wl = {};

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
  function safeNext() {
    var n = param("next") || "";
    return /^[a-z0-9_\-\/]+\.html(\?[a-z0-9_=&%\-\.]*)?$/i.test(n) && n.indexOf("//") < 0 ? n : "";
  }
  function here() { return location.pathname.split("/").pop() + location.search; }
  function msg(text, kind) {
    var m = $("#form-msg"); if (!m) return;
    m.textContent = text || ""; m.className = "form-msg" + (kind ? " " + kind : "");
  }
  function friendly(err) {
    var t = (err && err.message) || "Something went wrong.";
    if (/invalid login/i.test(t)) return "Wrong email or password.";
    if (/already registered|already been registered/i.test(t)) return "That email already has an account. Try signing in.";
    if (/password/i.test(t) && /(least|short|weak)/i.test(t)) return t;
    if (/rate limit|too many/i.test(t)) return "Too many tries. Please wait a few minutes.";
    if (/email not confirmed/i.test(t)) return "Please confirm your email first (check your inbox).";
    return t;
  }

  /* ---------- header account button ---------- */
  function paintHeader() {
    var a = $(".header-action"); if (!a) return;
    if (user) {
      var name = (profile && profile.display_name) || (user.email || "Account").split("@")[0];
      a.textContent = (name.length > 14 ? name.slice(0, 13) + "…" : name) + " ↗";
      a.setAttribute("href", ROOT + "profile.html");
    } else {
      a.textContent = "Sign in ↗"; a.setAttribute("href", ROOT + "login.html");
    }
  }

  /* ---------- admin link in the menu (only admins see it) ---------- */
  function paintAdminLink() {
    var nav = $(".nav"); if (!nav || !profile || !profile.is_admin || $(".nav a.admin-link")) return;
    var l = document.createElement("a");
    l.className = "admin-link" + (document.body.getAttribute("data-page") === "admin.html" ? " current" : "");
    l.href = ROOT + "admin.html"; l.textContent = "Admin";
    nav.appendChild(l);
  }

  /* ---------- plan -> ads ---------- */
  function syncPlan() {
    if (param("plan")) return;                       // dev override in the URL wins
    var p = user && profile && (profile.plan === "premium" || profile.is_admin) ? "premium" : "free";   // admins get every feature
    try {
      if (localStorage.getItem("cv_plan") !== p) {
        localStorage.setItem("cv_plan", p);
        if (!sessionStorage.getItem("cv_plan_reloaded")) { sessionStorage.setItem("cv_plan_reloaded", "1"); location.reload(); }
      } else { sessionStorage.removeItem("cv_plan_reloaded"); }
    } catch (e) {}
  }

  /* ---------- data helpers ---------- */
  function loadProfile() {
    return sb.from("profiles").select("display_name,plan,is_admin").eq("id", user.id).maybeSingle().then(function (r) {
      if (r.error) {   // is_admin column not added yet: fall back to the basic fields
        return sb.from("profiles").select("display_name,plan").eq("id", user.id).maybeSingle().then(function (r2) { profile = r2.data || null; });
      }
      profile = r.data || null;
    });
  }
  function loadWatchlist() {
    return sb.from("watchlist").select("title_id,created_at").order("created_at", { ascending: false }).then(function (r) {
      wl = {}; (r.data || []).forEach(function (x, i) { wl[x.title_id] = i; }); return r.data || [];
    });
  }
  function toggleWatchlist(id, btn) {
    if (!user) { location.href = ROOT + "login.html?next=" + encodeURIComponent(here()); return; }
    btn.disabled = true;
    var has = wl.hasOwnProperty(id);
    var q = has ? sb.from("watchlist").delete().eq("title_id", id).eq("user_id", user.id)
                : sb.from("watchlist").insert({ user_id: user.id, title_id: id });
    q.then(function (r) {
      btn.disabled = false;
      if (r.error) { btn.textContent = "Couldn’t save, try again"; return; }
      if (has) delete wl[id]; else wl[id] = 0;
      paintWatchlistBtns();
    });
  }
  function paintWatchlistBtns() {
    $$('[data-act="watchlist"]').forEach(function (b) {
      var on = wl.hasOwnProperty(b.getAttribute("data-id"));
      b.textContent = on ? "✓ In your watchlist" : "＋ Add to watchlist";
      b.classList.toggle("on", on);
    });
  }
  function recordHistory() {
    var w = $("#watch-root"); if (!w || !user || !w.getAttribute("data-title-id")) return;
    var ep = parseInt(w.getAttribute("data-ep") || "0", 10) || null;
    sb.from("history").upsert({ user_id: user.id, title_id: w.getAttribute("data-title-id"), episode: ep, watched_at: new Date().toISOString() },
      { onConflict: "user_id,title_id" }).then(function () {});   // .then() is what actually sends the request
  }

  /* ---------- forms ---------- */
  function wireForms() {
    var lf = $("#login-form"), rf = $("#register-form");
    var f = lf || rf; if (!f) return;
    if (!configured) { msg("Accounts aren’t connected yet. Add your Supabase key in js/config.js.", "err"); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!configured) { msg("Accounts aren’t connected yet. Add your Supabase key in js/config.js.", "err"); return; }
      var email = f.elements.email.value.trim(), pass = f.elements.password.value;
      var btn = $("button[type=submit]", f); btn.disabled = true; msg("Please wait…", "");
      var done = function () { btn.disabled = false; };
      if (lf) {
        sb.auth.signInWithPassword({ email: email, password: pass }).then(function (r) {
          done();
          if (r.error) return msg(friendly(r.error), "err");
          location.href = ROOT + (safeNext() || "profile.html");
        });
      } else {
        var name = (f.elements.name.value || "").trim();
        if (pass.length < 8) { done(); return msg("Use a password of at least 8 characters.", "err"); }
        sb.auth.signUp({ email: email, password: pass, options: { data: { display_name: name }, emailRedirectTo: location.origin + location.pathname.replace(/[^\/]*$/, "") + "login.html" } }).then(function (r) {
          done();
          if (r.error) return msg(friendly(r.error), "err");
          if (r.data && r.data.session) { location.href = ROOT + (safeNext() || "profile.html"); }
          else { msg("Account created. Check your email and click the confirmation link, then sign in.", "ok"); f.reset(); }
        });
      }
    });
  }

  /* ---------- forgot / reset password ---------- */
  function wireRecovery() {
    var ff = $("#forgot-form"), rf = $("#reset-form");
    if (ff) ff.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!configured) return msg("Accounts aren’t connected yet.", "err");
      var email = ff.elements.email.value.trim(); if (!email) return msg("Type your email address.", "err");
      var btn = $("button[type=submit]", ff); btn.disabled = true; msg("Please wait…", "");
      var back = location.origin + location.pathname.replace(/[^\/]*$/, "") + "reset.html";
      sb.auth.resetPasswordForEmail(email, { redirectTo: back }).then(function (r) {
        btn.disabled = false;
        if (r.error && /rate limit|too many|seconds/i.test(r.error.message || "")) return msg("Please wait a few minutes before asking for another email.", "err");
        msg("If that email has an account, a reset link is on its way. Check your inbox and spam folder.", "ok");
      });
    });
    if (rf) {
      rf.hidden = true;
      var note = document.createElement("p"); note.className = "form-msg"; note.id = "reset-wait"; note.textContent = "Checking your link…"; rf.parentNode.insertBefore(note, rf);
      rf.addEventListener("submit", function (e) {
        e.preventDefault();
        var p1 = rf.elements.password.value, p2 = rf.elements.confirm.value;
        if (p1.length < 8) return msg("Use a password of at least 8 characters.", "err");
        if (p1 !== p2) return msg("The two passwords don’t match.", "err");
        var btn = $("button[type=submit]", rf); btn.disabled = true; msg("Saving…", "");
        sb.auth.updateUser({ password: p1 }).then(function (r) {
          btn.disabled = false;
          if (r.error) return msg(friendly(r.error), "err");
          msg("Password updated. Taking you to your profile…", "ok");
          setTimeout(function () { location.href = ROOT + "profile.html"; }, 1200);
        });
      });
    }
  }
  function recoveryReady() {
    var rf = $("#reset-form"); if (!rf) return;
    var w = $("#reset-wait");
    if (user) { rf.hidden = false; if (w) w.remove(); }
    else if (w) { w.className = "form-msg err"; w.innerHTML = 'This reset link is invalid or has expired. <a href="' + ROOT + 'forgot.html">Ask for a new one</a>.'; }
  }

  /* ---------- profile page ---------- */
  function profilePage() {
    var el = $("#profile-root"); if (!el) return;
    if (!user) {
      el.innerHTML = '<div class="empty hud"><div class="empty-ico">⏻</div><h2>You’re not signed in</h2><p class="meta">Sign in to see your profile, watchlist and history.</p><a class="btn primary" href="' + ROOT + 'login.html?next=profile.html">Sign in →</a></div>';
      return;
    }
    var name = (profile && profile.display_name) || "", plan = profile && profile.is_admin ? "Admin · all features, ad-free" : (profile && profile.plan === "premium" ? "Premium · ad-free" : "Free · limited ads");
    el.innerHTML = '<div class="profile-card hud"><div class="avatar"></div>' +
      '<div class="prow"><span>Email</span><b id="p-email"></b></div>' +
      '<form id="name-form" class="prow namerow"><span>Display name</span><input id="p-name" maxlength="40" aria-label="Display name"><button class="btn" type="submit">Save</button></form>' +
      '<div class="prow"><span>Plan</span><b id="p-plan"></b></div>' +
      '<p class="form-msg" id="form-msg" role="status"></p>' +
      '<div class="hero-buttons"><a class="btn primary" href="' + ROOT + 'watchlist.html">My watchlist →</a><a class="btn" href="' + ROOT + 'subscription.html">Go Premium</a><button class="btn" id="signout" type="button">Sign out</button></div></div>';
    $("#p-email").textContent = user.email; $("#p-plan").textContent = plan; $("#p-name").value = name;
    $(".avatar", el).textContent = (name || user.email || "?").charAt(0).toUpperCase();
    $("#name-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = $("#p-name").value.trim().slice(0, 40);
      sb.from("profiles").update({ display_name: v }).eq("id", user.id).then(function (r) {
        if (r.error) return msg("Couldn’t save your name.", "err");
        profile = profile || {}; profile.display_name = v; paintHeader(); msg("Saved.", "ok");
      });
    });
    $("#signout").addEventListener("click", function () {
      sb.auth.signOut().then(function () { try { localStorage.setItem("cv_plan", "free"); } catch (e) {} location.href = ROOT + "index.html"; });
    });
  }

  /* ---------- watchlist + history page ---------- */
  function listPage() {
    var wr = $("#watchlist-root"), hr = $("#history-root");
    if (!wr && !hr) return;
    if (!user) {
      (wr || hr).innerHTML = '<div class="empty hud"><div class="empty-ico">⏻</div><h2>Sign in to see this</h2><p class="meta">Your watchlist and history are saved to your account.</p><a class="btn primary" href="' + ROOT + 'login.html?next=' + encodeURIComponent(here()) + '">Sign in →</a></div>';
      return;
    }
    if (wr) {
      loadWatchlist().then(function (rows) {
        var titles = rows.map(function (x) { return UI.byId(x.title_id); }).filter(Boolean);
        wr.innerHTML = titles.length ? UI.grid(titles, null, 99)
          : '<div class="empty hud"><div class="empty-ico">＋</div><h2>Your watchlist is empty</h2><p class="meta">Save titles from any details page and they will land here.</p><a class="btn primary" href="' + ROOT + 'discover.html">Discover something →</a></div>';
      });
    }
    if (hr) {
      sb.from("history").select("title_id,episode,watched_at").order("watched_at", { ascending: false }).limit(24).then(function (r) {
        var rows = (r.data || []).filter(function (x) { return UI.byId(x.title_id); });
        hr.innerHTML = rows.length ? '<div class="ep-list">' + rows.map(function (x) {
          var t = UI.byId(x.title_id);
          return '<a class="ep" href="' + ROOT + 'watch.html?id=' + encodeURIComponent(t.id) + (x.episode ? "&ep=" + x.episode : "") + '"><span class="ep-n">▶</span><span>' +
            UI.esc(t.title) + '<small>' + (x.episode ? "Episode " + x.episode + " · " : "") + new Date(x.watched_at).toLocaleDateString() + '</small></span><span class="ep-go">Resume</span></a>';
        }).join("") + "</div>"
          : '<div class="empty hud"><div class="empty-ico">◷</div><h2>Nothing watched yet</h2><p class="meta">Titles you open in the player show up here.</p></div>';
      });
    }
  }

  /* ---------- admin gate (UI only; real protection is the database rules) ---------- */
  function adminPage() {
    var g = $("#admin-gate"); if (!g) return;
    var body = $("#admin-body");
    if (!user) { g.innerHTML = '<div class="empty hud"><div class="empty-ico">⏻</div><h2>Admin sign-in</h2><p class="meta">Sign in with an admin account to continue.</p><a class="btn primary" href="' + ROOT + 'login.html?next=admin.html">Sign in →</a></div>'; return; }
    if (!profile || !profile.is_admin) { g.innerHTML = '<div class="empty hud"><div class="empty-ico">⛔</div><h2>Not authorised</h2><p class="meta">This account is not an admin.</p><a class="btn" href="' + ROOT + 'index.html">Back home</a></div>'; return; }
    g.innerHTML = '<div class="notice admin-ok">Signed in as admin ✓</div>';
    if (body) body.hidden = false;
    window.CVAuth = { sb: sb, user: user, profile: profile };
    var x = document.createElement("script"); x.src = ROOT + "admin.js"; x.async = true; document.body.appendChild(x);   // admin tools are only downloaded for admins
  }

  /* ---------- start ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-act="watchlist"]');
    if (b) { e.preventDefault(); if (!configured) { location.href = ROOT + "login.html"; return; } toggleWatchlist(b.getAttribute("data-id"), b); }
  });
  wireForms(); wireRecovery();
  var ready = false;
  document.addEventListener("cv:render", function () { if (ready && user) { paintWatchlistBtns(); listPage(); } });   // titles refreshed from the database
  if (!configured) { profilePage(); listPage(); adminPage(); recoveryReady(); return; }

  sb.auth.getSession().then(function (r) {
    user = r.data && r.data.session ? r.data.session.user : null;
    if (!user) { syncPlan(); paintHeader(); profilePage(); listPage(); adminPage(); recoveryReady(); return; }
    return Promise.all([loadProfile(), loadWatchlist()]).then(function () {
      syncPlan(); paintHeader(); paintAdminLink(); paintWatchlistBtns(); recordHistory(); profilePage(); listPage(); adminPage(); recoveryReady(); ready = true;
    });
  });
})();
