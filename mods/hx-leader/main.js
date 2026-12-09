import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, settings, appHome, readTextFile, keys } from "herdr";
import config from "./config.js";
import LABELS from "./labels.js";

export default class Leader extends View {
  init(_props, cx) {
    this.path = []; // open groups, e.g. ["t"]
    this.winH = 0; // window height in design px; 0 until window.json is read
    cx.spawn(async (cx) => {
      try {
        const w = JSON.parse(await readTextFile(appHome() + "/window.json"));
        this.winH = w.bounds[3] / (settings().zoom || 1) / (config.dpi || 1);
      } catch {}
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
    return keys().filter((b) => b.section === "mod:hx-leader").map((b) => ({ toks: b.keys.split(/\s+/), action: b.action }));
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
        rest.splice(Math.min(first, rest.length), 0, { tok: `${toks[0]}-${toks[toks.length - 1]}`, label: `go to ${base.split(".")[0]}`, range: toks });
        return [...rest.filter((e) => !e.group), ...rest.filter((e) => e.group)];
      }
    }
    return [...out.filter((e) => !e.group), ...out.filter((e) => e.group)];
  }

  prettyKey(tok) {
    const m = tok.match(/^shift-(.)$/);
    return m ? m[1].toUpperCase() : tok;
  }

  press(e, cx) {
    const ks = e.keystroke;
    if (ks === "escape" || ks === "backspace") {
      cx.stop_propagation();
      return this.close();
    }
    const hit = this.entries().find((x) => x.tok === ks || (x.range && x.range.includes(ks)));
    if (!hit) return cx.stop_propagation(); // not bound here: swallow it
    if (hit.group) {
      this.path.push(ks); // keys.json's own sequence handling carries on from here
      return cx.notify();
    }
    // A complete binding: keys.json runs it natively (we don't stop the key). Close just after.
    cx.timer.after(60, () => this.close());
  }

  rows(t) {
    return this.entries().map((x) => {
      const g = x.group;
      const label = g ? "+" + (LABELS.groups[[...this.path, x.tok].join(" ")] ?? "group") : x.label ?? LABELS.actions[x.action] ?? x.action;
      return h_flex().gap(10)
        .child(div().w(34).text_color(g ? t.ansi5 : t.accent).font_semibold().child(this.prettyKey(x.tok)))
        .child(div().text_color(g ? t.ansi5 : t.foreground).child(label));
    });
  }

  render() {
    const t = theme();
    const { position, margin, width } = config;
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
    if (position === "bottom-right") return root.items_end().justify_end().child(box);
    if (position === "right") return root.items_end().justify_center().child(box);
    if (position === "center") return root.items_center().justify_center().child(box);
    return root.items_center().justify_end().child(box);
  }
}
