import React, { useEffect, useRef, useState } from 'react';
import { loadPublicClasses } from '../services/publicClassCatalogService';
import { QUICK_QUESTIONS, questionTopic, visitorAnswer, visitorWhatsAppLink, VISITOR_WHATSAPP } from '../data/visitorQuestions';
import './VisitorQuestionHelper.css';
import MovableQuestionButton from './MovableQuestionButton';
import VisitorContactPrompt from './VisitorContactPrompt';
import { sendVisitorEvent } from '../services/visitorEnquiries';

// Keep the saved-answer helper available; only the chosen public surfaces use direct chat.
export default function VisitorQuestionHelper({ whatsappSurface = '' } = {}) {
  if (whatsappSurface === 'landing' || whatsappSurface === 'music') {
    return <aside className="visitor-helper" aria-label="Contact Falowen">
      <a className="visitor-helper-trigger visitor-helper-whatsapp"
        href={VISITOR_WHATSAPP} target="_blank" rel="noopener noreferrer"
        onClick={() => { void sendVisitorEvent('whatsapp_clicked', whatsappSurface).catch(() => {}); }}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 11.6a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-4.5a8.5 8.5 0 1 1 16.3-3.9Z"/>
          <path d="M9 7.5c-.6-.4-1.5.5-1.5 1.5 0 2.8 3.4 6.2 6.2 6.2 1 0 1.9-.9 1.5-1.5l-1.5-1c-.4-.2-.9.5-1.2.5-1.1-.3-2.3-1.5-2.6-2.6 0-.3.7-.8.5-1.2Z"/>
        </svg>
        Chat with us on WhatsApp
      </a>
    </aside>;
  }
  return <SavedVisitorQuestionHelper />;
}

function SavedVisitorQuestionHelper() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [contactDone,setContactDone] = useState(false);
  const surface = /^(music|exams)\.falowen\.app$/.test(window.location.hostname)
    ? window.location.hostname.split('.')[0] : window.location.pathname.startsWith('/music') ? 'music'
    : window.location.pathname === '/' ? 'landing' : 'public';
  function count(event) {
    void sendVisitorEvent(event,surface).catch(()=>{});
  }
  const input = useRef(null);
  const trigger = useRef(null);
  const log = useRef(null);
  const catalog = useRef(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (open && contactDone) input.current?.focus(); }, [open, contactDone]);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, open]);
  function close() { setOpen(false); setSuggestionsOpen(false); trigger.current?.focus(); }
  async function ask(value) {
    const text = String(value).trim().slice(0,500);
    if (!text || busy) return;
    count('question_asked');
    setQuestion(''); setSuggestionsOpen(false); setBusy(true);
    setMessages(previous => [...previous.slice(-18), {question:text}]);
    let classes = [];
    try {
      if (questionTopic(text)?.id === 'classes') {
        if (!catalog.current) catalog.current = loadPublicClasses();
        classes = await catalog.current;
        if (!classes.length) catalog.current = null;
      }
      const context = /^(www\.)?exams\.falowen\.app$/.test(window.location.hostname) ? 'exams' : window.location.pathname.startsWith('/books') ? 'books' : '';
      const answer = visitorAnswer(text, {classes, context});
      if (mounted.current) setMessages(previous => [...previous, {answer, questionText:text}]);
    } catch {
      catalog.current = null;
      if (mounted.current) setMessages(previous => [...previous, {answer:{text:'I cannot check that information right now. Please ask our team on WhatsApp.',handoff:true},questionText:text}]);
    } finally { if (mounted.current) setBusy(false); }
  }
  return <aside className="visitor-helper" aria-label="Falowen questions">
    {open && <section id="visitor-question-panel" className="visitor-helper-panel" role="dialog" aria-modal="false" aria-labelledby="visitor-helper-title" onKeyDown={event => {if(event.key === 'Escape') close();}}>
      <header><div><strong id="visitor-helper-title">Ask Falowen</strong><p>Quick answers for new learners</p></div><button type="button" onClick={close} aria-label="Close questions">×</button></header>
      {!contactDone ? <VisitorContactPrompt surface={surface} onContinue={()=>{
        setContactDone(true);
      }}/> : <>
      <div className="visitor-helper-log" ref={log} role="log" aria-live="polite" aria-relevant="additions">
        <p className="visitor-helper-answer">Hi! Ask about classes, fees, registration or learning options. I use saved answers; our team can help on WhatsApp if you need more.</p>
        {messages.map((message,index) => message.question ? <p key={index} className="visitor-helper-question">{message.question}</p> : <div key={index} className="visitor-helper-answer"><p>{message.answer.text}</p>
          {message.answer.href && <a href={message.answer.href}>{message.answer.label} →</a>}
          {message.answer.alternateHref && <a href={message.answer.alternateHref}>{message.answer.alternateLabel} →</a>}
          {message.answer.handoff && <a href={visitorWhatsAppLink(message.questionText)} target="_blank" rel="noopener noreferrer">Ask our team on WhatsApp ↗</a>}
        </div>)}
        {busy && <p role="status">Checking your question…</p>}
      </div>
      <div className="visitor-helper-suggestion-toggle"><button type="button" aria-controls="visitor-helper-suggestions" aria-expanded={suggestionsOpen} onClick={() => setSuggestionsOpen(value => !value)}>{suggestionsOpen ? 'Hide common questions' : 'Common questions'}</button></div>
      {suggestionsOpen && <div id="visitor-helper-suggestions" className="visitor-helper-suggestions" aria-label="Common questions">{QUICK_QUESTIONS.map(text=><button key={text} type="button" disabled={busy} onClick={()=>ask(text)}>{text}</button>)}</div>}
      <form onSubmit={event=>{event.preventDefault();ask(question);}}><label className="visitor-helper-input-label" htmlFor="visitor-question">Your question</label><div><input ref={input} id="visitor-question" value={question} onChange={event=>setQuestion(event.target.value)} onFocus={()=>setSuggestionsOpen(false)} maxLength={500} placeholder="Ask about classes or fees…" autoComplete="off"/><button type="submit" disabled={busy || !question.trim()}>Ask</button></div></form>
      <footer><a href="/help#admissions-faq">Read all FAQs →</a><br /><a href={visitorWhatsAppLink(question)} target="_blank" rel="noopener noreferrer">Prefer a person? WhatsApp us ↗</a><small>Keep personal and payment details out of chat.</small></footer></>}
    </section>}
    <MovableQuestionButton buttonRef={trigger} open={open} onToggle={()=>{
      if (open) close();
      else { count('helper_opened'); setOpen(true); }
    }}/>
  </aside>;
}
