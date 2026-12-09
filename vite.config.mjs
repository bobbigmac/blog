import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(projectRoot, 'dist');
const watchedSourceDirs = ['posts', 'content', 'site', 'assets', 'scripts'];

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function isSourceFile(file) {
  const relative = path.relative(projectRoot, file).replace(/\\/g, '/');
  return watchedSourceDirs.some((dir) => relative === dir || relative.startsWith(`${dir}/`));
}

function runBuild() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(projectRoot, 'scripts/build.js')], {
      cwd: projectRoot,
      stdio: 'inherit',
    });
    child.once('error', reject);
    child.once('close', (code) => resolve(code));
  });
}

function rewriteBlogBase() {
  return (req, res, next) => {
    if (!req.url) return next();
    const url = new URL(req.url, 'http://vite.local');

    if (url.pathname === '/' || url.pathname === '/blog') {
      res.statusCode = 302;
      res.setHeader('location', '/blog/');
      return res.end();
    }
    if (url.pathname.startsWith('/blog/')) {
      req.url = `${url.pathname.slice(5)}${url.search}`;
    }
    next();
  };
}

function serveGeneratedAssets() {
  return (req, res, next) => {
    if (!req.url) return next();
    const url = new URL(req.url, 'http://vite.local');
    const pathname = url.pathname.replace(/^\/+/, '');
    if (!pathname || pathname.endsWith('/')) return next();

    let file;
    try {
      file = path.join(dist, decodeURIComponent(pathname));
    } catch {
      res.statusCode = 400;
      return res.end();
    }

    const relative = path.relative(dist, file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      res.statusCode = 403;
      return res.end();
    }
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      return next();
    }
    if (!stat.isFile()) return next();
    if (path.extname(file) === '.html') return next();

    res.statusCode = 200;
    res.setHeader('content-type', contentTypes[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('cache-control', 'no-cache');
    const stream = fs.createReadStream(file);
    stream.on('error', () => {
      if (!res.headersSent) res.statusCode = 404;
      res.end();
    });
    stream.pipe(res);
  };
}

function blogRebuildPlugin() {
  let serverRef = null;
  let buildTimer = null;
  let building = false;
  let queued = false;
  const watchers = [];

  async function rebuild(reason) {
    if (building) {
      queued = true;
      return;
    }
    building = true;
    console.log(`[blog] rebuilding after ${reason}`);
    try {
      const code = await runBuild();
      if (code === 0) {
        console.log('[blog] build finished; reloading browser');
        serverRef?.ws.send({ type: 'full-reload' });
      } else {
        console.error(`[blog] build failed with exit code ${code}`);
      }
    } catch (error) {
      console.error('[blog] build failed', error);
    } finally {
      building = false;
      if (queued) {
        queued = false;
        rebuild('queued source changes');
      }
    }
  }

  function schedule(event, file) {
    if (typeof file !== 'string' || !isSourceFile(file)) return;
    clearTimeout(buildTimer);
    buildTimer = setTimeout(() => rebuild(`${event} ${path.relative(projectRoot, file)}`), 250);
  }

  return {
    name: 'blog-rebuild',
    configureServer(server) {
      serverRef = server;
      server.middlewares.use(rewriteBlogBase());
      server.middlewares.use(serveGeneratedAssets());

      for (const dir of watchedSourceDirs) {
        const source = path.join(projectRoot, dir);
        if (!fs.existsSync(source)) continue;
        const watcher = fs.watch(source, { recursive: true }, (event, filename) => {
          if (!filename) return;
          schedule(event, path.join(source, filename));
        });
        watcher.on('error', (error) => console.error(`[blog] watcher failed for ${dir}`, error));
        watchers.push(watcher);
      }

      server.httpServer?.once('close', () => {
        clearTimeout(buildTimer);
        for (const watcher of watchers.splice(0)) watcher.close();
      });
    },
  };
}

export default defineConfig({
  root: 'dist',
  base: '/',
  publicDir: false,
  plugins: [blogRebuildPlugin()],
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/dist/**', '**/node_modules/**', '**/.git/**', '**/.cache/**'],
    },
  },
});
