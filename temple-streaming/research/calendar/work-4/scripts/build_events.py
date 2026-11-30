# Builds events-4.json (recurring Hindu observances, 18 Nov 2026 - 31 May 2027)
# from parsed Drik Panchang year pages (work-4/parsed.json), cross-checked with
# PanchangBodh lists and an independent PyEphem tithi computation (astro_check.py).
import json, re, datetime, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.dirname(HERE)
OUT = os.path.join(os.path.dirname(WORK), 'events-4.json')
P = json.load(open(os.path.join(WORK, 'parsed.json')))
A = json.load(open(os.path.join(WORK, 'astro_days.json')))

DP = 'https://www.drikpanchang.com/vrats/{}.html?year={}'
PB = 'https://panchangbodh.com/{}/{}'
FEST = 'https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year={}'
CHECK = ('Tithi begin/end times cross-checked against an independent PyEphem '
         'computation (all within 3 min).')

events = []

def save():
    json.dump(events, open(OUT, 'w'), indent=1, ensure_ascii=False)

def t24(s):
    m = re.search(r'(Begins|Ends) - (\d\d):(\d\d) (AM|PM), (\w{3}) (\d\d)', s)
    h = int(m[2]) % 12 + (12 if m[4] == 'PM' else 0)
    return f"{m[5]} {int(m[6])} {h:02d}:{m[3]}"

def window(e, label):
    b = [t24(x) for x in e['times'] if x.startswith('Begins')]
    n = [t24(x) for x in e['times'] if x.startswith('Ends')]
    return f"{label} {b[0]} to {n[0]} IST (Delhi)" if b and n else ''

def ev(**k):
    base = dict(name='', alt_names='', tradition='Hindu', category='Recurring observance',
                start_date='', end_date='', key_moment='', date_confidence='verified',
                primary_sites='', site_ids=[], regions='pan-India',
                expected_scale='not found', why_people_tune_in='',
                current_broadcast='not researched (recurring observance)',
                home_ritual_tiein='', marketing_hook='', ripple_score=1,
                ripple_reason='', ops_lead_time='', notes='', sources=[])
    base.update(k)
    if not base['end_date']:
        base['end_date'] = base['start_date']
    events.append(base)
    if len(events) % 5 == 0:
        save()

def yr(d): return d[:4]
def src(page, d, pb=None):
    s = [DP.format(page, yr(d))]
    if pb: s.append(PB.format(pb, yr(d)) if yr(d) == '2027' else f'https://panchangbodh.com/{pb}')
    return s

VISHNU = 'Tirumala (Tirupati, AP); Pandharpur Vitthal (MH); ISKCON Vrindavan/Mayapur; Banke Bihari (Vrindavan); Khatu Shyam (Sikar, RJ); Guruvayur (Kerala)'
VISHNU_IDS = [79, 90, 69, 91, 68, 76, 82]

# ---------------- EKADASHI ----------------
ek = {e['date']: e for e in P['ekadashidates']}
ek_tithi_src = {  # tithi window lives on the entry that carries the tithi line
    '2026-11-20': ek['2026-11-21'], '2027-01-18': ek['2027-01-19'], '2027-03-04': ek['2027-03-05']}
special_ek = {
    '2026-11-20': dict(
        end='2026-11-21', alt='Dev Uthani / Prabodhini Ekadashi; Gauna & Vaishnava Devutthana and Guruvayur Ekadashi on 21 Nov; Tulasi Vivah 21 Nov',
        sites='Pandharpur Vitthal (Kartiki Ekadashi), MH; Khatu Shyam, Sikar, RJ; Guruvayur, Kerala (21 Nov); ISKCON temples; Dwarkadhish',
        ids=[90, 76, 82, 69, 91, 16], score=3,
        reason='End of Chaturmas; Kartiki Ekadashi yatra at Pandharpur, Guruvayur Ekadashi and Tulasi Vivah fall together',
        hook='"Vishnu wakes up": Kartiki Ekadashi live from Pandharpur, Tulasi Vivah guide at home',
        home='Ekadashi vrat, Tulasi Vivah puja (21 Nov), Vishnu Sahasranama',
        lead='Immediate (2 days after 18 Nov launch window); use existing temple feeds',
        notes='Smarta fast 20 Nov; Vaishnava/ISKCON and Guruvayur Ekadashi 21 Nov (Ekadashi tithi touches no sunrise). Tulasi Vivah 21 Nov per Drik festival list. Dedupe with any standalone Pandharpur/Tulasi Vivah event.',
        extra=[FEST.format(2026)]),
    '2026-12-20': dict(
        alt='Vaikuntha Ekadashi; Gita Jayanti (same day)',
        sites='Tirumala Vaikunta Dwara darshan, AP; Srirangam Ranganathaswamy, TN; Bhadrachalam, TS; Yadagirigutta, TS; Simhachalam, AP; ISKCON Bangalore',
        ids=[79, 81, 89, 86, 87, 92], score=3,
        reason='Vaikuntha Ekadashi is the biggest annual day at South Indian Vishnu temples; Gita Jayanti same day',
        hook='"Walk through Vaikunta Dwaram with us": live gate-opening from Tirumala and Srirangam',
        home='Ekadashi vrat, Vishnu Sahasranama, Gita path (Gita Jayanti)',
        lead='4+ weeks: TTD/Srirangam rights; heavy-crowd production',
        notes='Drik lists Mokshada and Vaikuntha Ekadashi on 20 Dec 2026 (Dhanu Sankranti 16 Dec, so it falls in Margazhi). Temple-specific multi-day Vaikunta Dwara darshan windows not checked; confirm with TTD/Srirangam. Main Vaikuntha Ekadashi event (if listed separately) may carry a higher score; dedupe on merge.',
        extra=[FEST.format(2026)]),
    '2027-03-18': dict(
        alt='Rangbhari Ekadashi (Kashi); Khatu Shyam Phalgun Mela main day',
        sites='Kashi Vishwanath (Rangbhari Ekadashi), Varanasi; Khatu Shyam, Sikar, RJ; Banke Bihari, Vrindavan',
        ids=[7, 76, 68], score=3,
        reason='Phalguna Shukla Ekadashi is Rangbhari Ekadashi in Kashi and the peak of the Khatu Shyam Phalgun mela',
        hook='"Holi begins in Kashi": Rangbhari Ekadashi gulal with Baba Vishwanath',
        home='Ekadashi vrat, Amla (amalaki) tree puja',
        lead='3-4 weeks; Holi-week crowds',
        notes='Rangbhari/Khatu Shyam mela tie-ins are traditional associations, not checked against 2027 temple announcements; confirm with temple trusts. Dedupe with any standalone Khatu Shyam mela event.',
        extra=[]),
}
ek_sites_override = {
    '2027-01-18': 'Vishnu/Krishna temples; ISKCON (Vaishnava fast 19 Jan)',
    '2027-05-16': 'Vishnu temples; ISKCON',
}
for d, e in sorted(ek.items()):
    if d in ('2026-11-21', '2027-01-19', '2027-03-05'):
        continue  # folded into the previous occurrence
    name = [n for n in e['names'] if 'Ekadashi' in n and not n.startswith(('Gauna', 'Vaishnava', 'Ekadashi Shravana'))][0]
    tsrc = ek_tithi_src.get(d, e)
    km = window(tsrc, 'Ekadashi tithi')
    sp = special_ek.get(d)
    end = d
    alt = ''
    notes = CHECK
    if d == '2027-01-18':
        end = '2027-01-19'; alt = 'Putrada Ekadashi; Vaishnava fast 19 Jan (Trisparsha Mahadwadashi)'
        notes = 'Smarta fast 18 Jan; Gauna/Vaishnava fast 19 Jan per Drik. ' + CHECK
    if d == '2027-03-04':
        notes = 'Vaishnava traditions may keep Unmilini Mahadwadashi on 5 Mar instead. ' + CHECK
    if d == '2027-04-02':
        notes = 'Drik also marks Shravana Yoga Dwadashi. ' + CHECK
    if sp:
        ev(name=name, alt_names=sp['alt'], start_date=d, end_date=sp.get('end', d),
           key_moment=km, primary_sites=sp['sites'], site_ids=sp['ids'],
           why_people_tune_in='Most devotees cannot travel to the peak temples but fast and pray at home',
           home_ritual_tiein=sp['home'], marketing_hook=sp['hook'], ripple_score=sp['score'],
           ripple_reason=sp['reason'], ops_lead_time=sp['lead'],
           notes=sp['notes'] + ' ' + CHECK,
           sources=src('ekadashidates', d, 'ekadashi-dates-timings') + sp['extra'])
    else:
        ev(name=name, alt_names=alt, start_date=d, end_date=end, key_moment=km,
           primary_sites=ek_sites_override.get(d, VISHNU), site_ids=VISHNU_IDS,
           why_people_tune_in='Fortnightly Vishnu fast; devotees want darshan and katha while fasting',
           home_ritual_tiein='Ekadashi vrat, Vishnu puja and vrat katha, Parana next morning',
           marketing_hook=f'{name} vrat katha + live Vishnu aarti, Parana reminder',
           ripple_score=2 if d in ('2027-01-18', '2027-02-17', '2027-05-16') else 1,
           ripple_reason='Named fortnightly Ekadashi; steady Vaishnava audience' if d in ('2027-01-18', '2027-02-17', '2027-05-16') else 'Routine fortnightly Ekadashi',
           ops_lead_time='Standing rights; schedule 1 week ahead',
           notes=notes,
           sources=src('ekadashidates', d, 'ekadashi-dates-timings'))
save()

# ---------------- PURNIMA ----------------
pur_special = {
    '2026-11-24': dict(alt='Kartik Purnima; Tripuri Purnima', score=3,
        sites='Varanasi ghats (Dev Deepawali), UP; Har Ki Pauri, Haridwar; Pushkar, RJ; Somnath, GJ; Triveni Sangam, Prayagraj',
        ids=[18, 19, 20, 100, 1, 28],
        reason='Holiest Purnima of the year; ghat snan and lamp festivals',
        hook='"A million diyas on the Ganga": Kartik Purnima live from the ghats',
        notes='Dev Deepawali (Varanasi) and Guru Nanak Jayanti usually fall on/near Kartika Purnima; their 2026 dates were not checked here (owned by festival lists). Dedupe on merge.'),
    '2026-12-23': dict(alt='Dattatreya Jayanti (same day)', score=2,
        sites='Dattatreya temples (MH, KA, AP); Ganga ghats; Tiruvannamalai girivalam',
        ids=[18, 20, 106], reason='Purnima plus Dattatreya Jayanti; strong in Maharashtra/Karnataka',
        hook='Dattatreya Jayanti special aarti + Purnima Satyanarayan katha',
        notes='Dattatreya Jayanti 23 Dec 2026 per Drik festival list.'),
    '2027-01-22': dict(alt='Paush Purnima; Shakambhari Purnima', score=2,
        sites='Triveni Sangam, Prayagraj (Magh Mela snan); Har Ki Pauri, Haridwar; Varanasi ghats',
        ids=[28, 20, 18], reason='Magh Mela snan day; Kalpavas traditionally begins',
        hook='Paush Purnima snan live from Sangam',
        notes='Magh Mela 2027 snan schedule not checked; confirm with Prayagraj Mela Authority. Dedupe with Magh Mela event.'),
    '2027-02-20': dict(alt='Maghi Purnima', score=3,
        sites='Triveni Sangam, Prayagraj (Magh Mela snan); Har Ki Pauri, Haridwar; Varanasi ghats',
        ids=[28, 20, 18], reason='Major Magh Mela snan; end of Kalpavas',
        hook='Magha Purnima holy dip live from Sangam',
        notes='Upachchaya (penumbral) lunar eclipse 21 Feb per Drik festival list. Magh Mela snan schedule not checked; dedupe with Magh Mela event.'),
    '2027-03-22': dict(alt='Holi Purnima; Dol Purnima; Gaura Purnima', score=3,
        sites='Braj: Banke Bihari, Barsana, Krishna Janmasthan; ISKCON Mayapur (Gaura Purnima); Puri (Dola Purnima)',
        ids=[68, 71, 72, 91, 17], reason='Coincides with Holi (Holika Dahan 21 Mar, Holi 22 Mar)',
        hook='Holi with Banke Bihari + Gaura Purnima abhishek from Mayapur',
        notes='Holika Dahan 21 Mar, Holi 22 Mar 2027 per Drik festival list. Dedupe with Holi event.'),
    '2027-04-20': dict(alt='Hanuman Jayanti (North India)', score=3,
        sites='Salasar Balaji, RJ; Mehandipur Balaji, RJ; Hanuman Garhi, Ayodhya; Sankat Mochan, Varanasi; Hanuman Mandir CP, Delhi',
        ids=[77, 78, 67, 132, 136], reason='Hanuman Jayanti falls on Chaitra Purnima (and on a Tuesday)',
        hook='"Hanuman Jayanti on Mangalvar": Sundarkand live from Salasar and Hanuman Garhi',
        notes='Hanuman Jayanti 20 Apr 2027 per Drik festival list; South Indian Hanuman Jayanti dates differ. Dedupe with Hanuman Jayanti event.'),
    '2027-05-20': dict(alt='Buddha Purnima; Vaishakhi Purnima', score=3,
        sites='Ganga ghats; Vishnu temples; (Buddhist sites covered by other lists)',
        ids=[18, 20], reason='Coincides with Buddha Purnima',
        hook='Vaishakha Purnima snan + Satyanarayan katha',
        notes='Buddha Purnima 20 May 2027 per Drik festival list. Dedupe with Buddha Purnima event.'),
}
for e in P['purnimasidates']:
    d = e['date']; nm = [n for n in e['names'] if not n.endswith('Vrat')][0]
    sp = pur_special.get(d, {})
    ev(name=nm, alt_names=sp.get('alt', ''), start_date=d, key_moment=window(e, 'Purnima tithi'),
       primary_sites=sp.get('sites', 'Ganga ghats; Annavaram Satyanarayana; Tiruvannamalai girivalam; Ambaji'),
       site_ids=sp.get('ids', [18, 20, 88, 106, 41]),
       why_people_tune_in='Full-moon snan, Satyanarayan katha and evening aarti; watchers want the ghat/temple view',
       home_ritual_tiein='Purnima vrat, Satyanarayan katha, moon arghya',
       marketing_hook=sp.get('hook', 'Purnima evening Ganga aarti + guided Satyanarayan katha'),
       ripple_score=sp.get('score', 2), ripple_reason=sp.get('reason', 'Monthly full moon'),
       ops_lead_time='3-4 weeks (coincides with major festival)' if sp.get('score') == 3 else 'Standing rights; 1-2 weeks promo',
       notes=(sp.get('notes', '') + ' ' + CHECK).strip(),
       sources=src('purnimasidates', d, 'purnima-dates-timings') + ([FEST.format(yr(d))] if sp else []))
save()

# ---------------- AMAVASYA ----------------
am = P['amavasyadates']
for e in am:
    d = e['date']
    if d == '2027-03-07':
        continue
    wd = e['weekday']
    nm = [n for n in e['names'] if n != 'Darsha Amavasya'][0]
    alt, score, reason, sites, ids, hook, notes, end = '', 1, 'Monthly new moon', \
        'Ganga ghats (pitru tarpan); Kalighat, Dakshineswar, Tarapith; Shani Shingnapur; Kal Bhairav temples', \
        [18, 20, 28, 31, 32, 33, 135, 137, 138], 'Amavasya tarpan guide + live Kali/Shani aarti', '', d
    if wd == 'Tuesday':
        alt = 'Bhaumvati (Bhaumavati) Amavasya'; score = 2; reason = 'New moon on Tuesday (Bhaumvati), mildly special'
    if d == '2027-02-06':
        alt = 'Mauni Amavasya; Shani Amavasya (Saturday)'; score = 3
        reason = 'Mauni Amavasya (biggest Magh Mela snan) on a Saturday (Shani Amavasya)'
        sites = 'Triveni Sangam, Prayagraj (Magh Mela); Har Ki Pauri, Haridwar; Varanasi ghats; Shani Shingnapur, MH'
        ids = [28, 20, 18, 135]
        hook = '"Silent dip": Mauni Amavasya live from Sangam + Shani Amavasya tel-abhishek at Shingnapur'
        notes = 'Mauni Amavas 6 Feb 2027 per Drik festival list; annular solar eclipse (Surya Grahan Valayakara) also listed that day. Main Mauni Amavasya event (rubric example of a 5) should carry the higher score; dedupe on merge.'
    if d == '2027-03-08':
        alt = 'Somvati Amavasya; Darsha Amavasya 7 Mar'; score = 3; end = '2027-03-08'
        reason = 'Amavasya on Monday (Somvati): big snan day, 2 days after Maha Shivaratri'
        sites = 'Har Ki Pauri, Haridwar; Triveni Sangam, Prayagraj; Varanasi ghats; Trimbakeshwar, Nashik'
        ids = [20, 28, 18, 8]
        hook = 'Somvati Amavasya snan live + peepal parikrama guide for married women'
        notes = 'Drik lists Darsha Amavasya 7 Mar (tithi from 13:46) and Phalguna/Somavati Amavasya 8 Mar (tithi to 14:58); festival list names 8 Mar Somavati Amavasya.'
    ev(name=nm, alt_names=alt, start_date=d, end_date=end, key_moment=window(e, 'Amavasya tithi'),
       primary_sites=sites, site_ids=ids,
       why_people_tune_in='Ancestor rites and snan; Kali/Shani/Bhairav worship peaks at night',
       home_ritual_tiein='Pitru tarpan, deepdaan, Shani/Kali puja',
       marketing_hook=hook, ripple_score=score, ripple_reason=reason,
       ops_lead_time='3-4 weeks' if score == 3 else 'Standing rights; 1 week promo',
       notes=(notes + ' ' + CHECK).strip(),
       sources=[DP.format('amavasyadates', yr(d))] + ([FEST.format(yr(d))] if score == 3 else []))
save()

# ---------------- SANKRANTI ----------------
sk_special = {
    'Dhanu Sankranti': dict(alt='Start of Dhanurmas/Kharmas; Margazhi month begins (Tamil)', score=2,
        sites='Tamil Vishnu temples (Margazhi Tiruppavai), e.g. Srirangam; Tirumala (Suprabhatam replaced by Tiruppavai)',
        ids=[81, 79], reason='Opens Margazhi/Dhanurmas, a month of dawn worship in South India',
        hook='"Margazhi mornings": daily Tiruppavai at dawn for 30 days',
        notes='Tirumala Margazhi seva change is a traditional practice; not checked for 2026.'),
    'Makara Sankranti': dict(alt='Pongal; Uttarayan; Magh Bihu; Khichdi; Lohri 14 Jan', score=3,
        sites='Triveni Sangam, Prayagraj (Magh Mela snan); Har Ki Pauri; Gorakhnath, Gorakhpur (Khichdi Mela); Sabarimala (Makaravilakku)',
        ids=[28, 20, 141, 83], reason='Pan-India harvest/solar festival with mega snan crowds',
        hook='"Sun turns north": Makar Sankranti snan live + Pongal puja guide',
        notes='Sankranti moment 21:14 IST on 14 Jan, so punya kaal and festival on 15 Jan (Delhi). Sabarimala Makaravilakku and Kerala/Tamil dates follow regional rules; confirm with Travancore Devaswom Board. Dedupe with main Makar Sankranti event.'),
    'Kumbha Sankranti': dict(alt='', score=1, sites='Triveni Sangam, Prayagraj (within Magh Mela); Ganga ghats',
        ids=[28, 20], reason='Routine Sankranti; snan during Magh Mela', hook='Sankranti snan + Surya arghya', notes=''),
    'Meena Sankranti': dict(alt='Start of Kharmas (Meena)', score=1, sites='Ganga ghats; Sun temples',
        ids=[18, 20], reason='Routine Sankranti', hook='Sankranti Surya arghya guide', notes=''),
    'Mesha Sankranti': dict(alt='Solar New Year; Baisakhi; Vishu; Puthandu; Pana Sankranti; Bohag Bihu; Pohela Boishakh', score=3,
        sites='Guruvayur (Vishu kani), Kerala; Sabarimala (Vishu), Kerala; Har Ki Pauri (Baisakhi snan); Tamil temples (Puthandu); Puri',
        ids=[82, 83, 20, 17], reason='Solar New Year across many regions',
        hook='"New Year, first darshan": Vishu kani from Guruvayur + Baisakhi snan',
        notes='Sankranti moment 15:33 IST 14 Apr. Kerala Vishu and Tamil Puthandu can fall on 14 or 15 Apr by regional rule; confirm with temple boards. Dedupe with Baisakhi/Vishu/Puthandu events.'),
    'Vrishabha Sankranti': dict(alt='', score=1, sites='Ganga ghats; Sun temples', ids=[18, 20],
        reason='Routine Sankranti', hook='Sankranti Surya arghya guide', notes=''),
}
for e in P['sankrantidates']:
    d = e['date']; nm = e['names'][0]; sp = sk_special[nm]
    mom = e['moment']
    ev(name=nm, alt_names=sp['alt'], start_date=d,
       key_moment=f"Sun ingress {mom if ',' in mom else mom + ', ' + datetime.date.fromisoformat(d).strftime('%b %d')} IST (Delhi); snan-daan in punya kaal",
       primary_sites=sp['sites'], site_ids=sp['ids'],
       regions='pan-India' if sp['score'] < 3 else 'pan-India (regional names)',
       why_people_tune_in='Holy dip and Surya worship at a solar transition',
       home_ritual_tiein='Surya arghya, snan-daan, til/khichdi daan',
       marketing_hook=sp['hook'], ripple_score=sp['score'], ripple_reason=sp['reason'],
       ops_lead_time='4-6 weeks (major festival)' if sp['score'] == 3 else 'Standing rights; 1 week promo',
       notes=(sp['notes'] + ' Ingress time independently computed with PyEphem (approx. Lahiri) - same date.').strip(),
       sources=['https://www.drikpanchang.com/sankranti/sankranti.html?year=' + yr(d)] +
               (['https://panchangbodh.com/sankranti-dates-timings'] if d < '2027' else []))
save()

# ---------------- PRADOSH ----------------
for e in P['pradoshdates']:
    d = e['date']; nm = e['names'][0]; wd = e['weekday']
    score = 2 if wd in ('Monday', 'Saturday') else 1
    reason = {'Monday': 'Soma Pradosh (Monday) is especially valued by Shiva devotees',
              'Saturday': 'Shani Pradosh (Saturday) is especially valued'}.get(wd, 'Routine fortnightly Pradosh')
    ev(name=nm, alt_names='Pradosham', start_date=d,
       key_moment=window(e, 'Trayodashi tithi') + '; puja in Pradosh kaal after sunset',
       primary_sites='Shiva temples: Kashi Vishwanath; Mahakaleshwar; Tiruvannamalai, Thanjavur, Rameswaram (Nandi abhishekam)',
       site_ids=[7, 3, 106, 107, 11],
       regions='pan-India; very strong in Tamil Nadu',
       why_people_tune_in='Evening Shiva/Nandi abhishekam at twilight',
       home_ritual_tiein='Pradosh vrat, evening Shiva abhishek, Pradosh katha',
       marketing_hook=f'{nm}: live Nandi abhishekam at sunset',
       ripple_score=score, ripple_reason=reason, ops_lead_time='Standing rights; 1 week promo',
       notes=CHECK + (' Second source names it Shani Pradosh.' if wd == 'Saturday' else ''),
       sources=src('pradoshdates', d, 'pradosh-vrat-dates-timings'))
save()

# ---------------- MASIK SHIVRATRI ----------------
for e in P['masik-shivaratri-dates']:
    d = e['date']
    if 'Maha Shivaratri' in e['names']:
        ev(name='Masik Shivratri (Phalguna) = Maha Shivaratri', alt_names='Maha Shivaratri',
           start_date=d, key_moment=window(e, 'Chaturdashi tithi') + '; Nishita kaal puja at midnight',
           primary_sites='All 12 Jyotirlingas; Kashi Vishwanath; Mahakaleshwar; Somnath',
           site_ids=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
           why_people_tune_in='Night-long Shiva worship; biggest Shiva night of the year',
           home_ritual_tiein='Vrat, four prahar puja, Rudrabhishek',
           marketing_hook='See the main Maha Shivaratri event',
           ripple_score=3, ripple_reason='Placeholder: this Masik Shivratri is Maha Shivaratri (score 5 in the main festival entry)',
           ops_lead_time='8+ weeks (see main event)',
           notes='Included only for completeness of the monthly series; dedupe with main Maha Shivaratri event on merge. ' + CHECK,
           sources=[DP.format('masik-shivaratri-dates', '2027'), FEST.format('2027')])
        continue
    ev(name='Masik Shivratri', alt_names='Monthly Shivaratri', start_date=d,
       key_moment=window(e, 'Chaturdashi tithi') + '; Nishita kaal (midnight) puja',
       primary_sites='Jyotirlingas: Kashi Vishwanath, Mahakaleshwar, Somnath, Trimbakeshwar; Neelkanth Mahadev',
       site_ids=[7, 3, 1, 8, 113],
       why_people_tune_in='Midnight Shiva puja few can attend in person',
       home_ritual_tiein='Shivratri vrat, night Rudrabhishek, Shiva chalisa',
       marketing_hook='Masik Shivratri midnight abhishek live',
       ripple_score=2 if e['weekday'] == 'Monday' else 1,
       ripple_reason='Falls on Monday (Shiva day)' if e['weekday'] == 'Monday' else 'Routine monthly Shivratri',
       ops_lead_time='Standing rights; needs late-night production',
       notes=CHECK, sources=[DP.format('masik-shivaratri-dates', yr(d))])
save()

# ---------------- SANKASHTI CHATURTHI ----------------
for e in P['sankashti-chaturthi-dates']:
    d = e['date']; wd = e['weekday']
    nm = [n for n in e['names'] if n.endswith('Sankashti')][0] + ' Chaturthi'
    alt = 'Sakat Chauth; Tilkuta Chauth' if 'Sakat Chauth' in e['names'] else ''
    mr = A[d]['mr'].split()[0]
    notes = CHECK + f' Moonrise ~{mr} IST Delhi (computed estimate; check Drik daily page).'
    if d == '2027-02-24':
        notes += ' Edge case: Chaturthi does not prevail at moonrise on either 23 or 24 Feb in Delhi; Drik picks 24 Feb, other panchangs may differ.'
    if wd == 'Tuesday':
        alt = (alt + '; Angaraki Chaturthi').strip('; ')
    ev(name=nm, alt_names=alt, start_date=d,
       key_moment=window(e, 'Chaturthi tithi') + f'; fast broken at moonrise (~{mr})',
       primary_sites='Siddhivinayak, Mumbai; Dagdusheth, Pune; Ashtavinayak (Morgaon); Khajrana Ganesh, Indore; Kanipakam, AP',
       site_ids=[122, 123, 124, 127, 128],
       regions='pan-India; strongest in Maharashtra' + ('; Sakat Chauth in UP/RJ/MP' if alt.startswith('Sakat') else ''),
       why_people_tune_in='Night Ganesh puja and moon sighting; Siddhivinayak queues are long',
       home_ritual_tiein='Sankashti vrat, Ganesh puja, moon arghya at moonrise',
       marketing_hook='Moonrise alert + live Siddhivinayak aarti to break the fast',
       ripple_score=2 if alt.startswith('Sakat') else 1,
       ripple_reason='Sakat Chauth: widely kept by mothers in North India' if alt.startswith('Sakat') else 'Routine monthly Sankashti',
       ops_lead_time='Standing rights; 1 week promo',
       notes=notes + (' Sakat Chauth 25 Jan 2027 per Drik festival list.' if alt.startswith('Sakat') else ''),
       sources=[DP.format('sankashti-chaturthi-dates', yr(d))] + ([FEST.format('2027')] if alt.startswith('Sakat') else []))
save()

# ---------------- VINAYAKA CHATURTHI ----------------
for e in P['vinayaka-chaturthi-dates']:
    d = e['date']
    nm = 'Vinayaka Chaturthi'
    alt = ' / '.join(e['names'])
    score, reason, hook, notes = 1, 'Routine monthly Vinayaka Chaturthi', 'Madhyahna Ganesh puja guide + live aarti', CHECK
    if 'Ganesha Jayanti' in e['names']:
        nm = 'Ganesha Jayanti (Magha Vinayaka Chaturthi)'; alt = 'Maghi Ganesh Jayanti; Til Kund Chaturthi'
        score, reason = 3, 'Ganesha\'s birth anniversary in Maharashtra; big crowds at Siddhivinayak and Ashtavinayak'
        hook = '"Ganpati\'s birthday": Maghi Ganesh Jayanti live from Siddhivinayak and Ashtavinayak'
        notes = 'Drik lists Ganesha Jayanti on 10 Feb 2027. ' + CHECK
    if d == '2027-05-09':
        notes = 'Same day as Akshaya Tritiya (9 May 2027 per Drik festival list). ' + CHECK
    ev(name=nm, alt_names=alt, start_date=d, key_moment=window(e, 'Chaturthi tithi') + '; Madhyahna (midday) puja',
       primary_sites='Siddhivinayak, Mumbai; Dagdusheth, Pune; Ashtavinayak (Morgaon); Ganpatipule; Khajrana, Indore',
       site_ids=[122, 123, 124, 125, 127], regions='pan-India; strongest in Maharashtra',
       why_people_tune_in='Midday Ganesh puja on a workday',
       home_ritual_tiein='Vinayaka Chaturthi vrat, Ganesh puja with durva and modak; avoid moon sighting',
       marketing_hook=hook, ripple_score=score, ripple_reason=reason,
       ops_lead_time='3-4 weeks' if score == 3 else 'Standing rights; 1 week promo',
       notes=notes, sources=[DP.format('vinayaka-chaturthi-dates', yr(d))] + ([FEST.format('2027')] if score == 3 or d == '2027-05-09' else []))
save()

# ---------------- WEEKLY PATTERNS ----------------
W = [
    ('Monday (Somvar): Shiva', 'Somvar vrat', 'Monday crowds at Shiva temples and Jyotirlingas',
     'Kashi Vishwanath; Mahakaleshwar (Bhasma Aarti); Somnath; Trimbakeshwar; Baidyanath; Babulnath, Mumbai',
     [7, 3, 1, 8, 9, 114], 'Somvar vrat, Shiva abhishek, Shiv chalisa', 'Every Monday: Bhasma Aarti / Rudrabhishek live'),
    ('Tuesday (Mangalvar): Hanuman (and Ganesha in Maharashtra)', 'Mangalvar vrat', 'Hanuman temples peak; Siddhivinayak Mumbai also peaks on Tuesdays',
     'Hanuman Garhi, Ayodhya; Sankat Mochan, Varanasi; Salasar and Mehandipur Balaji, RJ; Hanuman Mandir CP, Delhi; Bade Hanuman, Prayagraj; Siddhivinayak, Mumbai',
     [67, 132, 77, 78, 136, 142, 122], 'Hanuman Chalisa/Sundarkand path, Mangalvar vrat', 'Mangalvar Sundarkand live from Sankat Mochan'),
    ('Thursday (Guruvar): Sai Baba / Vishnu / Guru', 'Brihaspativar vrat', 'Shirdi peaks on Thursdays; Vishnu and Guru (Dattatreya) temples',
     'Shri Saibaba Samadhi Mandir, Shirdi; Vishnu temples (Tirumala, Banke Bihari)',
     [134, 79, 68], 'Brihaspativar vrat katha, Sai aarti', 'Thursday Shirdi Sai palkhi and aarti live'),
    ('Friday (Shukravar): Devi / Santoshi Mata / Lakshmi', 'Santoshi Mata vrat; Vaibhav Lakshmi vrat', 'Devi temples peak on Fridays',
     'Vaishno Devi; Mahalakshmi, Kolhapur; Mahalaxmi, Mumbai; Kalighat; Kamakhya; Ambaji; Meenakshi, Madurai; Jhandewalan and Kalkaji, Delhi',
     [29, 43, 57, 31, 30, 41, 50, 58, 59], 'Santoshi Mata / Vaibhav Lakshmi vrat katha, Devi aarti', 'Shukravar Devi aarti + guided Santoshi Mata vrat'),
    ('Saturday (Shanivar): Shani and Hanuman', 'Shanivar vrat', 'Shani temples and Hanuman temples peak on Saturdays',
     'Shani Shingnapur, MH; Hanuman Garhi; Sankat Mochan; Hanuman Mandir CP; Salasar and Mehandipur Balaji',
     [135, 67, 132, 136, 77, 78], 'Shani tel abhishek, Hanuman Chalisa, Shani chalisa', 'Shanivar tel-abhishek live from Shingnapur'),
]
for name, alt, why, sites, ids, home, hook in W:
    ev(name=f'Weekly pattern - {name}', alt_names=alt, start_date='2026-11-18', end_date='2027-05-31',
       key_moment='Every week; morning and evening aarti peaks', primary_sites=sites, site_ids=ids,
       why_people_tune_in=why + '; regular weekly habit for vrat-keepers',
       home_ritual_tiein=home, marketing_hook=hook, ripple_score=1,
       ripple_reason='Weekly recurring; drives habit and retention rather than spikes',
       ops_lead_time='Standing rights; part of daily schedule',
       notes='Weekday-deity associations are traditional practice; per-temple weekday footfall not measured here.',
       sources=[])
RENAME = {
    ('2026-12-20', 'Mokshada Ekadashi'): 'Mokshada Ekadashi (Vaikuntha Ekadashi)',
    ('2027-02-06', 'Magha Amavasya'): 'Mauni Amavasya (Magha Amavasya, Shani Amavasya)',
    ('2027-03-08', 'Phalguna Amavasya'): 'Somvati Amavasya (Phalguna Amavasya)',
    ('2027-04-20', 'Chaitra Purnima'): 'Chaitra Purnima (Hanuman Jayanti)',
    ('2027-03-22', 'Phalguna Purnima'): 'Phalguna Purnima (Holi)',
    ('2027-05-20', 'Vaishakha Purnima'): 'Vaishakha Purnima (Buddha Purnima)',
    ('2027-03-18', 'Amalaki Ekadashi'): 'Amalaki Ekadashi (Rangbhari Ekadashi)',
    ('2026-11-20', 'Devutthana Ekadashi'): 'Devutthana Ekadashi (Prabodhini / Dev Uthani)',
}
for x in events:
    x['name'] = RENAME.get((x['start_date'], x['name']), x['name'])
    m = re.match(r'Sun ingress (\d\d):(\d\d) (AM|PM), (\w{3}) (\d+)', x['key_moment'])
    if m:
        h = int(m[1]) % 12 + (12 if m[3] == 'PM' else 0)
        x['key_moment'] = x['key_moment'].replace(m[0], f'Sun ingress {m[4]} {int(m[5])} {h:02d}:{m[2]}')
save()
print(len(events))
