// Read which anime was picked from the URL, e.g. watch.html?id=avengersendgame
const params = new URLSearchParams(window.location.search);
const showId = params.get("id");

const showTitleEl = document.getElementById("showTitle");
const seasonTabsEl = document.getElementById("seasonTabs");
const episodeListEl = document.getElementById("episodeList");
const playerEl = document.getElementById("player");
const nowPlayingEl = document.getElementById("nowPlaying");
const watchWrapEl = document.getElementById("watchWrap");
const downloadBtnEl = document.getElementById("downloadBtn");

const show = animeData[showId];

if (!show) {
  // No matching anime found for this id
  showTitleEl.textContent = "Not Found";
  watchWrapEl.innerHTML = '<p class="not-found">We couldn\'t find that show. <a href="index.html">Go back home</a>.</p>';

} else if (show.movie) {
  // This entry is a single movie, not a series with seasons/episodes.
  // Just load it straight into the player, no season tabs or episode list.
  showTitleEl.textContent = show.title;
  seasonTabsEl.innerHTML = "";
  episodeListEl.innerHTML = "";

  playerEl.src = show.movie.src;
  playerEl.poster = show.movie.poster;
  playerEl.load();

  nowPlayingEl.textContent = "Now playing: " + show.title;

  showDownloadButton(show.movie.src, show.title);

} else {
  // This entry is a series with seasons and episodes.
  showTitleEl.textContent = show.title;

  const seasonNames = Object.keys(show.seasons);
  let currentSeason = seasonNames[0];

  renderSeasonTabs();
  renderEpisodes(currentSeason);

  // show a thumbnail for the first episode before anything is tapped
  const firstEpisode = show.seasons[currentSeason][0];
  if (firstEpisode && firstEpisode.poster) {
    playerEl.poster = firstEpisode.poster;
  }

  function renderSeasonTabs() {
    seasonTabsEl.innerHTML = "";

    // Only show season tabs if there's more than one season
    if (seasonNames.length <= 1) {
      return;
    }

    for (let i = 0; i < seasonNames.length; i++) {
      const name = seasonNames[i];
      const btn = document.createElement("button");
      btn.textContent = name;
      if (name === currentSeason) {
        btn.classList.add("active");
      }
      btn.addEventListener("click", function () {
        currentSeason = name;
        renderSeasonTabs();
        renderEpisodes(currentSeason);
      });
      seasonTabsEl.appendChild(btn);
    }
  }

  function renderEpisodes(seasonName) {
    episodeListEl.innerHTML = "";
    const episodes = show.seasons[seasonName];

    for (let i = 0; i < episodes.length; i++) {
      const ep = episodes[i];
      const btn = document.createElement("button");
      btn.textContent = ep.title;
      btn.addEventListener("click", function () {
        playEpisode(ep, btn);
      });
      episodeListEl.appendChild(btn);
    }
  }

  function playEpisode(ep, clickedBtn) {
    // highlight the active episode button
    const allButtons = episodeListEl.querySelectorAll("button");
    for (let i = 0; i < allButtons.length; i++) {
      allButtons[i].classList.remove("active");
    }
    clickedBtn.classList.add("active");

    // load and play the picked video
    playerEl.src = ep.src;
    playerEl.poster = ep.poster;
    playerEl.load();
    playerEl.play();

    nowPlayingEl.textContent = "Now playing: " + show.title + " - " + ep.title;

    showDownloadButton(ep.src, show.title + " - " + ep.title);
  }
}

// Shows the custom Download button and points it at the currently loaded
// video. The browser's own built-in download icon is hidden separately in
// watch.html using controlsList="nodownload" on the <video> tag.
function showDownloadButton(src, label) {
  downloadBtnEl.href = src;
  downloadBtnEl.setAttribute("download", label);
  downloadBtnEl.style.display = "inline-block";
}
