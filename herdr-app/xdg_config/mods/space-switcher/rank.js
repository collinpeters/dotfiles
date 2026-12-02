// Ordering and matching for the space switcher. Pure: no Herdr calls, so it can be run alone.
// An item is { id, index, active, needsYou, name, repo, branch, folder, machine }.

const lower = (s) => (s ?? "").toLowerCase();

// Letters of `needle` in order somewhere in `hay` ("ib" in "insight-brain").
function subsequence(needle, hay) {
  let at = 0;
  for (const ch of hay) if (ch === needle[at] && ++at === needle.length) return true;
  return false;
}

// The base order, with no search: spaces needing you first (`needsYou`: an agent waiting on
// a person, not one stuck on a usage limit), then the most recently shown, then spaces never
// seen in Herdr's order. The space you're on goes last, so the first row is always somewhere
// else: with nothing needing you, the space you were on before.
export function baseOrder(items, recent) {
  const seen = (id) => {
    const i = recent.indexOf(id);
    return i < 0 ? Infinity : i;
  };
  const keys = (s) => [s.active ? 1 : 0, s.needsYou ? 0 : 1, seen(s.id), s.index];
  return [...items].sort((a, b) => {
    const x = keys(a);
    const y = keys(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return 0;
  });
}

// How well one word of the query fits a space: 0 is best, null is no match. The name comes
// first; the repository, branch, folder and machine count too, so "insight" finds every
// worktree of that repository.
function wordScore(word, f) {
  if (f.name.startsWith(word)) return 0;
  if (f.name.includes(word)) return 1;
  if (f.others.some((o) => o.includes(word))) return 2;
  if (subsequence(word, f.name) || (f.repo && subsequence(word, f.repo))) return 3;
  return null;
}

// `items` already in base order. Every word must fit; better fits first, ties keep the
// base order. No words: everything.
export function search(items, query) {
  const words = lower(query).split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  const scored = [];
  for (const item of items) {
    const f = {
      name: lower(item.name),
      repo: lower(item.repo),
      others: [item.repo, item.branch, item.folder?.split("/").filter(Boolean).pop(), item.machine]
        .map(lower)
        .filter(Boolean),
    };
    let total = 0;
    for (const word of words) {
      const s = wordScore(word, f);
      if (s === null) {
        total = null;
        break;
      }
      total += s;
    }
    if (total !== null) scored.push({ item, total });
  }
  return scored.sort((a, b) => a.total - b.total).map((s) => s.item);
}
