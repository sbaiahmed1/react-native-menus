const semver = require('semver');
const { name, version: current } = require('../package.json');
const { versions, 'dist-tags': tags } = require(
  `${process.env.RUNNER_TEMP}/registry.json`
);

const version = process.env.GITHUB_REF.match(
  /^refs\/heads\/release\/v?(.+)$/
)?.[1];
if (
  name !== 'react-native-menus' ||
  !version ||
  semver.valid(version) !== version
) {
  throw new Error('Expected release/1.2.3 or release/1.2.3-beta.1');
}

const pre = semver.prerelease(version);
const channel = pre ? (/^\d+$/.test(pre[0]) ? 'next' : pre[0]) : 'latest';
if (pre && (channel === 'latest' || semver.validRange(channel))) {
  throw new Error('Choose a prerelease channel such as beta or rc');
}

const published = versions.includes(version);
if (
  !published &&
  (semver.lt(version, current) ||
    (tags[channel] && semver.lte(version, tags[channel])))
) {
  throw new Error(`Refusing to move ${channel} backwards to ${version}`);
}
console.error(
  `${version} (${channel})${published ? ' already published' : ''}`
);
console.log(`VERSION=${version}\nCHANNEL=${channel}\nPUBLISHED=${published}`);
