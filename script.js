const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('#navigation');toggle.addEventListener('click',()=>{const isOpen=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(isOpen));});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));document.querySelector('#year').textContent=new Date().getFullYear();

// Use a validated ORCID snapshot when available; otherwise retain the curated list.
(async function renderOrcidPublications(){
  const target=document.getElementById('orcid-papers');
  const curated=document.getElementById('curated-papers');
  const note=document.getElementById('orcid-source-note');
  if(!target||!curated) return;
  try {
    const response=await fetch('data/publications.json',{cache:'no-cache'});
    if(!response.ok) return;
    const payload=await response.json();
    if(!Array.isArray(payload.publications)||payload.publications.length<5) return;
    const fragment=document.createDocumentFragment();
    for(const pub of payload.publications){
      if(!pub||typeof pub.title!=='string'||!pub.title.trim()) continue;
      const li=document.createElement('li');
      const year=document.createElement('span');year.className='year';year.textContent=pub.year||'—';
      const body=document.createElement('div');
      const title=document.createElement('h3');title.textContent=pub.title;body.appendChild(title);
      const meta=document.createElement('p');meta.textContent=[pub.journal,pub.type].filter(Boolean).join(' · ')||'ORCID record';body.appendChild(meta);
      if(typeof pub.url==='string' && /^https:\/\//.test(pub.url)){
        const link=document.createElement('a');link.href=pub.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View publication ↗';body.appendChild(link);
      }
      li.append(year,body);fragment.appendChild(li);
    }
    if(fragment.childNodes.length<5) return;
    target.replaceChildren(fragment);target.hidden=false;curated.hidden=true;if(note)note.hidden=false;
  }catch(err){/* Keep the original publications if loading fails. */}
})();
