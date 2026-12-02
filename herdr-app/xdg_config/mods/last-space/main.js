// Tracks which space was shown when, from an empty floating block in the layouts (see the
// `last-space` entry under `floating` in my-main.json and my-main-sidebar.json). That
// copy re-renders whenever focus changes and keeps the spaces in order of when they were
// shown in shared state (`last-space.recent`, newest first). `last-space.toggle` jumps to
// the first of them still open other than the current one, which is also the first row of
// the space-switcher when no agent is waiting on you. Add the same block to any other layout that
// should have it. An overlay copy (an old kept window, mod.open) closes itself: two
// listeners would cancel out.
import { View, div } from "gpui-kit";
import { focused, spaces, shared, setShared, nextCommand, run, props, closeOverlay } from "herdr";

const RECENT = "last-space.recent";
const RECENT_LIMIT = 100;

// `id` first, the rest as they were.
const shown = (id) => setShared(RECENT, [id, ...(shared(RECENT) ?? []).filter((x) => x !== id)].slice(0, RECENT_LIMIT));

export default class LastSpace extends View {
  init(_props, cx) {
    const own = props()?.overlay;
    if (own) {
      closeOverlay(own);
      return;
    }
    this.current = focused()?.space ?? null;
    if (this.current && shared(RECENT)?.[0] !== this.current) shown(this.current);
    cx.spawn(async () => {
      for (;;) {
        if ((await nextCommand()) !== "toggle") continue;
        const open = new Set(spaces().map((s) => s.id));
        const here = focused()?.space;
        const back = (shared(RECENT) ?? []).find((id) => id !== here && open.has(id));
        if (back) run("space.select", { id: back });
      }
    });
  }

  render() {
    const space = focused()?.space ?? null;
    if (space && space !== this.current) {
      this.current = space;
      shown(space);
    }
    return div();
  }
}
