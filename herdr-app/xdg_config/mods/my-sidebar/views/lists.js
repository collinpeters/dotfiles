// The spaces list: each space one row with its tabs' programs and agents' status at the right.
// Next-agent keys follow the list.
import { v_flex } from "gpui-base";
import { agents, panes, theme, setAgentOrder } from "herdr";
import { Spaces } from "./spaces.js";
import { spaceTabs } from "./space-tabs.js";
import { TEXT } from "./ui.js";

export class Lists {
  init(props, cx) {
    this.spaces = new Spaces();
    this.spaces.init(props, cx);
  }

  render() {
    const t = theme();
    const collapsed = this.spaces.collapsed();
    const all = agents();

    // Next-agent keys follow each space's agents in the list's order, in pane order, so
    // rows don't move as their state changes.
    const order = [];
    for (const r of this.spaces.ordered()) {
      if (!r.w) continue;
      order.push(...all.filter((a) => a.space === r.w.id).map((a) => a.address));
    }
    setAgentOrder(order);

    // The rail has no room for the tree or the tabs. Otherwise a project's spaces hang from
    // its line, and each space shows its tabs at the right, the shown one too, since only one
    // of its tabs is on screen.
    this.spaces.rails = !collapsed;
    const paneList = panes();
    this.spaces.tail = collapsed ? null : (w) => spaceTabs(w, all, paneList, t);
    return v_flex()
      .id("better-sidebar-lists")
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .text_size(TEXT.body)
      .on_size_change((size, cx) => this.spaces.resized(size, cx))
      .child(this.spaces.header(t, collapsed))
      .child(this.spaces.body(t, collapsed));
  }
}
