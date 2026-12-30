// A ctrl/cmd-click on a Markdown path in a terminal: the viewer already in that tab takes it, else
// a split beside the terminal. No file there: pass, so the next handler or the usual app gets it.
import { appHome, panes, run } from "herdr";
import * as fs from "fs/promises";
import { existing } from "./paths.js";

// Herdr doesn't resolve paths on other machines, so those start from the text that was clicked.
function clicked(raw) {
  if (!/^file:/i.test(raw)) return raw.replace(/(\.(?:md|markdown|mdx))(?::\d|#L\d).*$/i, "$1");
  const path = raw.replace(/^file:(?:\/\/[^/]*)?/i, "");
  try { return decodeURIComponent(path); } catch { return path; }
}

export async function handleLink({ link, source }) {
  if (link.kind !== "file") return "pass";
  const on = source.machine;
  const file = link.path ?? (await existing([clicked(link.raw)], source.cwd, on))[0];
  if (!file) return "pass";

  const tab = panes().filter((p) => p.tab === source.tab);
  // A zoomed tab hides its viewer, and hidden copies don't get commands.
  if (tab.some((p) => p.mod === "markdown-viewer") && !tab.some((p) => p.zoomed)) {
    const data = `${appHome()}/data/markdown-viewer`;
    await fs.mkdir(data, { recursive: true });
    await fs.writeFile(`${data}/request.json`, JSON.stringify({ id: `link-${Date.now()}`, file, on }));
    run("markdown-viewer.show");
    return "handled";
  }

  const viewer = { mod: "markdown-viewer", props: { file, ...(on ? { on } : {}) } };
  if (source.pane) run("pane.split", { direction: "right", pane: source.pane, ...viewer });
  else run("tab.new", { ...viewer, name: file.slice(file.lastIndexOf("/") + 1) });
  return "handled";
}
