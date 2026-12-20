import React from 'react';
import { useLocation } from 'react-router-dom';
import VisitorQuestionHelper from './VisitorQuestionHelper';
import { isMusicVisitorSurface, isPublicVisitorPath } from '../utils/publicVisitorPaths';

export default function PublicVisitorQuestionHelper() {
  const { pathname } = useLocation();
  // The existing homepage already owns its helper; keep music controls unobstructed.
  if (pathname === '/' || isMusicVisitorSurface(window.location.hostname, pathname) || !isPublicVisitorPath(pathname)) return null;
  return <VisitorQuestionHelper />;
}
