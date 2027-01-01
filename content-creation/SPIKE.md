# content-creation

- **Started:** 2026-12-30
- **Last updated:** 2027-01-01
- **Status:** graduated
- **Graduated:** 2027-01-01
- **New repo:** https://github.com/hemang11/TheFourthShape

## Idea

A long-form YouTube channel about the technology we use every day. Each
episode takes one question, like “How does Shazam recognise a song in a
noisy café?”, and follows it into the science behind the answer. The story
is told through off-camera narration, in English for now.

Decided so far:

- The channel is called **Fourth Shape**. It was created on 1 January
  2027 at [youtube.com/@FourthShape](https://www.youtube.com/@FourthShape),
  with the logo, banner and bio in place and no videos yet.
- The [profile picture](research/profile.png) and [full logo](research/avatar.png)
  use two black discs and one orange disc on an off-white background.
  The space between them forms the fourth shape, a play button.
- The [YouTube banner](research/banner.png) centres the full logo on a
  2048 × 1152 pixel canvas so it stays visible on phones.
- Everyday technology first. Science and engineering documentaries come
  later; widen only if the first lane does not work.
- The title is the question. The concept's name goes inside the video,
  the description and the chapters.
- YouTube long videos, ten minutes or longer, aiming for two a month.
- Shorts for small one-step questions and for cut-downs of long videos.
- Your own recorded voice for the first few videos.
- The first month is for having fun and making it a routine.
- Income target: about INR 2.5 lakh a month, in time.
- Continue if the channel has at least 1,000 subscribers after ten
  videos.

**YouTube bio**

> Somewhere above your head, atomic clocks are orbiting the Earth.
>
> Your food app is using them to track your dinner.
>
> When did that start feeling normal?
>
> Most of us use thousands of things we couldn't begin to explain. I'm one of those people.
>
> So I spend weeks trying to understand one, then show you what I found.
>
> P.S. There are only three shapes in the logo. Your brain drew the fourth.

## Intent

Make people feel the joy of understanding something.

**The extraordinary science behind everyday technology.**

> **Our philosophy**
>
> The technology gives them a reason to click. The science gives them a reason to stay. The understanding gives them a reason to come back.

**What makes a great episode**

I want Veritasium’s choice of problems and storytelling, with 3Blue1Brown’s depth and visual intuition.

- **The question** is simple enough to ask in one sentence and deep enough to spend weeks researching.
- **The story** starts with an answer that feels obvious. Where does it fall apart? What discovery makes us see the problem differently?
- **The research** shows up on screen. Let viewers examine the original evidence, try an experiment and see for themselves why it works.
- **The explanation** makes a difficult idea simple enough to recognise somewhere else. I want viewers to reconsider something they’d always believed was true.

> “I’ve been seeing this my entire life. How did I never question it?”

## Questions to answer

1. What makes an everyday question worth a whole film?
2. How can viewers discover a difficult idea for themselves?
3. How far can the answer take them beyond the original question?
4. What do YouTube's rules allow when AI tools help?
5. What does one video cost, and can the channel earn the target?

## Findings

How far to trust each number: **measured** is from a stated dataset;
**tracker** is vidIQ's public channel pages, 29-30 Dec 2026; **my math**
is calculated here; **judgement** is an opinion, not data.

### 1. The shortlist for the first three videos

Three ideas you picked on 31 December 2026, with your titles. You like
the first two most, the second above all because it needs deep research.

| # | Title | Stranger clicks? | People type it? | Stays true in a year? |
|---|---|---|---|---|
| 1 | How does Neuralink actually work? | Yes | Yes, a lot | Mostly |
| 2 | How AI Is Changing Mathematics Forever | Yes | As news | Yes, as the question below |
| 3 | How does Shazam recognise a song in seconds? | Yes | Yes | Yes |

The three ratings are a judgement, not data.

**1. How does Neuralink actually work?**

The question: how can electrical activity inside your brain control a
computer? The part to dig into most is how a computer learns what someone
intends to do when that person cannot physically perform the movement.

What to explore, in order:

- What a thought looks like electrically.
- How neurons communicate.
- How the original N1 implant recorded activity through 1,024 electrodes.
- How machine learning translates neural activity into cursor movement.
- How the brain adapts to a new method of controlling its environment.
- Whether we could eventually develop entirely new ways of interacting
  with computers. This is a closing question, not a prediction.

The opening: how do you train a computer to recognise a movement that
never happens?

> Imagine you're building Neuralink. You want to teach your algorithm
> which electrical signals correspond to moving someone's hand to the
> right. Normally, you could record their brain activity while observing
> their hand movement. But your patient is paralysed. Their hand never
> moves.
>
> Where does the training data come from? How do you know what they're
> intending to do? How does the algorithm know when it's wrong?

It introduces machine learning, neuroscience and brain-computer
interfaces at the same time.

- The obvious answer that breaks: the chip reads thoughts. It reads a
  small sample of electrical spikes and estimates intended movement.
- Not verified this session: the electrode count, what
  patients have been shown doing, and how the decoder is trained when the
  arm cannot move.
- Risk: large channels have already covered the company and the surgery.
  Fewer explain the decoding.

**2. How AI Is Changing Mathematics Forever**

The question: if AI learns from humans, how can it discover something no
human has ever figured out?

> We train language models on books, research papers, mathematical proofs
> and knowledge accumulated by humanity. But somewhere along the way,
> these systems develop the ability to produce mathematical discoveries
> that weren't present in their training material. Where does that new
> knowledge come from?
>
> That's the documentary I'd want to watch.

Rabbit holes:

- What the Riemann Hypothesis actually is.
- How language models reason about mathematics.
- How Lean verifies a mathematical proof.
- How AI can search millions of possible approaches.

- The obvious answer that breaks: it can only remix what it has read.
- Framed as this question, the video no longer depends on any one claim
  and should stay true for years.
- Not verified this session: the claims the idea started from (an
  Anthropic-assisted Riemann Hypothesis proof claim, OpenAI's reported
  work on the abc conjecture, Google systems proving open conjectures).
  The Riemann Hypothesis is not established as solved. Check each claim,
  and any example used, against a primary source before scripting.
- Risk: it can drift into philosophy. Follow one concrete case from start
  to finish.

**3. How does Shazam recognise a song in seconds?**

The moment the obvious answer breaks: why the song with the most matches
can be wrong.

[Shazam’s original algorithm](https://www.ee.columbia.edu/~dpwe/papers/Wang03-shazam.pdf) turns a noisy café recording into dots marking frequencies that stand out over time. Pairs of dots act as fingerprints.

**Proposed scene.** Song A matches four fingerprints. Song B matches three. Make a guess, then check the timing in this simplified example.

| Time in the café clip | Match in Song A | Match in Song B |
| ---: | ---: | ---: |
| 1 second | 12 seconds | 41 seconds |
| 2 seconds | 29 seconds | 42 seconds |
| 3 seconds | 34 seconds | — |
| 4 seconds | 68 seconds | 44 seconds |

Subtract the clip time from each match. Song A gives four different starting points. Every match in Song B says the recording started **40 seconds in**. Plot clip time against song time and Song B’s dots line up diagonally, just as in figure 3A of the paper.

### 2. The pipeline has twenty questions in two lanes

Both lists use the same **potential score** out of 10. It’s an editorial judgement of curiosity, research depth, storytelling and visual possibilities. We haven’t tested these titles with viewers.

**Everyday technology (the first lane)**

| Video idea | Concept | Potential score | Why someone would click |
| --- | --- | ---: | --- |
| How does Shazam recognise a song in seconds? | Fourier analysis and audio fingerprints | 10/10 | You missed the opening and people are talking over the music. How can a few seconds still give the song away? |
| How does a damaged QR code still work? | Reed–Solomon error correction | 10/10 | Cover part of the code and the whole message can still come back. Where was the missing part stored? |
| What does JPEG throw away when it shrinks a photo? | Spatial frequencies, rounding and human vision | 10/10 | Put the original beside a much smaller copy. Can you spot what disappeared? |
| How does Google Maps know there’s a traffic jam? | [Live traffic estimates, prediction and route selection](https://blog.google/products-and-platforms/products/maps/google-maps-101-how-ai-helps-predict-traffic-and-determine-routes/) | 9.5/10 | In 2020, [one man with 99 phones in a handcart](https://simonweckert.com/googlemapshacks.html) turned a street red on Google Maps. What did the map actually measure? |
| How does GPS know where you are? | [Trilateration and clock error](https://gssc.esa.int/navipedia/index.php/Code_Based_Positioning_%28SPS%29), [relativity](https://gssc.esa.int/navipedia/index.php/Fundamental_Physics) | 9.5/10 | A clock a millionth of a second fast adds about 300 metres to each distance reading. How does the blue dot land on the right street? |
| How does Face ID recognise you in the dark? | [Infrared depth sensing and facial recognition](https://support.apple.com/en-us/102381) | 9/10 | Your phone projects thousands of invisible dots. What can the pattern tell it about the shape of your face? |
| How do noise-cancelling headphones make silence by adding sound? | [Wave interference](https://www.sony.com/electronics/support/articles/00203389) | 9/10 | Why does the roar of a plane fade while you can still hear the person beside you? |
| How does a contactless card pay without a battery? | [Electromagnetic induction and near-field communication](https://nfc-forum.org/learn/what-nfc-does/) | 8.5/10 | The chip has to power up and answer the reader in a single tap. Where does it get the energy? |
| How does Wi-Fi get through walls? | [Radio waves, frequency and absorption](https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/technical-reference/wireless-rf-reference-guide.html) | 8.5/10 | A brick wall blocks the light from the next room. Why does it let a video call through? |
| How does a touchscreen know where your finger is? | [Capacitance and sensor grids](https://onlinedocs.microchip.com/oxy/GUID-7EC2A1B7-D9CD-4812-9F14-AE4A958E4C2F-en-US-8/GUID-2DE8250A-F32E-45BC-8AC7-0E5F4A752865.html) | 8/10 | Pinch to zoom. How does the screen keep track of two moving fingers through a sheet of glass? |

**Science and engineering documentaries (for later)**

| Video idea | Concept | Potential score | Why someone would click |
| --- | --- | ---: | --- |
| How did NASA weigh India’s missing water from space? | [Gravity and satellite orbits](https://www.jpl.nasa.gov/news/satellites-unlock-secret-to-northern-indias-vanishing-water/) | 10/10 | The gap between two satellites helped reveal an [estimated 109 trillion litres of groundwater lost in 2002–08](https://grace.jpl.nasa.gov/applications/groundwater/). |
| How do you make the first flat surface? | [Precision measurement and the three-plate method](https://collection.sciencemuseumgroup.org.uk/objects/co59390/two-whitworth-surface-plates-6-x-4-in-box) | 9.5/10 | A hollow plate fits a bulging one perfectly. How can a third plate expose the illusion? |
| We can predict an eclipse in 2045. Why can’t we predict the weather that day? | [Chaos and sensitivity to initial conditions](https://www.atmos.albany.edu/daes/atmclasses/atm401/chaos.pdf#page=3) | 10/10 | We can [map the Moon’s shadow](https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2045Aug12Tpath.html) decades ahead. What makes a cloud’s shadow so different? |
| How do you print something smaller than the wavelength of light? | [Diffraction and immersion lithography](https://www.asml.com/en/technology/lithography-principles/lenses-and-mirrors) | 9.5/10 | A [chipmaking machine](https://www.asml.com/en/products/duv-lithography-systems/twinscan-nxt2050i) prints 38-nanometre features with 193-nanometre light. Why put water under the lens? |
| Can you make traffic faster by closing a road? | [Braess’s paradox and game theory](https://www.cs.cornell.edu/~rafael/networks-html/chapter7.html) | 9/10 | In a model city, opening a shortcut turns everyone’s 65-minute commute into 80 minutes. |
| How can a tree break the 10-metre limit? | [Atmospheric pressure and tension in water](https://faculty.buffalostate.edu/penaloj/bio408/chapt3water_plant.html) | 8.5/10 | An ordinary straw tops out near 10 metres at sea level. How does a tree lift water 100 metres? |
| Can you see yellow without any yellow light? | [Colour perception and metamerism](https://msl.cs.uiuc.edu/vr/node182.html) | 9/10 | Magnify a yellow patch on a typical phone screen. The only lights on are red and green. |
| How can a camera see around corners? | [Reconstructing shapes from laser reflections](https://news.stanford.edu/stories/2019/07/seeing-moving-objects-around-corners) | 9.5/10 | A camera points at a blank wall. How does it track someone jumping out of sight? |
| How does a QR code know what’s missing? | [Reed–Solomon codes in deep space](https://ntrs.nasa.gov/citations/19860056298) | 10/10 | The maths behind a scuffed payment sign also helped Voyager 2 send pictures of Uranus home. |
| Why can Wi-Fi be faster in a room full of reflections? | [Multiple antennas and linear algebra](https://web.stanford.edu/~dntse/papers/book121004.pdf#page=343) | 9/10 | Reflections can help a receiver untangle two messages sent simultaneously on the same frequency. |

**Two overlaps.** The QR pitches could form one episode, from a damaged code to Voyager. Wi-Fi offers two experiments, one about transmission through walls and one about reflections.

**Two more scenes already worked out**

Both have a moment where the obvious answer turns out wrong.

**JPEG: Why shuffling pixels made a JPEG 17.5 times larger**

Shuffle a black-to-white gradient. Same dimensions, same number of pixels of every shade. Should the files be the same size?

**Measured on 31 December 2026.** A 256 × 256 greyscale gradient took 2,542 bytes as a JPEG. Three shuffles took 44,387–44,497 bytes each (Pillow 12.3, quality 85). The ratio is specific to this test.

**Proposed scene.** Rebuild an 8 × 8 patch from stripes, checks and a flat shade. A few patterns recreate the smooth patch. The shuffled one needs many more.

The [discrete cosine transform](https://web.stanford.edu/class/ee398a/handouts/papers/Wallace%20-%20JPEG%20-%201992.pdf#page=4) replaces 64 pixel values with 64 pattern strengths. The count hasn’t changed. JPEG saves space by rounding many strengths to zero and encoding the result efficiently.

**QR codes: A damaged QR code leads to photographs from Uranus**

**Proposed opening.** Cover part of a printed QR code and scan it again. Where was the missing information hiding?

[QR codes carry extra information](https://www.qrcode.com/en/about/error_correction.html) to correct some damage. Plot five equally spaced points along a straight line on a grid. Hide the line and erase two points, leaving their columns marked. Can you restore them? Now move one point instead. Can you tell which one is wrong?

That’s the intuition behind Reed–Solomon error correction. The same family of codes helped [Voyager 2 send photographs of Uranus home](https://ntrs.nasa.gov/citations/19860056298). End by putting one of those photographs beside a scuffed payment sign at a chai stall.

### 3. Titles: a question people already type

- A search for a concept ("neural network") is won by an established
  channel. A new channel will not outrank 3Blue1Brown (judgement).
- An obscure question gets no searches and depends on recommendations,
  which a new channel has little of (judgement).
- A question about a familiar thing gets both. Every first-lane idea
  passes two tests: a stranger would click it, and people type it.
- Search demand and existing videos for each title were not checked.

### 4. Platform and AI rules

- About forty genres were compared; science and tech came out on top.
  Sponsors pay about $53 per 1,000 views for software and AI, against
  $25 for general science (measured, second-hand).
- English long videos are the only route to non-Indian viewers and
  Western sponsors. Views build: up 51% from the first to the tenth
  upload, while Shorts stayed flat (measured).
- Zack D. Films grew from 6.83M to 30.1M subscribers on Shorts in three
  years (tracker), but Shorts pay almost nothing (see the numbers).
- YouTube allows AI tools. It does not pay for "AI-generated content made
  with generic or unoriginal templates giving the impression of mass
  production".
- A clone of your own voice needs no label. Generated scenes that look
  like real footage do.
- Enforcement hits whole channels and makes mistakes: Kurzgesagt said its
  human-made videos were wrongly flagged. Your own script, voice and
  varied videos lower the risk but do not remove it (assumption).
- AI video gets text, diagrams and science wrong. Draw anything that
  states a fact by hand or in code.

### The numbers

RPM is what the creator keeps per 1,000 video views.

| | US viewer | Indian viewer |
|---|---|---|
| Advertiser price per 1,000 ad views, long videos (measured) | $14.67 | $0.74 |
| Shorts RPM (measured) | $0.328 | $0.008 |

Views needed each month to earn INR 2.5 lakh from ads alone (my math):

| Route | Views a month |
|---|---|
| Long videos, education RPM of $10.22 | about 260,000 |
| Long videos, all-topic RPM of $2.30 | about 1.15 million |
| Shorts, all-US audience | about 8 million |

- In practice the target means roughly 100K to 400K subscribers plus
  regular sponsors. One sponsor slot has a median price of $600 under
  100K subscribers (measured, second-hand).
- Time: the only first-hand solo figure is 5 to 10 hours per finished
  minute (Philomatics, a programmer with a day job). That is 50 to 100
  hours for a ten-minute video, or 25 to 50 hours a week at two a month
  (my math). Your own rate is unknown until a video is made.
- Tools cost roughly $47 to $102 a month (my math, from list prices).
- 1.3% of channels are above 100K subscribers (measured).
- About 1.5% of small channels reach 1,000 subscribers in a year, and
  about 31% of those that publish 52 or more videos (measured).
- A first long video typically gets about 180 views in its first month
  (measured).
- The bar to start earning is reported to rise on 1 February 2027 to
  1,000 subscribers plus 8,000 watch hours. Recheck on YouTube's page.

Not found: a solo Indian voiceover channel that broke out since 2023, a
real income figure from an Indian creator, or hours per video for
Veritasium, 3Blue1Brown or ColdFusion.

## Recommendation

Start making. **You graduated the spike on 1 January 2027**; the videos
are made in their own project, starting from the
[plan](research/PLAN.md). The intent and the numbers do not conflict: questions about
everyday technology are also where the search demand and sponsor money
are.

- **Make the first three videos from the shortlist** in section 1. A
  suggested order: Neuralink, then AI and mathematics once its claims are
  checked, then Shazam. Start the reading for the second while making
  the first.
- **QR codes and JPEG come next.** Their scenes are already worked out.
- On the first video, log the hours per finished minute and set the real
  pace from that number.
- On the first three, note the RPM YouTube shows, which countries watch,
  and whether views come from search or recommendations.
- 1,000 subscribers after ten videos is a high bar. Rising views from
  video one to video ten is a fairer sign.
- Keep the job until the channel earns close to the target.

## Open questions

1. Which of these questions would you enjoy spending weeks on?
2. Build a small working version on screen, or focus on one experiment
   that reveals how it works?
3. Neuralink and AI in mathematics are frontier technology, not the
   everyday technology in the Intent. Start in that lane anyway, or widen
   the Intent line?
4. Which of the three shortlisted ideas is made first, and in what
   order?
5. Does the 1,000-subscriber bar still stand, now that the first month is
   about the routine?

## Sources

Every figure is cited in the [research notes](research/). Key sources:

- [Avery Wang, An Industrial-Strength Audio Search Algorithm](https://www.ee.columbia.edu/~dpwe/papers/Wang03-shazam.pdf)
- [Gregory Wallace, The JPEG Still Picture Compression Standard](https://web.stanford.edu/class/ee398a/handouts/papers/Wallace%20-%20JPEG%20-%201992.pdf)
- [DENSO WAVE, QR code error correction](https://www.qrcode.com/en/about/error_correction.html)
- [NASA, Catching the Whispers from Uranus](https://ntrs.nasa.gov/citations/19860056298)
- [vidIQ Research: subscriber benchmarks 2026](https://vidiq.com/research/youtube-subscriber-benchmarks-2026/)
- [vidIQ Research: uploads to 1,000 subscribers](https://vidiq.com/research/youtube-uploads-1000-subscribers/)
- [vidIQ Research: first 10 videos study](https://vidiq.com/research/youtube-first-10-videos-study/)
- [AIR Media-Tech: YouTube monetization statistics 2026](https://air.io/en/air-data-findings/youtube-monetization-statistics-2026)
- [AIR Media-Tech: niche RPM and CPM ranking](https://air.io/en/air-data-findings/which-youtube-niche-makes-the-most-money-in-2026-ranked-by-real-rpm-and-cpm)
- [1of10: YouTube sponsorship rates (relaying ThoughtLeaders)](https://www.1of10.com/blog/youtube-sponsorship-rates/)
- [YouTube Help: channel monetization policies](https://support.google.com/youtube/answer/1311392?hl=en)
- [YouTube Help: disclosing altered or synthetic content](https://support.google.com/youtube/answer/14328491?hl=en)
- [dev.to: Philomatics on building a programming channel alongside a job](https://dev.to/philomatics/building-a-programming-youtube-channel-from-0-to-1-million-views-and-30k-subs-in-under-6-months-with-no-prior-audience-1p6m)
- [Levels.fyi: software engineer pay in India](https://www.levels.fyi/t/software-engineer/locations/india)
- [3Blue1Brown: FAQ on team, tools and funding](https://www.3blue1brown.com/faq/)
- [The Next Web: AI slop crackdown and faceless creators](https://thenextweb.com/news/youtube-ai-slop-crackdown-faceless-creators-collateral-damage)
- Background knowledge (not verified this session): legal points come
  from press summaries, not statutes or judgments.

## Related files

- [Plan](research/PLAN.md)
- [Research](research/): raw notes from both research rounds.
