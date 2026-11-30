# Approximate panchang (tithi/nakshatra/month at local sunrise ~ Ujjain/Delhi) using Meeus truncated series.
# Used only as a cross-check against published panchangs.
import math, datetime as dt
D=math.radians
def jd(y,m,d,h=0.0):
    if m<=2: y-=1; m+=12
    A=y//100; B=2-A+A//4
    return int(365.25*(y+4716))+int(30.6001*(m+1))+d+h/24+B-1524.5
def sun_lon(J):
    T=(J-2451545.0)/36525
    L0=280.46646+36000.76983*T+0.0003032*T*T
    M=357.52911+35999.05029*T-0.0001537*T*T
    C=(1.914602-0.004817*T-0.000014*T*T)*math.sin(D(M))+(0.019993-0.000101*T)*math.sin(D(2*M))+0.000289*math.sin(D(3*M))
    om=125.04-1934.136*T
    return (L0+C-0.00569-0.00478*math.sin(D(om)))%360
def moon_lon(J):
    T=(J-2451545.0)/36525
    Lp=218.3164477+481267.88123421*T-0.0015786*T*T
    Dm=297.8501921+445267.1114034*T-0.0018819*T*T
    M=357.5291092+35999.0502909*T-0.0001536*T*T
    Mp=134.9633964+477198.8675055*T+0.0087414*T*T
    F=93.2720950+483202.0175233*T-0.0036539*T*T
    E=1-0.002516*T
    terms=[(0,0,1,0,6288774),(2,0,-1,0,1274027),(2,0,0,0,658314),(0,0,2,0,213618),(0,1,0,0,-185116),(0,0,0,2,-114332),
    (2,0,-2,0,58793),(2,-1,-1,0,57066),(2,0,1,0,53322),(2,-1,0,0,45758),(0,1,-1,0,-40923),(1,0,0,0,-34720),(0,1,1,0,-30383),
    (2,0,0,-2,15327),(0,0,1,2,-12528),(0,0,1,-2,10980),(4,0,-1,0,10675),(0,0,3,0,10034),(4,0,-2,0,8548),(2,1,-1,0,-7888),
    (2,1,0,0,-6766),(1,0,-1,0,-5163),(1,1,0,0,4987),(2,-1,1,0,4036),(2,0,2,0,3994),(4,0,0,0,3861),(2,0,-3,0,3665),(0,1,-2,0,-2689),
    (2,0,-1,2,-2602),(2,-1,-2,0,2390),(1,0,1,0,-2348),(2,-2,0,0,2236),(0,1,2,0,-2120),(0,2,0,0,-2069),(2,-2,-1,0,2048),(2,0,1,-2,-1773),
    (2,0,0,2,-1595),(4,-1,-1,0,1215),(0,0,2,2,-1110),(3,0,-1,0,-892),(2,1,1,0,-810),(4,-1,-2,0,759),(0,2,-1,0,-713),(2,2,-1,0,-700),
    (2,1,-2,0,691),(2,-1,0,-2,596),(4,0,1,0,549),(0,0,4,0,537),(4,-1,0,0,520),(1,0,-2,0,-487),(2,1,0,-2,-399),(0,0,2,-2,-381),
    (1,1,1,0,351),(3,0,-2,0,-340),(4,0,-3,0,330),(2,-1,2,0,327),(0,2,1,0,-323),(1,1,-1,0,299),(2,0,3,0,294)]
    s=0
    for d,m,mp,f,c in terms:
        e=E**abs(m)
        s+=c*e*math.sin(D(d*Dm+m*M+mp*Mp+f*F))
    A1=119.75+131.849*T; A2=53.09+479264.290*T
    s+=3958*math.sin(D(A1))+1962*math.sin(D(Lp-F))+318*math.sin(D(A2))
    om=125.04-1934.136*T
    return (Lp+s/1e6-0.00478*math.sin(D(om)))%360
def ayan(J):
    T=(J-2451545.0)/36525
    return 23.853+1.3969*T  # approx Lahiri ~2026: 24.22
TITHI=['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima/Amavasya']
NAK=['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','PPhalguni','UPhalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','PAshadha','UAshadha','Shravana','Dhanishta','Shatabhisha','PBhadrapada','UBhadrapada','Revati']
RASI=['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrischika','Dhanu','Makara','Kumbha','Meena']
def tithi(J):
    return ((moon_lon(J)-sun_lon(J))%360)/12
def info(J):
    t=tithi(J); a=ayan(J)
    ml=(moon_lon(J)-a)%360; sl=(sun_lon(J)-a)%360
    ti=int(t); paksha='Shukla' if ti<15 else 'Krishna'
    tn=TITHI[ti%15] if ti%15!=14 else ('Purnima' if ti==14 else 'Amavasya')
    return paksha,tn,ti,NAK[int(ml/(360/27))],RASI[int(sl/30)],sl
if __name__=='__main__':
    import sys
    start=dt.date(2026,11,1); 
    prev=None
    for i in range(0,220):
        d=start+dt.timedelta(days=i)
        # sunrise approx 06:45 IST in winter, 06:00 in summer -> use UT hours
        hr = 6.75 if d.month in (11,12,1,2) else 6.25
        J=jd(d.year,d.month,d.day,hr-5.5)
        p,tn,ti,nk,ra,sl=info(J)
        print(d.isoformat(), d.strftime('%a'), p, tn, nk, 'Sun:'+ra, round(sl,2))
