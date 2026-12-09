// hx-jumper: one search box for everything: spaces, tabs, panes, agents, panels,
// layouts and commands. Telescope-like: square, monospace, keyboard first.
import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { agents, spaces, panes, layouts, commands, keys, run, openOverlay, theme, settings, props, closeOverlay, appHome, readTextFile } from "herdr";
import config from "./config.js";

const ORDER = ["space", "tab", "agent", "pane", "panel", "layout", "cmd"];

// Every thing you can jump to, rebuilt on each render (cheap, always current).
function items() {
  const out = [];
  const tabOf = {};
  for (const s of spaces()) {
    out.push({ kind: "space", label: s.name, detail: [s.branch, s.machine].filter(Boolean).join("  "), here: s.active, acts: [["space.select", { id: s.id }]] });
    for (const t of s.tabs) {
      tabOf[t.id] = `${s.name} / ${t.name}`;
      out.push({ kind: "tab", label: `${s.name} / ${t.name}`, detail: t.status ?? "", here: s.active && t.active, acts: [["tab.select", { id: t.id }]] });
    }
  }
  for (const a of agents()) {
    out.push({ kind: "agent", label: `${a.program?.name ?? a.app ?? "agent"}  ${a.title ?? ""}`.trim(), detail: `${a.space_name} / ${a.tab_name}  ${a.status}`, acts: [["agent.focus", { terminal: a.address }]] });
  }
  for (const p of panes()) {
    out.push({ kind: "pane", label: `${p.name ?? p.title}`, detail: `${tabOf[p.tab] ?? ""}  ${p.cwd ?? ""}`.trim(), here: p.focused, acts: [["pane.focus", { pane: p.pane }]] });
  }
  out.push({ kind: "panel", label: "files panel", detail: "show", acts: [["layout.select", { stack: "panel-body", child: "files" }], ["layout.show", { id: "panel" }]] });
  out.push({ kind: "panel", label: "changes panel", detail: "show", acts: [["layout.select", { stack: "panel-body", child: "changes" }], ["layout.show", { id: "panel" }]] });
  for (const [id, name] of [["panel", "panel"], ["sidebar", "sidebar"], ["tabs", "tab bar"]]) {
    out.push({ kind: "panel", label: `toggle ${name}`, detail: "", acts: [["layout.toggle", { id }]] });
  }
  for (const n of layouts()) out.push({ kind: "layout", label: n, detail: "switch layout", acts: [["layout.switch", { name: n }]] });
  const cmds = commands();
  const have = new Set();
  // Everything bound in keys.json, with arguments ("pane.split right"), showing its key.
  const bound = new Map();
  for (const b of keys()) {
    const act = parseAction(b.action, cmds);
    if (!act) continue;
    if (!bound.has(b.action)) bound.set(b.action, { act, chords: [] });
    bound.get(b.action).chords.push((b.section === "mod:hx-leader-keys" ? "ctrl-a " : "") + b.keys);
  }
  for (const [action, { act, chords }] of bound) {
    have.add(action);
    out.push({ kind: "cmd", label: action.replace(":", " "), detail: chords.slice(0, 2).join("  "), acts: [act] });
  }
  // Every command that needs no arguments.
  for (const c of cmds) {
    if (have.has(c.name) || c.args.some((a) => a.required)) continue;
    out.push({ kind: "cmd", label: c.name, detail: c.about ?? "", acts: [[c.name, {}]] });
  }
  return out;
}

// "pane.split:right" -> ["pane.split", { direction: "right" }]; null if it isn't an app command.
function parseAction(action, cmds) {
  if (action.startsWith("hx-float.")) return ["@float", { app: action.slice(9) }];
  const i = action.indexOf(":");
  const name = i < 0 ? action : action.slice(0, i);
  const c = cmds.find((x) => x.name === name);
  if (!c) return null;
  if (i < 0) return c.args.some((a) => a.required) ? null : [name, {}];
  const arg = c.args[0]?.name;
  if (!arg) return null;
  const [first, ...extra] = action.slice(i + 1).split("|");
  const num = (v) => (/^-?\d+$/.test(v) ? Number(v) : v);
  const args = { [arg]: ["index", "px", "by", "lines", "pages"].includes(arg) ? num(first) : first };
  for (const kv of extra) {
    const [k, ...v] = kv.split("=");
    args[k] = num(v.join("="));
  }
  return [name, args];
}

// Each space-separated word must match: a substring scores best (earlier is better),
// otherwise the letters in order ("tbn" finds "tab new") score low. No match: -1.
function score(item, query) {
  const hay = `${item.kind} ${item.label} ${item.detail}`.toLowerCase();
  let total = 0;
  for (const w of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    const i = hay.indexOf(w);
    if (i >= 0) total += 100 - Math.min(i, 90) + (item.label.toLowerCase().startsWith(w) ? 30 : 0);
    else {
      let at = 0;
      for (const ch of w) { at = hay.indexOf(ch, at); if (at < 0) return -1; at++; }
      total += 10;
    }
  }
  return total;
}

export default class Jumper extends View {
  init(_props, cx) {
    this.cfg = { ...config };
    this.query = "";
    this.at = 0;
    this.mode = this.cfg.modal === false ? "insert" : (this.cfg.start ?? "insert"); // vim: "insert" types, "normal" moves
    this.pending = ""; // first key of a two-key motion (gg)
    this.input = InputState.new({ placeholder: "jump to a space, tab, pane, agent, panel, layout or command" });
    this.input.on("change", (_e, cx) => { this.query = this.input.value(); this.at = 0; cx.notify(); });
    this.input.on("submit", () => this.go(this.results()[this.at]));
    this.focusMode();
    cx.timer.after(300, () => this.focusMode());
    this.handle = cx.focus_handle();
    cx.spawn(async (cx) => {
      try {
        const u = JSON.parse(await readTextFile(appHome() + "/settings.json")).hx_jumper ?? {};
        Object.assign(this.cfg, u);
      } catch {}
      cx.notify();
    });
  }

  focusMode() {
    if (this.mode === "insert") this.input.focus();
    else { this.input.blur(); this.handle.focus(); }
  }

  setMode(mode, cx) {
    this.mode = mode;
    this.pending = "";
    this.focusMode();
    cx.notify();
  }

  close() {
    closeOverlay(props().overlay);
  }

  results() {
    const hide = new Set(this.cfg.hide);
    const list = items().filter((i) => !(i.kind === "cmd" && hide.has(i.label)));
    if (!this.query.trim()) return list.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || (b.here ? 1 : 0) - (a.here ? 1 : 0));
    return list
      .map((i) => [i, score(i, this.query)])
      .filter(([, s]) => s >= 0)
      .sort((a, b) => b[1] - a[1] || ORDER.indexOf(a[0].kind) - ORDER.indexOf(b[0].kind))
      .map(([i]) => i);
  }

  go(item) {
    if (!item) return;
    this.close();
    for (const [name, args] of item.acts) {
      if (name === "@float") openOverlay({ mod: "hx-float", kind: "popup", frame: "none", width: 2, height: 2, at: { x: 0, y: 0 }, props: { app: args.app } });
      else run(name, args);
    }
  }

  render() {
    const t = theme();
    const mono = settings().font_family;
    const res = this.results();
    this.at = Math.max(0, Math.min(this.at, res.length - 1));
    const rows = this.cfg.rows;
    const top = Math.max(0, Math.min(this.at - Math.floor(rows / 2), res.length - rows));
    const shown = res.slice(top, top + rows);
    const color = { space: t.ansi4, tab: t.ansi6, agent: t.ansi5, pane: t.ansi2, panel: t.ansi3, layout: t.ansi1, cmd: t.muted };

    const row = (it, i) => {
      const on = top + i === this.at;
      return h_flex().id(`hj-${top + i}`).h(26).px(8).gap(10).items_center()
        .when(on, (el) => el.bg(t.selected))
        .hover((s) => s.bg(t.hover))
        .on_click(() => this.go(it))
        .child(div().w(8).text_color(t.accent).child(on ? "▌" : ""))
        .child(div().w(64).text_size(11).text_color(color[it.kind] ?? t.dim).child(it.kind))
        .child(div().text_color(it.here ? t.accent : t.foreground).truncate().child(it.label))
        .child(div().flex_1().truncate().text_size(11).text_color(t.dim).child(it.detail ?? ""));
    };

    return v_flex()
      .id("hx-jumper")
      .track_focus(this.handle)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()) // a window drags on any press; this stays put
      .w_full()
      .bg(t.popover)
      .border_1()
      .border_color(t.accent)
      .text_size(13)
      .when(!!mono, (el) => el.font_family(mono))
      .on_key_down((e, cx) => {
        const k = e.keystroke;
        const last = res.length - 1;
        const half = Math.max(1, Math.floor(rows / 2));
        const move = (to) => { this.at = Math.max(0, Math.min(to, last)); cx.stop_propagation(); cx.notify(); };
        // Works in both modes.
        if (k === "down" || k === "ctrl-n" || k === "ctrl-j") return move(this.at + 1);
        if (k === "up" || k === "ctrl-p" || k === "ctrl-k") return move(this.at - 1);
        if (k === "ctrl-d") return move(this.at + half);
        if (k === "ctrl-u") return move(this.at - half);
        if (this.mode === "insert") {
          if (k !== "escape") return;
          cx.stop_propagation();
          if (this.cfg.modal === false) return this.close();
          return this.setMode("normal", cx);
        }
        // Normal mode: the keyboard moves, nothing types.
        cx.stop_propagation();
        const pending = this.pending;
        this.pending = "";
        if (k === "escape" || k === "q") return this.close();
        if (k === "enter") return this.go(res[this.at]);
        if (k === "j") return move(this.at + 1);
        if (k === "k") return move(this.at - 1);
        if (k === "shift-g") return move(last);
        if (k === "g") {
          if (pending === "g") return move(0);
          this.pending = "g";
          return cx.notify();
        }
        if (k === "i" || k === "a" || k === "/") return this.setMode("insert", cx);
        if (k === "shift-i" || k === "shift-a") return this.setMode("insert", cx);
        cx.notify();
      })
      .child(
        h_flex().h(34).px(10).gap(8).items_center().border_b(1).border_color(t.border)
          .child(div().text_color(this.mode === "insert" ? t.accent : t.ansi3).font_semibold().child(this.mode === "insert" ? "❯" : "▪"))
          .child(Input.new(this.input).flex_1().h_full().text_color(t.foreground))
          .child(div().text_size(11).text_color(this.mode === "insert" ? t.dim : t.ansi3).child(`${this.mode === "insert" ? "INSERT" : "NORMAL"}${this.pending ? " " + this.pending : ""}  ${res.length ? this.at + 1 : 0}/${res.length}`)))
      .child(v_flex().py(4).h(rows * 26 + 8).children(shown.length ? shown.map(row) : [div().px(12).py(6).text_color(t.dim).child("no matches")]))
      .child(h_flex().h(24).px(10).gap(16).items_center().border_t(1).border_color(t.border).text_size(11).text_color(t.dim)
        .child(this.mode === "insert" ? "ctrl-j/k move" : "j/k gg G ctrl-d/u move").child("⏎ go").child(this.mode === "insert" ? "esc normal" : "i search  esc/q close"));
  }
}
