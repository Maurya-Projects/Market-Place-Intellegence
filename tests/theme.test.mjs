import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('theme context defaults to dark and is installed at the root layout', () => {
  const layout = fs.readFileSync(path.join(root, 'src', 'app', 'layout.tsx'), 'utf8');
  assert.match(layout, /ThemeProvider/);
  assert.match(layout, /mp-theme/);
  assert.match(layout, /classList\.add\(['"]dark['"]\)/);

  const provider = fs.readFileSync(
    path.join(root, 'src', 'components', 'theme', 'ThemeProvider.tsx'),
    'utf8'
  );
  assert.match(provider, /createContext/);
  assert.match(provider, /['"]dark['"]/);

  const css = fs.readFileSync(path.join(root, 'src', 'app', 'globals.css'), 'utf8');
  assert.match(css, /html\.dark/);
  assert.match(css, /--mp-bg:/);
  assert.match(css, /color-scheme:\s*dark/);
  assert.match(css, /html\.dark \.bg-white/);

  const shell = fs.readFileSync(
    path.join(root, 'src', 'components', 'dashboard', 'AppShell.tsx'),
    'utf8'
  );
  assert.match(shell, /ThemeToggle/);
  const creditsChip = shell.indexOf('{availableCredits.toLocaleString()}');
  const headerToggle = shell.indexOf('<ThemeToggle');
  assert.ok(
    creditsChip > 0 && headerToggle > creditsChip,
    'theme toggle sits to the right of the credits bar'
  );
  assert.match(shell, /Tooltip/);
  assert.doesNotMatch(shell, /title="Switch workspace"/);

  const atlaskit = fs.readFileSync(
    path.join(root, 'src', 'components', 'ui', 'AtlaskitTheme.tsx'),
    'utf8'
  );
  assert.match(atlaskit, /colorMode:\s*theme/);
});

test('theme toggle uses sun/moon and Atlaskit tooltip, not native title tips', () => {
  const toggle = fs.readFileSync(
    path.join(root, 'src', 'components', 'theme', 'ThemeToggle.tsx'),
    'utf8'
  );
  assert.match(toggle, /\bSun\b/);
  assert.match(toggle, /\bMoon\b/);
  assert.match(toggle, /Tooltip/);
  assert.doesNotMatch(toggle, /\btitle=/);
  assert.doesNotMatch(toggle, /\bStar\b/);
  assert.doesNotMatch(toggle, /\bSparkles\b/);

  const tooltip = fs.readFileSync(
    path.join(root, 'src', 'components', 'ui', 'Tooltip.tsx'),
    'utf8'
  );
  assert.match(tooltip, /@atlaskit\/tooltip/);

  const icons = fs.readFileSync(path.join(root, 'src', 'components', 'ui', 'icons.tsx'), 'utf8');
  assert.match(icons, /export const Sun/);
  assert.match(icons, /export const Moon/);
});

test('interactive hover copy uses Atlaskit Tooltip instead of native title attributes', () => {
  const files = [
    'src/components/theme/ThemeToggle.tsx',
    'src/components/dashboard/AppShell.tsx',
    'src/app/dashboard/page.tsx',
    'src/app/dashboard/matrix/page.tsx',
    'src/app/dashboard/products/page.tsx',
    'src/app/dashboard/schedules/page.tsx',
    'src/app/dashboard/team/page.tsx',
    'src/app/dashboard/settings/page.tsx',
    'src/components/dashboard/DynamicFeatureShowcase.tsx',
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    const lines = src.split('\n');
    const hoverTitles = lines.filter((line, i) => {
      if (!/\btitle=/.test(line)) return false;
      if (/<(Modal|DropdownItemGroup)\b/.test(line)) return false;
      const window = lines.slice(Math.max(0, i - 20), i + 1).join('\n');
      if (window.lastIndexOf('<Modal') > window.lastIndexOf('</Modal>')) return false;
      return true;
    });
    assert.equal(hoverTitles.length, 0, `${rel} still has native title= tooltips:\n${hoverTitles.join('\n')}`);
    assert.match(src, /Tooltip/, `${rel} should wrap hover copy with Tooltip`);
  }
});

