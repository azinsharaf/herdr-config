// hx-leader key table. Edit and save; the mod reloads.
// Entry:  key: ["label", "command", {args}]            runs a Herdr command
//         key: { group: "label", keys: { ... } }        nested menu
//         "1-9": { keys, label, cmd, args: (k) => ({}) }  a range of keys
const dir = (d) => ({ direction: d });

export default {
  h: ["pane left", "pane.go", dir("left")],
  j: ["pane down", "pane.go", dir("down")],
  k: ["pane up", "pane.go", dir("up")],
  l: ["pane right", "pane.go", dir("right")],

  s: ["split down", "pane.split", dir("down")],
  v: ["split right", "pane.split", dir("right")],
  x: ["close pane", "pane.close", {}],
  z: ["zoom pane", "pane.zoom", {}],

  c: ["new tab", "tab.new", {}],
  n: ["next tab", "tab.next", {}],
  p: ["prev tab", "tab.prev", {}],
  ",": ["rename tab", "tab.rename", {}],
  "1-9": { keys: "123456789", label: "go to tab", cmd: "tab.select", args: (k) => ({ index: Number(k) }) },

  r: { group: "resize", keys: {
    h: ["left", "pane.resize", dir("left")],
    j: ["down", "pane.resize", dir("down")],
    k: ["up", "pane.resize", dir("up")],
    l: ["right", "pane.resize", dir("right")],
  } },
  m: { group: "move pane", keys: {
    h: ["left", "pane.swap", dir("left")],
    j: ["down", "pane.swap", dir("down")],
    k: ["up", "pane.swap", dir("up")],
    l: ["right", "pane.swap", dir("right")],
  } },
  w: { group: "tab", keys: {
    c: ["new", "tab.new", {}],
    r: ["rename", "tab.rename", {}],
    x: ["close", "tab.close", {}],
    h: ["move left", "tab.move", { by: -1 }],
    l: ["move right", "tab.move", { by: 1 }],
  } },
  S: { group: "space", keys: {
    c: ["new", "space.new", {}],
    r: ["rename", "space.rename", {}],
    x: ["close", "space.close", {}],
    j: ["next", "space.next", {}],
    k: ["prev", "space.prev", {}],
  } },
  t: { group: "toggle", keys: {
    b: ["sidebar", "layout.toggle", { id: "sidebar" }],
    t: ["tab bar", "layout.toggle", { id: "tabs" }],
    p: ["files panel", "layout.toggle", { id: "panel" }],
  } },

  f: ["jump", "mod.open", { name: "picker" }], // becomes hx-jumper later
  "/": ["search", "terminal.search", {}],
  ":": ["palette", "app.palette", {}],
  a: ["send ctrl-a", "terminal.send_key", { keys: "ctrl-a" }],
  "?": ["help", "app.help", {}],
};
