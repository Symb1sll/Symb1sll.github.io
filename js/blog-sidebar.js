(() => {
  'use strict';

  const sidebar = document.querySelector('[data-sidebar]');
  const avatar = document.querySelector('[data-sidebar-open]');

  if (typeof sidebar?.showModal === 'function') {
    avatar.hidden = false;
    avatar.addEventListener('click', () => {
      sidebar.showModal();
      avatar.setAttribute('aria-expanded', 'true');
    });
    sidebar.addEventListener('close', () => {
      avatar.setAttribute('aria-expanded', 'false');
      avatar.focus({ preventScroll: true });
    });
    sidebar.addEventListener('click', event => {
      if (event.target === sidebar) sidebar.close();
    });
  }

  const playlist = sidebar?.querySelector('[data-playlist]');
  if (playlist) {
    const choice = playlist.querySelector('[data-track-select]');
    const audio = playlist.querySelector('[data-track-audio]');
    const credits = playlist.querySelectorAll('[data-track-credit]');
    const status = playlist.querySelector('[data-music-status]');

    function showPlaybackError() {
      status.textContent = '这首曲目暂时无法播放，可以选另一首或稍后重试。';
    }

    function openTrack(play) {
      status.textContent = '';
      audio.src = choice.value;
      for (const [index, credit] of credits.entries()) credit.hidden = index !== choice.selectedIndex;
      if (play) {
        audio.play().catch(error => {
          if (error.name !== 'AbortError') showPlaybackError();
        });
      }
    }

    choice.addEventListener('change', () => openTrack(!audio.paused));
    audio.addEventListener('ended', () => {
      if (choice.selectedIndex === choice.options.length - 1) return;
      choice.selectedIndex += 1;
      openTrack(true);
    });
    audio.addEventListener('error', showPlaybackError);
    audio.addEventListener('loadeddata', () => { status.textContent = ''; });
  }

  const backToTop = document.querySelector('[data-back-to-top]');
  const scrollPercent = backToTop.querySelector('[data-scroll-percent]');
  let frame;

  function updateBackToTop() {
    frame = undefined;
    const root = document.scrollingElement;
    const max = root.scrollHeight - root.clientHeight;
    backToTop.hidden = max <= 0 || root.scrollTop < 320;
    if (!backToTop.hidden) scrollPercent.textContent = `${Math.min(100, Math.round(root.scrollTop / max * 100))}%`;
  }

  function queueBackToTop() {
    if (frame === undefined) frame = requestAnimationFrame(updateBackToTop);
  }

  addEventListener('scroll', queueBackToTop, { passive: true });
  addEventListener('resize', queueBackToTop);
  addEventListener('load', queueBackToTop);
  backToTop.addEventListener('click', () => {
    window.scrollTo(0, 0);
    document.getElementById('blog-main-content').focus({ preventScroll: true });
  });
  queueBackToTop();
})();
