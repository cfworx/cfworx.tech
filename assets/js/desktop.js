/* The desktop: windows, the taskbar, the Start menu, the clock and the
   search box. Plain JavaScript, no libraries.

   This is the part every page needs. Everything that only appears when
   asked for (Find, Run, Help, right-click menus, the wizard, the screen
   saver...) is in programs.js, which this file fetches the first time it
   is wanted; see "programs" below.

   Everything here is an extra. Pages, icons, the address bar, Up and the
   close buttons are ordinary links and work with this file missing;
   controls that would be dead without it carry class "js", which the
   stylesheet hides when there is no JavaScript.

   Sections:  1 helpers   2 programs   3 clock
              4 windows + taskbar buttons
              5 menus (menu bars and the Start menu)   6 search
              7 folder views + sorting   8 commands
              9 pointer: double clicks, press and hold   10 start-up */
(function () {
  "use strict";

  var doc = document;
  var desktop = doc.getElementById("desktop");
  if (!desktop) { return; }
  var script = doc.currentScript;      /* its data- attributes say where the other files are */

  /* ---- 1. helpers ------------------------------------------------------ */

  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function on(el, type, fn, opts) { if (el) { el.addEventListener(type, fn, opts); } }

  /* "Small screen": phones either way up, small tablets, narrow windows.
     The same condition is written out in the stylesheets. */
  var SMALL = "(max-width: 700px), (pointer: coarse) and (max-width: 960px)";
  var small = window.matchMedia(SMALL);
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)");

  function store(kind, key, value) {
    try {
      var s = kind === "session" ? window.sessionStorage : window.localStorage;
      if (value === undefined) { return s.getItem(key); }
      s.setItem(key, value);
    } catch (e) { /* private mode, blocked storage: carry on without */ }
    return null;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  /* The desktop may be magnified (CSS `zoom`, see "desktop size" in
     win98.css). Mouse positions and getBoundingClientRect() are in
     screen pixels; style.left/top are in the desktop's own pixels.
     This is the factor between the two. */
  function scale() {
    var w = desktop.offsetWidth;
    return w ? (desktop.getBoundingClientRect().width / w) || 1 : 1;
  }

  /* An icon as HTML: icon("notes") is 16px, icon("notes", true) 32px. */
  function icon(name, large) { return '<i class="ic ' + (large ? "lg " : "") + "i-" + esc(name || "doc") + '"></i>'; }

  /* ---- 2. programs -------------------------------------------------------

     programs.js and programs.css are fetched once, by whichever comes
     first: the pointer reaching something that needs them (so they are
     usually there before the click), the click itself, or twenty seconds
     on a page, because the wizard and the screen saver keep time.
     withPrograms(fn) runs fn when they are ready. With no connection
     nothing happens, and the next try fetches again. */

  var programs = null;
  function load(tag, url) {
    return new Promise(function (resolve, reject) {
      var el = doc.createElement(tag);
      el.onload = resolve;
      el.onerror = function () { el.remove(); reject(new Error("could not load " + url)); };
      if (tag === "link") { el.rel = "stylesheet"; el.href = url; } else { el.src = url; }
      doc.head.appendChild(el);
    });
  }
  function withPrograms(fn) {
    if (!programs) {
      programs = Promise.all([load("link", script.getAttribute("data-programs-css")), load("script", script.getAttribute("data-programs"))])
        .then(function () { return window.CFPrograms; });
      programs.catch(function () { programs = null; });
    }
    programs.then(fn || function () {}, function () {});
  }

  function wantsPrograms(e) {
    if (programs || !e.target.closest) { return; }
    if (e.target.closest("[data-cmd], .menu-btn, #start-button") ||
        (e.pointerType === "mouse" && e.target.closest(".dicon, .title-bar, .task-buttons"))) { withPrograms(); }
  }
  on(doc, "pointerover", wantsPrograms, { passive: true });
  on(doc, "focusin", wantsPrograms);
  if (!doc.body.classList.contains("page-game")) { setTimeout(function () { withPrograms(); }, 20000); }

  /* ---- 3. clock -------------------------------------------------------- */

  var clock = doc.getElementById("clock");
  function tick() {
    if (!clock) { return; }
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    clock.textContent = (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + " " + (h < 12 ? "AM" : "PM");
    clock.title = d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }
  tick();
  setInterval(tick, 15000);

  /* ---- 4. windows and their taskbar buttons ---------------------------- */

  var taskButtons = doc.getElementById("task-buttons");
  var wins = [];          /* { el, btn } in opening order */
  var zTop = 20;

  function entry(el) {
    for (var i = 0; i < wins.length; i++) { if (wins[i].el === el) { return wins[i]; } }
    return null;
  }

  function activate(el) {
    wins.forEach(function (w) {
      var active = w.el === el && !w.el.classList.contains("is-min");
      w.el.classList.toggle("is-inactive", !active);
      w.btn.classList.toggle("is-active", active);
      w.btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (el && !el.classList.contains("is-min")) { el.style.zIndex = String(++zTop); }
  }

  function topWindow() {
    var best = null;
    wins.forEach(function (w) {
      if (w.el.classList.contains("is-min")) { return; }
      if (!best || Number(w.el.style.zIndex || 0) >= Number(best.style.zIndex || 0)) { best = w.el; }
    });
    return best;
  }

  function minimize(el) { el.classList.add("is-min"); activate(topWindow()); }
  function restore(el) { el.classList.remove("is-min"); activate(el); }

  function sizable(el) { return !small.matches && !el.classList.contains("win-dialog") && !!$(".tb-max", el); }
  function toggleMax(el) {
    if (!sizable(el)) { return; }
    if (el.classList.contains("is-max")) {
      el.classList.remove("is-max");
      /* a window that was born maximized has no size of its own yet */
      if (!el.style.width && el.classList.contains("win-explorer")) {
        el.style.left = "9%"; el.style.top = "5%"; el.style.width = "82%"; el.style.height = "86%";
      }
    } else {
      el.classList.add("is-max");
    }
    var b = $(".tb-max", el);
    if (b) {
      var max = el.classList.contains("is-max");
      b.title = max ? "Restore" : "Maximize";
      b.setAttribute("aria-label", b.title);
    }
  }

  function closeWindow(el) {
    var w = entry(el);
    if (!w) { return; }
    el.remove();
    w.btn.remove();
    wins.splice(wins.indexOf(w), 1);
    activate(topWindow());
  }

  function drag(el, bar) {
    on(bar, "pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest(".title-controls, .title-icon")) { return; }   /* the icon opens the window's menu */
      if (small.matches || el.classList.contains("is-max")) { return; }
      var r = el.getBoundingClientRect(), d = desktop.getBoundingClientRect();
      var ox = e.clientX - r.left, oy = e.clientY - r.top, z = scale();
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      function move(ev) {
        var x = (ev.clientX - d.left - ox) / z, y = (ev.clientY - d.top - oy) / z;
        x = Math.max((60 - r.width) / z, Math.min((d.width - 60) / z, x));
        y = Math.max(0, Math.min((d.height - 22) / z, y));
        el.style.left = x + "px";
        el.style.top = y + "px";
      }
      function up() {
        bar.removeEventListener("pointermove", move);
        bar.removeEventListener("pointerup", up);
        bar.removeEventListener("pointercancel", up);
      }
      bar.addEventListener("pointermove", move);
      bar.addEventListener("pointerup", up);
      bar.addEventListener("pointercancel", up);
      e.preventDefault();
    });
    on(bar, "dblclick", function (e) {
      if (e.target.closest(".title-controls, .title-icon")) { return; }
      toggleMax(el);
    });
  }

  function register(el) {
    var btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "task-btn";
    btn.innerHTML = icon(el.getAttribute("data-icon"));
    var label = doc.createElement("span");
    label.textContent = el.getAttribute("data-task") || "Window";
    btn.title = label.textContent;
    btn.appendChild(label);
    on(btn, "click", function () {
      if (el.classList.contains("is-min")) { restore(el); }
      else if (btn.classList.contains("is-active")) { minimize(el); }
      else { activate(el); }
    });
    if (taskButtons) { taskButtons.appendChild(btn); }
    wins.push({ el: el, btn: btn });
    on(el, "pointerdown", function () { if (el.classList.contains("is-inactive")) { activate(el); } }, true);
    var bar = $(".title-bar", el);
    if (bar) { drag(el, bar); }
    var max = $(".tb-max", el);
    if (max && el.classList.contains("is-max")) { max.title = "Restore"; max.setAttribute("aria-label", "Restore"); }
    activate(el);
  }

  on(doc, "click", function (e) {
    var t = e.target.closest("[data-win]");
    if (!t) { return; }
    var el = t.closest(".window");
    if (!el) { return; }
    var what = t.getAttribute("data-win");
    if (what === "min") { minimize(el); }
    else if (what === "max") { toggleMax(el); }
    else if (what === "close") { closeWindow(el); }
  });

  /* ---- 5. menus ------------------------------------------------------- */

  var startButton = doc.getElementById("start-button");
  var startMenu = doc.getElementById("start-menu");
  var openBar = null;      /* the open menu-bar button, if any */
  var ctx = null, ctxFrom = null;      /* the open right-click menu (programs.js), and where the focus was */
  function closeCtx() { if (ctx) { ctx.remove(); ctx = null; } }

  function closeSubs(root) {
    $$(".has-sub.is-open", root).forEach(function (li) {
      li.classList.remove("is-open");
      var b = li.firstElementChild, m = $(".submenu", li);
      if (b) { b.setAttribute("aria-expanded", "false"); }
      if (m) { m.hidden = true; }
    });
  }

  function closeMenus() {
    if (openBar) {
      openBar.setAttribute("aria-expanded", "false");
      openBar.nextElementSibling.hidden = true;
      openBar = null;
    }
    if (startMenu && !startMenu.hidden) {
      startMenu.hidden = true;
      closeSubs(startMenu);
      startButton.setAttribute("aria-expanded", "false");
    }
    closeSearchPop();
    closeCtx();
  }

  function openSub(li) {
    var parent = li.parentElement;
    $$(":scope > .has-sub.is-open", parent).forEach(function (other) {
      if (other !== li) { closeSubs(other); other.classList.remove("is-open"); var m = $(":scope > .submenu", other); if (m) { m.hidden = true; } other.firstElementChild.setAttribute("aria-expanded", "false"); }
    });
    var sub = $(":scope > .submenu", li);
    if (!sub) { return; }
    li.classList.add("is-open");
    li.firstElementChild.setAttribute("aria-expanded", "true");
    sub.hidden = false;
    sub.classList.remove("flip-up");
    sub.style.left = "";
    if (!small.matches) {
      /* keep the flyout on screen: grow upward near the bottom, and open
         to the left if there is no room on the right */
      var r = sub.getBoundingClientRect();
      var floor = (doc.getElementById("taskbar") || desktop).getBoundingClientRect().top;
      if (r.bottom > floor) { sub.classList.add("flip-up"); }
      if (r.right > window.innerWidth) { sub.style.left = (3 - r.width / scale()) + "px"; }
    } else {
      li.scrollIntoView({ block: "nearest" });
    }
  }

  function toggleStart(show) {
    if (!startMenu) { return; }
    var want = show === undefined ? startMenu.hidden : show;
    closeMenus();
    if (want) {
      fillDocuments();
      startMenu.hidden = false;
      startButton.setAttribute("aria-expanded", "true");
    }
  }

  if (startButton && startMenu) {
    on(startButton, "click", function (e) { e.preventDefault(); toggleStart(); });
    on(startButton, "keydown", function (e) {
      if (e.key === " " || e.key === "ArrowUp") {
        e.preventDefault();
        toggleStart(true);
        var last = $$(".start-list > li > .menu-item", startMenu);
        if (last.length) { last[e.key === " " ? 0 : last.length - 1].focus(); }
      }
    });
  }

  /* submenu buttons: click always toggles (that is the phone path) */
  on(doc, "click", function (e) {
    var b = e.target.closest(".has-sub > .menu-item");
    if (!b) { return; }
    e.preventDefault();
    e.stopPropagation();
    var li = b.parentElement;
    if (li.classList.contains("is-open")) {
      closeSubs(li); li.classList.remove("is-open"); b.setAttribute("aria-expanded", "false");
      var m = $(":scope > .submenu", li); if (m) { m.hidden = true; }
    } else {
      openSub(li);
    }
  }, true);

  /* with a mouse, submenus also fly out on hover, after a short pause */
  var hoverTimer = null;
  on(doc, "mouseover", function (e) {
    if (!hover.matches || small.matches) { return; }
    var item = e.target.closest(".menu .menu-item");
    if (!item || !item.closest(".start-menu")) { return; }
    var li = item.parentElement;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () {
      if (li.classList.contains("has-sub")) { if (!li.classList.contains("is-open")) { openSub(li); } }
      else {
        $$(":scope > .has-sub.is-open", li.parentElement).forEach(function (o) {
          closeSubs(o); o.classList.remove("is-open"); $(":scope > .submenu", o).hidden = true; o.firstElementChild.setAttribute("aria-expanded", "false");
        });
      }
    }, 180);
  });

  /* Start > Documents: the notes you opened last, topped up with the
     newest ones the page came with. Kept in this browser only. */
  function lastRead() { try { return JSON.parse(store("local", "cfw.docs")) || []; } catch (e) { return []; } }
  var filled = false;
  function fillDocuments() {
    if (filled) { return; }
    filled = true;
    var slots = $$("#start-docs [data-doc]"), seen = {};
    seen[window.location.pathname] = true;      /* you are already there */
    lastRead().concat(slots.map(function (a) { return [a.getAttribute("href"), a.textContent]; }))
      .filter(function (d) { return !seen[d[0]] && (seen[d[0]] = true); })
      .slice(0, slots.length)
      .forEach(function (d, i) { slots[i].setAttribute("href", d[0]); $("span", slots[i]).textContent = d[1]; });
  }

  /* Window menu bars. What is in an Explorer window's menus arrives with
     programs.js; the games bring their own. */
  function openBarMenu(btn) {
    if (!btn.nextElementSibling) {
      withPrograms(function (p) { p.fillMenuBar(); if (btn.nextElementSibling) { openBarMenu(btn); } });
      return;
    }
    closeMenus();
    openBar = btn;
    btn.setAttribute("aria-expanded", "true");
    btn.nextElementSibling.hidden = false;
    syncChecks();
  }
  on(doc, "click", function (e) {
    var btn = e.target.closest(".menu-btn");
    if (btn) {
      if (openBar === btn) { closeMenus(); } else { openBarMenu(btn); }
      return;
    }
    /* any other click: close whatever is open, unless it was inside a menu
       (links and commands in menus close them once they have run) */
    if (e.target.closest(".has-sub > .menu-item") || e.target.closest("#start-button") ||
        e.target.closest("#task-search") || e.target.closest("#search-pop")) { return; }
    closeMenus();
  });
  on(doc, "mouseover", function (e) {
    var btn = e.target.closest(".menu-btn");
    if (btn && openBar && openBar !== btn) { openBarMenu(btn); }
  });

  /* arrow keys inside any open menu */
  on(doc, "keydown", function (e) {
    if (e.key === "Escape") {
      var shut = doc.getElementById("shutdown-screen");
      if (shut && !shut.hidden) { shut.hidden = true; return; }
      if (ctx || openBar || (startMenu && !startMenu.hidden) || (searchPop && !searchPop.hidden)) {
        var back = ctx ? ctxFrom : (openBar || (startMenu && !startMenu.hidden ? startButton : null));
        closeMenus();
        if (back) { back.focus(); }
        return;
      }
      var top = topWindow();
      if (top && top.getAttribute("data-app")) { closeWindow(top); }
      return;
    }
    var item = doc.activeElement && doc.activeElement.closest ? doc.activeElement.closest(".menu .menu-item, .start-list .menu-item") : null;
    if (!item || item.closest("#search-pop")) { return; }
    var li = item.parentElement, list = li.parentElement;
    var items = $$(":scope > li > .menu-item:not(:disabled)", list);
    var i = items.indexOf(item);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === "ArrowRight" && li.classList.contains("has-sub")) {
      e.preventDefault(); openSub(li);
      var first = $(":scope > .submenu > li > .menu-item", li); if (first) { first.focus(); }
    } else if (e.key === "ArrowLeft") {
      var parentLi = list.closest(".has-sub");
      if (parentLi) { e.preventDefault(); closeSubs(parentLi); parentLi.classList.remove("is-open"); $(":scope > .submenu", parentLi).hidden = true; parentLi.firstElementChild.focus(); }
    }
  });

  /* ---- 6. search ------------------------------------------------------- */

  var searchForm = doc.getElementById("task-search");
  var searchInput = doc.getElementById("task-search-input");
  var searchPop = doc.getElementById("search-pop");
  var index = null, indexPromise = null, wordsPromise = null, textReady = false;      /* ready: the words arrived, or are not coming */
  var vocabulary = [], places = [];      /* every word used on the site, and the pages it is on */
  var KINDS = { note: "Text Document", lab: "Lab Write-up", tool: "Practice Tool", game: "Game", folder: "File Folder", app: "Shortcut" };

  /* Three steps (see partials/search-index.html). The list of names is
     small and comes first, so matching notes and programs show at once.
     The words used inside pages follow, for "Inside notes", and then the
     text of just the pages on show, to quote from.

     The list has pages, folders and desktop icons. An icon that points at
     a page is folded into that page (so "IT Notes" finds /notes/). */
  function prepare(data) {
    var byUrl = {}, out = [];
    data.items.forEach(function (p, n) {
      p.n = n;
      p.name = p.title.toLowerCase() + (p.keys ? " " + p.keys.toLowerCase() : "");
      p.where = p.name + " " + p.folder.toLowerCase();
      p.date = p.date || "";
      var page = p.kind === "app" && p.url && byUrl[p.url];
      if (page) {
        page.name += " " + p.name;
        page.where += " " + p.name;
        page.icon = p.icon;
        page.shortcut = true;
      } else {
        if (p.url) { byUrl[p.url] = p; }
        out.push(p);
      }
    });
    out.words = data.words;
    return out;
  }

  function get(url, as) {
    return fetch(url).then(function (r) { if (!r.ok) { throw new Error("search " + r.status); } return r[as](); });
  }
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = get(script.getAttribute("data-search"), "json").then(function (data) { index = prepare(data); return index; });
      indexPromise.catch(function () { indexPromise = null; });
    }
    return indexPromise;
  }
  function loadWords() {
    if (!wordsPromise) {
      wordsPromise = loadIndex().then(function (all) { return get(all.words, "json"); }).then(function (data) {
        vocabulary = data.words.split("\n");
        places = data.pages.split("\n");
        textReady = true;
      });
      wordsPromise.catch(function () { wordsPromise = null; });
    }
    return wordsPromise;
  }
  function loadText(p) {
    if (!p.loading) {
      p.loading = get(p.text, "text").then(function (text) { p.words = text; p.body = text.toLowerCase(); });
      p.loading.catch(function () { p.loading = null; });
    }
    return p.loading;
  }

  function words(q) { return q.trim().toLowerCase().split(/\s+/).filter(Boolean); }
  function hasAll(hay, ws) {
    for (var i = 0; i < ws.length; i++) { if (hay.indexOf(ws[i]) === -1) { return false; } }
    return true;
  }
  /* The pages with all of these words, or parts of words, in their text:
     { page number: true }. The list keeps words without the punctuation
     around them, so "(config)" is looked up as "config". */
  function pagesWith(ws) {
    var all = null;
    ws.forEach(function (w) {
      function has(v) { return v.indexOf(w) !== -1; }
      if (!vocabulary.some(has)) { w = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); }
      if (!w) { return; }
      var on = {};
      vocabulary.forEach(function (v, i) {
        if (has(v)) { places[i].split(" ").forEach(function (n) { if (n && (!all || all[n])) { on[n] = true; } }); }
      });
      all = on;
    });
    return all || {};
  }

  /* where in a note the words are: together if they ever are, else the longest one */
  function firstHit(p, ws) {
    var pos = p.body.indexOf(ws.join(" "));
    return pos !== -1 ? pos : p.body.indexOf(ws.slice().sort(function (a, b) { return b.length - a.length; })[0]);
  }
  /* The address of a note, opening at the words that were found (a "text
     fragment": the browser scrolls there and marks them). */
  function at(p, ws) {
    var pos = p.body ? firstHit(p, ws) : -1;
    if (pos === -1) { return p.url; }
    var all = ws.join(" "), end = p.body.indexOf(all, pos) === pos ? pos + all.length : pos;
    var from = p.words.lastIndexOf(" ", pos) + 1, to = p.words.indexOf(" ", end);
    var found = p.words.slice(from, to === -1 ? undefined : to).replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
    return found ? p.url + "#:~:text=" + encodeURIComponent(found).replace(/-/g, "%2D") : p.url;
  }
  /* ~60 characters either side of the first hit, with the words marked. */
  function snippet(p, ws) {
    var text = p.words || "", pos = p.body ? firstHit(p, ws) : -1;
    if (pos === -1) { return ""; }
    var start = Math.max(0, pos - 60), end = Math.min(text.length, pos + 90);
    if (start > 0) { var sp = text.indexOf(" ", start); if (sp !== -1 && sp < pos) { start = sp + 1; } }
    if (end < text.length) { var ep = text.lastIndexOf(" ", end); if (ep > pos) { end = ep; } }
    return (start > 0 ? "&hellip;" : "") + mark(text.slice(start, end), ws) + (end < text.length ? "&hellip;" : "");
  }
  function mark(text, ws) {
    var out = esc(text);
    if (!ws.length) { return out; }
    return out.replace(new RegExp("(" + ws.map(function (w) { return escRe(esc(w)); }).join("|") + ")", "gi"), "<mark>$1</mark>");
  }

  var PROGRAM = { app: 1, tool: 1, game: 1 };
  function rank(a, b, q) {
    var as = a.name.indexOf(q) === 0 ? 0 : 1, bs = b.name.indexOf(q) === 0 ? 0 : 1;
    if (as !== bs) { return as - bs; }
    var ak = PROGRAM[a.kind] || a.shortcut ? 0 : (a.kind === "folder" ? 1 : 2);
    var bk = PROGRAM[b.kind] || b.shortcut ? 0 : (b.kind === "folder" ? 1 : 2);
    if (ak !== bk) { return ak - bk; }
    return a.date < b.date ? 1 : (a.date > b.date ? -1 : a.title.localeCompare(b.title));
  }

  /* A name matches when every word is in it. The folder helps too, as long
     as one word is in the name: "ccna vlan" finds the VLAN notes in CCNA. */
  function named(p, ws) {
    return hasAll(p.name, ws) || (hasAll(p.where, ws) && ws.some(function (w) { return p.name.indexOf(w) !== -1; }));
  }
  function query(q) {
    var ws = words(q), res = { ws: ws, names: [], texts: [] };
    if (!ws.length || !index) { return res; }
    var inside = pagesWith(ws);
    index.forEach(function (p) {
      if (named(p, ws)) { res.names.push(p); }
      else if (inside[p.n]) { res.texts.push(p); }
    });
    var ql = ws.join(" ");
    res.names.sort(function (a, b) { return rank(a, b, ql); });
    res.texts.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return res;
  }

  /* one result as a menu row: a link, or a button for built-in windows */
  function resultRow(p, ws, withSnippet) {
    var line = (withSnippet && snippet(p, ws)) || (p.folder ? esc(p.kind === "app" ? "Desktop" : "C:\\" + p.folder) : "");
    var inside = icon(p.icon) + '<span class="hit">' + mark(p.title, ws) + (line ? "<small>" + line + "</small>" : "") + "</span>";
    if (p.app) { return '<button type="button" class="menu-item" data-cmd="' + esc(p.app) + '">' + inside + "</button>"; }
    return '<a class="menu-item" href="' + esc(withSnippet ? at(p, ws) : p.url) + '"' + (p.ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + inside + "</a>";
  }

  var cursor = -1;
  function closeSearchPop() {
    if (!searchPop || searchPop.hidden) { return; }
    searchPop.hidden = true;
    cursor = -1;
  }

  function renderPop() {
    if (!searchPop) { return; }
    var q = searchInput.value;
    if (!q.trim()) { closeSearchPop(); return; }
    if (!index) {
      searchPop.innerHTML = '<p class="pop-empty">Searching...</p>';
      searchPop.hidden = false;
      loadIndex().then(renderPop, function () {
        searchPop.innerHTML = '<p class="pop-empty">Search is unavailable right now.</p>';
      });
      return;
    }
    var res = query(q), html = "", kept = searchPop.scrollTop, picked = cursor;
    /* the names are here; fetch what is inside the pages once there is a word to look for */
    if (!textReady && (q.trim().length > 2 || !res.names.length)) {
      loadWords().catch(function () { textReady = true; }).then(function () { if (!searchPop.hidden && textReady) { renderPop(); } });
    }
    var unread = res.texts.slice(0, 5).filter(function (p) { return !p.body; });
    if (unread.length) {
      Promise.all(unread.map(loadText)).then(function () { if (!searchPop.hidden && searchInput.value === q) { renderPop(); } }, function () {});
    }
    var progs = res.names.filter(function (p) { return PROGRAM[p.kind] || p.shortcut || p.kind === "folder"; });
    var notes = res.names.filter(function (p) { return progs.indexOf(p) === -1; });
    if (progs.length) {
      html += '<p class="pop-head">Programs and folders</p>';
      progs.slice(0, 5).forEach(function (p) { html += resultRow(p, res.ws, false); });
    }
    if (notes.length) {
      html += '<p class="pop-head">Notes and labs</p>';
      notes.slice(0, 7).forEach(function (p) { html += resultRow(p, res.ws, false); });
    }
    if (res.texts.length) {
      html += '<p class="pop-head">Inside notes</p>';
      res.texts.slice(0, 5).forEach(function (p) { html += resultRow(p, res.ws, true); });
    }
    var total = res.names.length + res.texts.length;
    if (!total) {
      html = '<p class="pop-empty">' + (textReady ? 'Nothing found for "' + esc(q.trim()) + '".' : "Searching...") + "</p>";
    } else if (textReady) {
      html += '<div class="sep"></div><button type="button" class="menu-item" data-cmd="find-all">' +
        icon("find") + '<span class="hit">See all ' + total + " result" + (total === 1 ? "" : "s") + "...</span></button>";
    }
    var same = searchPop.getAttribute("data-q") === q;      /* the text arrived: keep the place in the list */
    searchPop.setAttribute("data-q", q);
    searchPop.innerHTML = html;
    searchPop.hidden = false;
    searchPop.scrollTop = same ? kept : 0;
    cursor = -1;
    if (same && picked >= 0) { moveCursor(picked + 1); }
  }

  function moveCursor(step) {
    var items = $$(".menu-item", searchPop);
    if (!items.length) { return; }
    if (cursor >= 0 && items[cursor]) { items[cursor].classList.remove("is-cursor"); }
    cursor = (cursor + step + items.length + (cursor < 0 && step < 0 ? 1 : 0)) % items.length;
    items[cursor].classList.add("is-cursor");
    items[cursor].scrollIntoView({ block: "nearest" });
  }

  if (searchForm && searchInput) {
    var popTimer = null;
    on(searchInput, "input", function () { clearTimeout(popTimer); popTimer = setTimeout(renderPop, 60); });
    on(searchInput, "focus", function () {
      if (startMenu && !startMenu.hidden) { toggleStart(false); }
      loadIndex().catch(function () {});
      if (searchInput.value.trim()) { renderPop(); }
    });
    on(searchInput, "keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (searchPop.hidden) { renderPop(); } else { moveCursor(1); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); moveCursor(-1); }
    });
    on(searchForm, "submit", function (e) {
      e.preventDefault();
      var items = $$(".menu-item", searchPop);
      if (!searchPop.hidden && cursor >= 0 && items[cursor]) { items[cursor].click(); return; }
      if (searchInput.value.trim()) { command("find-all"); }
    });
    /* "/" jumps to search from anywhere you aren't already typing */
    on(doc, "keydown", function (e) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) { return; }
      var a = doc.activeElement, tag = a && a.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (a && a.isContentEditable)) { return; }
      if (doc.body.classList.contains("keys-captured")) { return; }   /* a game has the keyboard */
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    });
  }

  /* ---- 7. folder views and sorting ------------------------------------------ */

  var pane = $(".file-pane");
  var VIEWS = ["large", "list", "details"];

  function currentView() {
    for (var i = 0; i < VIEWS.length; i++) { if (pane && pane.classList.contains("view-" + VIEWS[i])) { return VIEWS[i]; } }
    return "details";
  }
  function setView(v, remember) {
    if (!pane || VIEWS.indexOf(v) === -1) { return; }
    VIEWS.forEach(function (x) { pane.classList.toggle("view-" + x, x === v); });
    /* remembered per kind of folder: one choice for document folders,
       one for folders of programs */
    if (remember) { store("local", "cfw.view." + pane.getAttribute("data-view"), v); }
    syncChecks();
  }
  function syncChecks() {
    var v = currentView();
    $$('[data-check="view"]').forEach(function (b) {
      b.classList.toggle("is-checked", !!pane && b.getAttribute("data-cmd") === "view-" + v);
    });
  }
  if (pane) {
    var saved = store("local", "cfw.view." + pane.getAttribute("data-view"));
    if (saved && saved !== currentView()) { setView(saved, false); }
  }

  /* click a column heading to sort; folders always stay on top */
  on(doc, "click", function (e) {
    var th = e.target.closest("th[data-sort-key]");
    if (!th) { return; }
    var table = th.closest("table"), body = table.tBodies[0];
    var key = th.getAttribute("data-sort-key");
    var dir = th.getAttribute("aria-sort") === "ascending" ? -1 : 1;
    $$("th", table).forEach(function (h) { h.removeAttribute("aria-sort"); });
    th.setAttribute("aria-sort", dir === 1 ? "ascending" : "descending");
    function val(tr) {
      if (key === "name") { return ($(".f-name span", tr) || tr).textContent.trim().toLowerCase(); }
      var td = $(".f-" + key, tr);
      if (!td) { return ""; }
      var raw = td.getAttribute("data-sort");
      if (key === "size") { return Number(raw || 0); }
      return (raw !== null ? raw : td.textContent).trim().toLowerCase();
    }
    function isFolder(tr) { var t = $(".f-type", tr); return t && t.textContent.trim() === "File Folder" ? 0 : 1; }
    var list = $$("tr", body);
    list.sort(function (a, b) {
      var fa = isFolder(a), fb = isFolder(b);
      if (fa !== fb) { return fa - fb; }
      var va = val(a), vb = val(b);
      if (va < vb) { return -dir; }
      if (va > vb) { return dir; }
      return 0;
    });
    list.forEach(function (tr) { body.appendChild(tr); });
  });

  /* ---- 8. commands (anything with data-cmd) ------------------------------------ */

  function flash(text) {
    var s = $("#win-main .status-grow");
    if (!s) { return; }
    var was = s.textContent;
    s.textContent = text;
    setTimeout(function () { s.textContent = was; }, 1800);
  }

  function command(cmd) {
    switch (cmd) {
      case "print": closeMenus(); window.print(); break;
      case "back": window.history.back(); break;
      case "forward": window.history.forward(); break;
      case "refresh": window.location.reload(); break;
      case "copy-link":
        closeMenus();
        if (navigator.clipboard) { navigator.clipboard.writeText(window.location.href).then(function () { flash("Link copied"); }, function () {}); }
        break;
      case "select-all":
        closeMenus();
        var main = doc.getElementById("main");
        if (main && window.getSelection) { var r = doc.createRange(); r.selectNodeContents(main); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
        break;
      case "view-large": case "view-list": case "view-details":
        closeMenus(); setView(cmd.slice(5), true); break;
      case "view-cycle":
        setView(VIEWS[(VIEWS.indexOf(currentView()) + 1) % VIEWS.length], true); break;
      case "show-desktop":
        closeMenus();
        var anyUp = wins.some(function (w) { return !w.el.classList.contains("is-min"); });
        wins.forEach(function (w) { w.el.classList.toggle("is-min", anyUp); });
        activate(anyUp ? null : topWindow());
        break;
      default:                                     /* Find, Run, Help... */
        withPrograms(function (p) { p.run(cmd); });
    }
  }

  on(doc, "click", function (e) {
    var t = e.target.closest("[data-cmd]");
    if (!t || t.disabled) { return; }
    e.preventDefault();
    command(t.getAttribute("data-cmd"));
  });
  /* a link inside a menu: let it navigate, and tidy the menu away */
  on(doc, "click", function (e) {
    if (e.target.closest(".menu a.menu-item")) { setTimeout(closeMenus, 0); }
  });

  /* ---- 9. pointer ------------------------------------------------------------------ */

  /* Icons open with one click, but plenty of people double-click a
     desktop. The second click of a double-click would land on whatever
     the new page put under the pointer, so a mouse click that comes
     within 0.6 s of the mouse click that opened this page is ignored.
     Fingers don't double-click, so taps are never held back. */
  var pointer = { kind: "mouse", down: false, swallow: false };       /* shared with programs.js; down: a finger is on the screen */
  on(doc, "pointerdown", function (e) { pointer.kind = e.pointerType || "mouse"; pointer.down = pointer.kind !== "mouse"; }, true);
  on(doc, "pointerup", function () { pointer.down = false; }, true);
  on(doc, "pointercancel", function () { pointer.down = false; }, true);
  /* the click that ends a drag or a press-and-hold isn't a click */
  on(doc, "click", function (e) {
    if (pointer.swallow) { pointer.swallow = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  on(doc, "click", function (e) {
    if (!e.target.closest || !e.target.closest("a[href], [data-cmd]")) { return; }
    if ((e.pointerType || pointer.kind) !== "mouse") { store("session", "cfw.click", "0"); return; }
    var last = Number(store("session", "cfw.click") || 0), now = Date.now();
    if (now - last < 600 && store("session", "cfw.clickpage") !== window.location.pathname) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    store("session", "cfw.click", String(now));
    store("session", "cfw.clickpage", window.location.pathname);
  }, true);

  /* The desktop, its icons, the taskbar and title bars have menus of their
     own, on a right click or a press and hold. programs.js makes them; if
     it isn't here yet, this holds the browser's own menu back and passes
     the press on. */
  function hasMenu(t) {
    if (!t || !t.closest) { return false; }
    if (t === desktop || t.closest(".desktop-icons, #start-button, .task-btn")) { return true; }
    if (t.closest(".title-bar")) { return !t.closest(".title-controls"); }
    return !!t.closest(".taskbar") && !t.closest(".task-search, .ql-btn, .tray-btn");
  }
  on(doc, "contextmenu", function (e) {
    if (window.CFPrograms || !hasMenu(e.target)) { return; }
    e.preventDefault();
    var press = { target: e.target, clientX: e.clientX, clientY: e.clientY };
    withPrograms(function (p) { p.context(press); });
  });
  on(doc, "pointerdown", function (e) {
    if (window.CFPrograms || e.pointerType === "mouse" || !e.target.closest) { return; }
    if (e.target !== desktop && !e.target.closest(".desktop-icons")) { return; }
    var press = { target: e.target, clientX: e.clientX, clientY: e.clientY, at: Date.now() };
    setTimeout(function () { if (pointer.down) { withPrograms(function (p) { p.hold(press); }); } }, 200);      /* a tap is over by now */
  });

  /* ---- 10. start-up ------------------------------------------------------------- */

  /* Phones: keep the desktop glued to the part of the screen you can
     see. When the on-screen keyboard opens, a phone browser may shrink
     the page, pan it, or leave it sized for a screen that is now half
     covered. The "visual viewport" is what is really visible, so on
     small screens the body is sized and placed to match it (--vvh and
     --vvt, used by "Small screens" in win98.css). Pinch-zooming is left
     alone. */
  var vv = window.visualViewport, fitted = "";
  function fitViewport() {
    var rootStyle = doc.documentElement.style, fit = small.matches && Math.abs(vv.scale - 1) < 0.02 ? vv.height + "px " + vv.offsetTop + "px" : "";
    if (fit === fitted) { return; }
    /* the stylesheet's own size is right until something covers part of the screen */
    if (!fitted && !vv.offsetTop && Math.abs(doc.body.getBoundingClientRect().height - vv.height) < 1) { return; }
    fitted = fit;
    if (!fit) {
      rootStyle.removeProperty("--vvh");
      rootStyle.removeProperty("--vvt");
      return;
    }
    rootStyle.setProperty("--vvh", vv.height + "px");
    rootStyle.setProperty("--vvt", vv.offsetTop + "px");
  }
  if (vv) {
    on(vv, "resize", fitViewport);
    on(vv, "scroll", fitViewport);
    on(window, "orientationchange", fitViewport);
    on(window, "pageshow", fitViewport);
    if (small.addEventListener) { small.addEventListener("change", fitViewport); }
    fitViewport();
  }

  /* Closing a program shows what was behind it. A tool or a game opened
     from its folder goes back to the folder; one started from the
     desktop (an icon, the Start menu, Search) goes back to the desktop;
     one opened while reading a note goes back to the note. Every
     desktop, folder and document page notes itself as "the place
     behind", and a program's close links (data-exit) go there. With
     nothing noted (you arrived straight on the program) they keep
     their own address, the desktop. */
  var isProgram = doc.body.classList.contains("page-app");
  function noteBase() {
    var c = doc.body.classList;
    if (c.contains("page-home") || c.contains("page-folder") || c.contains("page-doc")) {
      store("session", "cfw.base", window.location.pathname);
    }
  }
  noteBase();
  on(window, "pageshow", function (e) { if (e.persisted) { noteBase(); } });
  on(doc, "click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-exit]") : null;
    if (!a || !isProgram) { return; }
    var base = store("session", "cfw.base");
    if (base && base.charAt(0) === "/" && base.charAt(1) !== "/" && base !== window.location.pathname) { a.setAttribute("href", base); }
  }, true);

  var main = doc.getElementById("win-main");
  if (main) {
    /* The Welcome window greets a visitor once. display.js hides it on
       later visits before the page is drawn; here it is taken out of the
       page, or shown and remembered as seen. */
    var welcome = main.classList.contains("win-welcome");
    if (welcome && (doc.documentElement.classList.contains("welcome-seen") || store("local", "cfw.welcome") === "seen")) {
      main.remove();
    } else {
      register(main);
      if (welcome) { store("local", "cfw.welcome", "seen"); }
    }
  }

  /* Keyboard scrolling (space, arrows, Page Down) should work straight
     away, so give the page's scrolling area the focus, unless the page
     has something better to focus (a game, a quiz, a #heading target). */
  var content = doc.getElementById("main");
  if (content && !window.location.hash && (!doc.activeElement || doc.activeElement === doc.body) &&
      doc.body.className.indexOf("page-doc") !== -1) {
    try { content.focus({ preventScroll: true }); } catch (e) { /* fine */ }
  }

  /* Coming back to a page with Back should land where you left it. */
  var scroller = $(".doc-view") || $(".file-pane");
  if (scroller) {
    var key = "cfw.scroll." + window.location.pathname;
    on(window, "pagehide", function () { store("session", key, String(scroller.scrollTop)); });
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    if (nav && nav.type === "back_forward") {
      var y = Number(store("session", key) || 0);
      if (y > 0) { scroller.scrollTop = y; }
    }
  }

  /* On a phone a table of contents can fill two screens before the
     write-up starts, so it starts shut (one tap opens it). The stylesheet
     already draws it shut; this makes it so. */
  $$("details.toc[open]").forEach(function (t) { if (small.matches) { t.open = false; } t.classList.add("is-ready"); });

  /* remember this note for Start > Documents */
  var heading = $(".doc h1");
  if (heading && /^\/(notes|homelab)\//.test(window.location.pathname)) {
    store("local", "cfw.docs", JSON.stringify([[window.location.pathname, heading.textContent.trim()]].concat(lastRead().filter(function (d) {
      return d[0] !== window.location.pathname;
    })).slice(0, 8)));
  }

  $$("[data-wizard-label]").forEach(function (el) { el.textContent = "Wizard tips: " + (store("local", "cfw.wizard.off") === "1" ? "off" : "on"); });

  /* a long address shows its end (where you are), not its start */
  var addr = $(".address-path");
  if (addr) { addr.scrollLeft = addr.scrollWidth; }

  /* For programs.js, and for the games that want to open a window or show
     a message. */
  window.CFDesktop = {
    open: function (name) { withPrograms(function (p) { p.open(name); }); },
    message: function (text, title, iconName) { withPrograms(function (p) { p.message(text, title, iconName); }); },
    command: command, register: register, closeMenus: closeMenus, small: small, scale: scale,
    $: $, $$: $$, on: on, store: store, esc: esc, icon: icon, pointer: pointer, desktop: desktop,
    wins: wins, entry: entry, activate: activate, minimize: minimize, restore: restore, sizable: sizable, toggleMax: toggleMax, closeWindow: closeWindow,
    toggleStart: toggleStart, syncChecks: syncChecks,
    setMenu: function (el, from) { closeCtx(); ctx = el; ctxFrom = from; },
    search: {
      kinds: KINDS, index: loadIndex, inside: loadWords, text: loadText, ready: function () { return textReady; },
      words: words, pagesWith: pagesWith, named: named, rank: rank, query: query, mark: mark, snippet: snippet, at: at, input: searchInput
    }
  };
})();
