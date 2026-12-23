'use strict';

/*
 * Składa grę z małych plików w src/ w jeden plik HTML.
 *
 *   node build.js                 -> index2.html (obok build.js)
 *   node build.js inna_nazwa.html -> inna_nazwa.html
 *   node build.js --watch         -> przebudowuje po każdej zmianie w src/
 *
 * Szablon src/template.html zawiera linie-dyrektywy:
 *   {{include sciezka/do/pliku}}   -> wstawia plik 1:1 w miejsce tej linii
 *   {{include-dir sciezka/do/dir}} -> wstawia wszystkie *.js z katalogu,
 *                                     w kolejności alfabetycznej (01-, 02-, ...)
 * Nic nie jest przetwarzane ani minifikowane - tekst plików trafia do wyniku bez zmian.
 */

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const TEMPLATE = path.join(SRC, 'template.html');
const DIRECTIVE = /^\s*\{\{(include|include-dir)\s+(.+?)\s*\}\}\s*$/;

const args = process.argv.slice(2);
const watch = args.includes('--watch');
const outArg = args.find((a) => !a.startsWith('--'));
const OUT = path.resolve(outArg || path.join(__dirname, 'index2.html'));

function withNewline(text) {
  return text.endsWith('\n') ? text : text + '\n';
}

function resolveInSrc(rel) {
  const full = path.resolve(SRC, rel);
  if (full !== SRC && !full.startsWith(SRC + path.sep)) {
    throw new Error(`Ścieżka poza src/: ${rel}`);
  }
  return full;
}

function build() {
  const tpl = fs.readFileSync(TEMPLATE, 'utf8');
  const lines = tpl.split(/(?<=\n)/); // zachowaj znaki końca linii
  const used = [];
  let out = '';

  for (const line of lines) {
    const m = line.match(DIRECTIVE);
    if (!m) {
      out += line;
      continue;
    }
    const [, kind, rel] = m;
    if (kind === 'include') {
      const file = resolveInSrc(rel);
      out += withNewline(fs.readFileSync(file, 'utf8'));
      used.push(path.relative(SRC, file));
    } else {
      const dir = resolveInSrc(rel);
      const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
      if (files.length === 0) throw new Error(`Brak plików .js w ${rel}`);
      for (const f of files) {
        out += withNewline(fs.readFileSync(path.join(dir, f), 'utf8'));
        used.push(path.join(path.relative(SRC, dir), f));
      }
    }
  }

  const version = require('crypto').createHash('sha256').update(out).digest('hex').slice(0, 12);
  out = out.replace("'__GAME_VERSION__'", `'${version}'`);

  fs.writeFileSync(OUT, out);
  const kb = (Buffer.byteLength(out) / 1024).toFixed(1);
  console.log(`[build] ${used.length} plików -> ${path.relative(process.cwd(), OUT) || OUT} (${kb} KB, ${out.split('\n').length - 1} linii)`);
}

function safeBuild() {
  try {
    build();
  } catch (err) {
    console.error('[build] BŁĄD:', err.message);
    if (!watch) process.exit(1);
  }
}

function listDirs(dir) {
  const dirs = [dir];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) dirs.push(...listDirs(path.join(dir, e.name)));
  }
  return dirs;
}

safeBuild();

if (watch) {
  let timer = null;
  const trigger = () => {
    clearTimeout(timer);
    timer = setTimeout(safeBuild, 120);
  };
  for (const d of listDirs(SRC)) fs.watch(d, trigger);
  console.log('[build] czuwam nad src/ (Ctrl+C kończy)');
}
