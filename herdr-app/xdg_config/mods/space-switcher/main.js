// Switch between open spaces, on this computer and every connected machine. Type to
// filter by space name, repository, branch, folder or machine; ↑/↓ (or ctrl+n/p) to move,
// Enter to go, Esc to leave. Spaces with an agent waiting on you come first (not one stuck
// on a usage limit or other error: the core reports those as `error`, not `blocked`), then
// the most recently shown, and the space you're on goes last, so opening it and pressing
// Enter returns to the space you were on before. Each line looks like its line in the sidebar: the repository's
// picture, the space's name and repository, then at the right its pull request and its
// tabs' programs and agents. Recency comes from the `last-space` tracker in the layout;
// repository, picture and pull request from `my-sidebar`, which publishes them.
import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { spaces, agents, terminals, panes, run, theme, props, closeOverlay, shared } from "herdr";
import { spaceTabs } from "./space-tabs.js";
import { baseOrder, search } from "./rank.js";

const ROW = 36;
const MAX_LIST = 396;
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };

export default class SpaceSwitcher extends View {
  init(_props, cx) {
    this.query = "";
    this.at = 0;
    this.visible = [];
    this.scroll = ScrollHandle.new();
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Switch to a space…" });
    this.input.on("change", (_e, cx) => {
      this.query = this.input.value();
      this.at = 0;
      this.scroll.scroll_to_item(0);
      cx.notify();
    });
    this.input.on("submit", () => this.go(this.visible[this.at]));
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
  }

  close() {
    closeOverlay(props().overlay);
  }

  rows() {
    const known = shared("my-sidebar.spaces") ?? {};
    // The app shows every failed agent as blocked; the core says which ones wait on a person.
    const core = new Map(terminals().map((x) => [x.address, x.status]));
    const needsYou = new Set(
      agents()
        .filter((a) => a.status === "blocked" && core.get(a.address) === "blocked")
        .map((a) => a.space),
    );
    const items = spaces().map((s) => ({
      id: s.id,
      index: s.index,
      active: s.active,
      needsYou: needsYou.has(s.id),
      name: s.name,
      repo: known[s.id]?.repo ?? "",
      icon: known[s.id]?.icon ?? null,
      pr: known[s.id]?.pr ?? null,
      branch: s.branch ?? "",
      folder: s.folder,
      machine: s.machine,
      space: s,
    }));
    return search(baseOrder(items, shared("last-space.recent") ?? []), this.query);
  }

  go(item) {
    if (!item) return;
    this.close();
    if (!item.active) run("space.select", { id: item.id });
  }

  move(by, rows) {
    if (!rows.length) return;
    this.at = (this.at + by + rows.length) % rows.length;
    this.scroll.scroll_to_item(this.at);
  }

  // The repository's picture, else a colored letter, as the sidebar draws a space.
  avatar(item, t) {
    if (item.icon) return image(item.icon).size(20).flex_none().rounded(5);
    const color = (shared("space.colors") ?? {})[item.id] ?? "ansi6";
    const fill = color.startsWith("#") ? color : (MARK[color] ?? t[color] ?? t.dim);
    return h_flex()
      .size(20)
      .flex_none()
      .rounded(5)
      .bg(fill)
      .items_center()
      .justify_center()
      .text_size(10.5)
      .font_bold()
      .text_color("#ffffff")
      .child([...item.name][0]?.toUpperCase() ?? "?");
  }

  // The checkout's pull request: its state's icon and number, as in the sidebar.
  prBadge(pr, t) {
    return h_flex()
      .flex_none()
      .gap(3)
      .items_center()
      .text_color(t[pr.tone] ?? t.dim)
      .child(svg(`mods/my-sidebar/icons/${pr.icon}.svg`).size(13).flex_none())
      .child(div().text_size(11).child(pr.ready ? `#${pr.number} ✓` : `#${pr.number}`));
  }

  row(item, on, t, all, paneList) {
    const cols = this.cols;
    const where = [item.repo && item.repo.toLowerCase() !== item.name.toLowerCase() ? item.repo : "", item.branch && item.branch !== item.name ? item.branch : ""]
      .filter(Boolean)
      .join(" · ");
    const tabs = spaceTabs(item.space, all, paneList, t);
    return h_flex()
      .id(`sw-${item.id}`)
      .h(ROW)
      .flex_none()
      .mx(4)
      .px(10)
      .gap(10)
      .items_center()
      .rounded(7)
      .cursor_pointer()
      .when(on, (el) => el.bg(t.hover))
      .hover((s) => s.bg(t.hover))
      .on_click(() => this.go(item))
      .child(this.avatar(item, t))
      .child(div().flex_none().max_w(460).truncate().text_color(t.foreground).when(item.active, (el) => el.font_semibold()).child(item.name))
      .child(div().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(where))
      .when(item.active, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child("current")))
      .child(div().flex_1())
      // The right-hand columns have fixed widths, so each lines up from row to row.
      .when(cols.machine > 0, (el) =>
        el.child(
          this.column(
            cols.machine,
            item.machine && div().flex_none().px(5).py(1).rounded(4).border_1().border_color(t.border).text_size(10).text_color(t.muted).child(item.machine),
          ),
        ),
      )
      .when(cols.pr > 0, (el) => el.child(this.column(cols.pr, item.pr && this.prBadge(item.pr, t))))
      .child(this.column(cols.tabs, tabs, false));
  }

  // A fixed-width column holding `child` (or nothing), flush right unless `right` is false.
  column(width, child, right = true) {
    return h_flex().w(width).flex_none().items_center().when(right, (el) => el.justify_end()).children(child ? [child] : []);
  }

  render() {
    const t = theme();
    const rows = this.rows();
    this.visible = rows;
    this.at = Math.max(0, Math.min(this.at, rows.length - 1));
    const height = Math.min(MAX_LIST, Math.max(rows.length, 1) * ROW);
    // One agents() and panes() read for every row.
    const all = agents();
    const paneList = panes();
    // The right-hand columns, sized for every space (not just those matching), so they
    // don't shift while typing. Machine tags are as wide as the longest machine name.
    const every = spaces();
    const known = shared("my-sidebar.spaces") ?? {};
    this.cols = {
      machine: Math.max(0, ...every.map((s) => (s.machine ? Math.ceil(s.machine.length * 6.3) + 14 : 0))),
      pr: every.some((s) => known[s.id]?.pr) ? 84 : 0,
      tabs: 90,
    };

    return v_flex()
      .id("space-switcher")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(14)
      .gap(10)
      .bg(t.popover)
      .text_size(13)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") return this.close();
        if (k === "down" || (k === "n" && e.modifiers.control)) this.move(1, rows);
        else if (k === "up" || (k === "p" && e.modifiers.control)) this.move(-1, rows);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .child(
        h_flex()
          .h(36)
          .flex_none()
          .px(10)
          .gap(8)
          .items_center()
          .rounded(9)
          .border_1()
          .border_color(t.accent)
          .bg(t.background)
          .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
          .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground)),
      )
      .child(
        rows.length
          ? v_flex()
              .id("sw-list")
              .h(height)
              .min_h(0)
              .overflow_y_scroll()
              .track_scroll(this.scroll)
              .children(rows.map((item, i) => this.row(item, i === this.at, t, all, paneList)))
          : div().h(ROW).px(14).flex().items_center().text_color(t.dim).child("No matching spaces"),
      )
      .child(
        h_flex()
          .px(6)
          .gap(14)
          .text_size(11)
          .text_color(t.dim)
          .child("↑↓ move")
          .child("⏎ switch")
          .child("esc close"),
      );
  }
}
