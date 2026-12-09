// hx-float: a floating terminal window (lazygit, yazi, a shell, anything).
// Two roles, chosen by props.role:
//   (none)  launcher: starts the program, opens the window, then closes itself.
//   "bar"   the window's title bar: name, drag handle, close button.
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, props, closeOverlay, openOverlay, hc, run, notify, focused, readTextFile, appHome } from "herdr";
import config from "./config.js";

async function userConfig() {
  try {
    return JSON.parse(await readTextFile(appHome() + "/settings.json")).hx_float ?? {};
  } catch {
    return {};
  }
}

export default class Float extends View {
  init(_props, cx) {
    const p = props() ?? {}; // this copy's props (the init argument isn't reliable here)
    this.role = p.role ?? "launcher";
    this.terminal = p.terminal ?? null;
    if (this.role === "launcher") cx.spawn(async (cx) => this.launch(p, cx));
  }

  async launch(p, cx) {
    const self = props().overlay;
    try {
      const u = await userConfig();
      const cfg = { ...config, ...u, apps: { ...config.apps, ...(u.apps ?? {}) } };
      const app = cfg.apps[p.app];
      if (!app) throw new Error(`no app "${p.app}" in hx_float.apps (props: ${JSON.stringify(p)})`);
      const cwd = app.cwd ?? focused()?.cwd ?? undefined;
      const args = ["run", "--json", "--bg", "--no-parent", ...(cwd ? ["--cwd", cwd] : []), ...(app.argv.length ? ["--", ...app.argv] : [])];
      const r = await hc(args);
      if (r.code !== 0) throw new Error((r.stderr || r.stdout || "hc run failed").trim().split("\n")[0]);
      const terminal = JSON.parse(r.stdout).address;
      openOverlay({
        kind: "window",
        frame: "none",
        width: app.width ?? cfg.width,
        height: app.height ?? cfg.height,
        layout: {
          type: "column",
          border: { width: 1, color: "accent" },
          children: [
            { type: "block", size: { px: 26 }, content: { mod: "hx-float", props: { role: "bar", terminal, title: app.title ?? p.app } } },
            { type: "block", content: { terminal } },
          ],
        },
      });
      // A window doesn't take the keyboard when it opens: hand it to the terminal.
      for (const ms of [150, 400]) {
        await cx.sleep(ms);
        run("pane.focus", { terminal });
      }
    } catch (e) {
      notify({ title: "Float failed", body: String(e.message ?? e), level: "error" });
    }
    closeOverlay(self);
  }

  async close(cx) {
    // The window is going away: end its program too.
    if (this.role === "bar" && this.terminal) run("terminal.kill", { terminal: this.terminal });
  }

  render() {
    if (this.role !== "bar") return div();
    const t = theme();
    const p = props() ?? {};
    return h_flex().size_full().px(8).gap(8).items_center().bg(t.chrome).text_size(12)
      .child(div().text_color(t.accent).child("▪"))
      .child(div().flex_1().truncate().text_color(t.foreground).child(p.title ?? "float"))
      .child(div().id("hx-float-close").px(8).py(2).text_color(t.dim).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click(() => closeOverlay(props().overlay))
        .child("✕"));
  }
}
