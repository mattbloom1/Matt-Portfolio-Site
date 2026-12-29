#!/usr/bin/env node
/**
 * Clears the pictures of branches that no longer exist. Every picture ref is refs/ci/<kind>/<branch>, sometimes with one more
 * name after the branch (the van's sizes). Each run goes through all of them, not only the branch that was just deleted, so
 * one that was missed goes next time. It can only remove refs/ci/ pictures: branches are read, never changed.
 *
 *   node scripts/check/forget.mjs            remove them
 *   node scripts/check/forget.mjs --list     only print what would go
 */
import { execFileSync } from 'node:child_process';

const LIST_ONLY = process.argv.includes('--list');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

function leftovers() {
  const refs = git('ls-remote', 'origin').split('\n').filter(Boolean).map((line) => line.split('\t')[1]);
  const branches = refs.filter((r) => r.startsWith('refs/heads/')).map((r) => r.slice('refs/heads/'.length));
  // Without main the list can't be whole, and every picture would look like a leftover.
  if (!branches.includes('main')) throw new Error('main is not in the list of branches, so nothing was removed');
  return refs.filter((ref) => {
    const [, name] = ref.match(/^refs\/ci\/[^/]+\/(.+)$/) || [];
    return name && !branches.some((b) => name === b || name.startsWith(`${b}/`));
  });
}

let gone = leftovers();
console.log(gone.length ? `Pictures with no branch (${gone.length}):\n  ${gone.join('\n  ')}` : 'No pictures without a branch.');
if (!LIST_ONLY) {
  // Several branches deleted at once means several of these at once, and git refuses the whole push if another run got to one
  // of them first. So look again and go on with whatever is left.
  for (let tries = 0; gone.length && tries < 5; tries++) {
    try { git('push', '--quiet', 'origin', ...gone.map((ref) => `:${ref}`)); } catch { /* looked at again below */ }
    gone = leftovers();
  }
  if (gone.length) {
    console.error(`Still there:\n  ${gone.join('\n  ')}`);
    process.exit(1);
  }
}
