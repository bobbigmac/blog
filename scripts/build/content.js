const fs = require('fs');
const path = require('path');
const MarkdownIt = require('markdown-it');
const { POSTS_DIR, TAG_SETS_FILE } = require('./config');
const { href, postUrl } = require('./paths');
const { decodeEntities, stripTags, proseText, truncate, unique } = require('./text');
const { walkFiles } = require('./files');

const markdown = new MarkdownIt({
  html: true,
  linkify: false,
  breaks: false,
});

function parseScalar(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.startsWith('"')) {
    try {
      return JSON.parse(text);
    } catch {
      return text.slice(1, -1);
    }
  }
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1).replace(/''/g, "'");
  return text;
}

function parseFrontmatter(source) {
  const match = String(source).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error('Missing frontmatter');
  const meta = {};
  let listKey = '';

  for (const line of match[1].split('\n')) {
    const listItem = line.match(/^\s+-\s+(.*)$/);
    if (listItem && listKey) {
      meta[listKey].push(parseScalar(listItem[1]));
      continue;
    }

    const index = line.indexOf(':');
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (!value) {
      meta[key] = [];
      listKey = key;
    } else {
      meta[key] = parseScalar(value);
      listKey = '';
    }
  }

  return { meta, body: match[2].trim() };
}

function readAttr(attrs, name) {
  const match = String(attrs || '').match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i'));
  return match ? match[1] : '';
}

function renderBody(body) {
  return String(body || '')
    .replaceAll('../../assets/', href('assets/'))
    .replaceAll('href="/posts/', `href="${href('posts/')}`);
}

function removeElementsByClass(html, className) {
  let output = String(html || '');
  const openRe = new RegExp(`<div\\b[^>]*class=["'][^"']*${className}[^"']*["'][^>]*>`, 'i');

  while (true) {
    const open = openRe.exec(output);
    if (!open) return output;

    const start = open.index;
    const tagRe = /<div\b[^>]*>|<\/div>/gi;
    tagRe.lastIndex = start + open[0].length;
    let depth = 1;
    let end = -1;
    let tag;

    while ((tag = tagRe.exec(output))) {
      if (tag[0].startsWith('</')) depth -= 1;
      else depth += 1;
      if (depth === 0) {
        end = tagRe.lastIndex;
        break;
      }
    }

    if (end === -1) return output;
    output = output.slice(0, start) + output.slice(end);
  }
}

function extractStandaloneEmbed(post, documentHtml) {
  const article = String(documentHtml || '').match(/<article\b[^>]*class=["'][^"']*article[^"']*["'][^>]*>([\s\S]*?)<\/article>/i);
  if (!article) {
    throw new Error(`Standalone post ${post.slug} does not contain an embeddable <article class="article"> fragment`);
  }

  let embed = removeElementsByClass(article[1], 'notes-slot');
  embed = embed.replace(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi, (all, attrs, inner) => {
    const id = readAttr(attrs, 'id');
    const target = `${href(postUrl(post))}${id ? `#${id}` : ''}`;
    return `<a class="claim-reference" href="${target}">${inner}</a>`;
  });
  return embed;
}

function finishPost(post) {
  const body = renderBody(post.body || '');
  const text = stripTags(body);
  const words = text ? text.split(/\s+/).length : 0;
  return {
    ...post,
    title: decodeEntities(post.title || 'Untitled'),
    tags: unique((post.tags || []).map((tag) => String(tag).trim()).filter(Boolean)),
    body,
    text,
    excerpt: post.excerpt || truncate(proseText(body)),
    readingMinutes: post.readingMinutes || Math.max(1, Math.ceil(words / 210)),
    format: post.format || 'article',
  };
}

function readTags(value) {
  if (Array.isArray(value)) return value;
  return String(value || '').split(',').map((tag) => tag.trim()).filter(Boolean);
}

function inputBody(body, extension) {
  return extension === '.md' ? markdown.render(body) : body;
}

function readPostFiles() {
  return walkFiles(POSTS_DIR, (file) => ['.md', '.html'].includes(path.extname(file)))
    .sort()
    .map((file) => {
      const extension = path.extname(file);
      const { meta, body: sourceBody } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
      const slug = meta.slug || path.basename(file, extension);
      const format = meta.format || 'article';
      const base = {
        title: meta.title,
        date: meta.date,
        slug,
        tags: readTags(meta.tags),
        excerpt: meta.excerpt,
        ogImage: meta.ogImage || meta['og-image'] || '',
        format,
        readingMinutes: Number(meta.readingMinutes) || undefined,
        sourceFile: path.relative(POSTS_DIR, file).replace(/\\/g, '/'),
      };

      if (format === 'standalone') {
        return finishPost({
          ...base,
          body: extractStandaloneEmbed(base, sourceBody),
          documentHtml: sourceBody,
        });
      }

      return finishPost({
        ...base,
        body: inputBody(sourceBody, extension),
      });
    });
}

function readPosts() {
  const posts = readPostFiles()
    .filter((post) => post.title && post.date && post.slug)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const duplicateSlugs = posts.map((post) => post.slug).filter((slug, index, slugs) => slugs.indexOf(slug) !== index);
  if (duplicateSlugs.length) throw new Error(`Duplicate post slugs: ${unique(duplicateSlugs).join(', ')}`);
  return posts;
}

function normaliseTag(tag) {
  return String(tag || '').trim().toLowerCase();
}

function readTagSets() {
  if (!fs.existsSync(TAG_SETS_FILE)) return [];
  return JSON.parse(fs.readFileSync(TAG_SETS_FILE, 'utf8')).map((set) => ({
    ...set,
    tags: unique((set.tags || []).map(normaliseTag).filter(Boolean)),
  }));
}

function tagsMatch(postTags, setTags) {
  const wanted = new Set(setTags.map(normaliseTag));
  return postTags.some((tag) => wanted.has(normaliseTag(tag)));
}

module.exports = {
  readPosts,
  readTagSets,
  tagsMatch,
  normaliseTag,
};
