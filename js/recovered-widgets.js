document.addEventListener('DOMContentLoaded', async () => {
  const quotes = [
    ['代码终于跑通了，我决定把刚才的三小时叫作调研。', '小窝随笔'],
    ['本来只想改一行，现在已经在给这件事写变更说明了。', '小窝随笔'],
    ['写完待办清单以后，我终于能把“写待办清单”划掉了。', '小窝随笔'],
    ['我整理了桌面，所有文件都很整齐地躺在“待整理”里。', '小窝随笔'],
    ['咖啡还没凉，刚才的灵感已经找不到了。', '小窝随笔'],
    ['浏览器开了三十个标签页，我现在只想找那个在放歌的。', '小窝随笔'],
    ['这段代码我很熟，熟到每次都得重新读一遍。', '小窝随笔'],
    ['每天都很自律，闹钟一响就准时按掉。', '小窝随笔'],
    ['跑步计划执行得很顺利，目录已经建好了。', '小窝随笔'],
    ['电脑提示我内存不足，我和它难得有一次共识。', '小窝随笔'],
    ['每次看到“仅需五分钟”，我就自觉给下午留出空档。', '小窝随笔'],
    ['我把东西放在最显眼的地方，现在正研究哪里算显眼。', '小窝随笔'],
    ['有些问题不必当场想通，先去吃饭，脑子和胃都需要版本更新。', '生活热补丁'],
    ['旅行前认真查了路线，到了以后就跟着卖烤串的走。', '小窝随笔'],
    ['写完注释才发现，我和昨天写代码的人意见不合。', '小窝随笔'],
    ['健身卡每天都躺得很端正，十分遵守休息日计划。', '小窝随笔'],
    ['天气预报说有雨，我带了伞，太阳表现得很有气势。', '小窝随笔'],
    ['我翻遍了冰箱，终于确定想吃的那道菜还没人做。', '小窝随笔'],
    ['书签插得很准，正好停在我上个月的雄心壮志上。', '小窝随笔'],
    ['周末起床后最大的成就，是及时把早饭改名叫午饭。', '小窝随笔'],
    ['拍了十张照片，最后选了第一张，后九张负责给它制造竞争。', '小窝随笔'],
    ['别人散步顺便捡灵感，我散步顺便买了两袋零食。', '小窝随笔'],
    ['别把自己绷成一根弦，风一吹就想跑调。', '轻喜剧生存手册'],
    ['我每天给自己留一点发呆的时间，今天不小心给它续了费。', '小窝随笔']
  ];

  const updateRecentPosts = async () => {
    const recentPostsContainer = document.querySelector('[data-recent-posts]');
    if (!recentPostsContainer) return;

    try {
      const response = await fetch('/recent-posts.json', { cache: 'no-store' });
      if (!response.ok) return;

      const posts = await response.json();
      recentPostsContainer.innerHTML = posts.map(post => `
        <li class="recent-posts-item">
          <a class="recent-posts-link" href="${post.path}" rel="bookmark">
            <time class="recent-posts-time">${post.date}</time>
            ${post.title}
          </a>
        </li>
      `).join('');
    } catch (error) {
      console.error('Failed to load recent posts:', error);
    }
  };

  const updateSiteInfo = async () => {
    const siteInfoRoot = document.querySelector('[data-site-info]');
    if (!siteInfoRoot) return;

    try {
      const response = await fetch('/site-info.json', { cache: 'no-store' });
      if (!response.ok) return;

      const info = await response.json();
      const articles = siteInfoRoot.querySelector('[data-site-info-articles]');
      const updated = siteInfoRoot.querySelector('[data-site-info-updated]');

      if (articles) articles.textContent = info.articleCount;
      if (updated) updated.textContent = info.lastUpdated;
    } catch (error) {
      console.error('Failed to load site info:', error);
    }
  };

  function rotateQuotes() {
    const cards = Array.from(document.querySelectorAll('[data-quote-card]'), root => ({
      root,
      text: root.querySelector('[data-quote-text]'),
      meta: root.querySelector('[data-quote-meta]'),
      next: root.querySelector('[data-quote-next]'),
      toggle: root.querySelector('[data-quote-auto]')
    })).filter(card => card.text && card.meta);
    if (!cards.length) return;

    let current = 0;
    let automatic = !matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render() {
      const [text, meta] = quotes[current];
      for (const card of cards) {
        card.text.textContent = text;
        card.meta.textContent = meta;
        card.text.classList.add('is-visible');
        card.meta.classList.add('is-visible');
      }
    }

    function nextQuote() {
      current = (current + 1) % quotes.length;
      render();
    }

    function updateToggles() {
      for (const { toggle } of cards) toggle?.setAttribute('aria-pressed', String(automatic));
    }

    for (const { next, toggle } of cards) {
      if (next) {
        next.hidden = false;
        next.addEventListener('click', nextQuote);
      }
      if (toggle) {
        toggle.hidden = false;
        toggle.addEventListener('click', () => {
          automatic = !automatic;
          updateToggles();
        });
      }
    }
    render();
    updateToggles();

    window.setInterval(() => {
      if (!automatic || document.hidden) return;
      const visible = cards.some(({ root }) => {
        const bounds = root.getBoundingClientRect();
        return bounds.height > 0 && bounds.top < innerHeight && bounds.bottom > 0;
      });
      if (visible) nextQuote();
    }, 12000);
  }

  rotateQuotes();
  await Promise.all([updateRecentPosts(), updateSiteInfo()]);
});
