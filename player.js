/* CINEVERSE player.js — one player for every kind of video link. Only loaded on the Watch page.
   Supported: YouTube, Vimeo, Dailymotion, Internet Archive, Google Drive, direct files (.mp4 .webm .ogv .mov .m4v),
   HLS streams (.m3u8), and any other https embed page. */
(function () {
  "use strict";
  var HLS_JS = "https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js";
  var ID = /^[\w-]{4,40}$/;

  function parse(raw) {
    var u; try { u = new URL(String(raw).trim()); } catch (e) { return null; }
    if (u.protocol !== "https:") return null;
    var h = u.hostname.replace(/^(www|m)\./, ""), p = u.pathname, id = "", m;
    if (h === "youtube.com" || h === "youtube-nocookie.com" || h === "music.youtube.com") {
      id = u.searchParams.get("v") || ((m = p.match(/^\/(?:embed|shorts|live|v)\/([\w-]+)/)) && m[1]) || "";
      if (ID.test(id)) return { kind: "iframe", src: "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&modestbranding=1&playsinline=1", label: "YouTube" };
      return null;
    }
    if (h === "youtu.be") { id = p.slice(1).split("/")[0]; return ID.test(id) ? { kind: "iframe", src: "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&modestbranding=1&playsinline=1", label: "YouTube" } : null; }
    if (h === "vimeo.com" || h === "player.vimeo.com") {
      m = p.match(/(\d{5,})/); if (!m) return null;
      var hash = u.searchParams.get("h");
      return { kind: "iframe", src: "https://player.vimeo.com/video/" + m[1] + (hash ? "?h=" + encodeURIComponent(hash) : ""), label: "Vimeo" };
    }
    if (h === "dailymotion.com" || h === "dai.ly") {
      m = h === "dai.ly" ? p.match(/^\/([a-z0-9]+)/i) : p.match(/\/video\/([a-z0-9]+)/i);
      return m ? { kind: "iframe", src: "https://www.dailymotion.com/embed/video/" + m[1], label: "Dailymotion" } : null;
    }
    if (h === "archive.org") {
      m = p.match(/^\/(?:details|embed)\/([^\/]+)/);
      return m ? { kind: "iframe", src: "https://archive.org/embed/" + encodeURIComponent(m[1]), label: "Internet Archive" } : null;
    }
    if (h === "drive.google.com") {
      m = p.match(/\/file\/d\/([\w-]+)/) || (u.searchParams.get("id") ? [0, u.searchParams.get("id")] : null);
      return m ? { kind: "iframe", src: "https://drive.google.com/file/d/" + m[1] + "/preview", label: "Google Drive" } : null;
    }
    if (/\.m3u8$/i.test(p)) return { kind: "hls", src: u.href, label: "Stream" };
    if (/\.(mp4|m4v|webm|ogv|ogg|mov)$/i.test(p)) return { kind: "file", src: u.href, label: "Video" };
    return { kind: "iframe", src: u.href, label: "Embed", generic: true };
  }

  function fail(box, text) {
    box.innerHTML = '<div class="player-msg"><b>▶</b><span>' + text + "</span></div>";
  }

  function loadHls(cb) {
    if (window.Hls) return cb();
    var s = document.createElement("script"); s.src = HLS_JS; s.async = true; s.onload = cb; s.onerror = function () { cb(new Error("hls")); };
    document.head.appendChild(s);
  }

  function mount(box, url, opts) {
    opts = opts || {};
    box.innerHTML = ""; box.removeAttribute("data-kind");
    var info = parse(url);
    if (!info) return fail(box, "This video link isn’t valid. It must be an https:// link.");
    box.setAttribute("data-kind", info.kind);
    if (info.kind === "iframe") {
      var f = document.createElement("iframe");
      f.src = info.src; f.title = opts.title || "Video player"; f.allowFullscreen = true;
      f.setAttribute("allow", "autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write");
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.setAttribute("loading", "lazy");
      if (info.generic) f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups allow-forms");
      box.appendChild(f);
      return;
    }
    var v = document.createElement("video");
    v.controls = true; v.playsInline = true; v.preload = "metadata"; v.setAttribute("controlsList", "nodownload");
    if (opts.poster) v.poster = opts.poster;
    v.addEventListener("error", function () { if (!v._hls) fail(box, "This video couldn’t be loaded. Try again later."); });
    box.appendChild(v);
    if (info.kind === "file") { v.src = info.src; return; }
    if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = info.src; return; }   // Safari / many Android browsers
    loadHls(function (err) {
      if (err || !window.Hls || !window.Hls.isSupported()) return fail(box, "This stream can’t be played in your browser.");
      var h = new window.Hls({ maxBufferLength: 30 }); v._hls = h;
      h.on(window.Hls.Events.ERROR, function (_, d) { if (d && d.fatal) fail(box, "This stream couldn’t be loaded. Try again later."); });
      h.loadSource(info.src); h.attachMedia(v);
    });
  }

  window.CVPlayer = { mount: mount, parse: parse };
})();
