(() => {
  const link = document.getElementById('load-player');
  const player = document.getElementById('player');
  const title = document.getElementById('edition-title');
  let started = false;

  // Reuse the public video library. Never replace a video after playback starts.
  fetch('/videos/catalog.json')
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const latest = data?.videos?.find(video =>
        /^[A-Za-z0-9_-]{11}$/.test(video.id) && /\bDeutsch Aktuell\b/i.test(video.title));
      if (!latest || started) return;
      link.href = 'https://www.youtube.com/watch?v=' + latest.id;
      link.querySelector('img').src = 'https://i.ytimg.com/vi/' + latest.id + '/hqdefault.jpg';
      title.textContent = latest.title;
    })
    .catch(() => {}); // The original video remains playable without the catalogue.

  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const id = new URL(link.href).searchParams.get('v');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    event.preventDefault();
    started = true;
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1';
    frame.title = title.textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(frame);
    frame.focus();
  });
})();
