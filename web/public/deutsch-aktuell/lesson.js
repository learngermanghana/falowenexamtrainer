(async () => {
  if (globalThis.newsReady) await globalThis.newsReady;
  const byId = id => document.getElementById(id);
  const quiz = byId('quiz');
  const progressKey = 'falowen:news:' + byId('load-player').dataset.video;
  const day = Math.floor(Date.now() / 86400000);
  function progress(score) {
    try {
      const previous = JSON.parse(localStorage.getItem(progressKey) || 'null');
      if (score === undefined && !previous) return;
      const best = Math.max(previous?.best || 0, score ?? 0);
      const streak = previous?.day === day ? previous.streak :
        previous?.day === day - 1 ? previous.streak + 1 : 1;
      if (score !== undefined) localStorage.setItem(progressKey, JSON.stringify({best, streak, day}));
      const count = score === undefined && previous.day < day - 1 ? 0 : streak;
      byId('progress').textContent = 'In diesem Browser · Bestleistung: ' + best +
        '/3 · Übungsserie: ' + count + (count === 1 ? ' Tag' : ' Tage');
    } catch {
      byId('progress').textContent = 'Der Fortschritt konnte nicht geladen oder gespeichert werden.';
    }
  }
  progress();
  document.querySelector('a[href="#test"]').onclick = () => { byId('test').open = true; };
  if (location.hash === '#test') byId('test').open = true;
  quiz.onsubmit = event => {
    event.preventDefault();
    let score = 0;
    for (const group of quiz.querySelectorAll('fieldset')) {
      const correct = group.querySelector(':checked').value === group.dataset.key;
      if (correct) score++;
      const feedback = group.querySelector('p');
      feedback.hidden = false;
      feedback.dataset.explanation ||= feedback.textContent;
      feedback.textContent = (correct ? 'Richtig! ' : 'Leider falsch. ') + feedback.dataset.explanation;
      group.disabled = true;
    }
    byId('score').textContent = score + ' von 3 richtig';
    quiz.querySelector('[type=submit]').hidden = true;
    quiz.querySelector('[type=reset]').hidden = false;
    byId('score').focus();
    progress(score);
  };
  quiz.onreset = () => {
    for (const group of quiz.querySelectorAll('fieldset')) {
      group.disabled = false;
      group.querySelector('p').hidden = true;
    }
    byId('score').textContent = '';
    quiz.querySelector('[type=submit]').hidden = false;
    quiz.querySelector('[type=reset]').hidden = true;
    quiz.querySelector('input').focus();
  };
  const selected = () => [...byId('words').querySelectorAll(':checked')];
  byId('words').onchange = () => {
    byId('prepare').disabled = !selected().length;
    byId('notice').textContent = '';
  };
  byId('prepare').onclick = () => {
    const lines = selected().map(input => input.nextElementSibling.innerText);
    try {
      localStorage.setItem('falowen:news:selection', ['Deutsch Aktuell · ' + byId('edition-title').textContent, ...lines].join('\n\n'));
      byId('notice').textContent = 'Auswahl in diesem Browser vorgemerkt. Zum Speichern in My Notes importieren.';
    } catch {
      byId('notice').textContent = 'Speichern nicht möglich. Kopiere die Wörter direkt in My Notes.';
    }
  };
  const prompts = globalThis.newsPrompts || {
    A1: 'Was ist dein Beruf? Wo wohnst du? „Ich bin … Ich wohne in …“',
    A2: byId('prompt').textContent,
    B1: 'Fasse die Meldung zur Jobsuche in zwei Sätzen zusammen. Wie suchst du selbst nach Arbeit?',
    B2: 'Welche Vor- und Nachteile haben lokale Verbotszonen an Silvester? Begründe deine Meinung.',
    C1: 'Erörtere, inwiefern eine Anhebung des Mindestlohns Beschäftigte und kleine Unternehmen unterschiedlich betrifft.'
  };
  byId('level').onchange = event => { byId('prompt').textContent = prompts[event.target.value]; };
})();
