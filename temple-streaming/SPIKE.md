# temple-streaming

- **Started:** 2026-11-17
- **Last updated:** 2026-12-30
- **Status:** active

## Idea

One simple place to watch live darshan and aarti from temples across India.
The user creates an account, picks a temple, watches the aarti, and can donate,
with 100% of the donation going to the temple.

Origin: at Mahakal (Ujjain), many visitors watched the online darshan even
while at the temple because the crowd blocked the view. Many people (elderly
parents and grandparents especially) cannot travel to temples but find real
comfort in watching aarti. Personal goal: build it for Mom. Success can be
"10 people use it".

Phase 1 is a **supply/aggregation platform**: reuse streams that temples or
others already publish. Phase 2 (later) is **own production**: our own cameras
at temples for consistent quality.

## Questions to answer

1. Does this already exist?
2. Can we aggregate existing streams legally and technically, without our own cameras?
3. Can we handle donations "100% to temple" without compliance trouble?
4. Is it too much to take on right now? What is the smallest useful version?

## Findings (desk research, 2026-11-17)

### 1. Does it exist? Yes, partly. The space is active and has a funded leader.

- **Sri Mandir (AppsForBharat):** the biggest player. Raised ~USD 18M (Series B,
  led by Fundamentum) and USD 20M (Series C, July 2025). Reported 52 lakh online
  pujas/chadhavas across 70+ temples in a year. Offers live darshan, but its
  business model is paid puja, chadhava and offerings. A Kangra district
  initiative lists Shri Baijnath and a "Shri Mahakaal" temple on Sri Mandir
  (that is probably the Kangra temple, not Ujjain; not verified).
- **Other aggregators:** i2i Live (says 45+ temples), Shemaroo Bhakti, Mandir
  Darshan, MyPujaLIVE, and assorted small "Live Darshan" apps. Quality and
  longevity vary; some have very few installs.
- **TV/DTH:** Tata Play "Darshan" service streams ~9 shrines (Kashi Vishwanath,
  Shirdi, etc.).
- **Temple-run:** many big temples stream on their own YouTube channel, site or
  app (Siddhivinayak 24/7, TTD/SVBC, Vaishno Devi, Mahakal, Banke Bihari).
- **Government:** a 2022 report mentions a culture-ministry "Temple 360" web
  service. Current status unknown.

**Gap observed (opinion, not verified with users):** nobody is clearly the
calm, no-upsell "aarti TV guide" for elderly users: big buttons, Hindi first,
"what aarti is live right now", cast to TV, no puja upselling, few ads.
Coverage of the long tail of temples is thin everywhere, because most small
temples do not stream at all.

### 2. Aggregation without cameras: technically easy, legally needs a check.

- Most good streams are on official temple YouTube channels. Embedding them
  through YouTube's official embedded player is the normal, intended use, and
  is governed by the YouTube API Terms of Service and Developer Policies.
- Constraints to respect (to verify against current YouTube terms before
  launch): use the official player only (no re-streaming or ripping), keep
  YouTube branding and ads, don't imply endorsement by the temple, and some
  channels disable embedding.
- Re-broadcasting streams from non-official channels, or recording and
  re-hosting, is where rights problems start. Stick to official channels.
- Open question: whether a monetized aggregator (ads, subscriptions around
  embedded streams) is allowed. Search found no authoritative answer. Needs a
  direct read of the YouTube Developer Policies, and a lawyer before any
  commercial launch.

### 3. Donations "100% to temple": the hardest part. Don't touch the money.

- Collecting money for temples means holding funds on behalf of a third party.
  That brings payment-aggregator regulation (RBI), tax receipts (80G where it
  applies), and consent from the temple trust. Many big temples are run by
  state boards or statutory trusts.
- Simplest compliant path: **deep-link to each temple's own official donation
  page or UPI**. The money never passes through us, so "100% to temple" is
  literally true.
- Note: this is not legal advice. Confirm with a professional before
  collecting any money.

### 4. Is it too much? The full vision is big. A version for Mom is small.

- The "all 6.5 lakh temples" vision needs either cameras (high capex, plus
  permission from each temple) or temple partnerships. Funded players already
  struggle past ~100 temples.
- The "for Mom" version is a weekend-sized build: a curated list of 30–50
  official live streams, aarti timings, "live now", Hindi UI, cast to TV.
  Hosting cost is close to zero because YouTube carries the video.

## Recommendation v1 (draft, superseded by v2 below)

Go, **small**: build the "for Mom" version as a personal project first. Don't
start with a company, payments, or cameras.

1. Build an inventory of 30–50 temples: official stream URL, embeddable or not,
   aarti times, official donation link.
2. Build a simple web app (PWA): a "Live now" page, temple pages, aarti
   schedule, Hindi/English, large text, cast to TV. Donations are outbound
   links only.
3. Put it in front of Mom and ~10 people of her age for 4 weeks. Watch what
   they actually use.
4. Only then decide on more: temple partnerships, own production, donations.

Main risks: Sri Mandir and others can copy any feature quickly; the YouTube
terms question for a commercial version; the temple-permission question for
own cameras.

## Revised direction v2 (2026-11-17, after founder feedback)

Founder's position:

- **Scale is the point.** 70 temples is nothing (Delhi alone has more). Target
  is all ~6.5 lakh temples (founder's figure, not verified).
- **Own streaming, not YouTube embeds.** Like Disney+ Hotstar for IPL: we don't
  own the cameras, but the stream runs on our platform.
- **Live aarti is the core.** Every aarti is also recorded so users can watch
  past aartis.
- **Donations go through the platform**, marketplace-style (like Zomato/Swiggy
  as aggregator). Tax is handled, the full donation reaches the temple, no
  platform fee for now.

### What the Hotstar model actually implies

Hotstar has no cameras at IPL, but it **buys broadcast rights** from the rights
holder (BCCI) and **receives a professional feed** from the host broadcaster.
For us: each temple is the rights holder, so every temple needs an agreement
plus a feed it pushes to us. We cannot pull a temple's YouTube stream and
re-host it; that breaks YouTube's terms and the temple's rights.

### The way to reach lakhs of temples: temple as creator

Neither our own cameras nor a production company scale to 6.5 lakh. What can:
**self-serve onboarding where the temple goes live from a phone**, like
YouTube or Instagram Live.

- Temple app: priest or committee member taps "Go live" at aarti time. Phone,
  tripod and a 4G/5G connection are enough to start.
- One onboarding gives us both things we need: (a) consent and rights to stream
  and record, (b) KYC plus bank details for donation payouts.
- The hard part is field operations, not technology: someone has to sign up
  each temple, verify the trust, and train the person who streams.
- Long-tail risk: many small temples are not registered trusts and have no bank
  account in the trust's name. We should not pay donations into a priest's
  personal account.

### Streaming stack (managed, no infrastructure to run)

- Ingest: RTMP/SRT/WebRTC from the phone into a managed service (Cloudflare
  Stream, Mux, AWS IVS, or similar). These record live streams automatically,
  which covers "past aartis".
- Cloudflare Stream list price (checked 2026-11-17): **$1 per 1,000 minutes
  delivered, $5 per 1,000 minutes stored per month**; ingest and encoding free.
- Rough cost model (assumes 2 aartis × 30 min per temple per day):
  - 100 temples: 6,000 min/day recorded, so storage grows by ~$900/month
    every month if we keep everything.
  - 1,000 daily viewers × 30 min: ~$900/month delivery. 10,000 viewers: ~$9,000/month.
  - At 6.5 lakh temples, keeping everything adds ~$5.8M of storage cost per
    month, every month.
- So we need a **retention policy**: e.g. keep 7–30 days of aartis, plus
  festivals and highlights permanently. Or move to self-managed storage and a
  CDN later, when volume justifies it.

### Donations through the platform

- **GST:** an unconditional donation with nothing given in return is generally
  not a "supply", so GST generally does not apply to it (CBIC circular
  116/35/2019 is commonly cited). Paid services (puja bookings, prasad,
  rooms) are different and can be taxable. "We apply tax on it" may not be
  needed for pure donations. **Confirm with a CA.**
- **Collecting money for others:** don't hold the money ourselves. Use a
  licensed payment aggregator's split-settlement product (for example
  Razorpay Route: each temple is a "linked account", verified with a penny
  test, and paid out directly). This is the Zomato/Swiggy model.
- **Temple consent is mandatory.** Siddhivinayak trust filed a police complaint
  against an app that took pujas and donations without its consent. Ayodhya,
  Shirdi, Somnath and Badrinath-Kedarnath have all publicly warned about
  unauthorized collection. Never list a "donate" button for a temple that has
  not onboarded and signed.
- **Also check with a CA/lawyer:** 80G receipts (only the temple can issue
  them), FCRA if NRIs/foreign cards donate (the temple needs FCRA
  registration), and e-commerce TDS/TCS rules for the platform.

## Recommendation v2 (draft)

The vision is fine. The bottleneck is **temple onboarding**, not streaming
technology. Prove onboarding works before building for scale.

1. **Pilot 10–20 temples in one city** (start with temples near home), signed
   up in person. Measure how long onboarding takes and what it costs per
   temple, and whether priests actually go live at aarti time.
2. **Build:** a temple "Go live" app, a viewer app (live now, schedule, past
   aartis), a managed streaming service, and Razorpay Route (or equivalent)
   for donations to onboarded temples only.
3. **Before any money flows:** a CA review of donation tax, 80G and FCRA, and a
   company entity so the PA (payment aggregator) and KYC work.
4. **Go/no-go metric:** if one person can onboard X temples per week at low
   cost and those temples stream at least 80% of their aartis, the model can
   scale. If not, scale needs a different supply strategy.

## Revised direction v3 (2026-11-17): top 100, product and operations first

Founder's position: technology is not the hard part. The scope is the **top 100
temples**. The real problems are (1) paying temples for broadcast rights,
(2) knowing when to go live, and (3) keeping quality and look identical across
temples so the experience is seamless.

### Key finding: big temples already sell live-feed rights by tender

This is the Hotstar model, and it already exists. Public tenders and EOIs
(excerpts seen, full terms not checked):

- **Shirdi Sai Sansthan:** offers digital rights to its live feed (DTH, TV,
  mobile, internet). The bidder carries the signal from the trust's cameras and
  may add its own. The trust can audit. Breach penalty is 5× the annual royalty.
- **Siddhivinayak:** 2-year contract. Ads only at the start of the feed. The
  trust keeps the right to show the feed on its own channel (so non-exclusive).
- **Vaishno Devi:** broadcast quality required, the agency bears all
  infrastructure cost and must get MIB approvals. **No ads or sponsor logos
  during the aarti.**
- **Kashi Vishwanath:** RFP to cover the 5 garbhagriha aartis live on OTT.
- **Vitthal Rukmini, Pandharpur:** EOI for live darshan rights (cable, DTH, mobile).
- **Other deals:** Shemaroo bought Lalbaugcha Raja live-feed rights. DD
  National airs the Ayodhya aarti. A Golden Temple Gurbani rights dispute
  (PTC vs GTC Punjabi) was in court.

Implications:

- For many top temples, rights are **bid for, time-bound (~2 years) and
  royalty-based**, and sometimes already held by someone else (TV channels,
  Shemaroo, Sri Mandir, DD). The addressable set of the top 100 is smaller
  until existing contracts expire.
- Tenders also show what temples care about: quality, no ads during aarti,
  audit rights, penalties. Those become our product standards anyway.

### Three temple tiers need three deals

| Tier | Example | Deal shape |
|---|---|---|
| A: tender temples | Shirdi, Siddhivinayak, Vaishno Devi, Kashi | Bid for rights; annual royalty; strict rules; compete with TV/OTT |
| B: temples with own stream, no tender | Many famous temples on YouTube | Non-exclusive licence of their feed; fee or revenue share; we take their feed (RTMP/SRT) and apply our package |
| C: no stream yet | Famous but not digitised | We install and run a standard kit; pay a fee or share donations; we own production quality |

### 1. Rights and fees

- Fee models: fixed annual royalty (tier A), revenue share, or free production
  in exchange for rights (tier C).
- Exclusivity: aim for non-exclusive rights. Exclusive deals are expensive and
  invite fights (see the Golden Temple dispute).
- **Biggest open question: where does the money for royalties come from?**
  Zero platform fee on donations plus royalties plus streaming cost means no
  revenue. Options: ads around (never during) aarti, a subscription (ad-free,
  HD, archive), festival sponsorships, commission on puja bookings (Sri Mandir
  model), or licensing our standardised feed to TV/DTH (B2B).

### 2. When to go live (schedule operations)

- Every temple has its own aarti times. These change by season (summer/winter
  timings), festivals (e.g. Shivratri all night), eclipses (temples close
  during sutak/grahan), and special days.
- We need a **schedule calendar per temple**, with the temple as source of
  truth and a contract clause requiring it to notify changes X days ahead.
  Ops cross-checks against the panchang (Hindu calendar).
- Viewer side: "Live now", "starting in 10 min" reminders, a standard holding
  slate if the feed starts late.
- Aartis cluster at sunrise and sunset, so many of the 100 go live at once.
  Peak load for operations is around 5–7 am and 6–8 pm.

### 3. Uniform quality and look ("host broadcaster" standard)

Like IPL's single broadcast spec, every temple feed must meet one standard:

- **Broadcast spec:** minimum resolution and frame rate, defined camera
  positions (wide shot of the sanctum, deity close-up, aarti plate), audio
  (bells and chanting clear, consistent levels), lighting, uplink with backup
  (fibre plus bonded 4G).
- **Our graphics package on every feed:** same intro/outro, temple name, aarti
  name, date and tithi, same thumbnails and naming in the archive. This is
  what makes 100 temples look like one product.
- **Who operates:** temple staff trained by us, or our local operator per
  temple. The second gives better quality but costs more.
- **Central control room:** watches all live feeds, runs a QC checklist, fixes
  problems (audio drop, frozen feed), and logs whether each aarti was
  delivered.
- **SLA in the contract:** % of scheduled aartis delivered, uptime, and
  penalties both ways.
- **Sanctity rules:** respect no-filming zones and garbhagriha restrictions,
  crew conduct and dress, no ads during aarti, no editing of the deity.

### Revenue model (founder decision, 2026-11-17)

- **Subscriptions**, like Hotstar: platform-wide, or per temple (e.g. a
  Mahakal-only pass). Exact plans to be designed later.
- **Ads before and after the aarti**, never during. (Vaishno Devi's tender
  already forbids ads and logos during the aarti.)
- **Donations**: 100% to the temple, no platform fee for now.

### Scope (founder decision, 2026-11-17)

- Research **150 sites** to get a strong top 100. Sites include famous
  **ghat aartis** that are not single temples (e.g. Ganga aarti at Rishikesh,
  Haridwar, Varanasi), because they are daily, sacred, and widely watched.
- Rights-map research: `research/` folder (brief, site list, per-batch JSON,
  and the combined spreadsheet).

### Rights map results (2026-11-17, 6 AI research agents, desk research only)

Output: `research/temple_rights_map.xlsx` (and `.csv`). 150 sites:
**16 Tender / licensed, 42 Already streaming, 60 Not streaming, 32 Unknown.**
68 of 150 rows are low confidence: the shared web-search limit ran out midway,
so later sites in each batch were researched from official sites and
Wikipedia only. Treat every row as a draft and verify it before outreach.

Key findings:

- **Time-sensitive:** Tulja Bhavani e-tender No. 762 for broadcasting online
  darshan, published 17 Nov 2026, bids due **2 Dec 2026** (mahatenders.gov.in).
  Not yet verified by a human.
- **Ad clauses differ by temple.** Shirdi's 2025 tender bans tickers and ads on
  the feed and gives no rights to recordings. Vaishno Devi bans ads only during
  the aarti. Puri: ad-free broadcast is free, and channels running ads should
  share revenue. Mayapur TV is donation-funded with no ads. The ads and replay
  model must be checked per temple.
- **Incumbents:** Tata Play Darshan (~Rs 60/month, 9 shrines including Kashi
  and Somnath); free feeds on the government Utsav portal; Sri Mandir, Shemaroo,
  DD/Prasar Bharati, MH1 and JioTV hold or carry several feeds. Free viewing is
  common, so a subscription needs a reason to pay (replay, quality, remote seva).
  Annavaram has sold a paid remote ritual (Rs 1,116): a signal that people pay
  for participation.
- **Exclusive rights are risky:** Puri's 2019 exclusive auction was reversed
  after a PIL; Vaishno Devi's exclusive EOI was extended twice for poor
  response and requires a TV uplink licence and broadcaster credentials.
- **Filming is restricted in many top sites:** Tamil Nadu HR&CE camera-phone
  ban in 52 temples (from 1 Sep 2026); Kerala High Court limits at Sabarimala
  and Guruvayur; Char Dham sanctums closed to cameras and seasonal; Puri,
  Lingaraj, both Akshardhams ban phones and cameras. ASI-protected temples
  likely need extra permits (inferred).
- **Deal leverage through controlling bodies:** one deal can cover several
  temples: Kangra district administration (3 temples), Tamil Nadu HR&CE,
  Chinchwad Devasthan Trust (4 Ashtavinayak temples), TTD (own channel SVBC).
- **Governance risk:** court-run or disputed management at Banke Bihari,
  Kalkaji, Chandi Devi, Gokarna, Shani Shingnapur; rotating management at Udupi
  (every 2 years); contested ghat aartis at Ujjain Ram Ghat and Nashik Ramkund.
- **Trust and safety:** fake "official" sites found (Dakshineswar,
  Vindhyachal); srirangam.org hosts a betting site; Siddhivinayak homepage
  showed unrelated gambling links. Verify contacts and donation links before
  use.
- **Second pass (same day):** six agents re-researched all 68 low-confidence
  rows. 18 moved up to medium/high, 16 changed tier. Now: 16 Tender /
  licensed, 47 Already streaming, 65 Not streaming, 22 Unknown; confidence
  17 high, 83 medium, 50 low. The remaining low rows mostly lack any working
  official website, so they need a phone call or site visit. Originals are
  backed up in `research/redo/original/`. New findings: Triveni Ghat aarti in
  High Court litigation (no fee or charge allowed for viewing or taking part);
  Barsana and Daan Ghati under court receivers; dakshineswarkalitemple.org
  hijacked; Kolhapur Devasthan committee is a multi-temple lead; Sanwaliya Seth
  is a statutory board (~Rs 41.7 crore offerings in one month).
- **Easiest early targets (agent opinion):** temples that already stream and
  control their own feed, e.g. Maharashtra Ganesh temples (Dagdusheth,
  Ganpatipule), ISKCON temples, Khatu Shyam, Mehandipur, Ambaji, Saptashrungi.

## Direction v4 (2026-11-18): ship v1, grow on big events

Founder's position:

- Stop researching and **ship a v1**, then test public response. Fundraising
  comes after there is evidence that people care. Self-funded runway is short.
- **About 50 temples**, not ordinary ones: the most revered and the ones tied to
  big occasions.
- **Events are the growth engine**, like IPL and India matches for Hotstar.
  Daily morning and evening aartis and weekly days (Tuesday Hanuman, etc.)
  are the base supply, but big occasions (Navratri, Shivratri, Chhath, Ram
  Navami, melas) are what bring users in and "make ripples".
- **Watch the aarti live and perform it at home at the same time**: the app
  guides the home aarti in sync. Later: every aarti text and the stories
  behind them.
- Multi-faith: India's calendar is diverse; include Sikh, Jain, Buddhist,
  Christian, Sufi, Parsi and regional events.
- Next 6 months are the test: plan and execute well so there is evidence of
  what worked by about May 2027.

Event calendar (done 2026-11-18): `research/temple_event_calendar.xlsx`.
251 events after merging duplicates (287 raw), 25 at ripple score 5, 58 at 4.
Anchors: Vaikuntha Ekadashi (20 Dec), Haridwar Ardh Kumbh (14 Jan to 20 Apr),
Makar Sankranti (15 Jan), Mauni Amavasya (6 Feb), **Maha Shivratri (6-7 Mar,
flagship)**, Holi (21-22 Mar), Chaitra Navratri (7-15 Apr), Ram Navami
(15 Apr), Char Dham openings (from 9 May). Many dates are estimated
(moon-dependent or not yet announced): re-check before committing. Nashik
Simhastha main baths are Aug-Sep 2027, after the window.

Draft 6-month plan and a 50-temple shortlist (ranked by event pull plus
streaming readiness) are in the report and the sheet's "Shortlist" tab.

## Recommendation v3 (draft)

1. **Build a rights map for the top 100** (research, no code): for each
   temple, who runs it (trust or state board), current streaming (own channel,
   tender, third party), current rights holder and expiry if public, aarti
   schedule, and any filming restrictions. This shows how many of the 100 are
   actually available.
2. **Decide the revenue model** before talking to temples, because royalties
   need funding.
3. **Pilot 5 temples, one from each tier plus 2 more**, to learn real fees,
   onboarding time, and what quality we can enforce.
4. **Write the broadcast standard (v0)**, one page, and use it in every temple
   conversation.

## What was tried

- Desk research only (web search, 2026-11-17). No prototype yet.

## Sources

- https://techcrunch.com/2025/06/30/sri-mandir-keeps-investors-hooked-as-digital-devotion-grows
- https://entrackr.com/news/appsforbharat-raises-20-mn-in-series-c-round-9451578
- https://www.outlookbusiness.com/amp/story/news/appsforbharat-raises-18-million-in-funding-round-led-by-nandan-nilekani-backed-fundamentum
- https://www.freepressjournal.in/amp/press-release/kangra-expands-digital-temple-services-shri-baijnath-and-shri-mahakaal-join-sri-mandir-initiative
- https://www.thequint.com/amp/story/tech-and-auto/tech-news/live-darshan-apps-in-india-temple-video-streaming
- https://apps.apple.com/us/app/i2i-live/id1200745757
- https://www.tataplay.com/dth/services/devotion/darshan
- https://apps.apple.com/fi/app/mypujalive/id1594909773?l=fi
- https://support.google.com/youtube/answer/171780
- https://developers.cloudflare.com/stream/pricing
- https://razorpay.com/docs/payments/route/
- https://razorpay.com/docs/payments/route/linked-account/
- https://www.gstcouncil.gov.in/sites/default/files/2024-06/circular-cgst-116.pdf
- https://taxguru.in/goods-and-service-tax/detailed-analysis-effect-gst-activities-religious-places.html
- https://www.oneindia.com/mumbai/dont-fall-prey-to-fake-siddhivinayak-temple-apps-3600403.html
- https://www.deccanherald.com/amp/story/technology%2Fayodhya-ram-temple-consecration-beware-of-fake-donation-websites-vip-pass-online-scams-2856062
- https://deshgujarat.com/2025/03/29/somnath-temple-trust-cautions-devotees-about-bogus-websites-for-online-room-booking-donations/
- https://www.businesstoday.in/technology/story/beware-scammers-now-targeting-badrinath-kedarnath-temple-installing-fake-qr-codes-for-donation-379625-2023-05-02
- https://sai.org.in/sites/default/files/Extension%202%20wt%20dates.pdf
- https://www.siddhivinayak.org/wp-content/uploads/2022/12/Live_Darshan_Tender.pdf
- https://www.maavaishnodevi.org/sites/default/files/2023-12/EOIDocument.pdf
- https://shrikashivishwanath.org/tenderpdf/Riudrabhishek RFP_V5.pdf
- https://vitthalrukminimandir.org/English/images/EOI Tender Advt for Live Darshan.pdf
- https://www.exchange4media.com/industry-briefing-news/shemaroo-entertainment-to-stream-live-telecast-of-lalbaugcha-raja-pandal-98893.html
- https://www.newslaundry.com/2024/03/12/modi-eras-dd-national-what-screams-public-broadcasting-more-than-ram-temples-daily-aarti
- https://theprint.in/india/delhi-hc-refuses-to-restrain-pvt-channel-from-telecasting-golden-temple-gurbani/3015014/

## Open questions

- Do current YouTube terms allow an ad-supported or paid aggregator built on embeds?
- How many of the top 50 temples have official, embeddable live streams?
- Would Mom actually use an app, or does it need to be a TV (Chromecast / Android TV) experience?
- Is Temple 360 still running?

## Related files

- [Report](research/REPORT.html)
- [Research notes and saved sources](research/)
