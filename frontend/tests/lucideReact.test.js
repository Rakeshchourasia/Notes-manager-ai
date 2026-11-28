/**
 * lucideReact.test.js
 *
 * Contract test for the lucide-react dependency upgrade.
 *
 * lucide-react 1.83.0 changes the available icon set: it removes the lab icons
 * bowl-chopsticks, burger, card-credit, football and pac-man-ghost and adds
 * others. The application must be on the 1.83+ line and every icon it imports
 * must still be exported by the installed package.
 *
 * Runs without network access after `npm install`:
 *   node --test tests/lucideReact.test.js
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as lucide from 'lucide-react';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');

// Icons removed from lucide-react 1.83.0 (lab icons).
const REMOVED_ICONS = new Set([
  'BowlChopsticks',
  'Burger',
  'CardCredit',
  'Football',
  'PacManGhost',
]);

function listSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) files.push(...listSourceFiles(fullPath));
    else if (/\.(js|jsx|ts|tsx)$/.test(entry)) files.push(fullPath);
  }
  return files;
}

function importedLucideNames(dir) {
  const names = new Set();
  const importPattern = /import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]/g;

  for (const file of listSourceFiles(dir)) {
    const source = readFileSync(file, 'utf8');
    let match;
    while ((match = importPattern.exec(source)) !== null) {
      for (const specifier of match[1].split(',')) {
        const name = specifier.trim().split(/\s+as\s+/)[0].trim();
        if (name) names.add(name);
      }
    }
  }
  return names;
}

describe('lucide-react upgrade contract', () => {
  test('installed lucide-react is on the 1.83+ line', () => {
    const pkg = JSON.parse(
      readFileSync(path.join(root, 'node_modules/lucide-react/package.json'), 'utf8')
    );
    const [major, minor] = pkg.version.split('.').map(Number);
    assert.ok(
      major > 1 || (major === 1 && minor >= 83),
      `expected lucide-react >= 1.83.0, found ${pkg.version}`
    );
  });

  test('every icon imported by the app exists in the installed package', () => {
    const imported = importedLucideNames(srcDir);
    assert.ok(imported.size > 0, 'expected the app to import at least one icon');

    const missing = [...imported].filter((name) => !(name in lucide)).sort();
    assert.deepEqual(missing, [], `missing lucide-react exports: ${missing.join(', ')}`);
  });

  test('app does not import icons removed in 1.83.0', () => {
    const imported = importedLucideNames(srcDir);
    const removed = [...imported].filter((name) => REMOVED_ICONS.has(name)).sort();
    assert.deepEqual(removed, [], `removed icons still imported: ${removed.join(', ')}`);
  });
});
