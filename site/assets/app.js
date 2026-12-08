(() => {
  function setupRssCopy() {
    const link = document.querySelector('[data-copy-rss]');
    if (!link) return;

    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      area.remove();
      return copied;
    }

    link.addEventListener('click', async (event) => {
      event.preventDefault();
      const original = 'Copy RSS';
      const status = document.querySelector('[data-copy-status]');
      try {
        const copied = await copyText(link.dataset.copyRss || link.href);
        if (!copied) throw new Error('copy failed');
        link.textContent = 'Copied';
        link.classList.add('copied');
        if (status) status.textContent = 'RSS feed address copied';
      } catch {
        link.textContent = 'RSS feed';
        if (status) status.textContent = 'Copying failed; opening the feed link still works';
      }
      window.setTimeout(() => {
        link.textContent = original;
        link.classList.remove('copied');
      }, 1600);
    });
  }

  function enhanceExpanders(root = document) {
    for (const trigger of root.querySelectorAll('[data-expand]')) {
      if (trigger.dataset.expandEnhanced) continue;
      trigger.dataset.expandEnhanced = 'true';
      if (!trigger.matches('button, a')) {
        trigger.setAttribute('role', 'button');
        trigger.setAttribute('tabindex', '0');
      }
      if (!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false');
    }
  }

  function expanderPanel(trigger) {
    const key = trigger.getAttribute('data-expand') || '';
    if (!key) {
      return trigger.nextElementSibling?.matches('[data-expand-panel]') ? trigger.nextElementSibling : null;
    }
    const scope = trigger.closest('[data-expand-scope]') || trigger.closest('article') || document;
    return scope.querySelector(`[data-expand-panel="${CSS.escape(key)}"]`);
  }

  function setExpander(trigger, open) {
    const panel = expanderPanel(trigger);
    if (!panel) return;
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
  }

  function setupExpanders() {
    enhanceExpanders();
    document.addEventListener('click', (event) => {
      const close = event.target.closest('[data-expand-close]');
      if (close) {
        const panel = close.closest('[data-expand-panel]');
        const scope = close.closest('[data-expand-scope]') || close.closest('article') || document;
        const key = panel?.getAttribute('data-expand-panel') || '';
        const trigger = key ? scope.querySelector(`[data-expand="${CSS.escape(key)}"]`) : null;
        if (trigger) {
          setExpander(trigger, false);
          trigger.focus();
        }
        return;
      }

      const trigger = event.target.closest('[data-expand]');
      if (!trigger) return;
      event.preventDefault();
      enhanceExpanders(trigger.parentElement || document);
      setExpander(trigger, trigger.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const trigger = event.target.closest?.('[data-expand]');
      if (!trigger || trigger.matches('button, a')) return;
      event.preventDefault();
      setExpander(trigger, trigger.getAttribute('aria-expanded') !== 'true');
    });
  }

  function activateScripts(root) {
    const scripts = [...root.querySelectorAll('script')];
    for (const script of scripts) {
      const replacement = document.createElement('script');
      for (const attribute of script.attributes) {
        replacement.setAttribute(attribute.name, attribute.value);
      }
      replacement.textContent = script.textContent;
      script.replaceWith(replacement);
    }
  }

  function setupSearch() {
    const input = document.querySelector('[data-search-input]');
    const stream = document.querySelector('[data-stream]');
    if (!input || !stream) return;

    const meta = document.querySelector('meta[name="posts-json"]');
    const status = document.querySelector('[data-search-status]');
    const noResults = document.querySelector('[data-no-results]');
    const staticPagination = document.querySelector('[data-static-pagination]');
    const initialNodes = [...stream.children].filter((node) => node !== noResults);
    const nodeCache = new Map();
    const perPage = 10;

    for (const node of initialNodes) {
      if (node.dataset?.postSlug) nodeCache.set(node.dataset.postSlug, node);
    }

    const searchPagination = document.createElement('nav');
    searchPagination.className = 'pagination wrap search-pagination';
    searchPagination.setAttribute('aria-label', 'Search result pages');
    searchPagination.hidden = true;
    stream.insertAdjacentElement('afterend', searchPagination);

    let postsPromise = null;
    let timer = 0;
    let token = 0;
    let page = 1;

    function loadPosts() {
      if (!postsPromise) {
        postsPromise = fetch(meta?.content || 'posts.json')
          .then((response) => {
            if (!response.ok) throw new Error(`posts.json returned ${response.status}`);
            return response.json();
          })
          .then((data) => data.posts || []);
      }
      return postsPromise;
    }

    function postNode(post) {
      if (nodeCache.has(post.slug)) return nodeCache.get(post.slug);
      const template = document.createElement('template');
      template.innerHTML = post.articleHtml.trim();
      const node = template.content.firstElementChild;
      activateScripts(node);
      enhanceExpanders(node);
      nodeCache.set(post.slug, node);
      return node;
    }

    function escapeRegExp(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function includesTerm(haystack, term) {
      if (term.length > 3) return haystack.includes(term);
      return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}([^a-z0-9]|$)`).test(haystack);
    }

    function scorePost(post, terms) {
      const title = post.title.toLowerCase();
      const tags = post.tags.join(' ').toLowerCase();
      const text = (post.text || '').toLowerCase();
      let score = 0;
      for (const term of terms) {
        const inTitle = includesTerm(title, term);
        const inTags = includesTerm(tags, term);
        const inText = includesTerm(text, term);
        if (!inTitle && !inTags && !inText) return -1;
        if (inTitle) score += 80;
        if (inTags) score += 40;
        if (inText) score += 10;
      }
      return score;
    }

    function restoreStatic() {
      if (status) status.textContent = '';
      if (noResults) noResults.hidden = true;
      stream.replaceChildren(...initialNodes, ...(noResults ? [noResults] : []));
      if (staticPagination) staticPagination.hidden = false;
      searchPagination.hidden = true;
      searchPagination.replaceChildren();
    }

    function pagerButton(label, targetPage, disabled, rel) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pagination-step pagination-button';
      button.textContent = label;
      button.disabled = disabled;
      if (rel) button.setAttribute('rel', rel);
      button.addEventListener('click', () => {
        page = targetPage;
        renderSearch();
        stream.scrollIntoView({ block: 'start' });
      });
      return button;
    }

    function renderPager(resultCount, pageCount) {
      searchPagination.replaceChildren();
      if (pageCount <= 1) {
        searchPagination.hidden = true;
        return;
      }
      searchPagination.hidden = false;
      searchPagination.appendChild(pagerButton('Newer', page - 1, page <= 1, 'prev'));

      const list = document.createElement('ol');
      for (let number = 1; number <= pageCount; number += 1) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = String(number);
        button.className = 'pagination-button';
        if (number === page) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', () => {
          page = number;
          renderSearch();
          stream.scrollIntoView({ block: 'start' });
        });
        item.appendChild(button);
        list.appendChild(item);
      }
      searchPagination.appendChild(list);
      searchPagination.appendChild(pagerButton('Older', page + 1, page >= pageCount, 'next'));
    }

    async function renderSearch() {
      const query = input.value.trim().toLowerCase();
      const current = ++token;
      if (!query) {
        page = 1;
        restoreStatic();
        return;
      }

      if (status) status.textContent = 'Searching…';
      let posts;
      try {
        posts = await loadPosts();
      } catch {
        if (current !== token) return;
        if (status) status.textContent = 'Search data could not be loaded.';
        return;
      }
      if (current !== token) return;

      const terms = query.split(/\s+/).filter(Boolean);
      const matches = posts
        .map((post) => ({ post, score: scorePost(post, terms) }))
        .filter((entry) => entry.score >= 0)
        .sort((a, b) => b.score - a.score || new Date(b.post.date) - new Date(a.post.date))
        .map((entry) => entry.post);

      const pageCount = Math.max(1, Math.ceil(matches.length / perPage));
      page = Math.min(Math.max(1, page), pageCount);
      const visible = matches.slice((page - 1) * perPage, page * perPage);
      const nodes = visible.map(postNode);

      if (noResults) noResults.hidden = matches.length !== 0;
      stream.replaceChildren(...nodes, ...(noResults ? [noResults] : []));
      if (staticPagination) staticPagination.hidden = true;
      renderPager(matches.length, pageCount);

      if (status) {
        const noun = matches.length === 1 ? 'result' : 'results';
        status.textContent = `${matches.length} ${noun} for “${input.value.trim()}”`;
      }
    }

    input.addEventListener('input', () => {
      page = 1;
      window.clearTimeout(timer);
      timer = window.setTimeout(renderSearch, 140);
    });
  }

  setupRssCopy();
  setupExpanders();
  setupSearch();
})();
