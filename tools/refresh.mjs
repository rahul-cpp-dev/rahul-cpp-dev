import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { calendar, generate } from './game.mjs';

const owner = 'rahul-cpp-dev';
const iso = time => new Date(time).toISOString().slice(0, 10);
const board = new URL('../assets/space-shooter.svg', import.meta.url);

async function* pages(path, parameters, request, allowEmpty = false) {
  for (let page = 1; ; ++page) {
    const url = new URL(path, 'https://api.github.com');
    url.search = new URLSearchParams({ ...parameters, per_page: 100, page });
    const headers = { Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
    const response = await request(url, {
      headers, redirect: 'error', signal: AbortSignal.timeout(30000)
    });
    if (allowEmpty && response.status === 409) {
      const error = await response.json();
      if (page === 1 && /repository is empty/i.test(error.message)) return;
    }
    if (!response.ok) throw Error('GitHub returned ' + response.status + ' for ' + path);
    const results = await response.json();
    if (!Array.isArray(results)) throw Error('Incomplete response for ' + path);
    yield* results;
    if (results.length < 100) return;
  }
}

// Count each authored commit once, on its UTC author date. Never include a
// fork's inherited history, PR/issue activity, or the workflow's own pushes.
export async function collect(today, request = fetch) {
  const start = iso(calendar({}, today).start);
  const seen = new Set();
  const counts = {};
  let profileSeen = false;
  for await (const repo of pages('/users/' + owner + '/repos',
    { type: 'owner', sort: 'full_name' }, request)) {
    if (repo.private !== false || repo.visibility !== 'public' || repo.fork !== false ||
        repo.owner?.login !== owner) continue;
    if (repo.name === owner) profileSeen = true;
    const params = {
      sha: repo.default_branch, author: owner, since: start + 'T00:00:00Z'
    };
    const endpoint = '/repos/' + owner + '/' + encodeURIComponent(repo.name) + '/commits';
    for await (const row of pages(endpoint, params, request, true)) {
      if (row.author?.login !== owner || seen.has(row.sha)) continue;
      const when = row.commit?.author?.date;
      if (!when || !row.sha) throw Error('Missing commit metadata');
      const day = iso(when);
      if (day < start || day > today) continue;
      seen.add(row.sha);
      counts[day] = (counts[day] || 0) + 1;
    }
  }
  if (!profileSeen) throw Error('The public repository list is incomplete');
  return counts;
}

// Do not add a commit just to change the printed snapshot date. A new commit,
// a changed daily total or a day aging out of the window will refresh both files.
export function matches(svg, counts) {
  const existing = Object.fromEntries(
    [...svg.matchAll(/data-day="([0-9-]+)" data-count="(\d+)"/g)].map(m => [m[1], Number(m[2])])
  );
  return Object.keys(existing).length === Object.keys(counts).length &&
    Object.entries(counts).every(([day, value]) => existing[day] === value);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const today = iso(Date.now());
  const counts = await collect(today);
  console.log(Object.values(counts).reduce((a, b) => a + b, 0), 'public commits on',
    Object.keys(counts).length, 'active days');
  if (!fs.existsSync(board) || !matches(fs.readFileSync(board, 'utf8'), counts) ||
      !fs.existsSync(new URL('../arcade/Space_Shooter.zip', import.meta.url))) {
    console.log(generate(counts, today).title);
  }
}
