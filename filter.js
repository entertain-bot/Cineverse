// Genre filtering for the home page gallery.
// Each button in .filter-nav needs a data-filter attribute (all, anime,
// cartoon, blockbuster, kdrama, donghua). Each card in .anime needs a
// matching data-genre attribute with exactly one of those values.
//
// This works together with search.js: a card only shows if it is allowed
// by BOTH the genre filter AND the search box.

const filterButtons = document.querySelectorAll(".filter-nav a");
const animeCards = document.querySelectorAll(".anime-card");

for (let i = 0; i < filterButtons.length; i++) {
  filterButtons[i].addEventListener("click", function (event) {
    event.preventDefault(); // stop the "#" link from jumping the page

    const chosenGenre = filterButtons[i].dataset.filter;

    // highlight the active button
    for (let j = 0; j < filterButtons.length; j++) {
      filterButtons[j].classList.remove("active");
    }
    filterButtons[i].classList.add("active");

    // mark which cards the genre filter allows or hides
    for (let k = 0; k < animeCards.length; k++) {
      const card = animeCards[k];
      const cardGenre = card.dataset.genre;
      const matchesGenre = chosenGenre === "all" || cardGenre === chosenGenre;

      if (matchesGenre) {
        card.classList.remove("hidden-by-genre");
      } else {
        card.classList.add("hidden-by-genre");
      }

      updateCardVisibility(card);
    }

    updateNoResultsMessage();
  });
}

// A card should only show if BOTH the genre filter and the search allow it.
// (search.js defines this same function - having it in both files means
// each script works fine even if the other one isn't loaded.)
function updateCardVisibility(card) {
  const hiddenBySearch = card.classList.contains("hidden-by-search");
  const hiddenByGenre = card.classList.contains("hidden-by-genre");

  if (hiddenBySearch || hiddenByGenre) {
    card.style.display = "none";
  } else {
    card.style.display = "";
  }
}

// Shows a "no results" message if every card is currently hidden.
function updateNoResultsMessage() {
  const galleryEl = document.querySelector(".anime");
  let message = document.getElementById("noResultsMsg");

  const anyVisible = Array.from(animeCards).some(function (card) {
    return card.style.display !== "none";
  });

  if (!anyVisible) {
    if (!message) {
      message = document.createElement("p");
      message.id = "noResultsMsg";
      message.className = "no-results";
      message.textContent = "No titles match your search or filter.";
      galleryEl.appendChild(message);
    }
  } else if (message) {
    message.remove();
  }
}
