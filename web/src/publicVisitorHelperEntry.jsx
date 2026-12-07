import React from 'react';
import { createRoot } from 'react-dom/client';
import VisitorQuestionHelper from './components/VisitorQuestionHelper';
import { trackPublicFunnelEvent } from './lib/publicFunnelTracking';
if (!document.getElementById('falowen-public-questions')) {
  const mount = document.createElement('div');
  mount.id = 'falowen-public-questions';
  document.body.appendChild(mount);
  createRoot(mount).render(<VisitorQuestionHelper />);
}

// Reuse existing local funnel events; no new collection or network calls.
if (/^\/courses(?:\/|$)/.test(window.location.pathname)) {
  trackPublicFunnelEvent('course_catalogue_view');
  document.addEventListener('click', event => {
    const anchor=event.target.closest?.('a[href]');if(!anchor)return;
    const url=new URL(anchor.href,window.location.origin);
    if(url.origin!==window.location.origin)return;
    if(/^\/(courses|professional-german|classes|campus\/professional|placement-test|signup|book-appointment)(?:\/|$)/.test(url.pathname)) {
      trackPublicFunnelEvent('course_catalogue_click',{destination:url.pathname});
      const current=new URLSearchParams(window.location.search);
      for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(current.has(key)&&!url.searchParams.has(key))url.searchParams.set(key,current.get(key));
      anchor.href=url.href;
    }
  });
  document.addEventListener('falowen:course-recommendation',event=>trackPublicFunnelEvent('course_recommendation',event.detail));
}
