/* The desktop's programs: the windows that open on top of a page (Find,
   Run, Help, About, Display, Shut Down, the Recycle Bin, Properties, the
   message box), the menus of Explorer's menu bar, right-click menus, the
   wizard and the screen savers. desktop.js fetches this file, with
   programs.css, the first time one of them is wanted.

   The windows' HTML comes from layouts/partials/dialogs.html;
   partials/assets.html hands it over as `windows` at build time.

   Sections:  1 opening a window   2 Find   3 Run, Shut Down, Display,
              the message box   4 the Recycle Bin
              5 right-click menus + Properties   6 the menu bar */
import { windows } from "@params";
import "./savers.js";
import "./wizard.js";

(function () {
  "use strict";

  var doc = document, D = window.CFDesktop;
  if (!D) { return; }
  var $ = D.$, $$ = D.$$, on = D.on, store = D.store, esc = D.esc, small = D.small, scale = D.scale, desktop = D.desktop, pointer = D.pointer;
  var S = D.search, closeMenus = D.closeMenus, closeWindow = D.closeWindow;

  doc.body.insertAdjacentHTML("beforeend", windows);

  /* ---- 1. opening a window ----------------------------------------------- */

  /* Windows opened on top of the page come from <template id="tpl-NAME">. */
  function openApp(name) {
    var open = $('.window[data-app="' + name + '"]', desktop);
    if (open) { D.restore(open); return open; }
    var tpl = doc.getElementById("tpl-" + name);
    if (!tpl || !tpl.content) { return null; }
    var el = tpl.content.firstElementChild.cloneNode(true);
    el.setAttribute("data-app", name);
    desktop.appendChild(el);
    D.register(el);
    /* cascade a little so two windows never sit exactly on top of each other */
    if (!small.matches && D.wins.length > 2) {
      var r = el.getBoundingClientRect(), d = desktop.getBoundingClientRect(), n = (D.wins.length - 2) * 18, z = scale();
      el.style.left = Math.min((d.width - 80) / z, (r.left - d.left) / z + n) + "px";
      el.style.top = Math.min((d.height - 60) / z, (r.top - d.top) / z + n) + "px";
    }
    return el;
  }

  /* ---- 2. the Find window ------------------------------------------------ */

  var items = null;
  function openFind(preset) {
    closeMenus();
    var el = openApp("find");
    if (!el) { return; }
    var named = $("#find-named", el), text = $("#find-text", el), scope = $("#find-in", el);
    var rows = $("#find-rows", el), status = $("#find-status", el), glass = $(".find-glass", el);
    var form = $(".find-form", el);
    /* a page found by its text is quoted once its row is on screen */
    function quote(seen) {
      seen.forEach(function (row) {
        if (!row.isIntersecting) { return; }
        quoting.unobserve(row.target);
        var p = found[row.target.getAttribute("data-n")], tw = S.words(text.value);
        S.text(p).then(function () {
          if (!row.target.isConnected) { return; }
          $(".snip", row.target).innerHTML = S.snippet(p, tw);
          $("a", row.target).href = S.at(p, tw);
        }, function () {});
      });
    }
    var quoting = new IntersectionObserver(quote, { root: $(".find-results", el), rootMargin: "150px" }), found = [];

    function run() {
      quoting.disconnect();
      var nw = S.words(named.value), tw = S.words(text.value), kind = scope.value;
      if (!nw.length && !tw.length) {
        rows.innerHTML = "";
        status.textContent = "Type a name or some text, then choose Find Now.";
        return;
      }
      if (!items || (tw.length && !S.ready())) {
        status.textContent = "Searching...";
        if (glass) { glass.classList.add("is-busy"); }
        (tw.length ? S.inside() : S.index()).then(S.index).then(function (all) { items = all; run(); }, function () {
          status.textContent = "Search is unavailable right now.";
          if (glass) { glass.classList.remove("is-busy"); }
        });
        return;
      }
      if (glass) { glass.classList.remove("is-busy"); }
      var hits = [], inside = S.pagesWith(tw);
      items.forEach(function (p) {
        if (kind && p.kind !== kind) { return; }
        if (nw.length && !S.named(p, nw)) { return; }
        var inName = tw.length ? S.named(p, tw) : true;
        if (!inName && !inside[p.n]) { return; }
        hits.push({ p: p, inName: inName });
      });
      var ql = (nw.length ? nw : tw).join(" ");
      hits.sort(function (a, b) {
        if (a.inName !== b.inName) { return a.inName ? -1 : 1; }
        return S.rank(a.p, b.p, ql);
      });
      var all = nw.concat(tw), html = "";
      found = [];
      hits.slice(0, 200).forEach(function (h) {
        var p = h.p, where = p.kind === "app" ? "Desktop" : "C:\\" + (p.folder || "");
        var link = p.app
          ? '<a href="#" data-cmd="' + esc(p.app) + '">'
          : '<a href="' + esc(h.inName ? p.url : S.at(p, tw)) + '"' + (p.ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">";
        html += "<tr" + (h.inName ? "" : ' data-n="' + (found.push(p) - 1) + '"') + '><td class="f-name">' + link +
          D.icon(p.icon) + "<span>" + S.mark(p.title, all) + "</span></a>" +
          '<span class="in-folder" hidden>' + esc(where) + "</span>" +
          (h.inName ? "" : '<span class="snip">' + (S.snippet(p, tw) || "&nbsp;") + "</span>") +
          '</td><td class="f-folder">' + esc(where) + '</td><td class="f-type">' + (S.kinds[p.kind] || "") +
          '</td><td class="f-date">' + (p.date ? esc(shortDate(p.date)) : "") + "</td></tr>";
      });
      rows.innerHTML = html;
      $$(".in-folder", rows).forEach(function (s) { s.hidden = !small.matches; });
      $$("[data-n]", rows).forEach(function (row) { quoting.observe(row); });
      status.textContent = hits.length === 0 ? "0 file(s) found" :
        hits.length + " file(s) found" + (hits.length > 200 ? " (showing the first 200)" : "");
    }

    if (!el.getAttribute("data-ready")) {
      el.setAttribute("data-ready", "1");
      var t = null;
      function soon() { clearTimeout(t); t = setTimeout(run, 120); }
      on(named, "input", soon);
      on(text, "input", soon);
      on(scope, "change", run);
      on(form, "submit", function (e) { e.preventDefault(); run(); });
      on($('[data-find="new"]', el), "click", function () {
        named.value = ""; text.value = ""; scope.value = ""; run(); named.focus();
      });
    }
    if (preset !== undefined) { named.value = ""; text.value = preset; }
    run();
    if (!small.matches || preset === undefined) { (preset === undefined ? named : text).focus(); }
  }

  function shortDate(iso) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso);
    return m ? Number(m[2]) + "/" + Number(m[3]) + "/" + m[1] : iso;
  }

  /* ---- 3. Run, Shut Down, Display, message box ------------------------------------- */

  function message(text, title, icon) {
    var old = $('.window[data-app="msg"]', desktop);
    if (old) { closeWindow(old); }
    var el = openApp("msg");
    if (!el) { return; }
    $(".msg-text", el).textContent = text;
    if (title) { $(".title-text", el).textContent = title; }
    if (icon) { $(".msg-icon", el).className = "msg-icon ic lg i-" + icon; }
    var ok = $(".btn-default", el);
    if (ok) { ok.focus(); }
  }

  var RUN_ALIASES = {
    "winmine": "/games/minesweeper/", "mines": "/games/minesweeper/",
    "explorer": "/explorer/", "my computer": "/computer/", "c:": "/explorer/", "c:\\": "/explorer/",
    "notepad": "/notes/", "command": "/tools/cli/", "cmd": "/tools/cli/", "calc": "/tools/subnetting/",
    "desktop": "/", "help": "cmd:help", "winver": "cmd:about", "find": "cmd:find",
    "welcome": "cmd:welcome", "display": "cmd:display", "control": "cmd:display", "desk.cpl": "cmd:display", "settings": "cmd:display"
  };

  function go(p) {
    if (p.app) { run(p.app); }
    else if (p.ext) { window.open(p.url, "_blank", "noopener"); }
    else { window.location.href = p.url; }
  }

  function openRun() {
    closeMenus();
    var el = openApp("run");
    if (!el) { return; }
    var input = $("#run-input", el);
    if (!el.getAttribute("data-ready")) {
      el.setAttribute("data-ready", "1");
      on($("#run-form", el), "submit", function (e) {
        e.preventDefault();
        var raw = input.value.trim();
        if (!raw) { return; }
        if (/^https?:\/\//i.test(raw)) { window.open(raw, "_blank", "noopener"); closeWindow(el); return; }
        if (raw.charAt(0) === "/") { window.location.href = raw; return; }
        var q = raw.toLowerCase().replace(/\.(exe|com|bat|htm|html|txt)$/, "");
        var alias = RUN_ALIASES[q];
        if (alias) {
          closeWindow(el);
          if (alias.indexOf("cmd:") === 0) { run(alias.slice(4)); } else { window.location.href = alias; }
          return;
        }
        S.index().then(function (all) {
          var best = null;
          all.forEach(function (p) { if (!best && p.title.toLowerCase() === q) { best = p; } });
          if (!best) {
            best = S.query(q).names[0] || null;
          }
          if (best) { closeWindow(el); go(best); return; }
          message("Cannot find the file '" + raw + "' (or one of its components). Make sure the path and filename are correct, or try Search on the taskbar.", raw, "error");
        }, function () { message("Search is unavailable right now.", "Run", "error"); });
      });
    }
    input.focus();
    input.select();
  }

  function openShutdown() {
    closeMenus();
    var el = openApp("shutdown");
    if (!el || el.getAttribute("data-ready")) { return; }
    el.setAttribute("data-ready", "1");
    on($("#shutdown-form", el), "submit", function (e) {
      e.preventDefault();
      var pick = $('input[name="sd"]:checked', el);
      var what = pick ? pick.value : "shutdown";
      closeWindow(el);
      if (what === "restart") {                    /* display.js shows the start-up screen on the way back in */
        store("session", "cfw.reboot", "1");
        if (window.location.pathname === "/") { window.location.reload(); } else { window.location.href = "/"; }
        return;
      }
      if (what === "dos") { window.location.href = "/games/"; return; }
      var screen = doc.getElementById("shutdown-screen");
      if (!screen) { return; }
      $("p", screen).hidden = what === "standby";
      screen.hidden = false;
      var wake = $(".shutdown-wake", screen);
      if (wake) { wake.focus(); }
    });
  }
  /* Display Properties: the size of the whole desktop. The choice is a
     class on <html> (zoom-125 ... zoom-200) kept in localStorage;
     display.js re-applies it on every page before anything is drawn. */
  function setZoom(value) {
    var root = doc.documentElement;
    ["100", "125", "150", "175", "200"].forEach(function (v) { root.classList.remove("zoom-" + v); });
    try {
      if (value === "auto") { window.localStorage.removeItem("cfw.zoom"); }
      else { root.classList.add("zoom-" + value); window.localStorage.setItem("cfw.zoom", value); }
    } catch (e) { if (value !== "auto") { root.classList.add("zoom-" + value); } }
    window.dispatchEvent(new Event("resize"));     /* games re-measure themselves */
  }
  /* Two tabs: Screen Saver (which saver, how long to wait, with a small
     live preview in the picture of a monitor; the savers themselves are
     in savers.js) and Settings (the desktop size). */
  function openDisplay(tab) {
    closeMenus();
    var el = openApp("display");
    if (!el) { return; }
    var saver = window.CFSaver, pickSaver = $("#saver-pick", el), pickWait = $("#saver-wait", el), screen = $(".monitor-screen", el);
    var stopPreview = null;
    function preview() {
      if (stopPreview) { stopPreview(); stopPreview = null; }
      if (!screen) { return; }
      var g = screen.getContext("2d");
      g.fillStyle = "#008689";                       /* "None": the plain desktop */
      g.fillRect(0, 0, screen.width, screen.height);
      if (saver && pickSaver.value !== "none") { stopPreview = saver.run(screen, pickSaver.value); }
    }
    function showTab(name) {
      $$("[data-tab]", el).forEach(function (t) {
        var onNow = t.getAttribute("data-tab") === name;
        t.setAttribute("aria-selected", onNow ? "true" : "false");
        t.tabIndex = onNow ? 0 : -1;
      });
      $$("[data-panel]", el).forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== name; });
    }
    var saved = store("local", "cfw.zoom") || "auto";
    ($('input[name="zoom"][value="' + saved + '"]', el) || $('input[name="zoom"][value="auto"]', el)).checked = true;
    if (saver) { pickSaver.value = saver.kind(); pickWait.value = String(saver.wait()); }
    else { pickSaver.disabled = true; pickWait.disabled = true; }
    showTab(tab || "saver");
    if (el.getAttribute("data-ready")) { return; }
    el.setAttribute("data-ready", "1");
    preview();
    function apply() {
      var c = $('input[name="zoom"]:checked', el);
      if (c && c.value !== (store("local", "cfw.zoom") || "auto")) { setZoom(c.value); }
      if (saver) { saver.save(pickSaver.value, Number(pickWait.value) || 5); }
    }
    on(pickSaver, "change", preview);
    on(el, "click", function (e) {
      var t = e.target.closest("[data-tab]");
      if (t) { showTab(t.getAttribute("data-tab")); return; }
      if (e.target.closest('[data-display="preview"]') && saver && pickSaver.value !== "none") { saver.start(pickSaver.value); }
      if (e.target.closest('[data-win="close"]') && stopPreview) { stopPreview(); }
    });
    on(el, "keydown", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tab]") : null;
      if (!t || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) { return; }
      var tabs = $$("[data-tab]", el), next = tabs[(tabs.indexOf(t) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      showTab(next.getAttribute("data-tab"));
      next.focus();
    });
    on($("#display-form", el), "submit", function (e) { e.preventDefault(); apply(); if (stopPreview) { stopPreview(); } closeWindow(el); });
    on($('[data-display="apply"]', el), "click", apply);
  }

  on($("#shutdown-screen .shutdown-wake"), "click", function () {
    doc.getElementById("shutdown-screen").hidden = true;
  });

  /* ---- 4. the Recycle Bin ----------------------------------------------------
     A desktop icon gets there by being dragged onto the bin (mouse), or
     by Delete on its right-click / press-and-hold menu (5). An icon
     dropped anywhere else springs back. Nothing is stored: the icons
     are only hidden, and a reload brings them back. */

  var recycled = [], binCount = 0;

  function binAt(ev) {
    var bin = theBin();
    if (!bin || bin.hidden) { return null; }
    var r = bin.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom ? bin : null;
  }

  function renderBin() {
    var el = $('.window[data-app="recycle"]', desktop);
    if (!el) { return; }
    var list = $(".bin-list", el), empty = $(".empty-folder", el), count = $(".bin-count", el);
    list.innerHTML = "";
    recycled.forEach(function (icon) {
      var li = doc.createElement("li"), b = doc.createElement("button");
      b.type = "button"; b.className = "bin-item";
      b.innerHTML = ($(".ic", icon) || {}).outerHTML + "<span>" + esc(icon.textContent.trim()) + "</span>";
      b.title = "Put " + icon.textContent.trim() + " back on the desktop";
      on(b, "click", function () {
        icon.hidden = false;
        recycled.splice(recycled.indexOf(icon), 1);
        renderBin();
      });
      li.appendChild(b); list.appendChild(li);
    });
    list.hidden = recycled.length === 0;
    empty.hidden = recycled.length !== 0;
    count.textContent = recycled.length + " object(s)";
  }

  function theBin() { return $('.desktop-icons .dicon[data-cmd="recycle"]'); }
  function toBin(icon) {
    icon.hidden = true;
    recycled.push(icon);
    binCount++;
    renderBin();
    var bin = theBin();
    var left = $$(".desktop-icons .dicon").filter(function (d) { return !d.hidden && d !== bin; }).length;
    if (window.CFWizard) { window.CFWizard.recycled(binCount, left); }
  }
  function emptyBin() {
    recycled = [];
    renderBin();
    if (window.CFWizard) { window.CFWizard.say("Emptied. They're gone for good. Or until you hit refresh, whichever comes first.", 9000); }
  }

  on(doc, "dragstart", function (e) {
    if (e.target.closest && e.target.closest(".dicon")) { e.preventDefault(); }
  });
  on(doc, "pointerdown", function (e) {
    var icon = e.target.closest ? e.target.closest(".desktop-icons .dicon") : null;
    if (!icon || e.button !== 0 || e.pointerType === "touch" || small.matches) { return; }
    var sx = e.clientX, sy = e.clientY, moved = false, z = scale(), over = null;
    function move(ev) {
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 6) { return; }
      if (!moved) { moved = true; icon.classList.add("is-dragging"); }
      icon.style.transform = "translate(" + dx / z + "px, " + dy / z + "px)";
      var bin = binAt(ev);
      if (bin === icon) { bin = null; }
      if (bin !== over) { if (over) { over.classList.remove("is-drop"); } over = bin; if (over) { over.classList.add("is-drop"); } }
    }
    function up(ev) {
      doc.removeEventListener("pointermove", move);
      doc.removeEventListener("pointerup", up);
      doc.removeEventListener("pointercancel", up);
      if (!moved) { return; }
      /* the mouse-up after a drag would otherwise count as a click on the icon */
      pointer.swallow = true;
      setTimeout(function () { pointer.swallow = false; }, 80);
      icon.classList.remove("is-dragging");
      icon.style.transform = "";
      if (over) { over.classList.remove("is-drop"); }
      if (ev.type === "pointerup" && over) { toBin(icon); }
    }
    doc.addEventListener("pointermove", move);
    doc.addEventListener("pointerup", up);
    doc.addEventListener("pointercancel", up);
  });

  /* ---- 5. right-click menus and Properties ----------------------------------
     The desktop, its icons, the taskbar and title bars have menus of
     their own, on a right click or (touch) a press-and-hold. Everywhere
     else, inside a note for instance, the browser's own menu is left
     alone so copy, paste and "open in new tab" keep working. */

  var pressTimer = null, pressedAt = 0;
  function closeCtx() { D.setMenu(null); }

  /* items: { label, run, bold, disabled } or "-" for a separator.
     x, y: where the pointer is, in screen pixels. */
  function openCtx(items, x, y, focusFirst) {
    closeMenus();
    var ul = doc.createElement("ul");
    ul.className = "menu ctx-menu";
    ul.setAttribute("role", "menu");
    items.forEach(function (it) {
      var li = doc.createElement("li");
      if (it === "-") { li.className = "sep"; ul.appendChild(li); return; }
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "menu-item" + (it.bold ? " is-default" : "");
      b.setAttribute("role", "menuitem");
      b.textContent = it.label;
      b.disabled = !!it.disabled || !it.run;
      on(b, "click", function (e) { e.stopPropagation(); closeCtx(); it.run(); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    desktop.appendChild(ul);
    /* place it at the pointer, opening upward or leftward near an edge */
    var d = desktop.getBoundingClientRect(), z = scale();
    var left = (x - d.left) / z, top = (y - d.top) / z, w = ul.offsetWidth, h = ul.offsetHeight;
    if (left + w > desktop.clientWidth - 2) { left = Math.max(2, left - w); }
    if (top + h > desktop.clientHeight - 2) { top = Math.max(2, top - h); }
    ul.style.left = Math.max(2, Math.min(left, desktop.clientWidth - w - 2)) + "px";
    ul.style.top = Math.max(2, top) + desktop.scrollTop + "px";
    D.setMenu(ul, doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null);
    if (focusFirst) { var first = $(".menu-item:not(:disabled)", ul); if (first) { first.focus(); } }
  }

  function flickerIcons() {
    var box = $(".desktop-icons");
    if (!box) { return; }
    box.style.visibility = "hidden";
    setTimeout(function () { box.style.visibility = ""; }, 100);
  }
  /* by name, the way Windows did it: My Computer first, the bin last */
  function arrangeIcons() {
    var box = $(".desktop-icons");
    if (!box) { return; }
    function rank(el) { return el.textContent.trim() === "My Computer" ? 0 : (el === theBin() ? 2 : 1); }
    $$(".dicon", box).sort(function (a, b) {
      return rank(a) - rank(b) || a.textContent.trim().localeCompare(b.textContent.trim());
    }).forEach(function (el) { box.appendChild(el); });
    flickerIcons();
  }
  function cascade() {
    var n = 0;
    D.wins.forEach(function (w) {
      if (w.el.classList.contains("is-min")) { return; }
      if (w.el.classList.contains("is-max")) { D.toggleMax(w.el); }
      w.el.style.left = (14 + n * 22) + "px";
      w.el.style.top = (12 + n * 22) + "px";
      D.activate(w.el);
      n++;
    });
  }

  function iconKind(icon) {
    var href = icon.getAttribute("href");
    if (!href) { return "System Folder"; }
    if (/^https?:/i.test(href)) { return "Internet Shortcut"; }
    if (href === "/computer/") { return "System Folder"; }
    if (/^\/(notes|homelab|tools|games)\/$/.test(href)) { return "File Folder"; }
    return "Application";
  }
  function openProps(icon) {
    var old = $('.window[data-app="props"]', desktop);
    if (old) { closeWindow(old); }
    var el = openApp("props");
    if (!el) { return; }
    var name = icon.textContent.trim(), img = $(".ic", icon), w = D.entry(el);
    $(".title-text", el).textContent = name + " Properties";
    if (w) { $("span", w.btn).textContent = name + " Properties"; w.btn.title = name + " Properties"; }
    if (img) { $(".props-icon", el).className = "props-icon " + img.className; }
    $(".props-name", el).textContent = name;
    $(".props-type", el).textContent = iconKind(icon);
    $(".props-where", el).textContent = "C:\\Desktop";
    $(".props-target", el).textContent = icon.href || "Built into CFWorx 98";
    var ok = $(".btn-default", el);
    if (ok && !small.matches) { ok.focus(); }
  }

  function iconMenu(icon) {
    var items = [{ label: "Open", bold: true, run: function () { icon.click(); } }];
    if (icon === theBin()) {
      items.push({ label: "Empty Recycle Bin", disabled: !recycled.length, run: emptyBin });
    } else {
      items.push("-", { label: "Delete", run: function () { toBin(icon); } });
    }
    items.push("-", { label: "Properties", run: function () { openProps(icon); } });
    return items;
  }
  function desktopMenu() {
    return [
      { label: "Arrange Icons", run: arrangeIcons },
      { label: "Line Up Icons", run: flickerIcons },
      { label: "Refresh", run: flickerIcons },
      "-",
      { label: "Paste", disabled: true },
      { label: "Paste Shortcut", disabled: true },
      "-",
      { label: "New Folder", run: function () {
        if (window.CFWizard) { window.CFWizard.say("A new folder? On MY desktop? Request denied. It's nothing personal. Fine, it's a little personal.", 9000); }
      } },
      "-",
      { label: "Properties", run: function () { if (small.matches) { run("about"); } else { openDisplay(); } } }
    ];
  }
  function windowMenu(el) {
    var min = el.classList.contains("is-min"), max = el.classList.contains("is-max");
    var canMax = D.sizable(el);
    return [
      { label: "Restore", disabled: !(min || (max && canMax)), run: function () { if (min) { D.restore(el); } else { D.toggleMax(el); } } },
      { label: "Minimize", disabled: min || !canMax, run: function () { D.minimize(el); } },
      { label: "Maximize", disabled: max || !canMax, run: function () { if (min) { D.restore(el); } D.toggleMax(el); } },
      "-",
      { label: "Close", bold: true, run: function () { var x = $(".tb-close", el); if (x) { x.click(); } } }
    ];
  }
  function taskbarMenu() {
    return [
      { label: "Cascade Windows", disabled: small.matches || !D.wins.length, run: cascade },
      { label: "Minimize All Windows", disabled: !D.wins.length, run: function () { D.command("show-desktop"); } },
      "-",
      { label: "Properties", run: function () { run("about"); } }
    ];
  }

  /* which menu, if any, belongs to the thing under the pointer */
  function menuFor(t) {
    if (!t || !t.closest) { return null; }
    var icon = t.closest(".desktop-icons .dicon");
    if (icon) { return iconMenu(icon); }
    if (t === desktop || t.classList.contains("desktop-icons")) { return desktopMenu(); }
    var bar = t.closest(".title-bar");
    if (bar && !t.closest(".title-controls")) { var win = bar.closest(".window"); return win && D.entry(win) ? windowMenu(win) : null; }
    if (t.closest("#start-button")) {
      return [
        { label: "Open", bold: true, run: function () { D.toggleStart(true); } },
        { label: "Explore", run: function () { window.location.href = "/explorer/"; } },
        { label: "Find...", run: function () { openFind(); } }
      ];
    }
    var task = t.closest(".task-btn");
    if (task) {
      for (var i = 0; i < D.wins.length; i++) { if (D.wins[i].btn === task) { return windowMenu(D.wins[i].el); } }
      return null;
    }
    if (t.closest(".taskbar") && !t.closest(".task-search, .ql-btn, .tray-btn")) { return taskbarMenu(); }
    return null;
  }

  on(doc, "contextmenu", function (e) {
    if (e.target.closest && e.target.closest(".ctx-menu")) { e.preventDefault(); return; }
    if (menuFor(e.target)) { e.preventDefault(); context(e); }
  });
  function context(e) {
    var menu = menuFor(e.target);
    if (!menu) { return; }
    clearTimeout(pressTimer);
    if (Date.now() - pressedAt < 900) { return; }               /* the press-and-hold timer already opened it */
    var x = e.clientX, y = e.clientY, keyboard = !x && !y;
    if (keyboard) { var r = e.target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    if (pointer.kind !== "mouse" && !keyboard) { pressedAt = Date.now(); guardLift(); }
    openCtx(menu, x, y, keyboard);
  }

  /* A finger that opened a menu by pressing and holding is still down.
     Lifting it must not count as a tap on whatever is under it. (Some
     systems only send the menu event once the finger is already up;
     then there is nothing to guard.) */
  function guardLift() {
    if (!pointer.down) { return; }
    pointer.swallow = true;
    function lifted() {
      doc.removeEventListener("pointerup", lifted, true);
      doc.removeEventListener("pointercancel", lifted, true);
      setTimeout(function () { pointer.swallow = false; }, 300);
    }
    doc.addEventListener("pointerup", lifted, true);
    doc.addEventListener("pointercancel", lifted, true);
  }

  /* Touch: press and hold on the desktop or an icon. Phones that send a
     contextmenu event for a long press (Android) are handled above;
     this timer covers the ones that don't (iOS). Lifting the finger
     afterwards must not count as a tap on the icon. */
  on(doc, "pointerdown", function (e) {
    if (e.pointerType === "mouse" || !e.target.closest) { return; }
    if (e.target !== desktop && !e.target.closest(".desktop-icons")) { return; }
    hold({ target: e.target, clientX: e.clientX, clientY: e.clientY, at: Date.now() });
  });
  /* press.at: when the finger went down (desktop.js passes on the press that fetched this file) */
  function hold(press) {
    var t = press.target, sx = press.clientX, sy = press.clientY;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(function () {
      var menu = $(".ctx-menu") ? null : menuFor(t);
      if (!menu) { return; }
      pressedAt = Date.now();
      guardLift();
      openCtx(menu, sx, sy, false);
    }, Math.max(0, press.at + 600 - Date.now()));
    function over(ev) {
      if (ev.type === "pointermove" && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 12) { return; }
      clearTimeout(pressTimer);
      doc.removeEventListener("pointermove", over);
      doc.removeEventListener("pointerup", over);
      doc.removeEventListener("pointercancel", over);
    }
    doc.addEventListener("pointermove", over);
    doc.addEventListener("pointerup", over);
    doc.addEventListener("pointercancel", over);
  }

  /* the little icon at the left of a title bar opens the window's menu */
  on(doc, "click", function (e) {
    var ico = e.target.closest ? e.target.closest(".title-bar > .title-icon") : null;
    if (!ico) { return; }
    var win = ico.closest(".window");
    if (!win || !D.entry(win)) { return; }
    e.stopPropagation();
    var r = ico.getBoundingClientRect();
    openCtx(windowMenu(win), r.left, r.bottom + 2, false);
  });
  on(window, "blur", closeCtx);
  on(window, "resize", closeCtx);

  /* ---- 6. the menu bar of an Explorer window ----------------------------------- */

  function fillMenuBar() {
    var tpl = doc.getElementById("tpl-menus"), folder = doc.body.classList.contains("page-folder"), up = doc.getElementById("go-up");
    $$(".menu-btn[data-menu]").forEach(function (btn) {
      var list = !btn.nextElementSibling && tpl && $('[data-for="' + btn.getAttribute("data-menu") + '"]', tpl.content);
      if (!list) { return; }
      list = list.cloneNode(true);
      $$(folder ? "[data-docs]" : "[data-folders]", list).forEach(function (b) { b.disabled = true; });
      if (up && $("[data-up]", list)) { $("[data-up]", list).setAttribute("href", up.getAttribute("href")); }
      btn.parentElement.appendChild(list);
    });
    D.syncChecks();
  }

  /* what the page's buttons can ask for (data-cmd="...") */
  function run(cmd) {
    switch (cmd) {
      case "find": openFind(); break;
      case "find-all": openFind(S.input ? S.input.value.trim() : ""); break;
      case "run": openRun(); break;
      case "shutdown": openShutdown(); break;
      case "display": openDisplay(); break;
      case "welcome":      /* Run > "welcome" brings the greeting back */
        try { window.localStorage.removeItem("cfw.welcome"); } catch (e) { /* fine */ }
        window.location.href = "/";
        break;
      case "help": closeMenus(); openApp("help"); break;
      case "about": closeMenus(); openApp("about"); break;
      case "recycle": closeMenus(); openApp("recycle"); renderBin(); break;
      case "wizard-toggle": window.CFWizard.toggle(); break;
      default: break;
    }
  }

  window.CFPrograms = { run: run, open: openApp, message: message, context: context, hold: hold, fillMenuBar: fillMenuBar };
})();
