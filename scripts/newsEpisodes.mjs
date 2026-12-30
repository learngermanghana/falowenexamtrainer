import fs from 'node:fs';
import path from 'node:path';

const first = 'jEBb8HkKrEg';
const marker = /\bDeutsch Aktuell\b|#FalowenNews\b/i;

export function exercises(script) {
  // Select distinct nouns in sentence context, avoiding sentence initials.
  const words = new Map();
  for (const part of new Intl.Segmenter('de', {granularity:'sentence'}).segment(script)) {
    const line = part.segment.trim();
    if (line.length < 22 || line.length > 200 || !/[.!?]$/.test(line)) continue;
    const candidates = [...line.matchAll(/(?<=\s)[A-ZÄÖÜ][a-zäöüß]{4,}(?!\p{L}|-)/gu)]
      .filter(([word]) => !words.has(word) && !line.slice(line.indexOf(word)+word.length).includes(word))
      .sort((a,b) => b[0].length-a[0].length);
    if (candidates.length) words.set(candidates[0][0],line);
    if (words.size === 5) break;
  }
  return [...words].map(([word,line])=>({word,line}));
}

export function headline(entries) {
  const {id,title,published} = entries[0] || {
    id: first, title: 'Mindestlohn, Jobsuche und Silvester', published: '2026-12-30',
  };
  return {id,title,published};
}

export function syncNews(entries, excluded, root) {
  const dir = path.join(root,'deutsch-aktuell');
  const file = path.join(dir,'episodes.json');
  const prior = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : [];
  const records = new Map(prior.map(item=>[item.id,item]));
  for (const {id,title,published,description} of entries) {
    if (id === first) continue;
    if (!marker.test(title+' '+description) || /\b(private|paid class recording)\b/i.test(title)) {
      records.delete(id);
      continue;
    }
    const transcript = description.match(/(?:^|\n)\s*Transkript:\s*([\s\S]*?)(?=\n\s*(?:Quellen:|#|Links:)|$)/i)?.[1].trim() || '';
    const words = exercises(transcript);
    records.set(id,{id,title,published,transcript,words});
    if (words.length < 3) console.warn('Insufficient transcript for a listening quiz:',id);
  }
  for (const id of excluded) records.delete(id);
  const sorted = [...records.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.id.localeCompare(b.id));
  if (JSON.stringify(prior) === JSON.stringify(sorted)) return 0;
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(file,JSON.stringify(sorted,null,2)+'\n');
  return 1;
}
