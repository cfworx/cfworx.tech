/* For notes with pictures or code in them (partials/head.html adds this
   file only there): pictures open large, and code gets a copy button. */

/* ---- pictures ------------------------------------------------------------
   A click opens the picture on top of the page, closed by the X, a click
   beside it, or Escape. Tapping the picture switches between fit-to-screen
   and actual size, with panning, so wide screenshots stay readable on
   phones. A picture that is a link to its own file still works as one
   without JavaScript. */
(function () {
  "use strict";

  function openLightbox(src, alt) {
    var overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", alt || "Enlarged image");

    var img = document.createElement("img");
    img.className = "lightbox-img";
    img.src = src;
    img.alt = alt || "";

    var close = document.createElement("button");
    close.className = "lightbox-close";
    close.type = "button";
    close.setAttribute("aria-label", "Close image");
    close.textContent = "×";

    overlay.appendChild(img);
    overlay.appendChild(close);
    document.body.appendChild(overlay);
    document.body.classList.add("lightbox-open");
    var back = document.activeElement;
    close.focus();

    function destroy() {
      document.body.classList.remove("lightbox-open");
      overlay.remove();
      document.removeEventListener("keydown", onKey, true);
      if (back && back.focus) { back.focus({ preventScroll: true }); }
    }

    function onKey(e) {
      if (e.key === "Escape") { e.stopPropagation(); destroy(); }
    }

    close.addEventListener("click", destroy);
    overlay.addEventListener("click", function (e) {
      if (e.target !== img) { destroy(); }
    });
    img.addEventListener("click", function () {
      img.classList.toggle("zoomed");
      if (!img.classList.contains("zoomed")) {
        overlay.scrollTop = 0;
        overlay.scrollLeft = 0;
      }
    });
    document.addEventListener("keydown", onKey, true);
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0) { return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    var img = e.target.closest("article.doc img:not(.gif-icon)");
    var link = e.target.closest("article.doc a");
    if (!img && link) { img = link.querySelector("img"); }        /* Enter on a focused link */
    if (!img) { return; }
    if (link && !/\.(png|jpe?g|gif|webp|svg)$/i.test(link.getAttribute("href") || "")) { return; }
    e.preventDefault();
    /* the file on the page has every pixel of the original, and is already here */
    openLightbox(link && link.href !== img.src ? link.href : img.currentSrc || img.src, img.alt);
  });
})();

/* ---- code ------------------------------------------------------------------
   Copy buttons on the console windows. They ship hidden in the HTML, so
   without JavaScript there is never a dead control. */
(function () {
  "use strict";

  if (!navigator.clipboard) { return; }
  document.querySelectorAll("figure.term").forEach(function (fig) {
    var btn = fig.querySelector(".term-copy");
    var code = fig.querySelector("pre > code") || fig.querySelector("pre");
    if (!btn || !code) { return; }
    btn.hidden = false;
    btn.addEventListener("click", function () {
      navigator.clipboard.writeText(code.innerText.replace(/\n$/, ""))
        .then(function () { flash("copied!"); },
              function () { flash("nope :("); });
    });
    function flash(msg) {
      btn.textContent = msg;
      btn.disabled = true;
      setTimeout(function () {
        btn.textContent = "copy";
        btn.disabled = false;
      }, 1400);
    }
  });
})();
