// hx-leader DEFAULTS. Don't edit this file: updates overwrite it.
// Override any value in settings.json: "hx_leader": { "position": "right", "width": 420 }
export default {
  // "bottom" (centered at the bottom, like tmux/which-key.nvim),
  // "bottom-right" (bottom right corner, like LazyVim's which-key),
  // "right" (one column on the right edge, like LazyVim), or "center".
  position: "bottom-right",
  margin: 24,   // px from the window edge
  dpi: 1,       // OS display scale (1, 1.25, 1.5, 2) if the bottom edge is off
  width: 360,   // px, box width
  delay: 300,  // ms after ctrl-a before the box shows; keys typed before that still work
};
