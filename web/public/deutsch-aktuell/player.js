(() => {
  const link = document.getElementById('load-player');
  const player = document.getElementById('playlist-player');
  if (!link || !player) return;

  link.addEventListener('click', (event) => {
    // Preserve ordinary link behavior when opening YouTube in a new tab.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const list = new URL(link.href).searchParams.get('list');
    if (!list || !/^PL[A-Za-z0-9_-]+$/.test(list)) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    const embed = new URL('https://www.youtube-nocookie.com/embed/videoseries');
    embed.searchParams.set('listType', 'playlist');
    embed.searchParams.set('list', list);
    embed.searchParams.set('autoplay', '1');
    frame.src = embed.href;
    frame.title = 'Falowen Deutsch Aktuell – YouTube-Playlist';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(frame);
    frame.focus();
  });
})();
