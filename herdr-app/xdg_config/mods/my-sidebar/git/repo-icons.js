// A GitHub repository's picture for its project row. Repositories have no icon of
// their own: GitHub shows the owner's avatar beside the name, and so do we.
// Pictures are cached under data/ for a week; any failure keeps the letter avatar.
import { exec, appHome, checking } from "herdr";
import { githubRepository } from "./pr-status.js";

const RELATIVE = "data/my-sidebar/repo-icons";
const MAX_AGE_DAYS = 7;
// About 18 px at a 2.5x display scale, with room to spare.
const AVATAR_PX = 96;

// Pictures dropped in here replace the GitHub avatar: `owner__repo.png` for one GitHub
// repository, `repo.png` for every repository of that name. Any image extension.
const OVERRIDES = "mods/my-sidebar/repo-icon-overrides";
const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;

// Override files by lowercase name without extension; empty if the folder is missing.
async function overrides() {
  const r = await exec("ls", ["-1", `${appHome()}/${OVERRIDES}`]);
  const files = Object.create(null);
  if (r.code === 0)
    for (const f of r.stdout.split("\n"))
      if (IMAGE.test(f)) files[f.replace(/\.[^.]+$/, "").toLowerCase()] ??= `${OVERRIDES}/${f}`;
  return files;
}

// Download the owner's avatar unless a fresh copy exists. Resolves with its path
// relative to the app home. Throws if neither a fresh nor a stale copy is available.
async function download(owner) {
  const file = `${RELATIVE}/${owner.toLowerCase()}.png`;
  const r = await exec("sh", [
    "-c",
    'f=$1; [ -s "$f" ] && [ -z "$(find "$f" -mtime +"$3")" ] && exit 0; ' +
      'mkdir -p "$(dirname "$f")" && ' +
      'curl -sfL --proto =https --proto-redir =https --max-time 20 --max-filesize 1048576 -o "$f.download" "$2" && ' +
      'mv -f "$f.download" "$f" || { rm -f "$f.download"; [ -s "$f" ]; }',
    "sh",
    `${appHome()}/${file}`,
    `https://github.com/${owner}.png?size=${AVATAR_PX}`,
    String(MAX_AGE_DAYS),
  ]);
  if (r.code !== 0) throw new Error(`avatar download failed for ${owner}`);
  return file;
}

// Throws when GitHub couldn't be asked (no gh, offline, rate limited): not an answer.
async function isOrganization(owner) {
  const r = await exec("gh", ["api", "--method", "GET", `users/${owner}`, "--jq", ".type"]);
  if (r.code !== 0) throw new Error(`gh could not look up ${owner}`);
  return r.stdout.trim() === "Organization";
}

// A lookup that failed (offline, gh missing, machine away) is forgotten and tried
// again after this long. "Not on GitHub" and "not an organization" are kept: those
// answers won't change.
const RETRY_MS = 60000;

export class RepoIcons {
  constructor() {
    this.found = Object.create(null); // `${mode} ${repo key}` -> image path, or null for a settled "no icon"
    this.looking = new Set(); // keys with a lookup under way
    this.retryAt = Object.create(null); // key -> earliest time for another try
    this.owners = Object.create(null); // `${mode} ${owner}` -> Promise<image path | null>
  }

  // `mode`: "organizations" (only organization-owned repositories), "all" or "off".
  path(repo, mode) {
    return this.found[`${mode} ${repo}`] ?? null;
  }

  // Called whenever a repository's git is read, so a failed lookup is retried at that
  // pace. `name` is the repository's folder name; `cwd` and `on` say where to ask Git.
  resolve(repo, name, cwd, on, mode, cx) {
    const key = `${mode} ${repo}`;
    if (key in this.found || this.looking.has(key) || checking()) return;
    if (Date.now() < (this.retryAt[key] ?? 0)) return;
    this.looking.add(key);
    cx.spawn(async (cx) => {
      try {
        const remote = await exec("git", ["remote", "get-url", "origin"], { cwd, on });
        const slug = remote.code === 0 ? githubRepository(remote.stdout) : null;
        const files = await overrides();
        const own = files[slug?.replace("/", "__").toLowerCase()] ?? files[name.toLowerCase()];
        if (own) this.found[key] = own;
        else if (mode === "off" || !slug) this.found[key] = null;
        else this.found[key] = await this.ownerIcon(slug.split("/")[0], mode);
        if (this.found[key]) cx.notify();
      } catch {
        this.retryAt[key] = Date.now() + RETRY_MS;
      } finally {
        this.looking.delete(key);
      }
    });
  }

  // The owner's picture, or null if the owner doesn't qualify. Rejects on failure,
  // and the failure isn't cached.
  ownerIcon(owner, mode) {
    const key = `${mode} ${owner.toLowerCase()}`;
    return (this.owners[key] ??= (async () => {
      if (mode === "organizations" && !(await isOrganization(owner))) return null;
      return download(owner);
    })().catch((e) => {
      delete this.owners[key];
      throw e;
    }));
  }
}
