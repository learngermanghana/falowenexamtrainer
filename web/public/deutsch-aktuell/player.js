(() => {
  function bind(link, player) {
    if (!link || !player) return;

    link.addEventListener('click', (event) => {
      // Preserve ordinary link behavior when opening YouTube in a new tab.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const list = new URL(link.href).searchParams.get('list');
      const video = link.dataset?.video;
      if (!video && (!list || !/^PL[A-Za-z0-9_-]+$/.test(list))) return;
      if (video && !/^[a-zA-Z0-9_-]{11}$/.test(video)) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      const embed = new URL('https://www.youtube-nocookie.com/embed/videoseries');
      if (video) embed.pathname = '/embed/' + video;
      else {
        embed.searchParams.set('listType', 'playlist');
        embed.searchParams.set('list', list);
      }
      embed.searchParams.set('autoplay', '1');
      frame.src = embed.href;
      frame.title = 'Falowen Deutsch Aktuell – YouTube-Playlist';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      player.replaceChildren(frame);
      frame.focus();
    });
  }
  const activate = () => bind(document.getElementById('load-player'), document.getElementById('playlist-player'));
  if (globalThis.newsReady) globalThis.newsReady.then(activate);
  else activate();
  const archive = document.getElementById('archive-link');
  if (archive?.href) bind(archive, document.getElementById('archive-player'));
})();
