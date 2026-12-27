import { npmVersion } from './npm-version.mjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { marked } from 'marked';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = (file) => readFileSync(file, 'utf8');
for (const name of ['coral', 'mint', 'indigo']) {
  copyFileSync(
    '../example/src/avatars/' + name + '.png',
    'assets/avatar-' + name + '.png'
  );
}
// Follow the local package's browser source export, even before a release.
const browserEntry = JSON.parse(read('../package.json')).exports['.'].browser
  .source;
await build({
  entryPoints: ['src/web.jsx'],
  outfile: 'assets/menu-web.js',
  bundle: true,
  minify: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'MenuExamples',
  alias: {
    'react-native-menus': resolve('..', browserEntry),
    'react-native': 'react-native-web',
  },
  define: { 'process.env.NODE_ENV': '"production"', '__DEV__': 'false' },
  legalComments: 'eof',
});
const repo = 'https://github.com/sbaiahmed1/react-native-menus';
const readme = read('../README.md');
const version = npmVersion(readme);
const npmLink = `<a href="https://www.npmjs.com/package/react-native-menus/v/${version}">npm v${version}</a>`;
// Use the README as the single source for the landing page comparison.
const why = readme
  .slice(
    readme.indexOf('## Why React Native Menus?'),
    readme.indexOf('## Installation')
  )
  .trim();
const whyHtml = marked
  .parse(why)
  .replaceAll(
    'https://sbaiahmed1.github.io/react-native-menus/docs/',
    'docs/index.html'
  )
  .replaceAll(
    'https://sbaiahmed1.github.io/react-native-menus/playground/',
    'playground/index.html'
  )
  .replace('<table>', '<table aria-label="Menu library comparison">');
const guide = readme
  .slice(readme.indexOf('## Installation'), readme.indexOf('## Contributing'))
  .trim()
  .replaceAll('](docs/', '](' + repo + '/tree/HEAD/docs/')
  .replaceAll('](example/', '](' + repo + '/blob/HEAD/example/');
const plain = `# React Native Menus

> Menus for iOS, Android and React Native Web. This reference tracks the repository source. Check your installed version before using newer props.

- [Website](https://sbaiahmed1.github.io/react-native-menus/)
- [Documentation](https://sbaiahmed1.github.io/react-native-menus/docs/)
- [Playground](https://sbaiahmed1.github.io/react-native-menus/playground/)
- [Source](${repo})
- [Examples](${repo}/tree/HEAD/example)

${why}

${guide}
`;
writeFileSync('llms.txt', plain);
const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const nav = [];
let block = 0;
const docs = marked
  .parse(
    guide.replace(
      'https://sbaiahmed1.github.io/react-native-menus/playground/',
      '../playground/index.html'
    )
  )
  .replace(/<h([23])>([^<]+)<\/h[23]>/g, (_, level, title) => {
    const id = title.toLowerCase().replaceAll(' ', '-');
    nav.push(`<a href="#${id}" class="level${level}">${title}</a>`);
    return `<h${level} id="${id}"><a href="#${id}">${title}</a></h${level}>`;
  })
  .replace(
    /<pre><code class="language-(\w+)">([\s\S]*?)<\/code><\/pre>/g,
    (_, lang, code) => {
      const id = 'snippet-' + block++;
      return `<div class="snippet"><div><span>${lang === 'sh' ? 'Terminal' : lang.toUpperCase()}</span><button data-copy="${id}">Copy</button></div><pre><code id="${id}">${code.trimEnd()}</code></pre></div>`;
    }
  )
  .replaceAll('<table>', '<div class="table"><table>')
  .replaceAll('</table>', '</table></div>');

const docsPage = `<div class="docs-layout"><aside><div class="lookup"><input type="search" placeholder="Search sections and props" aria-label="Search sections and props"><div class="matches" hidden></div></div><button class="toc-toggle" aria-controls="sections" aria-expanded="false">On this page</button><nav id="sections" aria-label="On this page">
<b>Documentation</b>${nav.join('')}<a href="#llms">For LLMs</a></nav></aside>
<article><h1>React Native Menus</h1>
<p>Wrap a view in <code>MenuView</code> to open a native menu on iOS, Android or web. Try the live web picker below or <a href="../playground/index.html">try the playground</a>.</p>
<div class="tools"><div class="web-example" data-sort-example></div><button data-copy="full">Copy docs for AI</button><a href="../llms.txt">llms.txt ↗</a></div>
${docs}
<div class="recordings">${['ios', 'android'].map((os, i) => `<figure><img alt="${i ? 'Choose Work in the Labels submenu' : 'Select Unread and sort by Name'}" loading="lazy" src="../assets/${os}.gif"><figcaption>${i ? 'Android · Nested labels' : 'iOS · Filters and sorting'}</figcaption></figure>`).join('')}</div>
<h2 id="llms">For LLMs</h2><p>Use the <a href="../llms.txt">plain-text reference</a> for installation, examples, API defaults and platform restrictions. These docs follow the repository source. Check your installed version for newer features.</p>
<details><summary>Read Markdown</summary><pre id="full">${escape(plain)}</pre></details>
</article></div>`;
for (const os of ['ios', 'android'])
  copyFileSync(
    '../docs/menu-interactions/' + os + '.gif',
    'assets/' + os + '.gif'
  );
for (const [id, title, description, body] of [
  [
    'home',
    'React Native Menus',
    'Keep your existing React Native trigger and share one typed menu definition across iOS, Android, and web. Compare Expo UI, Zeego, and @react-native-menu/menu.',
    read('src/home.html')
      .replace('<!-- npm-link -->', npmLink)
      .replace('<!-- why-from-readme -->', whyHtml),
  ],
  [
    'docs',
    'Documentation · React Native Menus',
    'Install React Native Menus and explore MenuView, MenuItem, selection, platform behavior and accessibility.',
    docsPage,
  ],
  [
    'playground',
    'Playground · React Native Menus',
    'Customize a native menu preview and copy a typed React Native example.',
    read('src/playground.html'),
  ],
]) {
  const base = id === 'home' ? '' : '../';
  const dest = id === 'home' ? '' : id + '/';
  if (dest) mkdirSync(dest, { recursive: true });
  const link = (page, label) =>
    `<a ${id === page ? 'aria-current="page"' : ''} href="${base}${page}/index.html">${label}</a>`;
  const assets = base + 'assets/';
  writeFileSync(
    dest + 'index.html',
    `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="description" content="${description}">
<title>${title}</title><link rel="icon" href="${assets}menu.svg">
<link rel="alternate" type="text/plain" href="${base}llms.txt" title="Documentation for LLMs">
<link rel="stylesheet" href="${assets}site.css">
${id === 'playground' ? '<link rel="stylesheet" href="../assets/playground.css">' : ''}
<script defer src="${assets}site.js"></script>
<script defer src="${assets}menu-web.js"></script>
${id === 'docs' ? '' : '<script defer src="' + assets + id + '.js"></script>'}
</head><body class="${id}">
<header><nav class="shell" aria-label="Main"><a class="wordmark" href="${base}index.html"><img src="${assets}menu.svg" width="31" height="31" alt="">react-native-menus</a>
${link('docs', 'Docs')}${link('playground', 'Playground')}
${read('src/github.html')}
<button id="theme" aria-label="Toggle color theme">◐</button></nav></header>
<main ${id === 'playground' ? 'id="rn-menu-site"><div class="wrap">' : 'class="shell">'}${body}${id === 'playground' ? '</div>' : ''}</main>
<footer class="shell"><span>© Ahmed Sbai · <a href="${repo}/blob/HEAD/LICENSE">MIT License</a></span>${npmLink}<a href="${base}llms.txt">llms.txt</a><a href="${repo}/issues">Issues ↗</a><a href="${repo}/blob/HEAD/CONTRIBUTING.md">Contribute ↗</a></footer>
</body></html>`
  );
}
