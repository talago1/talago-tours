import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SCAN_DIRS = ['src', 'prisma', 'e2e', 'public', 'docs'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.json', '.md', '.css', '.html', '.txt', '.xml', '.svg']);

const EXCLUDED_PATHS = [
  path.normalize('docs/CHANGELOG.md'),
  path.normalize('docs/BACKLOG.md'),
  path.normalize('docs/MASTER_PLAN.md'),
  path.normalize('prisma/seed/raw'),
  path.normalize('node_modules'),
];

// Whitelisted UI-preference localStorage / bookingDraftStorage sessionStorage files
const ALLOWED_STORAGE_FILES = new Set([
  'src/utils/bookingDraftStorage.ts', // Whitelisted §5B.4 persistent booking draft across auth redirect
  'src/context/CurrencyContext.tsx', // UI display currency preference
  'src/context/LanguageContext.tsx', // UI locale preference
  'src/context/WishlistContext.tsx', // UI wishlist preference
  'src/components/layout/CustomerNotificationCenter.tsx', // UI notification read state
  'src/components/catalog/TourDetailsClient.tsx', // UI helpful-review toggle
  'e2e/protected-features-smoke.spec.ts', // Smoke test asserting bookingDraftStorage sessionStorage
]);

// Legacy pre-P1/P2/P3 files with remaining localStorage/sessionStorage to be migrated in P1-P3
const LEGACY_STORAGE_ALLOWLIST = new Set([
  'src/app/(public)/account/page.tsx',
  'src/app/(public)/booking/[token]/page.tsx',
  'src/app/(public)/checkout/[tourId]/page.tsx',
  'src/app/auth/callback/page.tsx',
  'src/components/layout/AffiliateTracker.tsx',
  'src/components/modals/AskQuestionModal.tsx',
  'src/components/modals/MessageHostModal.tsx',
]);

const REGEX_RULES = [
  {
    name: 'Brand name ("Talago Tours" / "Talago Travel")',
    regex: /\btalago\s+(tours|travel)\b/i,
  },
  {
    name: 'Fake/placeholder markers (SYNTH / synthetic / lorem / placeholder review / fake)',
    regex: /\b(SYNTH(-\w*)?|synthetic|lorem|placeholder\s+review|fake)\b/i,
  },
  {
    name: 'Cart remnants ("Add to Cart" / "Trip Cart" / "ShoppingBag" / "useCart")',
    regex: /\b(Add to Cart|Trip Cart|ShoppingBag|useCart)\b/i,
  },
  {
    name: 'Legacy tooling ("graphify" / "antigravity" / "gemini.md" / ".cursorrules")',
    regex: /\b(graphify|antigravity|gemini\.md|\.cursorrules)\b/i,
  },
  {
    name: 'Legacy /partner/ route reference',
    regex: /\/partner\//,
  },
  {
    name: 'Orphan TODO/FIXME/HACK without BACKLOG ID (e.g. TODO(B-123))',
    regex: /\b(TODO|FIXME|HACK)\b(?!\(B-\d+\))/,
  },
  {
    name: 'console.log in src/',
    regex: /\bconsole\.log\s*\(/,
    onlyIn: ['src'],
  },
  {
    name: '@ts-ignore / @ts-expect-error without justification comment',
    regex: /@ts-(ignore|expect-error)(?!\s*[-:]?\s*\S{3,})/,
    onlyIn: ['src', 'e2e'],
  },
  {
    name: 'Unjustified `any` in new architecture (src/modules, src/ui, e2e)',
    regex: /(:\s*any\b|\bas\s+any\b|<any>)(?!.*\/\/)/,
    onlyIn: ['src/modules', 'src/ui', 'e2e'],
  },
  {
    name: 'Hardcoded country/city/region name in UI/locales (AGENTS.md §2)',
    regex: /\b(Egypt|Egyptian|Hurghada|Cairo|Red Sea|Sharm El Sheikh|Sharm|Luxor|Marsa Alam|El Gouna|Makadi|Soma Bay)\b/i,
    onlyIn: ['src/locales', 'src/components', 'src/app'],
    excludeFiles: ['src/components/checkout/CountryCodeSelector.tsx'],
  },
  {
    name: 'Hardcoded rating badge, "Verified Local Operator", or hardcoded copyright year (AGENTS.md §2 & §8)',
    regex: /(\b[45]\.\d\/5\b|Verified Local Operator|(?:©|&copy;)\s*20\d{2})/i,
    onlyIn: ['src'],
  },
];

function isExcluded(relPath) {
  const norm = path.normalize(relPath);
  return EXCLUDED_PATHS.some((ex) => norm === ex || norm.startsWith(ex + path.sep));
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full);
    if (isExcluded(rel)) continue;
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (EXTS.has(path.extname(entry.name))) {
      out.push({ full, rel });
    }
  }
  return out;
}

const violations = [];
for (const dir of SCAN_DIRS) {
  const files = walk(path.join(ROOT, dir));
  for (const { full, rel } of files) {
    const unixRel = rel.replace(/\\/g, '/');
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const rule of REGEX_RULES) {
      if (rule.excludeFiles && rule.excludeFiles.includes(unixRel)) {
        continue;
      }
      if (rule.onlyIn && !rule.onlyIn.some((prefix) => unixRel.startsWith(prefix + '/'))) {
        continue;
      }
      lines.forEach((line, idx) => {
        if (rule.regex.test(line)) {
          violations.push({
            file: unixRel,
            line: idx + 1,
            rule: rule.name,
            snippet: line.trim().slice(0, 120),
          });
        }
      });
    }

    // Rule 8: localStorage / sessionStorage (src/ and e2e/ only)
    if (unixRel.startsWith('src/') || unixRel.startsWith('e2e/')) {
      if (!ALLOWED_STORAGE_FILES.has(unixRel) && !LEGACY_STORAGE_ALLOWLIST.has(unixRel)) {
        lines.forEach((line, idx) => {
          if (/\b(localStorage|sessionStorage)\b/.test(line)) {
            violations.push({
              file: unixRel,
              line: idx + 1,
              rule: 'Disallowed localStorage/sessionStorage (only UI prefs & bookingDraftStorage allowed)',
              snippet: line.trim().slice(0, 120),
            });
          }
        });
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`[check-banned] FAILED with ${violations.length} violation(s):`);
  for (const v of violations.slice(0, 50)) {
    console.error(`  ${v.file}:${v.line} [${v.rule}] -> ${v.snippet}`);
  }
  if (violations.length > 50) {
    console.error(`  ...and ${violations.length - 50} more.`);
  }
  process.exit(1);
}

console.log('[check-banned] PASSED (0 violations across 10 rules).');
