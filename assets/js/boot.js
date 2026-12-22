/* The start-up screen: a few lines of power-on self-test before the
   desktop appears. display.js decides when (class "booting" on <html>: a
   first visit that begins on the desktop, and Shut Down > Restart) and
   only then fetches this file. Any key or click skips it. Without this
   file the screen takes itself away after a few seconds (win98.css). */
(function () {
  "use strict";

  var doc = document, root = doc.documentElement;

  function start() {
    var boot = doc.getElementById("boot-screen");
    if (!boot || !root.classList.contains("booting")) { return; }
    var out = doc.getElementById("boot-text"), timers = [], finished = false;
    /* [when it appears in ms, the line]; {K} is the memory counter */
    var LINES = [
      [0,    "CFWorx BIOS v1.98"],
      [0,    "(C) 1998 CFWorx Heavy Industries"],
      [0,    ""],
      [220,  "CPU ............ 400MHz, allegedly"],
      [420,  "Memory Test .... {K}"],
      [1050, ""],
      [1050, "Primary Master . CFWORX-HD 8.4GB"],
      [1250, "Primary Slave .. CD-ROM 32X"],
      [1450, "Sound Card ..... IRQ 5, obviously"],
      [1650, "Wizards ........ 1 found (harmless)"],
      [1950, ""],
      [1950, "Starting CFWorx 98..."]
    ];
    var shown = [], mem = 0;
    var paint = function () {
      out.textContent = shown.map(function (l) {
        return l.replace("{K}", mem + "K" + (mem >= 65536 ? " OK" : ""));
      }).join("\n");
    };
    var done = function () {
      if (finished) { return; }
      finished = true;
      timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
      root.classList.remove("booting");
      try { localStorage.setItem("cfw.booted", "1"); sessionStorage.removeItem("cfw.reboot"); } catch (e) { /* fine */ }
      doc.removeEventListener("keydown", skip, true);
      doc.removeEventListener("pointerdown", skip, true);
      if (boot.parentNode) { boot.parentNode.removeChild(boot); }
    };
    var skip = function (e) {
      e.preventDefault();
      e.stopPropagation();
      done();
    };
    LINES.forEach(function (l) {
      timers.push(setTimeout(function () {
        shown.push(l[1]);
        if (l[1].indexOf("{K}") !== -1) {
          var count = setInterval(function () {
            mem = Math.min(65536, mem + 4096);
            paint();
            if (mem >= 65536) { clearInterval(count); }
          }, 30);
          timers.push(count);
        }
        paint();
      }, l[0]));
    });
    timers.push(setTimeout(done, 2700));
    doc.addEventListener("keydown", skip, true);
    doc.addEventListener("pointerdown", skip, true);
  }

  if (doc.readyState === "loading") { doc.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
