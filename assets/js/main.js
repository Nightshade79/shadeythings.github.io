(function () {
  var body = document.body;

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
  }

  // Theme switcher: HUD (default, no class), Plain, Clanker.
  // The inline script at the top of <body> applies the saved theme before
  // first paint; this keeps the buttons in sync and handles clicks.
  var THEMES = ["hud", "plain", "clanker"];
  var themeButtons = document.querySelectorAll(".theme-switch button[data-theme]");
  function setTheme(name) {
    if (THEMES.indexOf(name) < 0) name = "hud";
    for (var i = 0; i < THEMES.length; i++) {
      body.classList.toggle("theme-" + THEMES[i], THEMES[i] === name && name !== "hud");
    }
    for (var j = 0; j < themeButtons.length; j++) {
      var b = themeButtons[j];
      b.setAttribute("aria-pressed", b.getAttribute("data-theme") === name ? "true" : "false");
    }
    store("theme", name);
  }
  // Older visits stored plain mode as plain=1.
  setTheme(store("theme") || (store("plain") === "1" ? "plain" : "hud"));
  for (var k = 0; k < themeButtons.length; k++) {
    themeButtons[k].addEventListener("click", function () {
      setTheme(this.getAttribute("data-theme"));
    });
  }

  // Cosmetic visit counter (per browser, not a real analytics number)
  var counter = document.getElementById("visit-counter");
  if (counter) {
    var n = parseInt(store("visits") || "1336", 10);
    var counted = false;
    try { counted = !!window.sessionStorage.getItem("counted"); } catch (e) {}
    if (!counted) {
      n += 1;
      store("visits", String(n));
      try { window.sessionStorage.setItem("counted", "1"); } catch (e) {}
    }
    counter.textContent = ("0000000" + n).slice(-7);
  }

  // Music player (only present when music_url is set in _config.yml)
  var song = document.getElementById("song");
  var btn = document.getElementById("play-btn");
  if (song && btn) {
    btn.addEventListener("click", function () {
      if (song.paused) { song.play(); btn.textContent = "Pause"; }
      else { song.pause(); btn.textContent = "Play"; }
    });
  }
})();
