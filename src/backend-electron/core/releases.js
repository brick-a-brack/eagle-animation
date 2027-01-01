import { validate } from 'compare-versions';

import { CONTRIBUTE_REPOSITORY } from '../../config';

const RELEASES_URL = `https://api.github.com/repos/${CONTRIBUTE_REPOSITORY}/releases`;
const CACHE_TTL = 10 * 60 * 1000; // The GitHub API only allows 60 anonymous requests per hour

let cache = null;

const fetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`GitHub API responded ${res.status}`);
  }
  return res.json();
};

// Same logic as the website: the list can lag behind and miss the newest stable release,
// while "/latest" stays fresh, so both are merged and sorted from newest to oldest.
const fetchReleases = async () => {
  const [list, latest] = await Promise.all([fetchJson(RELEASES_URL), fetchJson(`${RELEASES_URL}/latest`).catch(() => null)]);
  const releases = new Map([...list, ...(latest ? [latest] : [])].map((release) => [release.id, release]));
  return [...releases.values()].filter((release) => validate(release.tag_name)).sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
};

// The promise is cached so simultaneous callers share the same requests
const getReleases = () => {
  if (!cache || Date.now() - cache.time > CACHE_TTL) {
    const entry = { time: Date.now(), promise: fetchReleases() };
    cache = entry;
    entry.promise.catch(() => {
      if (cache === entry) {
        cache = null;
      }
    });
  }
  return cache.promise;
};

export const getLastVersion = async (channel = 'stable') => {
  const releases = await getReleases();
  // A beta is only offered while it is newer than the latest stable release
  const release = channel === 'beta' ? releases[0] : releases.find((e) => !e.prerelease);
  if (!release) {
    return { version: null };
  }
  return {
    version: release.tag_name.replace(/^v/, ''),
    isBeta: release.prerelease,
  };
};
