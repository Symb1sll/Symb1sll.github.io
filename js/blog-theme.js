(() => {
  'use strict';

  const root = document.documentElement;
  const modes = ['system', 'light', 'dark'];
  const labels = { system: '跟随系统', light: '浅色', dark: '深色' };
  const storageKey = 'symb1sll-theme';
  let mode = 'system';

  try {
    const saved = localStorage.getItem(storageKey);
    if (modes.includes(saved)) mode = saved;
  } catch {
    // The browser may block storage for this page.
  }

  function applyTheme() {
    if (mode === 'system') delete root.dataset.theme;
    else root.dataset.theme = mode;
  }
  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-theme-toggle]');
    const nextMode = () => modes[(modes.indexOf(mode) + 1) % modes.length];
    function labelToggle() {
      toggle.dataset.mode = mode;
      toggle.title = `当前主题为${labels[mode]}，切换为${labels[nextMode()]}`;
      toggle.setAttribute('aria-label', toggle.title);
    }
    labelToggle();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      mode = nextMode();
      applyTheme();
      labelToggle();
      try {
        localStorage.setItem(storageKey, mode);
      } catch {
        // The theme still applies to the current page.
      }
      document.dispatchEvent(new Event('blog-theme-change'));
    });

    const mascotToggles = document.querySelectorAll('[data-mascot-toggle]');
    let frame;
    for (const toggle of mascotToggles) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        if (frame) {
          frame.remove();
          frame = undefined;
        } else {
          frame = document.createElement('iframe');
          frame.className = 'mascot-frame';
          frame.title = 'Live2D 看板娘';
          frame.tabIndex = -1;
          frame.src = toggle.dataset.src;
          document.body.append(frame);
        }
        for (const control of mascotToggles) control.setAttribute('aria-pressed', String(Boolean(frame)));
        toggle.closest('dialog')?.close();
      });
    }
  });
})();
