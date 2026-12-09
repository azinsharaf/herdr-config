// hx-float: a floating terminal window (lazygit, yazi, a shell, anything).
// An invisible launcher: starts the program (or finds the one it started last time),
// shows it with Herdr's terminal peek, then closes itself. Closing the peek (the x) leaves the
// program running, so the next key press brings the same session back; set "persist": false
// on an app to start it fresh every time.
import { View, div } from "gpui-kit";
import { props, closeOverlay, openOverlay, hc, run, notify, focused, readTextFile, appHome } from "herdr";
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
    cx.spawn(async (cx) => this.launch(p, cx));
  }

  async launch(p, cx) {
    const self = props().overlay;
    try {
      const u = await userConfig();
      const cfg = { ...config, ...u, apps: { ...config.apps, ...(u.apps ?? {}) } };
      const app = cfg.apps[p.app];
      if (!app) throw new Error(`no app "${p.app}" in hx_float.apps (props: ${JSON.stringify(p)})`);
      const cwd = app.cwd ?? focused()?.cwd ?? undefined;
      const name = `hx-float-${p.app}`.slice(0, 32);
      let terminal = await this.existing(name);
      if (terminal && app.persist === false) {
        await hc(["kill", terminal]);
        terminal = null;
      }
      if (!terminal) {
        const args = ["run", "--json", "--bg", "--no-parent", "--name", name, ...(cwd ? ["--cwd", cwd] : []), ...(app.argv.length ? ["--", ...app.argv] : [])];
        const r = await hc(args);
        if (r.code !== 0) throw new Error((r.stderr || r.stdout || "hc run failed").trim().split("\n")[0]);
        terminal = JSON.parse(r.stdout).address;
      }
      // Peek is Herdr's own overlay for a terminal: it takes the keyboard and has a close button.
      // A terminal started a moment ago isn't known to the app yet: peek only works once it is.
      await cx.sleep(500);
      if ((app.engine ?? cfg.engine) === "dialog") {
        // Our own dialog: width/height are yours to set. Just the terminal, so it is what gets the keys.
        // Close it by clicking outside; the program keeps running for next time.
        openOverlay({
          kind: "dialog",
          frame: "none",
          width: app.width ?? cfg.width,
          height: app.height ?? cfg.height,
          layout: { type: "block", border: { width: 1, color: "accent" }, content: { terminal } },
        });
      } else {
        run("terminal.peek", { terminal });
      }
      await cx.sleep(200);
    } catch (e) {
      notify({ title: "Float failed", body: String(e.message ?? e), level: "error" });
    }
    closeOverlay(self);
  }

  // The address of a live terminal already running under this name (the app's previous float), or null.
  async existing(name) {
    const r = await hc(["ls", "--json"]);
    if (r.code !== 0) return null;
    return JSON.parse(r.stdout).terminals.find((t) => t.name === name && t.state === "live")?.address ?? null;
  }

  render() {
    return div();
  }
}
