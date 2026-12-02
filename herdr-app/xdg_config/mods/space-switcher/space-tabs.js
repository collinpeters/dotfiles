// A copy of my-sidebar/views/space-tabs.js: a mod can't import another's files, so keep the
// two in step. A space's tabs at the right of its row, in tab order: a tab with an agent as that agent
// (the most urgent one, when split), any other as the program in front of it. Past three,
// a count. `all` and `paneList`: one agents() and panes() read for every row.
import { div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

// The sidebar's sizes and icon helper (my-sidebar/views/ui.js), the two bits used here.
const TEXT = { avatar: 10.5, caption: 11 };
const Icon = (name, size = 14) => svg(`mods/my-sidebar/icons/${name}.svg`).size(size).flex_none();

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };

// The tab's agent's terminal, else its focused one, else its first.
function lead(tab, all) {
  const mine = all.filter((p) => p.tab === tab.id && p.terminal);
  return mine.find((p) => p.program?.agent) ?? mine.find((p) => p.focused) ?? mine[0];
}

// A program's icon from the app's program table: a one-color glyph or a picture.
function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint
    ? svg(p.icon).size(size).flex_none().text_color(color)
    : image(p.icon).w(size).h(size).flex_none();
}

// Without an icon: a spinner while working, ! when blocked, a ring when idle, a dot when done.
function status(t, a) {
  const color = t[a.status] ?? t.dim;
  if (a.status === "working") return Icon("spinner").size(12).mx(1).flex_none().text_color(t.working).spin(900);
  if (a.status === "blocked")
    return div()
      .size(14)
      .flex_none()
      .rounded(4)
      .bg(t.blocked + "26")
      .text_size(TEXT.avatar)
      .font_bold()
      .text_color(t.blocked)
      .flex()
      .items_center()
      .justify_center()
      .child("!");
  if (a.status === "idle")
    return div().size(7).mx(3).flex_none().rounded(4).border(1.5).border_color(t.idle ?? t.dim);
  return div().size(7).mx(3).flex_none().rounded(4).bg(a.status === "done" ? color : t.dim + "00");
}

// An agent: its program, dim while idle and pulsing while working, with a corner dot in its
// status color (working, done, blocked).
function agentBadge(a, t) {
  const idle = a.status === "idle";
  const pic = icon(a.program, 14, idle ? t.dim : t.foreground);
  const badge = div()
    .id(`space-agent-${a.address}`)
    .tooltip(`${a.tab_name ? `${a.tab_name} · ` : ""}${a.program?.name ?? "Agent"} · ${a.status}`);
  if (!pic) return badge.child(status(t, a));
  return badge
    .relative()
    .size(14)
    .flex_none()
    .when(idle, (el) => el.opacity(0.45))
    .when(a.status === "working", (el) => el.loop("opacity", { from: 0.45, to: 1, period: 1200 }))
    .child(pic)
    .when(!idle && Boolean(t[a.status]), (el) =>
      el.child(div().absolute().right(-2).bottom(-2).size(7).rounded(4).bg(t[a.status]).border(1).border_color(t.chrome)),
    );
}

// A tab with no agent: the program in front (a shell, an editor), quiet like an idle agent.
function tabBadge(tab, p, t) {
  const program = p?.program ?? { name: "Program", icon: "icons/program.svg", tint: true };
  return div()
    .id(`space-tab-${tab.id}`)
    .tooltip(`${tab.name} · ${program.name}`)
    .size(14)
    .flex_none()
    .opacity(0.45)
    .child(icon(program, 14, t.dim) ?? icon({ icon: "icons/program.svg", tint: true }, 14, t.dim));
}

export function spaceTabs(w, all, paneList, t) {
  const items = w.tabs.flatMap((tab) => {
    const mine = all.filter((a) => a.tab === tab.id);
    if (mine.length) {
      const a = mine.reduce((x, y) => ((RANK[y.status] ?? 0) > (RANK[x.status] ?? 0) ? y : x));
      return [agentBadge(a, t)];
    }
    return tab.settled ? [] : [tabBadge(tab, lead(tab, paneList), t)];
  });
  if (!items.length) return null;
  const more = items.length - 3;
  return h_flex()
    .flex_none()
    .gap(5)
    .items_center()
    .children(items.slice(0, 3))
    .when(more > 0, (el) => el.child(div().text_size(TEXT.caption).text_color(t.dim).child(`+${more}`)));
}
