// Fasst das Spiel zu einer einzigen HTML-Datei zusammen (Schrift eingebettet).
// Aufruf: node tools/bundle.js [ziel.html]
'use strict';
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
const read = f => fs.readFileSync(path.join(src, f), 'utf8');
const font = fs.readFileSync(path.join(src, 'fonts', 'fredoka-latin.woff2')).toString('base64');
let html = read('index.html');
const css = read('style.css').replace("url('fonts/fredoka-latin.woff2')", `url(data:font/woff2;base64,${font})`);
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`);
for (const f of ['engine.js', 'levels-data.js', 'game.js']) {
  html = html.replace(`<script src="${f}"></script>`, () => `<script>\n${read(f).replace(/<\/script/g, '<\\/script')}\n</script>`);
}
const out = process.argv[2] || path.join(__dirname, '..', 'Zuckerzauber.html');
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
