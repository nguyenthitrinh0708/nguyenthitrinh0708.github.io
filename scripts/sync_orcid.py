#!/usr/bin/env python3
"""Update a public ORCID works snapshot without replacing it on incomplete responses."""
import json, os, re, sys, urllib.request
from pathlib import Path

ORCID = '0009-0007-9782-7483'
DEST = Path('data/publications.json')
API = f'https://pub.orcid.org/v3.0/{ORCID}/works'

def clean(v):
    return re.sub(r'\s+', ' ', str(v or '')).strip()

def val(obj):
    return clean(obj.get('value')) if isinstance(obj, dict) else ''

def get_json(url):
    req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'AcademicPortfolio-ORCID-Sync/1.0'})
    with urllib.request.urlopen(req,timeout=25) as response:
        return json.load(response)

def extract(group):
    summaries=group.get('work-summary') or []
    if not summaries: return None
    s=next((x for x in summaries if (x.get('external-ids') or {}).get('external-id')), summaries[0])
    title=val((s.get('title') or {}).get('title'))
    if not title: return None
    year=val((s.get('publication-date') or {}).get('year'))
    journal=val(s.get('journal-title'))
    identifiers=[]
    for x in (group.get('external-ids') or {}).get('external-id') or []:
        identifiers.append(x)
    for x in summaries:
        identifiers.extend((x.get('external-ids') or {}).get('external-id') or [])
    doi=''
    for item in identifiers:
        if clean(item.get('external-id-type')).lower()=='doi':
            doi=clean(item.get('external-id-value')).removeprefix('https://doi.org/').removeprefix('http://dx.doi.org/')
            if doi: break
    url='https://doi.org/'+doi if doi else clean((s.get('url') or {}).get('value'))
    typ=clean(s.get('publication-type') or s.get('type'))
    return {'title':title,'year':year,'journal':journal,'doi':doi,'url':url,'type':typ}

def main():
    raw=get_json(API)
    groups=raw.get('group')
    if not isinstance(groups,list): raise RuntimeError('Unexpected ORCID API response')
    entries=[x for g in groups if (x:=extract(g))]
    seen=set(); unique=[]
    for e in entries:
        key=('doi:'+e['doi'].lower()) if e['doi'] else ('title:'+re.sub(r'\W+','',e['title'].lower()))
        if key in seen: continue
        seen.add(key); unique.append(e)
    unique.sort(key=lambda e:(int(e['year']) if e['year'].isdigit() else 0,e['title'].lower()),reverse=True)
    # Safeguard against accidentally wiping or sharply shrinking the existing list.
    if len(unique)<5: raise RuntimeError(f'Only {len(unique)} public ORCID works found; retaining existing data')
    if DEST.exists():
        old=json.loads(DEST.read_text(encoding='utf-8'))
        previous=len(old.get('publications',[]))
        if previous and len(unique)<max(5,int(previous*.7)):
            raise RuntimeError('ORCID response unexpectedly shrank; retaining existing data')
    DEST.parent.mkdir(parents=True,exist_ok=True)
    payload={'source':'ORCID public works','orcid':ORCID,'publications':unique}
    DEST.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Updated {len(unique)} public ORCID works')

if __name__=='__main__':
    try: main()
    except Exception as exc:
        print(f'ORCID sync stopped safely: {exc}',file=sys.stderr)
        sys.exit(1)
