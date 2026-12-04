(() => {
  'use strict';

  const body = document.querySelector('[data-post-body]');
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('[data-reading-progress]');
  const toc = document.querySelector('[data-toc]');
  const copyStatus = document.querySelector('[data-copy-status]');

  async function copyText(text) {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Browsers may restrict clipboard access to trusted gestures.
    }

    const trigger = document.activeElement;
    const field = document.createElement('textarea');
    field.className = 'sr-only';
    field.value = text;
    field.readOnly = true;
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      trigger?.focus({ preventScroll: true });
    }
  }

  function bindCopy(button, getText, successMessage) {
    const label = button.textContent;
    let timer;
    button.addEventListener('click', async () => {
      const copied = await copyText(getText());
      copyStatus.textContent = copied ? successMessage : '复制失败，请手动复制。';
      button.textContent = copied ? '已复制' : '复制失败';
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = label; }, 1800);
    });
  }

  const share = document.querySelector('[data-copy-link]');
  share.hidden = false;
  bindCopy(share, () => document.querySelector('link[rel="canonical"]')?.href || location.href, '已复制文章链接。');

  for (const block of body.querySelectorAll('figure.highlight, pre:not(.highlight pre)')) {
    const code = block.matches('pre') ? block : block.querySelector('.code pre, pre:not(.gutter pre)');
    if (!code) continue;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-wrapper';
    block.before(wrapper);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制代码';
    wrapper.append(block, button);
    bindCopy(button, () => {
      const lines = Array.from(code.querySelectorAll(':scope > .line'), line => line.textContent);
      return lines.length ? lines.join('\n') : code.textContent;
    }, '已复制代码。');
  }

  if (toc && matchMedia('(max-width: 710px)').matches) toc.open = false;
  const tocLinks = Array.from(toc?.querySelectorAll('a[href^="#"]') || [], link => ({
    link,
    heading: body.querySelector(`#${CSS.escape(decodeURIComponent(link.hash.slice(1)))}`)
  })).filter(entry => entry.heading);
  let active;
  let pending = false;

  function syncReading() {
    pending = false;
    const top = header.offsetHeight + 16;
    const bounds = body.getBoundingClientRect();
    const length = Math.max(1, bounds.height - (innerHeight - top));
    const ratio = Math.min(1, Math.max(0, (top - bounds.top) / length));
    progress.style.setProperty('--reading-progress', ratio);

    let current;
    for (const { link, heading } of tocLinks) {
      if (heading.getBoundingClientRect().top > top + 4) break;
      current = link;
    }
    if (current !== active) {
      active?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'location');
      active = current;
    }
  }

  function scheduleReading() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(syncReading);
  }
  addEventListener('scroll', scheduleReading, { passive: true });
  addEventListener('resize', scheduleReading);
  if (typeof ResizeObserver === 'function') new ResizeObserver(scheduleReading).observe(body);
  scheduleReading();

  const comments = document.querySelector('[data-comments]');
  if (!comments) return;
  const load = comments.querySelector('[data-load-comments]');
  const mount = comments.querySelector('[data-comments-mount]');
  const commentStatus = comments.querySelector('[data-comment-status]');
  const commentsOrigin = 'https://utteranc.es';
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let readyFrame;
  const utterancesTheme = () => {
    const mode = document.documentElement.dataset.theme;
    return mode === 'dark' || (!mode && systemTheme.matches) ? 'github-dark' : 'github-light';
  };

  function syncCommentsTheme() {
    readyFrame?.contentWindow?.postMessage({ type: 'set-theme', theme: utterancesTheme() }, commentsOrigin);
  }
  document.addEventListener('blog-theme-change', syncCommentsTheme);
  systemTheme.addEventListener('change', syncCommentsTheme);

  load.hidden = false;
  load.addEventListener('click', () => {
    load.disabled = true;
    commentStatus.textContent = '正在加载评论…';
    const attempt = new AbortController();
    const options = { signal: attempt.signal };
    const timeout = setTimeout(showFailure, 12000);
    const script = document.createElement('script');
    script.src = `${commentsOrigin}/client.js`;
    script.setAttribute('repo', comments.dataset.repo);
    script.setAttribute('issue-term', 'pathname');
    script.setAttribute('theme', utterancesTheme());
    script.crossOrigin = 'anonymous';
    function stopWaiting() {
      clearTimeout(timeout);
      attempt.abort();
    }

    function showFailure() {
      stopWaiting();
      mount.replaceChildren();
      load.disabled = false;
      commentStatus.textContent = '评论加载失败。可以重试，或在 GitHub 查看讨论。';
    }

    addEventListener('message', event => {
      // Utterances reports the iframe height after its comments UI starts.
      if (event.origin !== commentsOrigin || event.data?.type !== 'resize' || !(event.data.height > 0)) return;
      const frame = mount.querySelector('iframe.utterances-frame');
      if (!frame || event.source !== frame.contentWindow) return;
      readyFrame = frame;
      stopWaiting();
      load.hidden = true;
      commentStatus.textContent = '评论已加载。';
      syncCommentsTheme();
    }, options);
    script.addEventListener('load', () => {
      if (!mount.querySelector('iframe.utterances-frame')) showFailure();
    }, options);
    script.addEventListener('error', showFailure, options);
    mount.append(script);
  });
})();
