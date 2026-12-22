# cfworx.tech

Cory's corner of the web, dressed as a late-90s desktop: IT notes and labs
in folders, practice tools and games as programs, a working Start menu and
a search box on the taskbar. Static site built with [Hugo](https://gohugo.io/):
hand-written CSS, a little plain JavaScript, nothing loaded from anywhere else.

## Try it on your own computer

```sh
hugo server                      # quick look, reloads as you edit: http://localhost:1313
```

`hugo server` doesn't send the site's security headers. To see the site
exactly as visitors get it (same Content-Security-Policy as Cloudflare):

```sh
hugo --gc                        # build into public/
node scripts/win98/preview.mjs   # http://localhost:8098
```

It follows the redirects from old addresses, too.

Nothing goes live until it is pushed to `main` on GitHub (see DEPLOY.md).

## Where things are

| What | Where |
|---|---|
| Notes and labs | `content/notes/`, `content/homelab/` (a folder with `_index.md` is a folder on the site) |
| Practice tools | `content/tools/*.md` + `assets/js/` |
| Games | `content/games/` (Minesweeper, Ski Run, the DOS shareware games) |
| Desktop icons | `layouts/partials/desktop-items.html` (one line per icon; also feeds search) |
| Start menu | `layouts/partials/start-menu.html` |
| The wizard's pop-up lines | `assets/js/wizard.js` (the list at the top) |
| My Computer's picture | `assets/images/my-computer.png` |
| Windows, toolbar, folder tree | `layouts/partials/win/` |
| Find, Run, Help, Shut Down, Display, the Explorer menus | `layouts/partials/dialogs.html` |
| The desktop's look | `assets/css/win98.css` (chrome), `content.css` (reading), `programs.css` (pop-up windows), `games.css` |
| The phone layout | "Small screens" near the end of `assets/css/win98.css` |
| The desktop's behaviour | `assets/js/desktop.js` (windows, menus, search) |
| Pop-up windows, right-click menus | `assets/js/programs.js`, fetched the first time one is wanted |
| Screen savers, start-up screen | `assets/js/savers.js`, `assets/js/boot.js` |
| Page titles and descriptions for search engines | `layouts/partials/title.html`, `meta-desc.html` |
| The game player and its on-screen pad | `assets/js/dosplayer.js`, `layouts/games/dos.html` |
| Wallpaper | `assets/images/wallpaper.webp` |
| Icons | `assets/icons/`, drawn by `scripts/win98/make_icons.py` |
| Picture shown when a link is shared | `static/og-card.png`, made by `scripts/win98/make_og.mjs` |
| Site name, tagline, folder order | `hugo.toml` |

## Common jobs

- **New note:** add a Markdown file under `content/notes/...`. It appears in
  its folder, in Start > Documents and in search on the next build.
- **Pictures in a note:** put the PNG in the `images/` folder next to the notes and
  use it as usual. `python3 scripts/webp.py` then makes a lighter copy with the very
  same pixels, which the pages send instead. Optional.
- **New folder:** make a directory with an `_index.md` (`title:`, optional
  `blurb:`). A course folder also gets `course:`, the short name that goes in its
  notes' page titles and puts it in Start > Documents. A new *top-level* folder also
  goes in `sectionOrder` in `hugo.toml`.
- **Move or rename a note:** list its old address under `aliases:` in front matter.
  Visitors and search engines are redirected (301).
- **Keep a page out of search engines:** `noindex: true` in front matter.
- **A practice tool's cheat sheet:** whatever its file in `content/tools/` says below
  the front matter.
- **New desktop icon:** add a line to `layouts/partials/desktop-items.html`. It also
  shows up in the Start menu, Explorer, Favorites and search. For new art, add a
  function to `scripts/win98/make_icons.py` and run it.
- **New DOS game:** install or unzip it into a folder, then
  `python3 scripts/win98/make_jsdos.py <folder> GAME.EXE static/dos/<name>.jsdos`
  and copy `content/games/doom.md`; it shows up in the Games folder and Start menu by itself.
  The `pad:` block in that file is the on-screen buttons phones get; the
  comment at the top of `layouts/games/dos.html` explains every setting.
- **New screen saver:** add it to `SAVERS` in `assets/js/savers.js` and an
  `<option>` to the Display dialog in `layouts/partials/dialogs.html`.
- **Desktop size:** the desktop is magnified on big monitors (see "desktop
  size" in `assets/css/win98.css` for the breakpoints); visitors can change it
  in Start > Settings > Display.
- **Change the wallpaper:** replace `assets/images/wallpaper.webp` (a PNG or JPG
  called `wallpaper` works too; delete the old one). It is centered, not stretched.
  Set `--desk` in `assets/css/win98.css` to its background colour.

## Third-party pieces

- `static/dos/emu/`: the js-dos "emulators" package (DOSBox as WebAssembly),
  GPL-2.0, with one small change described in its README.txt.
- `static/dos/*.jsdos`, `static/downloads/*.zip`: shareware releases of DOS
  games, redistributed as their publishers' shareware terms allow; each
  archive carries its own licence text.
