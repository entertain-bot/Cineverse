
function buildSeason(slug, seasonNumber, episodeCount) {
  const episodes = [];
  for (let i = 1; i <= episodeCount; i++) {
    episodes.push({
      title: "Episode " + i,
      src: "cineverse-" + slug + "-s" + seasonNumber + "-episode-" + i + ".mp4",
      poster: "cineverse-" + slug + "-s" + seasonNumber + "-episode-" + i + "-thumb.jpg"
    });
  }
  return episodes;
}

const animeData = {

  "avengersendgame": {
    title: "Avengers Endgame",
    movie: {
      src: "cineverse-avengers-endgame.mp4",
      poster: "animehub-avengers-endgame-thumb.jpg"
    }
  },

  "captainamericathefirstavenger": {
    title: "Captain America The First Avenger",
    movie: {
      src: "animehub-captain-america-the-first-avenger.mp4",
      poster: "animehub-captain-america-the-first-avenger-thumb.jpg"
    }
  },

  "captainamericathewintersoldier": {
    title: "Captain America The Winter Soldier",
    movie: {
      src: "animehub-captain-america-the-winter-soldier.mp4",
      poster: "animehub-captain-america-the-winter-soldier-thumb.jpg"
    }
  },

  "spidermanbrandnewday": {
    title: "Spider-Man Brand New Day",
    movie: {
      src: "animehub-spider-man-brand-new-day.mp4",
      poster: "animehub-spider-man-brand-new-day-thumb.jpg"
    }
  },

  "badboys": {
    title: "Bad Boys",
    movie: {
      src: "animehub-bad-boys.mp4",
      poster: "animehub-bad-boys-thumb.jpg"
    }
  },

  "thedarkknight": {
    title: "The Dark Knight",
    movie: {
      src: "animehub-the-dark-knight.mp4",
      poster: "animehub-the-dark-knight-thumb.jpg"
    }
  },

  "ffhobbandshaw": {
    title: "Fast And Furious Hobbs And Shaw",
    movie: {
      src: "animehub-fast-and-furious-hobbs-and-shaw.mp4",
      poster: "animehub-fast-and-furious-hobbs-and-shaw-thumb.jpg"
    }
  },

  "avengers": {
    title: "Avengers",
    movie: {
      src: "animehub-avengers.mp4",
      poster: "animehub-avengers-thumb.jpg"
    }
  },

  "backtothefuture": {
    title: "Back To The Future",
    movie: {
      src: "animehub-back-to-the-future.mp4",
      poster: "animehub-back-to-the-future-thumb.jpg"
    }
  },

  "extraction": {
    title: "Extraction",
    movie: {
      src: "animehub-extraction.mp4",
      poster: "animehub-extraction-thumb.jpg"
    }
  },

  "jurassicworld": {
    title: "Jurassic World",
    movie: {
      src: "animehub-jurassic-world.mp4",
      poster: "animehub-jurassic-world-thumb.jpg"
    }
  },

  "swat": {
    title: "S.W.A.T",
    movie: {
      src: "animehub-swat.mp4",
      poster: "animehub-swat-thumb.jpg"
    }
  },

  "fastx": {
    title: "Fast X",
    movie: {
      src: "animehub-fast-x.mp4",
      poster: "animehub-fast-x-thumb.jpg"
    }
  },

  "starwarsfiller": {
    title: "Star Wars Filler",
    movie: {
      src: "animehub-star-wars-filler.mp4",
      poster: "animehub-star-wars-filler-thumb.jpg"
    }
  },

  "docterstrangemultiverseofmadness": {
    title: "Docter Strange Multiverse Of Madness",
    movie: {
      src: "animehub-docter-strange-multiverse-of-madness.mp4",
      poster: "animehub-docter-strange-multiverse-of-madness-thumb.jpg"
    }
  },

  "bladerunner2029": {
    title: "Blade Runner 2029",
    movie: {
      src: "animehub-blade-runner-2029.mp4",
      poster: "animehub-blade-runner-2029-thumb.jpg"
    }
  },

  "spidermannowayhome": {
    title: "Spider-Man No Way Home",
    movie: {
      src: "animehub-spider-man-no-way-home.mp4",
      poster: "animehub-spider-man-no-way-home-thumb.jpg"
    }
  },

  "theexpendables": {
    title: "The Expendables",
    movie: {
      src: "animehub-the-expendables.mp4",
      poster: "animehub-the-expendables-thumb.jpg"
    }
  },

  "spidermanintothespiderverse": {
    title: "Spider-Man Into The Spider Verse",
    movie: {
      src: "animehub-spider-man-into-the-spider-verse.mp4",
      poster: "animehub-spider-man-into-the-spider-verse-thumb.jpg"
    }
  },

  "riseoftheguardians": {
    title: "Rise Of The Guardians",
    movie: {
      src: "animehub-rise-of-the-guardians.mp4",
      poster: "animehub-rise-of-the-guardians-thumb.jpg"
    }
  },

  "moana": {
    title: "Moana",
    movie: {
      src: "animehub-moana.mp4",
      poster: "animehub-moana-thumb.jpg"
    }
  },

  "theincredibles": {
    title: "The Incredibles",
    movie: {
      src: "animehub-the-incredibles.mp4",
      poster: "animehub-the-incredibles-thumb.jpg"
    }
  },

  "howtotrainyourdragonthehiddenworld": {
    title: "How To Train Your Dragon The Hidden World",
    movie: {
      src: "animehub-how-to-train-your-dragon-the-hidden-world.mp4",
      poster: "animehub-how-to-train-your-dragon-the-hidden-world-thumb.jpg"
    }
  },

  "findingnemo": {
    title: "Finding Nemo",
    movie: {
      src: "animehub-finding-nemo.mp4",
      poster: "animehub-finding-nemo-thumb.jpg"
    }
  },

  "tangled": {
    title: "Tangled",
    movie: {
      src: "animehub-tangled.mp4",
      poster: "animehub-tangled-thumb.jpg"
    }
  },

  "thelionking": {
    title: "The Lion King",
    movie: {
      src: "animehub-the-lion-king.mp4",
      poster: "animehub-the-lion-king-thumb.jpg"
    }
  },

  "kungfupanda3": {
    title: "Kung Fu Panda 3",
    movie: {
      src: "animehub-kung-fu-panda-3.mp4",
      poster: "animehub-kung-fu-panda-3-thumb.jpg"
    }
  },

  "sausageparty": {
    title: "Sausage Party",
    movie: {
      src: "animehub-sausage-party.mp4",
      poster: "animehub-sausage-party-thumb.jpg"
    }
  },

  "attackontitan": {
    title: "Attack on Titan",
    seasons: {
      "Season 1": buildSeason("attack-on-titan", 1, 25),
      "Season 2": buildSeason("attack-on-titan", 2, 12),
      "Season 3": buildSeason("attack-on-titan", 3, 22),
      "Season 4": buildSeason("attack-on-titan", 4, 28)
    }
  },

  "demonslayer": {
    title: "Demon Slayer",
    seasons: {
      "Season 1": buildSeason("demon-slayer", 1, 26),
      "Season 2": buildSeason("demon-slayer", 2, 18),
      "Season 3": buildSeason("demon-slayer", 3, 11),
      "Season 4": buildSeason("demon-slayer", 4, 8)
    }
  },

  "narutoshippuden": {
    title: "Naruto Shippuden",
    seasons: {
      "Season 1": buildSeason("naruto-shippuden", 1, 32)
    }
  },

  "thedisastrouslifeofsaikik": {
    title: "The Disastrous Life Of Saiki K",
    seasons: {
      "Season 1": buildSeason("the-disastrous-life-of-saiki-k", 1, 24)
    }
  },

  "frieren": {
    title: "Frieren Beyond Journey's End",
    seasons: {
      "Season 1": buildSeason("frieren-beyond-journeys-end", 1, 28)
    }
  },

  "deathnote": {
    title: "Death Note",
    seasons: {
      "Season 1": buildSeason("death-note", 1, 37)
    }
  },

  "jjk": {
    title: "Jujutsu Kaisen",
    seasons: {
      "Season 1": buildSeason("jujutsu-kaisen", 1, 24),
      "Season 2": buildSeason("jujutsu-kaisen", 2, 23)
    }
  },

  "b-lock": {
    title: "Blue Lock",
    seasons: {
      "Season 1": buildSeason("blue-lock", 1, 24)
    }
  },

  "blackclover": {
    title: "Black Clover",
    seasons: {
      "Season 1": buildSeason("black-clover", 1, 13)
    }
  },

  "dandadan": {
    title: "Dandadan",
    seasons: {
      "Season 1": buildSeason("dandadan", 1, 12)
    }
  },

  "hxh": {
    title: "HunterxHunter",
    seasons: {
      "Season 1": buildSeason("hunterxhunter", 1, 26)
    }
  },

  "fairytail": {
    title: "Fairy Tail",
    seasons: {
      "Season 1": buildSeason("fairy-tail", 1, 24)
    }
  },

  "mha": {
    title: "My Hero Academia",
    seasons: {
      "Season 1": buildSeason("my-hero-academia", 1, 13),
      "Season 2": buildSeason("my-hero-academia", 2, 25),
      "Season 3": buildSeason("my-hero-academia", 3, 25)
    }
  },

  "bleach": {
    title: "Bleach",
    seasons: {
      "Season 1": buildSeason("bleach", 1, 20),
      "Thousand-Year Blood War": buildSeason("bleach", 2, 13)
    }
  },

  "sololeveling": {
    title: "Solo Leveling",
    seasons: {
      "Season 1": buildSeason("solo-leveling", 1, 12),
      "Season 2": buildSeason("solo-leveling", 2, 12)
    }
  },

  "blacktorch": {
    title: "Black Torch",
    seasons: {
      "Season 1": buildSeason("black-torch", 1, 12)
    }
  },

  "haikyu": {
    title: "Haikyu",
    seasons: {
      "Season 1": buildSeason("haikyu", 1, 25),
      "Season 2": buildSeason("haikyu", 2, 25),
      "Season 3": buildSeason("haikyu", 3, 10)
    }
  },

  "onepiece": {
    title: "One Piece",
    seasons: {
      "Season 1": buildSeason("one-piece", 1, 26)
    }
  },

  "battlethroughtheheavens": {
    title: "Battle Through The Heavens",
    seasons: {
      "Season 1": buildSeason("battle-through-the-heavens", 1, 26)
    }
  },

  "spritualrealm": {
    title: "Spiritual Realm",
    seasons: {
      "Season 1": buildSeason("spiritual-realm", 1, 26)
    }
  },

  "theheavenlyidol": {
    title: "The Heavenly Idol",
    seasons: {
      "Season 1": buildSeason("the-heavenly-idol", 1, 12)
    }
  },

  "studygroup": {
    title: "Study Group",
    seasons: {
      "Season 1": buildSeason("study-group", 1, 12)
    }
  },

  "fuckfuckfuck": {
    title: "Untitled - Replace Me",
    movie: {
      src: "REPLACE-ME.mp4",
      poster: "REPLACE-ME-thumb.jpg"
    }
  }

};