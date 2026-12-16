import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PublicVisitorQuestionHelper from './PublicVisitorQuestionHelper';
import VisitorQuestionHelper from './VisitorQuestionHelper';
import { sendVisitorEvent } from '../services/visitorEnquiries';
import { isPublicVisitorPath } from '../utils/publicVisitorPaths';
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

test.each(['landing','music'])('direct WhatsApp mode on %s retains the existing contact number', surface => {
  render(<VisitorQuestionHelper whatsappSurface={surface} />);
  const link = screen.getByRole('link', {name:'Chat with us on WhatsApp'});
  expect(link).toHaveAttribute('href','https://wa.me/233205706589');
  expect(link).toHaveAttribute('target','_blank');
  expect(screen.queryByRole('button',{name:/Questions\? Ask us/})).toBeNull();
  fireEvent.click(link);
  expect(sendVisitorEvent).toHaveBeenCalledWith('whatsapp_clicked',surface);
});
test.each(['/music','/music/song/example'])('music route %s uses direct contact only', path => {
  render(<MemoryRouter initialEntries={[path]}><PublicVisitorQuestionHelper /></MemoryRouter>);
  expect(screen.getByRole('link',{name:'Chat with us on WhatsApp'})).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Questions\? Ask us/})).toBeNull();
});
