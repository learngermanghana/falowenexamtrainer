import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicVisitorQuestionHelper from './PublicVisitorQuestionHelper';
import VisitorQuestionHelper from './VisitorQuestionHelper';
import { sendVisitorEvent } from '../services/visitorEnquiries';
import { isMusicVisitorSurface, isPublicVisitorPath } from '../utils/publicVisitorPaths';
import { visitorAnswer } from '../data/visitorQuestions';
jest.mock('../services/publicClassCatalogService',()=>({loadPublicClasses:jest.fn()}));
jest.mock('../services/visitorEnquiries',()=>({sendVisitorEvent:jest.fn().mockResolvedValue({ok:true})}));
test.each(['/placement-test','/books','/books/deutsch-a1-course-workbook','/classes','/classes/a1-hamburg-klasse','/exam-practice/a1','/reviews','/learn-german-a2','/mock/register'])('public helper mounts on %s',path=>{
  render(<MemoryRouter initialEntries={[path]}><PublicVisitorQuestionHelper /></MemoryRouter>);
  expect(screen.getByRole('button',{name:/Questions\? Ask us/})).toBeInTheDocument();
});
test.each(['/','/campus','/campus/course/a1-day-1','/exams/a1','/login','/signup','/onboarding'])('no duplicate homepage or protected helper on %s',path=>{
  render(<MemoryRouter initialEntries={[path]}><PublicVisitorQuestionHelper /></MemoryRouter>);
  expect(screen.queryByRole('button',{name:/Questions\? Ask us/})).toBeNull();
});
test('exam and book fees never return course tuition',()=>{
  expect(visitorAnswer('What are the fees?',{context:'exams'}).href).toBe('https://exams.falowen.app/#pricing');
  expect(visitorAnswer('What is the book price?').href).toBe('https://www.falowen.app/books');
  expect(visitorAnswer('How much?',{context:'books'}).text).not.toContain('3,000');
  expect(isPublicVisitorPath('/campus/course/private')).toBe(false);
});

test('landing WhatsApp retains the existing contact number', () => {
  const surface = 'landing';
  render(<VisitorQuestionHelper whatsappSurface={surface} />);
  const link = screen.getByRole('link', {name:'Chat with us on WhatsApp'});
  expect(link).toHaveAttribute('href','https://wa.me/233205706589');
  expect(link).toHaveAttribute('target','_blank');
  expect(screen.queryByRole('button',{name:/Questions\? Ask us/})).toBeNull();
  fireEvent.click(link);
  expect(sendVisitorEvent).toHaveBeenCalledWith('whatsapp_clicked',surface);
});
test.each(['/music','/music/','/music/index.html','/music/song/example','/music/songs/example.html'])('music route %s has no floating visitor helper', path => {
  render(<MemoryRouter initialEntries={[path]}><PublicVisitorQuestionHelper /></MemoryRouter>);
  expect(screen.queryByRole('link',{name:'Chat with us on WhatsApp'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Questions\? Ask us/})).not.toBeInTheDocument();
  expect(isPublicVisitorPath(path)).toBe(false);
});

test('the music subdomain is excluded at the root and on clean song URLs', () => {
  expect(isMusicVisitorSurface('music.falowen.app', '/')).toBe(true);
  expect(isMusicVisitorSurface('music.falowen.app', '/song/example')).toBe(true);
  expect(isMusicVisitorSurface('www.falowen.app', '/classes')).toBe(false);
  expect(isPublicVisitorPath('/classes')).toBe(true);
});
