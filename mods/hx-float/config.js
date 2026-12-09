// hx-float DEFAULTS. Don't edit: updates overwrite this file.
// Override in settings.json:
//   "hx_float": { "width": 0.9, "apps": { "btop": { "argv": ["btop"], "title": "btop" } } }
// Open an app with a key in keys.json, e.g. "o b": "hx-float.btop" (in "mod:hx-leader-keys").
export default {
  apps: {
    lazygit: { argv: ["lazygit"], title: "lazygit" },
    yazi: { argv: ["yazi"], title: "yazi" },
    shell: { argv: [], title: "shell" },     // empty argv: your default shell
  },
  // per app you can also set: cwd (default: the focused pane's folder) and
  // persist: false (start it fresh every time; default: reuse the running one)
};
