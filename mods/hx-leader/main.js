import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, settings, appHome, readTextFile, keys, commands, run, openOverlay } from "herdr";

// Bindings live in keys.json under this section. The mod name is deliberately one that
// never has the keyboard, so Herdr stores and lists them but never runs them itself:
// this mod runs them (that is what lets it close the menu afterwards).
const SECTION = "mod:hx-leader-keys";
import config from "./config.js";
import LABELS from "./labels.js";

// Opens a floating terminal (mods/hx-float): an invisible launcher starts the program and the window.
function openFloat(app) {
  openOverlay({ mod: "hx-float", kind: "popup", frame: "none", width: 2, height: 2, at: { x: 0, y: 0 }, props: { app } });
}

export default class Leader extends View {
  init(_props, cx) {
    this.path = []; // open groups, e.g. ["t"]
    this.cfg = { ...config };      // defaults from config.js, overridden by settings.json
    this.labels = { order: LABELS.order, groups: { ...LABELS.groups }, actions: { ...LABELS.actions } };
    this.winH = 0; // window height in design px; 0 until window.json is read
    cx.spawn(async (cx) => {
      try {
        const w = JSON.parse(await readTextFile(appHome() + "/window.json"));
        const dpi = this.cfg.dpi || 1;
        this.winH = w.bounds[3] / (settings().zoom || 1) / dpi;
      } catch {}
      try {
        // User choices: settings.json -> "hx_leader": { "position": "right", "labels": { "actions": {...}, "groups": {...} } }
        const u = JSON.parse(await readTextFile(appHome() + "/settings.json")).hx_leader ?? {};
        const { labels, ...rest } = u;
        Object.assign(this.cfg, rest);
        if (labels?.order) this.labels.order = labels.order;
        if (labels?.groups) Object.assign(this.labels.groups, labels.groups);
        if (labels?.actions) Object.assign(this.labels.actions, labels.actions);
        if (rest.dpi) this.winH = this.winH * (config.dpi || 1) / rest.dpi;
      } catch {}
      // Quick key sequences finish before the box is shown; the keys still work meanwhile.
      cx.timer.after(this.cfg.delay ?? 0, () => { this.ready = true; cx.notify(); });
      cx.notify();
    });
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.timer.after(150, () => this.handle.focus());
  }

  close() {
    closeOverlay(props().overlay);
  }

  // Bindings of this mod's section in keys.json, as token lists: "t b" -> ["t","b"].
  bindings() {
    return keys().filter((b) => b.section === SECTION).map((b) => ({ toks: b.keys.split(/\s+/), action: b.action }));
  }

  // The entries at the current level: leaves and groups, collapsing 1..9 style runs.
  entries() {
    const n = this.path.length;
    const here = this.bindings().filter((b) => b.toks.length > n && this.path.every((p, i) => b.toks[i] === p));
    const seen = new Map();
    for (const b of here) {
      const tok = b.toks[n];
      if (b.toks.length === n + 1) seen.set(tok, { tok, action: b.action });
      else if (!seen.has(tok)) seen.set(tok, { tok, group: true });
    }
    const out = [...seen.values()];
    // collapse digit runs with the same command: tab.select:1..9 -> "1-9"
    const digits = out.filter((e) => !e.group && /^\d$/.test(e.tok) && /^(.*):\d$/.test(e.action));
    if (digits.length > 1) {
      const base = digits[0].action.replace(/:\d$/, "");
      if (digits.every((d) => d.action.replace(/:\d$/, "") === base)) {
        const toks = digits.map((d) => d.tok).sort();
        const first = out.indexOf(digits[0]);
        const rest = out.filter((e) => !digits.includes(e));
        rest.splice(Math.min(first, rest.length), 0, { tok: `${toks[0]}-${toks[toks.length - 1]}`, label: `go to ${base.split(".")[0]}`, range: toks, actions: Object.fromEntries(digits.map((d) => [d.tok, d.action])) });
        return this.sorted([...rest.filter((e) => !e.group), ...rest.filter((e) => e.group)]);
      }
    }
    return this.sorted([...out.filter((e) => !e.group), ...out.filter((e) => e.group)]);
  }

  // Top level follows labels.order (keys.json order is alphabetical); deeper levels keep keys, then groups.
  sorted(list) {
    if (this.path.length) return list;
    const order = this.labels.order ?? [];
    const rank = (e) => { const i = order.indexOf(e.tok); return i < 0 ? order.length : i; };
    return list.map((e, i) => [e, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([e]) => e);
  }

  prettyKey(tok) {
    if (tok === "space") return "SPC";
    const m = tok.match(/^shift-(.)$/);
    return m ? m[1].toUpperCase() : tok;
  }

  press(e, cx) {
    const ks = e.keystroke;
    if (ks === "escape") {
      cx.stop_propagation();
      return this.close();
    }
    if (ks === "backspace") {
      cx.stop_propagation();
      if (!this.path.length) return this.close();
      this.path.pop(); // one level back
      return cx.notify();
    }
    const hit = this.entries().find((x) => x.tok === ks || (x.range && x.range.includes(ks)));
    if (!hit) return cx.stop_propagation(); // not bound here: swallow it
    if (hit.group) {
      this.path.push(ks);
      return cx.notify();
    }
    this.close();
    this.exec(hit.action ?? hit.actions?.[ks]);
  }

  // "pane.go:left" -> run("pane.go", { direction: "left" }): the value fills the first argument.
  // Extra arguments follow a "|": "pane.resize:left|px=100".
  exec(action) {
    if (!action) return;
    if (action.startsWith("hx-float.")) return openFloat(action.slice(9)); // a floating terminal, see hx-float
    const i = action.indexOf(":");
    const name = i < 0 ? action : action.slice(0, i);
    if (i < 0) return run(name, {});
    const arg = commands().find((c) => c.name === name)?.args[0]?.name;
    if (!arg) return;
    const [first, ...extra] = action.slice(i + 1).split("|");
    const num = (v) => (/^-?\d+$/.test(v) ? Number(v) : v);
    const args = { [arg]: ["index", "px", "by", "lines", "pages"].includes(arg) ? num(first) : first };
    for (const kv of extra) {
      const [k, ...v] = kv.split("=");
      args[k] = num(v.join("="));
    }
    run(name, args);
  }

  rows(t) {
    return this.entries().map((x) => {
      const g = x.group;
      const label = g ? "+" + (this.labels.groups[[...this.path, x.tok].join(" ")] ?? "group") : x.label ?? this.labels.actions[x.action] ?? (x.action.startsWith("hx-float.") ? x.action.slice(9) : x.action);
      return h_flex().gap(10)
        .child(div().w(34).text_color(g ? t.ansi5 : t.accent).font_semibold().child(this.prettyKey(x.tok)))
        .child(div().text_color(g ? t.ansi5 : t.foreground).child(label));
    });
  }

  render() {
    const t = theme();
    const { position, margin, width } = this.cfg;
    const box = v_flex()
      .w(width)
      .p(12)
      .gap(3)
      .bg(t.popover)
      .border_1()
      .border_color(t.accent)
      .text_size(13)
      .child(div().text_color(t.dim).text_size(11).child(["ctrl-a", ...this.path.map((p) => this.prettyKey(p))].join("  ")))
      .children(this.rows(t));

    // The overlay fills the window and is transparent; the box is placed inside it.
    const root = v_flex()
      .id("hx-leader")
      .track_focus(this.handle)
      .w_full()
      .h(this.winH || 10)
      .p(margin)
      .on_key_down((e, cx) => this.press(e, cx));
    if (position === "bottom-right") return root.items_end().justify_end().when(this.ready, el => el.child(box));
    if (position === "right") return root.items_end().justify_center().when(this.ready, el => el.child(box));
    if (position === "center") return root.items_center().justify_center().when(this.ready, el => el.child(box));
    return root.items_center().justify_end().when(this.ready, el => el.child(box));
  }
}
