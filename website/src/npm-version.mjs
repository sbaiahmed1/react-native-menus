import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const stable = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const releaseLink =
  /\[npm v([\d.]+)\]\(https:\/\/www\.npmjs\.com\/package\/react-native-menus\/v\/\1\)/;

export function npmVersion(readme) {
  const version = readme.match(releaseLink)?.[1];
  if (!stable.test(version))
    throw new Error('Missing or inconsistent npm version link in README.md');
  return version;
}

export function updateVersion(readme, version) {
  if (!stable.test(version)) throw new Error('Expected a stable npm version');
  const current = npmVersion(readme);
  return readme.replace(releaseLink, (link) =>
    link.replaceAll(current, version)
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const version =
    process.argv[2] ?? JSON.parse(readFileSync('package.json', 'utf8')).version;
  // A prerelease tarball should still point readers to the current stable release.
  if (!version.includes('-')) {
    const readme = readFileSync('README.md', 'utf8');
    writeFileSync('README.md', updateVersion(readme, version));
  }
}
