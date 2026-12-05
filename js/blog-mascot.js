(() => {
  'use strict';

  const mascot = document.getElementById('blog-mascot');
  if (!mascot) return;

  const toggles = document.querySelectorAll('[data-mascot-toggle]');
  const avatarToggle = document.querySelector('[data-sidebar-open]');
  const figure = mascot.querySelector('[data-mascot-greet]');
  const lift = mascot.querySelector('[data-mascot-lift]');
  const picture = mascot.querySelector('[data-mascot-picture]');
  const template = mascot.querySelector('[data-mascot-frames]');
  const sparks = mascot.querySelector('[data-mascot-sparks]');
  const message = mascot.querySelector('[data-mascot-message]');
  const dismiss = mascot.querySelector('[data-mascot-close]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const greetings = ['你好呀，欢迎来小窝。', '我刚把星星数到一半。', '翻累了？歇一小会儿吧。'];
  let greeting = 0;
  let owner;
  let messageTimer;
  let animations = [];

  function stopAnimations() {
    for (const animation of animations) animation.cancel();
    animations = [];
  }

  function resetTilt() {
    figure.style.removeProperty('--mascot-x');
    figure.style.removeProperty('--mascot-y');
    figure.style.removeProperty('--mascot-tilt');
  }

  function loadPictures() {
    const idle = picture.querySelector('[data-mascot-idle]');
    const ready = idle?.complete && idle.naturalWidth > 0;
    if (!ready) message.textContent = '看板娘正在加载…';
    if (idle && (ready || !idle.complete)) {
      const wink = picture.querySelector('[data-mascot-wink]');
      if (wink?.complete && !wink.naturalWidth) {
        const retry = template.content.querySelector('[data-mascot-wink]').cloneNode(true);
        wink.replaceWith(retry);
      }
      return;
    }

    figure.disabled = true;
    const frames = template.content.cloneNode(true);
    const idleFrame = frames.querySelector('[data-mascot-idle]');
    idleFrame.addEventListener('load', () => {
      if (!idleFrame.isConnected) return;
      figure.disabled = false;
      message.textContent = '';
    }, { once: true });
    idleFrame.addEventListener('error', () => {
      if (idleFrame.isConnected && !mascot.hidden) message.textContent = '看板娘加载失败，关掉后可以重试。';
    }, { once: true });
    picture.replaceChildren(frames);
  }

  function setOpen(open) {
    mascot.hidden = !open;
    for (const toggle of toggles) toggle.setAttribute('aria-pressed', String(open));
    if (open) {
      loadPictures();
      return;
    }
    clearTimeout(messageTimer);
    message.textContent = '';
    stopAnimations();
    resetTilt();
  }

  function closeMascot() {
    setOpen(false);
    owner?.focus({ preventScroll: true });
  }

  for (const toggle of toggles) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const sidebar = toggle.closest('dialog');
      const show = mascot.hidden;
      if (show) owner = sidebar ? avatarToggle : toggle;
      setOpen(show);
      if (sidebar) {
        if (show) sidebar.addEventListener('close', () => dismiss.focus({ preventScroll: true }), { once: true });
        sidebar.close();
      } else if (show) {
        dismiss.focus({ preventScroll: true });
      }
    });
  }

  dismiss.addEventListener('click', closeMascot);
  mascot.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMascot();
  });

  figure.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const bounds = mascot.getBoundingClientRect();
    const clamp = number => Math.max(-1, Math.min(1, number));
    const x = clamp(2 * (event.clientX - bounds.left) / bounds.width - 1);
    const y = clamp(2 * (event.clientY - bounds.top) / bounds.height - 1);
    figure.style.setProperty('--mascot-x', `${x * 5}px`);
    figure.style.setProperty('--mascot-y', `${y * 3}px`);
    figure.style.setProperty('--mascot-tilt', `${x * 3}deg`);
  });
  figure.addEventListener('pointerleave', resetTilt);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      stopAnimations();
      resetTilt();
    }
  });

  figure.addEventListener('click', () => {
    clearTimeout(messageTimer);
    message.textContent = greetings[greeting];
    greeting = (greeting + 1) % greetings.length;
    messageTimer = setTimeout(() => { message.textContent = ''; }, 3400);
    if (reducedMotion.matches || typeof lift.animate !== 'function') return;

    stopAnimations();
    animations.push(lift.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-10px) scale(1.025)', offset: .35 },
      { transform: 'translateY(1px) scale(.99)', offset: .76 },
      { transform: 'translateY(0) scale(1)' }
    ], { duration: 620, easing: 'ease-out' }));

    const wink = picture.querySelector('[data-mascot-wink]');
    if (wink?.complete && wink.naturalWidth) {
      animations.push(wink.animate([
        { opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 1, offset: .7 }, { opacity: 0 }
      ], { duration: 410, delay: 65 }));
    }

    animations.push(sparks.animate([
      { opacity: 0, transform: 'translateY(4px) scale(.6)' },
      { opacity: 1, transform: 'translateY(-3px) scale(1)', offset: .3 },
      { opacity: 0, transform: 'translateY(-18px) scale(1.1)' }
    ], { duration: 730, easing: 'ease-out' }));
  });
})();
