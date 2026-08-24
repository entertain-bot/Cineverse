
const searchInput = document.getElementById("searchInput");
const searchCards = document.querySelectorAll(".anime-card");

searchInput.addEventListener("input", function () {
  const query = searchInput.value.toLowerCase().trim();

  for (let i = 0; i < searchCards.length; i++) {
    const card = searchCards[i];
    const titleEl = card.querySelector("h3");
    const title = titleEl ? titleEl.textContent.toLowerCase() : "";

    const matchesSearch = title.includes(query);

    if (matchesSearch) {
      card.classList.remove("hidden-by-search");
    } else {
      card.classList.add("hidden-by-search");
    }

    updateCardVisibility(card);
  }

  updateNoResultsMessage();
});

// A card should only show if BOTH the genre filter and the search allow it.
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

  const anyVisible = Array.from(searchCards).some(function (card) {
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
