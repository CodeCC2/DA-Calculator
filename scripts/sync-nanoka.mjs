// Copies the Nanoka data the site needs into data/nanoka/, same paths as static.nanoka.cc.
// Run: node scripts/sync-nanoka.mjs
// Never fails the nightly job when Nanoka can't be reached (exit 0, nothing written),
// unless STRICT=1 is set, which the pull-request check uses to show if Nanoka is reachable.
import { mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const BASE = process.env.NANOKA_BASE || 'https://static.nanoka.cc';
const OUT = 'data/nanoka';
const STRICT = process.env.STRICT === '1';
const DAY = 86400000;
const KINDS = {
  boss: (id, meta) => String(id).startsWith('69') && Number(meta?.sort) === 9,
  shiyu: (id, meta) => (String(id).startsWith('61') || String(id).startsWith('62')) && Number(meta?.sort) === 1,
};

async function get(path) {
  const res = await fetch(`${BASE}/${path}`, {
    headers: { 'User-Agent': 'DA-Calculator data sync (+https://github.com/CodeCC2/DA-Calculator)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  const text = await res.text();
  JSON.parse(text); // reject HTML block pages
  return text;
}

let written = 0;
async function save(path, text) {
  const file = join(OUT, path);
  const old = await readFile(file, 'utf8').catch(() => null);
  if (old === text) return;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
  written += 1;
}
const exists = async (path) => (await readFile(join(OUT, path), 'utf8').catch(() => null)) !== null;

// "2026-12-15 04:00:00" in Nanoka's index is Europe server time (UTC+1), as in app.js.
function parseTime(value) {
  if (!value) return NaN;
  if (/Z$|[+-]\d\d:\d\d$/.test(value)) return Date.parse(value);
  return Date.parse(`${String(value).trim().replace(' ', 'T')}+01:00`);
}

async function main() {
  let manifestText;
  try {
    manifestText = await get('manifest.json');
  } catch (err) {
    console.warn(`Nanoka not reachable from this runner: ${err.message}`);
    process.exit(STRICT ? 1 : 0);
  }
  const zzz = JSON.parse(manifestText).zzz || {};
  const live = zzz.live || zzz.latest;
  const beta = zzz.latest || live;
  if (!live) throw new Error('manifest has no zzz.live / zzz.latest');
  const versions = [...new Set([live, beta])];

  const jobs = [];
  const liveIds = new Set();
  for (const version of versions) {
    for (const [kind, matches] of Object.entries(KINDS)) {
      const indexPath = `zzz/${version}/${kind}.json`;
      let indexText;
      try { indexText = await get(indexPath); }
      catch (err) { console.warn(`Skip ${indexPath}: ${err.message}`); continue; }
      await save(indexPath, indexText);
      for (const [id, meta] of Object.entries(JSON.parse(indexText))) {
        if (!matches(id, meta)) continue;
        // The site only reads beta details for seasons the live index doesn't have yet.
        if (version === live) liveIds.add(`${kind}|${id}`);
        else if (liveIds.has(`${kind}|${id}`)) continue;
        const end = parseTime(meta.live_end || meta.end);
        // Finished seasons don't change; re-read beta and anything recent.
        const settled = version === live && Number.isFinite(end) && end < Date.now() - 7 * DAY;
        jobs.push({ version, kind, id, settled });
      }
    }
  }

  let failed = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < jobs.length) {
      const { version, kind, id, settled } = jobs[cursor++];
      const done = settled && (await Promise.all(['en', 'zh', 'ja'].map(l => exists(`zzz/${version}/${l}/${kind}/${id}.json`)))).some(Boolean);
      if (done) continue;
      let ok = false;
      for (const lang of ['en', 'zh', 'ja']) {
        const path = `zzz/${version}/${lang}/${kind}/${id}.json`;
        try { await save(path, await get(path)); ok = true; break; } catch (_) {}
      }
      if (!ok) { failed += 1; console.warn(`No detail for ${kind} ${id} (${version})`); }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  await save('manifest.json', manifestText);

  // Drop folders of versions Nanoka no longer lists as live or beta.
  const kept = new Set(versions);
  for (const dir of await readdir(join(OUT, 'zzz')).catch(() => [])) {
    if (!kept.has(dir)) await rm(join(OUT, 'zzz', dir), { recursive: true, force: true });
  }
  console.log(`Versions ${versions.join(', ')} · ${jobs.length} seasons · ${written} files updated · ${failed} failed`);
}

main().catch(err => {
  console.error(err);
  process.exit(STRICT ? 1 : 0);
});
