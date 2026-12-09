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
      const announce = (message) => {
        if (!status) return;
        status.textContent = '';
        window.setTimeout(() => { status.textContent = message; }, 20);
      };
      try {
        const copied = await copyText(link.dataset.copyRss || link.href);
        if (!copied) throw new Error('copy failed');
        link.textContent = 'Copied';
        link.classList.add('copied');
        announce('RSS feed address copied');
      } catch {
        link.textContent = 'RSS feed';
        announce('Copying failed');
      }
      window.setTimeout(() => {
        link.textContent = original;
        link.classList.remove('copied');
      }, 1600);
    });
  }

  function setupDisplayPreferences() {
    const root = document.documentElement;
    const themeButton = document.querySelector('[data-theme-toggle]');
    const readabilityButton = document.querySelector('[data-readability-toggle]');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function stored(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    }

    function store(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    }

    function applyTheme(theme) {
      const dark = theme === 'dark';
      root.dataset.theme = dark ? 'dark' : 'light';
      if (themeColor) themeColor.setAttribute('content', dark ? '#111514' : '#f7f7f4');
      if (!themeButton) return;
      themeButton.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }

    function applyReadability(enabled) {
      root.dataset.readability = enabled ? 'on' : 'off';
      if (!readabilityButton) return;
      readabilityButton.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }

    applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
    applyReadability(root.dataset.readability === 'on');

    themeButton?.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      store('blog-theme', next);
    });

    readabilityButton?.addEventListener('click', () => {
      const next = root.dataset.readability !== 'on';
      applyReadability(next);
      store('blog-readability', next ? '1' : '0');
    });

    const followSystemTheme = (event) => {
      if (!stored('blog-theme')) applyTheme(event.matches ? 'dark' : 'light');
    };
    if (systemDark?.addEventListener) systemDark.addEventListener('change', followSystemTheme);
    else if (systemDark?.addListener) systemDark.addListener(followSystemTheme);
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
    const pendingScriptNodes = new Set();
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
      pendingScriptNodes.add(node);
      enhanceExpanders(node);
      nodeCache.set(post.slug, node);
      return node;
    }

    function escapeRegExp(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function highlightScopes(root) {
      const scopes = [root];
      for (const template of root.querySelectorAll('template')) scopes.push(template.content);
      return scopes;
    }

    function clearHighlights(root) {
      for (const scope of highlightScopes(root)) {
        for (const mark of scope.querySelectorAll('mark[data-search-hit]')) {
          mark.replaceWith(document.createTextNode(mark.textContent));
        }
        scope.normalize();
      }
    }

    function clearAllHighlights() {
      for (const node of nodeCache.values()) clearHighlights(node);
    }

    function findTerm(haystack, term, offset) {
      if (term.length > 3) return haystack.indexOf(term, offset);
      let index = haystack.indexOf(term, offset);
      while (index !== -1) {
        const end = index + term.length;
        const before = index === 0 || /[^a-z0-9]/.test(haystack[index - 1]);
        const after = end === haystack.length || /[^a-z0-9]/.test(haystack[end]);
        if (before && after) return index;
        index = haystack.indexOf(term, index + 1);
      }
      return -1;
    }

    function nextMatch(haystack, terms, offset) {
      let best = null;
      for (const term of terms) {
        const index = findTerm(haystack, term, offset);
        if (index === -1) continue;
        if (!best || index < best.index || (index === best.index && term.length > best.length)) {
          best = { index, length: term.length };
        }
      }
      return best;
    }

    function highlightTextNode(node, terms) {
      const text = node.nodeValue;
      const haystack = text.toLowerCase();
      let match = nextMatch(haystack, terms, 0);
      if (!match) return;

      const fragment = document.createDocumentFragment();
      let position = 0;
      while (match) {
        if (match.index > position) fragment.append(text.slice(position, match.index));
        const mark = document.createElement('mark');
        mark.dataset.searchHit = 'true';
        mark.textContent = text.slice(match.index, match.index + match.length);
        fragment.append(mark);
        position = match.index + match.length;
        match = nextMatch(haystack, terms, position);
      }
      if (position < text.length) fragment.append(text.slice(position));
      node.replaceWith(fragment);
    }

    function highlightMatches(root, terms) {
      clearHighlights(root);
      if (!terms.length) return;
      const blocked = 'script,style,noscript,iframe,object,svg,input,textarea,select,.visually-hidden';
      for (const scope of highlightScopes(root)) {
        const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            if (node.parentElement?.closest(blocked)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          },
        });
        const textNodes = [];
        while (walker.nextNode()) textNodes.push(walker.currentNode);
        for (const node of textNodes) highlightTextNode(node, terms);
      }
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
      clearAllHighlights();
      stream.replaceChildren(...initialNodes, ...(noResults ? [noResults] : []));
      if (staticPagination) staticPagination.hidden = false;
      searchPagination.hidden = true;
      searchPagination.replaceChildren();
    }

    function moveFocusToResults() {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      stream.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      const firstResult = stream.querySelector('.essay-title a');
      (firstResult || stream).focus({ preventScroll: true });
    }

    function pagerButton(label, targetPage, disabled) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pagination-step pagination-button';
      button.textContent = label;
      button.setAttribute('aria-label', `${label} search results`);
      button.disabled = disabled;
      button.addEventListener('click', async () => {
        page = targetPage;
        await renderSearch();
        moveFocusToResults();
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
      searchPagination.appendChild(pagerButton('Newer', page - 1, page <= 1));

      const list = document.createElement('ol');
      for (let number = 1; number <= pageCount; number += 1) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = String(number);
        button.className = 'pagination-button';
        const context = document.createElement('span');
        context.className = 'visually-hidden';
        context.textContent = ` of ${pageCount} search result pages`;
        button.appendChild(context);
        if (number === page) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', async () => {
          page = number;
          await renderSearch();
          moveFocusToResults();
        });
        item.appendChild(button);
        list.appendChild(item);
      }
      searchPagination.appendChild(list);
      searchPagination.appendChild(pagerButton('Older', page + 1, page >= pageCount));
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

      const terms = [...new Set(query.split(/\s+/).filter(Boolean))];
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
      clearAllHighlights();
      stream.replaceChildren(...nodes, ...(noResults ? [noResults] : []));
      for (const node of nodes) {
        if (!pendingScriptNodes.has(node)) continue;
        pendingScriptNodes.delete(node);
        activateScripts(node);
      }
      for (const node of nodes) highlightMatches(node, terms);
      if (staticPagination) staticPagination.hidden = true;
      renderPager(matches.length, pageCount);

      if (status) {
        const noun = matches.length === 1 ? 'result' : 'results';
        const resultText = `${matches.length} ${noun} for “${input.value.trim()}”`;
        status.textContent = pageCount > 1 ? `${resultText}; showing page ${page} of ${pageCount}` : resultText;
      }
    }

    input.addEventListener('input', () => {
      page = 1;
      window.clearTimeout(timer);
      timer = window.setTimeout(renderSearch, 140);
    });
  }

  setupRssCopy();
  setupDisplayPreferences();
  setupExpanders();
  setupSearch();
})();
