const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('#navigation');toggle.addEventListener('click',()=>{const isOpen=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(isOpen));});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));document.querySelector('#year').textContent=new Date().getFullYear();

// Curated citation metadata is used when the DOI matches a verified paper.
// New ORCID papers still appear automatically, with conservative fallback metadata.
const VERIFIED_CITATIONS = {
  '10.4014/jmb.2501.01011': {authors:'Nguyen Thi Trinh, Kim Y-K, Ko D, Kim J, Yi H, Bang Y-J',kind:'Journal article'},
  '10.1007/s13258-025-01668-1': {authors:'Nguyen Thi Trinh, Kim Y-K, Nguyen TVT, Kwon J, Bang Y-J',details:'47, 997–1009',kind:'Journal article'},
  '10.1016/j.biortech.2021.124867': {authors:'Nguyen TT et al.',details:'329, 124867',kind:'Journal article',note:'Cover paper'},
  '10.1007/s12257-020-0291-3': {authors:'Nguyen TT et al.',kind:'Journal article'},
  '10.1016/j.nbt.2016.06.1039': {authors:'Kim Y, Nguyen TT et al.',kind:'Conference abstract'},
  '10.1186/s13068-015-0353-5': {authors:'Zhou S, Ainala SK, Seol E, Nguyen TT, Park S',kind:'Journal article'}
};
const SCIENTIFIC_NAMES = /\b(Selenomonas sputigena|Pseudomonas asiatica|Pseudomonas denitrificans)\b/g;
function cleanTitle(raw) {
  return String(raw || '').replace(/<\/?(?:i|em)>/gi,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
}
function addFormattedTitle(node, raw) {
  const title=cleanTitle(raw); let start=0; SCIENTIFIC_NAMES.lastIndex=0;
  for (const match of title.matchAll(SCIENTIFIC_NAMES)) {
    node.appendChild(document.createTextNode(title.slice(start,match.index)));
    const em=document.createElement('em'); em.textContent=match[0]; node.appendChild(em);
    start=match.index+match[0].length;
  }
  node.appendChild(document.createTextNode(title.slice(start)));
}
function normalDoi(value){return String(value||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'').trim().toLowerCase();}
(async function renderOrcidPublications(){
  const target=document.getElementById('orcid-papers');
  const curated=document.getElementById('curated-papers');
  const note=document.getElementById('orcid-source-note');
  if(!target||!curated)return;
  try {
    const response=await fetch('data/publications.json',{cache:'no-cache'});
    if(!response.ok)return;
    const payload=await response.json();
    if(!Array.isArray(payload.publications)||payload.publications.length<5)return;
    const fragment=document.createDocumentFragment();let count=0;const seen=new Set();
    for(const pub of payload.publications){
      if(!pub||!cleanTitle(pub.title))continue;
      const doi=normalDoi(pub.doi);const key=doi||cleanTitle(pub.title).toLowerCase();
      if(seen.has(key))continue;seen.add(key);
      const verified=VERIFIED_CITATIONS[doi]||{};
      const li=document.createElement('li');
      const year=document.createElement('span');year.className='year';year.textContent=pub.year||'—';
      const body=document.createElement('div');
      const title=document.createElement('h3');addFormattedTitle(title,pub.title);body.appendChild(title);
      if(verified.authors){const authors=document.createElement('p');authors.textContent=verified.authors;body.appendChild(authors);}
      const meta=document.createElement('p');
      const kind=verified.kind||(pub.type==='journal-article'?'Journal article':String(pub.type||'Publication').replace(/-/g,' '));
      meta.textContent=[pub.journal,verified.details,pub.year,kind,verified.note].filter(Boolean).join(' · ');
      body.appendChild(meta);
      const url=doi?'https://doi.org/'+doi:(typeof pub.url==='string'?pub.url:'');
      if(/^https:\/\//i.test(url)){
        const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View publication ↗';body.appendChild(link);
      }
      li.append(year,body);fragment.appendChild(li);count++;
    }
    if(count<5)return;
    target.replaceChildren(fragment);target.hidden=false;curated.hidden=true;if(note)note.hidden=false;
  }catch(err){/* Preserve existing curated list on any failure. */}
})();
