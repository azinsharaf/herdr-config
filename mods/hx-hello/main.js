import { View, div } from "gpui-kit";
import { theme } from "herdr";

export default class Hello extends View {
  render() {
    const t = theme();
    return div().size_full().bg(t.surface).text_color(t.foreground).p(16).child("hello v8");
  }
}
