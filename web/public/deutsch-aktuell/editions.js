(() => {
  const byId = id => document.getElementById(id);
  const first = byId('load-player').dataset.video;
  const select = byId('episode');
  const choice = new URLSearchParams(location.search).get('episode');
  const text = (tag, value) => {
    const element = document.createElement(tag);
    element.textContent = value;
    return element;
  };
  function render({id,title,published,transcript,words}) {
    const date = new Date(published).toLocaleDateString('de-DE',{timeZone:'UTC'});
    const video = byId('load-player');
    video.dataset.video = id;
    video.href = 'https://www.youtube.com/watch?v=' + id;
    document.querySelector('.links a:last-child').href = video.href;
    byId('edition-title').textContent = title;
    document.querySelector('.edition .eyebrow').textContent = date;
    document.querySelector('.lesson').setAttribute('aria-label',title);
    byId('sources').hidden = true;
    const article = document.querySelector('.lesson article');
    article.textContent = transcript;
    article.closest('details').hidden = !transcript;
    const vocab = byId('words');
    vocab.replaceChildren();
    vocab.closest('details').hidden = !words.length;
    vocab.closest('details').querySelector('summary').textContent = 'Wortschatz im Kontext';
    for (const {word,line} of words) {
      const label = text('label','');
      const box = document.createElement('input');
      box.type = 'checkbox';
      const span = text('span','');
      span.append(text('strong',word),document.createElement('br'),line);
      label.append(box,span);
      vocab.append(label);
    }
    const ready = words.length >= 3;
    byId('test').hidden = !ready;
    document.querySelector('a[href="#test"]').hidden = !ready;
    document.querySelector('.lesson > p:nth-child(2)').textContent = ready
      ? 'Hör zuerst ohne Untertitel. Welche Wörter fehlen in den drei Sätzen?'
      : 'Hör die Sendung an und fasse eine Meldung in eigenen Worten zusammen.';
    if (ready) {
      document.querySelectorAll('#quiz fieldset').forEach((group,i) => {
        const {word,line} = words[i];
        const other = words[(i+1)%words.length].word;
        const correct = (id.charCodeAt(i)+i)%2;
        group.dataset.key = correct ? 'b' : 'a';
        group.querySelector('legend').textContent = line.replace(word,'_____');
        group.querySelectorAll('label').forEach((label,n) => {
          label.replaceChildren(label.querySelector('input'),n === correct ? word : other);
        });
        group.querySelector('p').textContent = line;
      });
    }
    const topic = words[0]?.word || 'die Nachricht';
    byId('prompt').textContent = 'Was erfährst du über „'+topic+'“? Antworte in zwei Sätzen.';
    return {
      A1:'Nenne drei Wörter aus dem Video. Bilde einen einfachen Satz.',
      A2:byId('prompt').textContent,
      B1:'Fasse eine Meldung zusammen und erkläre, warum sie dich interessiert.',
      B2:'Welche Folgen könnte die Meldung für den Alltag haben? Begründe deine Einschätzung.',
      C1:'Analysiere die Darstellung des Themas und erläutere, welche Perspektive fehlt.'
    };
  }
  async function start() {
    let entries = [];
    try {
      const response = await fetch('/deutsch-aktuell/episodes.json',{signal:AbortSignal.timeout(5000)});
      if (response.ok) entries = (await response.json()).filter(item =>
        /^[\w-]{11}$/.test(item.id) && Array.isArray(item.words));
    } catch { /* Keep the complete launch edition available offline. */ }
    const selected = entries.find(item=>item.id === choice) || (choice === first ? null : entries[0]);
    if (entries.length) {
      for (const item of entries) select.add(new Option(item.title,item.id));
      select.add(new Option(byId('edition-title').textContent,first));
      select.value = selected?.id || first;
      select.onchange = () => { location.search = '?episode=' + encodeURIComponent(select.value); };
      byId('editions').hidden = false;
    }
    if (selected) window.newsPrompts = render(selected);
  }
  const lesson = document.querySelector('.lesson');
  lesson.inert = true;
  window.newsReady = start().finally(() => { lesson.inert = false; });
})();
