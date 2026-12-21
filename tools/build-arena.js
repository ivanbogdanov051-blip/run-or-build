// Builds the IU Arena version of the game into arena/:
//   arena/index.html  the page, without the app icon and the Claude app and share buttons
//                     ("Play together" stays: in Arena it uses Arena's own room, see js/net.js)
//   arena/style.css   the same styles as css/style.css
//   arena/game.js     every script of the game in one plain browser script, in the page's order
// The game in the project root (GitHub Pages) is left as it is.
// Run: node tools/build-arena.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'arena');
// (a Windows checkout may have CRLF line ends: the build works on LF, the same everywhere)
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');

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
html = cut(html, /    <div id="appRow">[\s\S]*?<\/div>\n/, 'app row');
html = html.replace(/<script src="js\/[a-z]+\.js"><\/script>\n/g, '');
html = cut(html, /<\/body>/, 'body end', '<script src="game.js"></script>\n</body>');
if (!html.includes('id="btnFriend"') || !html.includes('id="mp"')) throw new Error('build-arena: Play together is missing');
if (!html.includes('id="btnWarn" class="primary" data-iu-start')) throw new Error('build-arena: the start button has no data-iu-start');

// ---- the script
let js = '', stripped = 0;
for (const f of head) {
  let src = read(f);
  if (f === 'js/icon.js') {
    // no inline script in this build: the loading screen starts here, with the 3 steps of boot() and the finish
    src += '\nLoader.start(4);\n';
  }
  // the app and tab icon are left out of Arena (marked /*arena-strip*/ ... /*/arena-strip*/)
  const strip = src.match(/\/\*arena-strip\*\/[\s\S]*?\/\*\/arena-strip\*\//g) || [];
  stripped += strip.length;
  src = src.replace(/\/\*arena-strip\*\/[\s\S]*?\/\*\/arena-strip\*\//g, '');
  js += `\n// ===== ${f} =====\n` + src;
}

if (stripped !== 3) throw new Error('build-arena: expected 3 icon blocks to leave out, found ' + stripped);
if (/toDataURL|\.src\s*=|src="\$\{/.test(js)) throw new Error('build-arena: a picture address is made at run time');

// ---- the styles
const css = read('css/style.css');

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'game.js'), js.trimStart());
const size = (f) => fs.statSync(path.join(OUT, f)).size;
console.log(`arena/index.html ${size('index.html')} B, arena/style.css ${size('style.css')} B, arena/game.js ${size('game.js')} B (${head.length} scripts)`);
