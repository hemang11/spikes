# Independent cross-check of panchang tithi/sankranti times using PyEphem (New Delhi, IST).
import ephem, json, datetime, math, sys, re
IST=datetime.timedelta(hours=5,minutes=30)
def lons(d):
    s=ephem.Sun(d); m=ephem.Moon(d)
    es=ephem.Ecliptic(s,epoch=d); em=ephem.Ecliptic(m,epoch=d)
    return math.degrees(es.lon), math.degrees(em.lon)
def elong(d):
    s,m=lons(d); return (m-s)%360
def find_cross(f,target,t0,t1):
    # bisection on angle crossing (handles wrap)
    def g(t): return ((f(t)-target+180)%360)-180
    a,b=t0,t1
    for _ in range(50):
        c=(a+b)/2
        if g(a)*g(c)<=0: b=c
        else: a=c
    return (a+b)/2
def to_ist(d): return ephem.Date(d).datetime()+IST
start=ephem.Date('2026/11/10'); end=ephem.Date('2027/06/05')
# tithi transitions
trans=[]; t=start; step=1/24
prev=int(elong(t)//12)
while t<end:
    t2=t+step; cur=int(elong(t2)//12)
    if cur!=prev:
        x=find_cross(elong,cur*12,t,t2); trans.append((to_ist(x),cur+1)); prev=cur
    t=t2
# sankranti: sidereal (Lahiri approx) sun ingress
def ayan(d):
    yrs=(ephem.Date(d)-ephem.Date('2000/1/1 12:00'))/365.25
    return 23.85283+yrs*50.2788/3600  # approx Lahiri
def sidsun(d): return (lons(d)[0]-ayan(d))%360
sank=[];t=start;prev=int(sidsun(t)//30)
while t<end:
    t2=t+0.25;cur=int(sidsun(t2)//30)
    if cur!=prev:
        x=find_cross(sidsun,cur*30,t,t2);sank.append((to_ist(x),cur));prev=cur
    t=t2
names=['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena']
p=json.load(open(sys.argv[1]))
# map: tithi number (1..30) begin times
begin={}
for i,(tm,n) in enumerate(trans): begin.setdefault(n,[]).append(tm)
def parse_t(s,yearhint):
    m=re.search(r'(\d\d):(\d\d) (AM|PM), (\w{3}) (\d\d)',s)
    h=int(m[1])%12+(12 if m[3]=='PM' else 0)
    mon=datetime.datetime.strptime(m[4],'%b').month
    y=yearhint if not (mon==12 and yearhint==2027 and False) else yearhint
    return datetime.datetime(y if mon>=1 else y,mon,int(m[5]),h,int(m[2]))
worst=0; rows=[]
for k,v in p.items():
    if k=='sankrantidates': continue
    for e in v:
        for s in e['times']:
            if 'Begins' not in s and 'Ends' not in s: continue
            y=int(e['date'][:4])
            mm=re.search(r'(\w{3}) \d\d',s)[1]
            if mm=='Dec' and e['date'][5:7]=='01': y-=1
            if mm=='Jan' and e['date'][5:7]=='12': y+=1
            dt=parse_t(s,y)
            best=min(trans,key=lambda x:abs((x[0]-dt).total_seconds()))
            diff=(best[0]-dt).total_seconds()/60
            worst=max(worst,abs(diff))
            rows.append((k,e['date'],s,round(diff,1)))
for r in rows:
    if abs(r[3])>5: print('MISMATCH',r)
print('tithi transitions checked:',len(rows),'max abs diff (min):',round(worst,1))
for tm,c in sank: print('Sankranti',names[c],tm.strftime('%Y-%m-%d %H:%M IST'))
# sunrise/sunset/moonrise for rule checks
obs=ephem.Observer(); obs.lat='28.6139'; obs.lon='77.2090'; obs.elevation=216; obs.pressure=0; obs.horizon='-0:50'
def tithi_at(dt_ist):
    d=ephem.Date(dt_ist-IST); return int(elong(d)//12)+1
out={}
day=datetime.date(2026,11,18)
while day<=datetime.date(2027,5,31):
    obs.date=ephem.Date(datetime.datetime(day.year,day.month,day.day)-IST)
    sr=to_ist(obs.next_rising(ephem.Sun())); ss=to_ist(obs.next_setting(ephem.Sun()))
    nxt=day+datetime.timedelta(days=1)
    obs.date=ephem.Date(datetime.datetime(nxt.year,nxt.month,nxt.day)-IST)
    sr2=to_ist(obs.next_rising(ephem.Sun()))
    nishita=ss+(sr2-ss)/2
    obs.date=ephem.Date(sr-IST); mr=to_ist(obs.next_rising(ephem.Moon()))
    noon=sr+(ss-sr)/2
    out[day.isoformat()]={'wd':day.strftime('%a'),'sunrise':tithi_at(sr),'pradosh':tithi_at(ss+datetime.timedelta(minutes=45)),'nishita':tithi_at(nishita),'moonrise':tithi_at(mr),'mr':mr.strftime('%H:%M %d'),'madhyahna':tithi_at(noon)}
    day=nxt
json.dump(out,open(sys.argv[2],'w'),indent=0)
