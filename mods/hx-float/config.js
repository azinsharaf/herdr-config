// hx-float DEFAULTS. Don't edit: updates overwrite this file.
// Override in settings.json:
//   "hx_float": { "width": 0.9, "apps": { "btop": { "argv": ["btop"], "title": "btop" } } }
// Open an app with a key in keys.json, e.g. "o b": "hx-float.btop" (in "mod:hx-leader-keys").
export default {
  width: 0.85,    // share of the window (0..1), or px if > 1
  height: 0.85,
  apps: {
    lazygit: { argv: ["lazygit"], title: "lazygit" },
    yazi: { argv: ["yazi"], title: "yazi" },
    shell: { argv: [], title: "shell" },     // empty argv: your default shell
  },
  // per app you can also set: width, height, cwd ("~/notes"; default: the focused pane's folder)
};
