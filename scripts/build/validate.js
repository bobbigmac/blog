const fs = require('fs');
const path = require('path');
const { DIST, BASE_PATH, ROOT, SITE_ORIGIN } = require('./config');
const { normaliseTag } = require('./content');
const { walkFiles, byteSize } = require('./files');

function validatePosts(posts, tagSets) {
  const errors = [];
  const warnings = [];

  for (const post of posts) {
    if (!post.title) errors.push(`Post ${post.slug || '(missing slug)'} has no title`);
    if (!post.date || Number.isNaN(new Date(post.date).getTime())) errors.push(`Post ${post.slug} has an invalid date`);
    if (!post.body) errors.push(`Post ${post.slug} has no embeddable body`);
    if (!post.text) warnings.push(`Post ${post.slug} has no plain text`);
  }

  const knownTags = new Set(posts.flatMap((post) => post.tags.map(normaliseTag)));
  for (const set of tagSets) {
    const unknown = set.tags.filter((tag) => !knownTags.has(normaliseTag(tag)));
    if (unknown.length) {
      warnings.push(`Quick pick ${set.slug} has ${unknown.length} tag${unknown.length === 1 ? '' : 's'} not currently used: ${unknown.join(', ')}`);
    }
  }

  return { errors, warnings };
}

function outputPathForUrl(url) {
  const clean = String(url || '').split(/[?#]/)[0];
  if (!clean.startsWith(BASE_PATH)) return '';
  const rel = clean.slice(BASE_PATH.length).replace(/^\/+/, '');
  if (!rel) return path.join(DIST, 'index.html');
  const direct = path.join(DIST, rel);
  if (rel.endsWith('/')) return path.join(DIST, rel, 'index.html');
  if (fs.existsSync(direct)) return direct;
  return path.join(DIST, rel, 'index.html');
}

function validateDist() {
  const errors = [];
  const warnings = [];
  const htmlFiles = walkFiles(DIST, (file) => file.endsWith('.html'));

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const relativeFile = path.relative(DIST, file).replace(/\\/g, '/');

    const singleMetadata = [
      ['description', /<meta\s+name="description"/g],
      ['canonical', /<link\s+rel="canonical"/g],
      ['OpenGraph image', /<meta\s+property="og:image"/g],
      ['OpenGraph image width', /<meta\s+property="og:image:width"\s+content="1200"/g],
      ['OpenGraph image height', /<meta\s+property="og:image:height"\s+content="630"/g],
      ['Twitter large card', /<meta\s+name="twitter:card"\s+content="summary_large_image"/g],
      ['JSON-LD', /<script\s+type="application\/ld\+json">/g],
    ];
    for (const [label, pattern] of singleMetadata) {
      const count = (html.match(pattern) || []).length;
      if (count !== 1) errors.push(`${relativeFile} has ${count} ${label} metadata entries`);
    }

    if ((html.match(/<a\s+class="skip-link"\s+href="#main-content"/g) || []).length !== 1) {
      errors.push(`${relativeFile} does not have exactly one skip link to main content`);
    }
    if ((html.match(/<main\s+id="main-content"\s+tabindex="-1"/g) || []).length !== 1) {
      errors.push(`${relativeFile} does not have exactly one focusable main landmark`);
    }

    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      if (!/\salt\s*=/i.test(match[0])) errors.push(`${relativeFile} has an image without an alt attribute`);
    }

    for (const match of html.matchAll(/(<a\b(?=[^>]*\btarget\s*=\s*(?:"_blank"|'_blank'))[^>]*>)([\s\S]*?)(<\/a>)/gi)) {
      if (!/opens in a new (?:tab|window)/i.test(match[2])) {
        errors.push(`${relativeFile} has a target="_blank" link without new-tab text for assistive technology`);
      }
    }

    if (/<section\b[^>]*class="[^"]*claim-panel/.test(html)) {
      errors.push(`${relativeFile} uses landmark sections for repeated claim panels instead of named groups`);
    }

    for (const match of html.matchAll(/\saria-controls=["']([^"']+)["']/gi)) {
      for (const id of match[1].trim().split(/\s+/)) {
        if (!new RegExp(`\\sid=["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(html)) {
          errors.push(`${relativeFile} has aria-controls referencing missing id ${id}`);
        }
      }
    }

    const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/);
    if (ogImage) {
      const localUrl = ogImage[1].startsWith(SITE_ORIGIN) ? ogImage[1].slice(SITE_ORIGIN.length) : ogImage[1];
      const output = outputPathForUrl(localUrl);
      if (!output || !fs.existsSync(output)) errors.push(`${relativeFile} references missing OpenGraph image ${ogImage[1]}`);
    }

    const jsonLd = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (jsonLd) {
      try {
        JSON.parse(jsonLd[1]);
      } catch {
        errors.push(`${relativeFile} has invalid JSON-LD`);
      }
    }

    const ids = new Map();
    for (const match of html.matchAll(/\sid=["']([^"']+)["']/gi)) {
      ids.set(match[1], (ids.get(match[1]) || 0) + 1);
    }
    const duplicateIds = [...ids.entries()].filter(([, count]) => count > 1);
    if (duplicateIds.length) {
      warnings.push(`${relativeFile} has duplicate ids: ${duplicateIds.map(([id]) => id).slice(0, 8).join(', ')}`);
    }

    for (const match of html.matchAll(/\s(?:href|src)=["']([^"']+)["']/gi)) {
      const url = match[1];
      if (!url.startsWith(BASE_PATH)) continue;
      const output = outputPathForUrl(url);
      if (output && !fs.existsSync(output)) {
        errors.push(`${relativeFile} links to missing local output ${url}`);
      }
    }
  }

  const allFiles = walkFiles(DIST);
  const totalBytes = allFiles.reduce((sum, file) => sum + byteSize(file), 0);
  const metrics = {
    files: allFiles.length,
    htmlFiles: htmlFiles.length,
    totalBytes,
    dist: path.relative(ROOT, DIST),
  };

  return { errors, warnings, metrics };
}

function assertValid({ posts, tagSets }) {
  const contentResult = validatePosts(posts, tagSets);
  const distResult = validateDist();
  const errors = [...contentResult.errors, ...distResult.errors];
  const warnings = [...contentResult.warnings, ...distResult.warnings];

  for (const warning of warnings) console.warn(`warning: ${warning}`);
  if (errors.length) {
    throw new Error(`Build validation failed:\n${errors.map((error) => `- ${error}`).join('\n')}`);
  }
  return { warnings, metrics: distResult.metrics };
}

module.exports = { assertValid };
