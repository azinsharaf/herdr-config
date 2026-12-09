import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, run, props, closeOverlay, settings, appHome, readTextFile } from "herdr";
import config from "./config.js";

// Prototype keymap: key -> [label, command, args]
const KEYS = {
  h: ["pane left", "pane.go", { direction: "left" }],
  l: ["pane right", "pane.go", { direction: "right" }],
  "?": ["help", "app.help", {}],
};

export default class Leader extends View {
  init(_props, cx) {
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

  render() {
    const t = theme();
    const { position, margin, width } = config;
    const box = v_flex()
      .w(width)
      .p(12)
      .gap(4)
      .bg(t.popover)
      .border_1()
      .border_color(t.accent)
      .text_size(13)
      .child(div().text_color(t.dim).text_size(11).child("ctrl-a"))
      .children(Object.entries(KEYS).map(([k, v]) =>
        h_flex().gap(10)
          .child(div().w(24).text_color(t.accent).font_semibold().child(k))
          .child(div().text_color(t.foreground).child(v[0]))));

    // The overlay fills the window and is transparent; the box is placed inside it.
    const root = v_flex()
      .id("hx-leader")
      .track_focus(this.handle)
      .w_full()
      .h(this.winH || 10)
      .p(margin)
      .on_key_down((e, cx) => {
        const k = e.key;
        cx.stop_propagation();
        if (k === "escape") return this.close();
        const hit = KEYS[k];
        if (!hit || e.modifiers.control || e.modifiers.alt) return;
        this.close();
        run(hit[1], hit[2]);
      });
    if (position === "bottom-right") return root.items_end().justify_end().child(box);
    if (position === "right") return root.items_end().justify_center().child(box);
    if (position === "center") return root.items_center().justify_center().child(box);
    return root.items_center().justify_end().child(box);
  }
}
