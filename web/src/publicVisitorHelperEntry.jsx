import React from 'react';
import { createRoot } from 'react-dom/client';
import VisitorQuestionHelper from './components/VisitorQuestionHelper';
if (!document.getElementById('falowen-public-questions')) {
  const mount = document.createElement('div');
  mount.id = 'falowen-public-questions';
  document.body.appendChild(mount);
  const isMusic = window.location.hostname === 'music.falowen.app' || /^\/music(?:\/|$)/i.test(window.location.pathname);
  createRoot(mount).render(<VisitorQuestionHelper whatsappSurface={isMusic ? 'music' : ''} />);
}
