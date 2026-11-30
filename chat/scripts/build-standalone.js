// Builds a game of Bloxverse's as a page of its own: dist/colosseum-duels.html.
// It's Bloxverse's engine (public/games/bloxverse.html) with only that game in it, played solo: standalone/solo-shim.js
// stands in for the chat (a room with just you in it, saves in this browser), and the game's own shell, styles and
// screens (standalone/duels-*) make it its own game — a title screen, its menus, its look. The 3D library and the
// fonts still come from the web (cdnjs, Google Fonts), as they do in Bloxverse.
//   node scripts/build-standalone.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const inline = (code) => code.replace(/<\/script/gi, '<\\/script');
const swap = (s, a, b, what) => { if (!s.includes(a)) throw new Error(`build-standalone: couldn't find ${what}`); return s.replace(a, () => b); };

const GAMES = [{
  out: 'colosseum-duels.html', ns: 'cduels', title: 'Colosseum Duels', color: '#7f1d1d',
  desc: 'One on one in the Colosseum: seventy fighters from eight empires, bots from Easy to Extreme, bosses, crates and mastery.',
  fonts: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&family=Oswald:wght@500;600;700&display=swap',
  css: 'standalone/duels.css', html: 'standalone/duels.html', shell: 'standalone/duels-shell.js', game: 'blox-duel.js',
  // (words that only make sense inside Bloxverse)
  words: [[/Blox Coins/g, 'Coins'], [/, or reach Season Pass level 100/g, ''], [/ coins`, 'Colosseum gold'\]/g, ' gold`, \'Colosseum gold\']']],
}];

for (const G of GAMES) {
  let html = read('public/games/bloxverse.html');
  // the head: no chat to talk to — the solo stand-in and the sounds, inlined, instead of net.js and sfx.js
  const a = html.indexOf('<script>{ // (the page'), b = html.indexOf('</script>', a) + '</script>'.length;
  if (a < 0) throw new Error('build-standalone: couldn\'t find the head\'s script loader');
  html = html.slice(0, a) + `<script>window.SOLO_NS = ${JSON.stringify(G.ns)};</script>\n<script>\n${inline(read('standalone/solo-shim.js'))}\n</script>\n<script>\n${inline(read('public/games/sfx.js'))}\n</script>` + html.slice(b);
  html = swap(html, '<title>Bloxverse</title>', `<title>${G.title}</title>\n<meta name="description" content="${G.desc}">\n<meta name="theme-color" content="${G.color}">`, 'the title');
  html = swap(html, '</head>', `<link href="${G.fonts}" rel="stylesheet">\n<style>\n${read(G.css)}\n</style>\n</head>`, 'the end of the head');
  html = swap(html, '<body>\n', `<body class="sa">\n${read(G.html)}`, 'the body');
  // the bottom: just the scenery and this game (its words made its own), then its shell
  const c = html.indexOf("<script>for (const f of ['blox-land.js'"), d = html.indexOf('</script>', c) + '</script>'.length;
  if (c < 0) throw new Error('build-standalone: couldn\'t find the games\' loader');
  let game = read('public/games/' + G.game); for (const [re, to] of G.words) game = game.replace(re, to);
  html = html.slice(0, c) + [read('public/games/blox-land.js'), game, read(G.shell)].map((s) => `<script>\n${inline(s)}\n</script>`).join('\n') + html.slice(d);
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist', G.out), html);
  console.log(`dist/${G.out} (${(html.length / 1024).toFixed(0)} KB)`);
}
