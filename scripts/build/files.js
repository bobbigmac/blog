const fs = require('fs');
const path = require('path');
const { DIST } = require('./config');

function copyDir(source, target) {
  if (!fs.existsSync(source)) return 0;
  let copied = 0;
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copied += copyDir(from, to);
    else if (entry.isFile()) {
      fs.copyFileSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function writeFile(route, content) {
  const cleanRoute = String(route).replace(/^\/+|\/+$/g, '');
  const file = cleanRoute ? path.join(DIST, cleanRoute, 'index.html') : path.join(DIST, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

function writeRaw(filePath, content) {
  const file = path.join(DIST, filePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

function walkFiles(dir, predicate = () => true) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(file, predicate));
    else if (entry.isFile() && predicate(file)) files.push(file);
  }
  return files;
}

function byteSize(file) {
  try {
    return fs.statSync(file).size;
  } catch {
    return 0;
  }
}

module.exports = {
  copyDir,
  writeFile,
  writeRaw,
  walkFiles,
  byteSize,
};
