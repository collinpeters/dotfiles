// Jump back to the previously shown space (old herdr's third774.last-workspace).
// A layout puts one copy of this mod in an empty floating block (see the `last-space`
// entry under `floating` in my-main.json and my-main-sidebar.json). That copy re-renders
// whenever focus changes, remembers the space shown before the current one, and handles
// `last-space.toggle`. Add the same block to any other layout that should have it. An
// overlay copy (an old kept window, mod.open) closes itself: two listeners would cancel out.
import { View, div } from "gpui-kit";
import { focused, spaces, shared, setShared, nextCommand, run, props, closeOverlay } from "herdr";

const PREV = "last-space.prev";

export default class LastSpace extends View {
  init(_props, cx) {
    const own = props()?.overlay;
    if (own) {
      closeOverlay(own);
      return;
    }
    this.current = focused()?.space ?? null;
    cx.spawn(async () => {
      for (;;) {
        if ((await nextCommand()) !== "toggle") continue;
        const prev = shared(PREV);
        if (prev && prev !== focused()?.space && spaces().some((s) => s.id === prev)) run("space.select", { id: prev });
      }
    });
  }

  render() {
    const space = focused()?.space ?? null;
    if (space && space !== this.current) {
      if (this.current) setShared(PREV, this.current);
      this.current = space;
    }
    return div();
  }
}
