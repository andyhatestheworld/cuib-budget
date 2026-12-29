import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

// Adauga sw.js in build, cu lista fisierelor de pastrat pentru offline. Versiunea e un hash
// al continutului: se schimba doar cand se schimba aplicatia.
function serviceWorker() {
  return {
    name: 'cuib-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.values(bundle).filter((f) => f.fileName !== 'index.html').map((f) => f.fileName);
      const files = ['./', ...built, ...readdirSync('public').filter((f) => !f.endsWith('.txt'))].sort();
      const hash = createHash('sha256');
      for (const f of Object.values(bundle)) hash.update(f.fileName).update(f.code ?? f.source);
      for (const f of readdirSync('public')) hash.update(f).update(readFileSync(`public/${f}`));
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__FILES__', () => JSON.stringify(files))
        .replace('__VERSION__', () => JSON.stringify(hash.digest('hex').slice(0, 10)));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// Cai relative: acelasi build merge si la radacina unui domeniu, si pe GitHub Pages (/cuib-budget/).
export default defineConfig({ base: './', plugins: [serviceWorker()] });
