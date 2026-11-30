import re,sys,json,datetime,glob,os
D=re.compile(r'^(January|February|March|April|May|June|July|August|September|October|November|December) (\d+), (\d{4}), (\w+day)$')
def parse(path):
    lines=[l.strip() for l in open(path).read().split('\n')]
    out=[];cur=None
    for i,l in enumerate(lines):
        m=D.match(l)
        if m:
            if cur: out.append(cur)
            d=datetime.datetime.strptime(f"{m[1]} {m[2]} {m[3]}","%B %d %Y").date()
            cur={'date':d.isoformat(),'weekday':m[4],'names':[],'tithi':[],'times':[]}
            continue
        if not cur: continue
        n=re.match(r'^on .*\)">(.+)$',l)
        if n: cur['names'].append(n[1].strip()); continue
        if re.match(r'^\w+, (Shukla|Krishna) ',l): cur['tithi'].append(l)
        if l.startswith('Begins') or l.startswith('Ends'):
            # join next tokens: "Begins - 02:24", "PM", ",", "Jan 02"
            cur['times'].append(' '.join(lines[i:i+4]).replace(' ,',','))
        if l.startswith('Sankranti Moment') or 'Punya Kala' in l or 'Moment' in l:
            cur['times'].append(' '.join(lines[i:i+6]))
    if cur: out.append(cur)
    return out
if __name__=='__main__':
    res={}
    for f in sorted(glob.glob(sys.argv[1]+'/*_202[67].txt')):
        k=os.path.basename(f).rsplit('_',1)[0]
        for e in parse(f):
            if '2026-11-18'<=e['date']<='2027-05-31':
                res.setdefault(k,[]).append(e)
    json.dump(res,open(sys.argv[2],'w'),indent=1)
    for k,v in res.items():
        print('==',k,len(v))
        for e in v: print(e['date'],e['weekday'][:3],'|',' / '.join(e['names']),'|',' ; '.join(sorted(set(e['tithi']))),'|',' ; '.join(e['times'][:2]))
