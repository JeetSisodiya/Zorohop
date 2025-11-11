// Simple unit-style path validation for a static site.
// Scans HTML/CSS for src/href/url() references, ensures files exist locally,
// and flags absolute-leading-slash paths that break on GitHub Pages.
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const rootFiles = listFiles(projectRoot, ['.html', '.css']);

const results = {
  units: [],
  summary: { totalChecks: 0, failures: 0, warnings: 0 },
};

function listFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.git')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(full, exts));
    } else {
      if (exts.includes(path.extname(entry.name))) out.push(full);
    }
  }
  return out;
}

function extractRefs(filePath, content) {
  const refs = [];
  // src="", href="" (basic)
  const attrRegex = /\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = attrRegex.exec(content))) {
    refs.push({ type: 'attr', ref: m[1], index: m.index });
  }
  // url('...') or url("...") or url(...)
  const urlRegex = /url\((['"]?)([^)'"]+)\1\)/gi;
  while ((m = urlRegex.exec(content))) {
    refs.push({ type: 'css-url', ref: m[2], index: m.index, outer: m[0] });
  }
  return refs;
}

function isExternal(href) {
  return /^(https?:)?\/\//i.test(href) || href.startsWith('data:') || href.startsWith('mailto:') || href.startsWith('tel:');
}

function normalizeLocal(baseDir, href) {
  // Ignore anchors and empty
  if (!href || href.startsWith('#') || href.startsWith('javascript:')) return null;
  // flag absolute paths
  const isAbsoluteSlash = href.startsWith('/');
  // Compute candidate local path
  let candidate;
  if (isAbsoluteSlash) {
    // Absolute from repo root on local FS (treat as relative to project root)
    candidate = path.join(projectRoot, href.replace(/^\/+/, ''));
  } else {
    candidate = path.join(baseDir, href);
  }
  return { candidate, isAbsoluteSlash };
}

for (const file of rootFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const baseDir = path.dirname(file);
  const refs = extractRefs(file, content);
  const unit = { file: path.relative(projectRoot, file), checks: [] };

  for (const { ref } of refs) {
    results.summary.totalChecks++;
    // Ignore template placeholders like ${...}
    if (/\$\{[^}]+\}/.test(ref)) {
      unit.checks.push({ ref, status: 'ok', note: 'skipped-template' });
      continue;
    }
    // Ignore inner SVG pattern refs like %23grid and data URLs
    if (ref.startsWith('%23') || isExternal(ref) || (typeof outer === 'string' && outer.includes('data:image'))) {
      unit.checks.push({ ref, status: 'ok', note: 'external' });
      continue;
    }
    const norm = normalizeLocal(baseDir, ref);
    if (!norm) {
      unit.checks.push({ ref, status: 'ok', note: 'skipped-anchor' });
      continue;
    }
    const { candidate, isAbsoluteSlash } = norm;
    const exists = fs.existsSync(candidate);
    if (!exists) {
      results.summary.failures++;
      unit.checks.push({
        ref,
        status: 'fail',
        resolved: path.relative(projectRoot, candidate),
        note: isAbsoluteSlash ? 'missing (and starts with /)' : 'missing',
      });
    } else {
      unit.checks.push({
        ref,
        status: 'ok',
        resolved: path.relative(projectRoot, candidate),
        note: isAbsoluteSlash ? 'warning: leading / may break on GitHub Pages' : 'exists',
      });
      if (isAbsoluteSlash) results.summary.warnings++;
    }
  }
  results.units.push(unit);
}

// Pretty print report
function print() {
  const lines = [];
  lines.push('Static Path Unit Report');
  lines.push(`Total Checks: ${results.summary.totalChecks}`);
  lines.push(`Failures: ${results.summary.failures}`);
  lines.push(`Warnings: ${results.summary.warnings}`);
  lines.push('');
  for (const u of results.units) {
    const failed = u.checks.filter(c => c.status === 'fail');
    const warned = u.checks.filter(c => c.status === 'ok' && c.note.startsWith('warning'));
    if (failed.length === 0 && warned.length === 0) continue; // keep output tight; only show issues
    lines.push(`[Unit] ${u.file}`);
    for (const c of failed) {
      lines.push(`  [FAIL] ${c.ref} -> ${c.resolved} (${c.note})`);
    }
    for (const c of warned) {
      lines.push(`  [WARN] ${c.ref} -> ${c.resolved} (${c.note})`);
    }
    lines.push('');
  }
  console.log(lines.join('\n'));
  process.exit(results.summary.failures > 0 ? 1 : 0);
}

print();


