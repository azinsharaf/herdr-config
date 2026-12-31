# herdr-config

Personal config for the Herdr desktop app: a square layout and a tmux/vim style
leader key menu. Works on Windows and Linux.

## Install
1. Copy `mods/*`, `layouts/*`, `themes/*` and `backgrounds/*` into `~/.config/herdr-app/` (or run `sync.ps1` / `sync.zsh`).
2. Merge `config/keys.leader.json` into `keys.json` and `config/settings.leader.json` into `settings.json`.

## Configure (nothing here is overwritten by updates)
- **Layout `hx-square`:** Settings > Look (Pane gaps, Tab bar, ...).
- **See-through panes:** `terminal_opacity` in `layouts/hx-square.json` (0..1, lower = more see-through). A Backdrop (Settings > Look) must be on to show anything.
- **Wallpaper:** replace `backgrounds/wallpaper.jpg` (and `wallpaper-blur.jpg` for the Blurred backdrop), then sync.
- **Menu keys:** `keys.json`, section `"mod:hx-leader-keys"`. Add a line, it shows in the menu.
- **Menu, jumper and float settings:** `settings.json` (`hx_leader`, `hx_jumper`, `hx_float`; see `config/settings.leader.json`). Example:
  ```json
  { "hx_leader": {
      "position": "bottom-right",
      "margin": 24, "width": 360, "dpi": 1,
      "labels": { "actions": { "pane.go:left": "go left" }, "groups": { "u": "ui" } } } }
  ```
  `position`: `bottom-right`, `bottom`, `right`, `center`.

Defaults live in `mods/hx-leader/config.js` and `labels.js`: don't edit those.

## Develop
`pwsh ./sync.ps1 -Watch` (Windows) or `./sync.zsh --watch` (Linux) copies changes into Herdr.
Junctions/symlinks don't trigger hot reload; copying does.
