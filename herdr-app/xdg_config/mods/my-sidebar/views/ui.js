// The design kit: Herdr's own conventions, measured from its shipped mods, as
// tokens and small components. UI only: values in, callbacks out, no Git or
// Herdr commands. Components return ordinary elements, so callers can chain.
import { div, svg } from "gpui-kit";
import { theme } from "herdr";

// Plain px: Herdr scales a mod's sizes by zoom itself.
export const TEXT = {
  badge: 10,
  avatar: 10.5,
  caption: 11,
  label: 11.5,
  small: 12,
  body: 13,
};
const RADIUS = { small: 4, control: 6 };
export const SIZE = { row: 28, icon: 26, iconSmall: 20 };

export const Icon = (name, size = 14) =>
  svg(`mods/my-sidebar/icons/${name}.svg`).size(size).flex_none();

export function Badge(text) {
  const t = theme();
  return div()
    .flex_none()
    .px(5)
    .py(1)
    .rounded(RADIUS.small)
    .border_1()
    .border_color(t.border)
    .text_size(TEXT.badge)
    .text_color(t.muted)
    .child(String(text));
}

export function IconButton({ id, icon, label, onClick, iconSize = 15, muted = false }) {
  const t = theme();
  return div()
    .id(id)
    .size(SIZE.icon)
    .flex_none()
    .flex()
    .items_center()
    .justify_center()
    .rounded(RADIUS.control)
    .text_color(muted ? t.dim : t.foreground)
    .cursor_pointer()
    .accessibility_label(label)
    .tooltip(label)
    .hover((s) => s.bg(t.hover).text_color(t.foreground))
    .when(Boolean(onClick), (el) =>
      el.on_click((_e, cx) => {
        cx.stop_propagation();
        onClick(cx);
      }),
    )
    .child(Icon(icon, iconSize));
}

// One step of a tree's line, in front of a nested row: "│" carries on past it,
// "├" branches to it, "└" ends at it, "" leaves the column blank. `mid` is how far
// down the row its title sits, where the branch turns.
export function Rail(kind, mid = 15) {
  const t = theme();
  const line = () => div().absolute().left(17.5).top(0).border_color(t.input);
  return div()
    .relative()
    .w(24)
    .flex_none()
    .self_stretch()
    .when(kind === "│" || kind === "├", (el) => el.child(line().bottom(0).border_l(1.5)))
    .when(kind === "├" || kind === "└", (el) =>
      el.child(line().h(mid).w(7).border_l(1.5).border_b(1.5).rounded_bl(6)),
    );
}
