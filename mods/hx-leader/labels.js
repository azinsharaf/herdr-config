// Labels for the which-key menu. The keys themselves live in keys.json
// under "mod:hx-leader" (see config/keys.leader.json in the repo).
// group: the key path -> name.  action: the keys.json action -> label.
// Anything not listed shows its raw action, so a new binding still appears.
export default {
  groups: {
    r: "resize",
    m: "move pane",
    w: "tab",
    "shift-s": "space",
    t: "toggle",
  },
  actions: {
    "pane.go:left": "pane left", "pane.go:down": "pane down", "pane.go:up": "pane up", "pane.go:right": "pane right",
    "pane.split:down": "split down", "pane.split:right": "split right",
    "pane.close": "close pane", "pane.zoom": "zoom pane",
    "tab.new": "new tab", "tab.next": "next tab", "tab.prev": "prev tab", "tab.rename": "rename tab", "tab.close": "close tab",
    "terminal.search": "search", "app.palette": "palette", "app.help": "help",
    "terminal.send_key:ctrl-a": "send ctrl-a", "mod.open:hx-jumper": "jump",
    "pane.resize:left": "left", "pane.resize:down": "down", "pane.resize:up": "up", "pane.resize:right": "right",
    "pane.swap:left": "left", "pane.swap:down": "down", "pane.swap:up": "up", "pane.swap:right": "right",
    "space.new": "new", "space.rename": "rename", "space.close": "close", "space.next": "next", "space.prev": "prev",
    "layout.toggle:sidebar": "sidebar", "layout.toggle:tabs": "tab bar", "layout.toggle:panel": "files panel",
  },
};
