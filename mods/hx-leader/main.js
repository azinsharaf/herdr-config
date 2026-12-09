import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, run, props, closeOverlay, settings, appHome, readTextFile } from "herdr";
import config from "./config.js";
import KEYMAP from "./keymap.js";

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

  level() {
    let node = KEYMAP;
    for (const k of this.path) node = node[k].keys;
    return node;
  }

  // Resolve a pressed character in the current level: [entry, argsKey] or null.
  find(ch) {
    const lvl = this.level();
    if (lvl[ch]) return [lvl[ch], ch];
    for (const [k, v] of Object.entries(lvl)) if (v.keys && typeof v.keys === "string" && v.keys.includes(ch)) return [v, ch];
    return null;
  }

  press(e, cx) {
    cx.stop_propagation();
    if (e.key === "escape") return this.close();
    if (e.key === "backspace") {
      if (this.path.length) { this.path.pop(); cx.notify(); } else this.close();
      return;
    }
    if (e.modifiers.control || e.modifiers.alt) return;
    const ch = e.key_char && e.key_char.length === 1 ? e.key_char : e.key;
    const hit = this.find(ch);
    if (!hit) return;
    const [ent, k] = hit;
    if (ent.group) { this.path.push(k); cx.notify(); return; }
    this.close();
    if (Array.isArray(ent)) run(ent[1], ent[2]);
    else run(ent.cmd, ent.args(k));
  }

  rows(t) {
    const out = [];
    const entries = Object.entries(this.level());
    const sorted = [...entries.filter(([, v]) => !v.group), ...entries.filter(([, v]) => v.group)];
    for (const [k, v] of sorted) {
      const key = k;
      const label = v.group ? `+${v.group}` : Array.isArray(v) ? v[0] : v.label;
      out.push(h_flex().gap(10)
        .child(div().w(34).text_color(v.group ? t.ansi5 : t.accent).font_semibold().child(key))
        .child(div().text_color(v.group ? t.ansi5 : t.foreground).child(label)));
    }
    return out;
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
      .child(div().text_color(t.dim).text_size(11).child(["ctrl-a", ...this.path].join("  ")))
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
