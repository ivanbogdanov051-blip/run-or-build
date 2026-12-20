// Builds the IU Arena version of the game into arena/:
//   arena/index.html  the page, without the app icon, the Claude share button and the multiplayer panel
//   arena/style.css   the same styles as css/style.css
//   arena/game.js     every script of the game in one plain browser script, in the page's order
// The game in the project root (GitHub Pages) is left as it is.
// Run: node tools/build-arena.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'arena');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// cut out one piece of text that must be there exactly once
function cut(s, re, what, by = '') {
  const m = s.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'));
  if (!m || m.length !== 1) throw new Error(`build-arena: expected one ${what}, found ${m ? m.length : 0}`);
  return s.replace(re, by);
}

let html = read('index.html');

// the scripts, in the order the page loads them
const head = [...html.matchAll(/<script src="(js\/[a-z]+\.js)"><\/script>/g)].map((m) => m[1]);
if (head[0] !== 'js/icon.js' || head.length < 12) throw new Error('build-arena: unexpected script list ' + head.join(' '));

// ---- the page
html = cut(html, /<meta name="claude:search"[^>]*>\n/, 'search meta');
html = cut(html, /<link rel="stylesheet" href="css\/style\.css">/, 'stylesheet link', '<link rel="stylesheet" href="style.css">');
html = cut(html, /<script src="js\/icon\.js"><\/script>\n/, 'icon script');
html = cut(html, /<script>\n  \/\/ \d+ game scripts[\s\S]*?<\/script>\n/, 'loader script');
html = cut(html, /    <button id="btnFriend"[^\n]*\n/, 'friend button');
html = cut(html, /    <div id="appRow">[\s\S]*?<\/div>\n/, 'app row');
html = cut(html, /<div id="mp" class="overlay hidden">[\s\S]*?\n<\/div>\n\n/, 'multiplayer panel');
html = html.replace(/<script src="js\/[a-z]+\.js"><\/script>\n/g, '');
html = cut(html, /<\/body>/, 'body end', '<script src="game.js"></script>\n</body>');
if (!html.includes('id="btnWarn" class="primary" data-iu-start')) throw new Error('build-arena: the start button has no data-iu-start');

// ---- the script
let js = '';
for (const f of head) {
  let src = read(f);
  if (f === 'js/icon.js') {
    src = cut(src, /\/\*arena-strip\*\/[\s\S]*?\/\*\/arena-strip\*\//, 'tab icon block');
    // no inline script in this build: the loading screen starts here, with the 3 steps of boot() and the finish
    src += '\nLoader.start(4);\n';
  }
  js += `\n// ===== ${f} =====\n` + src;
}

// ---- the styles
const css = read('css/style.css');

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'game.js'), js.trimStart());
const size = (f) => fs.statSync(path.join(OUT, f)).size;
console.log(`arena/index.html ${size('index.html')} B, arena/style.css ${size('style.css')} B, arena/game.js ${size('game.js')} B (${head.length} scripts)`);
