import fs from 'fs';
import path from 'path';
import ts from 'typescript';

const LOCALES_DIR = path.join(process.cwd(), 'src', 'locales');

function loadLocaleObject(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(mod.exports, () => ({}), mod);
  const keys = Object.keys(mod.exports);
  if (keys.length === 0) throw new Error(`No export found in ${filePath}`);
  return mod.exports[keys[0]];
}

function flattenKeys(obj, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flattenKeys(v, key, out);
    } else {
      out.set(key, v);
    }
  }
  return out;
}

const enMap = flattenKeys(loadLocaleObject(path.join(LOCALES_DIR, 'en.ts')));
const files = fs.readdirSync(LOCALES_DIR).filter((f) => f.endsWith('.ts') && f !== 'en.ts');

let errors = 0;
for (const file of files) {
  const localeMap = flattenKeys(loadLocaleObject(path.join(LOCALES_DIR, file)));
  const missing = [...enMap.keys()].filter((k) => !localeMap.has(k));
  const extra = [...localeMap.keys()].filter((k) => !enMap.has(k));
  if (missing.length > 0 || extra.length > 0) {
    errors++;
    console.error(`[check-i18n] ${file}: missing=${missing.length}, extra=${extra.length}`);
    if (missing.length) console.error('  missing:', missing.slice(0, 10));
    if (extra.length) console.error('  extra:', extra.slice(0, 10));
  }
}

if (errors > 0) {
  process.exit(1);
}

console.log(`[check-i18n] PASSED (${files.length + 1} locales, ${enMap.size} keys each).`);
