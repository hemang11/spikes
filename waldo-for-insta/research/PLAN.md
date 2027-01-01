# waldo-for-insta: plan

- **Date:** 2027-01-01
- **Decision:** pursue
- **Based on:** SPIKE.md as of 2027-01-01

## Decision

Champak graduates. The Instagram account `@champakbolega` exists, with his
name, bio and profile picture in place. The next step is to build the
pipeline that turns a story into a finished Reel, with the human recording
the voice and approving each post. The project is a test of that pipeline;
followers and the character's brand come second.

## Goals

- A pipeline that researches, fact-checks, scripts and builds a 20 to 45
  second Reel around a recorded voiceover.
- Human work kept to recording, approval and fixes, measured in minutes
  per Reel.
- Every factual claim sourced, with the source on screen or in the
  caption.
- Followers and reach among young people in India.

## Non-goals

- Ad income or sponsorship. Short videos and commentary pay too little to
  plan around.
- Platforms other than Instagram and Facebook.
- Publishing without the human's approval, at any stage.
- Merchandise, until a trademark search on the name has been done.
- Anything that takes time from the science channel, which has priority.

## Chosen approach

The pipeline runs in stages, each of which can be measured and fixed alone:

1. Find stories and collect sources.
2. Check each claim against its source. This stage gets the most care,
   because a model checking a model passes some errors.
3. Draft the script, joke, caption and storyboard.
4. Hand the human a pack: script, each claim with its source, what is
   uncertain, the strongest objection, and any legal or editorial concern.
5. The human records the lines.
6. Build the Reel: Champak's mouth synced to the recording, the document
   on screen, captions.
7. The human approves or rejects the finished Reel.
8. Report what held attention and what got sent.

The character follows `research/champak/AVATAR.md`. Editorial rules (facts
first, lines never crossed, corrections as new posts) are in `SPIKE.md`
sections 1 to 3.

### How a Reel is told

Decided on 1 January 2027, after looking at what fills a new Instagram
feed: the Reels that hold attention tell a story in pictures, with a new
shot every second or two. A cartoon standing beside a document for 40
seconds is likely to lose to that.

Champak takes the structure of those Reels and leaves their look:

- **Story first.** A hook in the first second, one question, and the
  reveal at the end.
- **A new shot every 1 to 2 seconds**, so 15 to 25 shots in a Reel.
- **Champak is inside the story**, not beside a slide: he walks into the
  exam hall, holds the leaked paper, stands on the rent receipt.
- **The document is the proof beat.** It appears for 3 to 4 seconds with
  Champak pointing at the line, then the story moves on.
- **His flat, hand-drawn look stays.** No realistic 3D or photoreal
  scenes: that look is what Meta's label for realistic AI content is
  aimed at, thousands of pages already share it, and it is not Champak.

### How a Reel is edited

Claude Code builds and runs the pipeline. The human records the voice and
approves. How far to trust each line: **reported** is from press or the
vendor's own pages, read on 1 January 2027 and not tested; **assumption**
is untested reasoning.

| Option | What it is | Verdict |
|---|---|---|
| A code pipeline written by Claude Code | Script, then a shot list, then drawings from a fixed library of Champak poses and mouth shapes, then a video rendered by code (for example [Remotion](https://github.com/remotion-dev/remotion) or ffmpeg). Mouth shapes are timed from the recording. | **Chosen as the core.** The same input gives the same Reel, each stage can be tested, and Champak stays on model because he is assembled from approved drawings, not generated fresh each shot (assumption). |
| Meta's Edits app, driven by Claude | Edits has a free Mac app since November 2026 that [lets AI agents use its tools](https://techcrunch.com/2026/11/05/instagram-brings-edits-to-desktop-to-take-on-capcut/) through a standard connector, MCP (reported). Needs a Mac with Apple silicon. | **Test as the finishing step**: captions, sound, export in Instagram's own format. It edits clips; it does not animate Champak, so it cannot be the whole pipeline (assumption). |
| Computer use clicking through an editor | Claude operating an app by screenshots and clicks | **No.** Slow and brittle, and the Edits connector does the same job directly. |
| Higgsfield AI | Generated video from a prompt or image. Has a [pay-per-second API](https://higgsfield.ai/blog/higgsfield-api) (reported). | **Not the core.** Its strength is the realistic, cinematic look this plan rules out, and a fresh generation per shot makes it hard to keep one character identical. Possible later for a single background shot. |
| Writing our own editing software | An editor with a timeline and buttons | **No.** The code pipeline already is the tool. An editor app is a second project with no viewers. |

Publishing uses Instagram's own publishing API, which Meta's
[documentation](https://developers.facebook.com/docs/instagram-platform/content-publishing/)
says covers Reels on professional accounts, creator accounts included.
Some third-party guides say business accounts only, so this is checked
first with one unlisted test.

## Alternatives considered

- **A synthetic or cloned voice from day one.** Lost because it triggers
  Meta's label for realistic digital audio and removes the human from the
  one step that gives the character his voice. Kept as a later option.
- **Fully automated publishing.** Lost: approval is always the human's.
- **A realistic human presenter.** Lost: the character is openly a
  cartoon, simple enough for anyone to draw.
- **Champak as a presenter beside a document for the whole Reel.** Lost to
  the story-first format above, unless the two-way test says otherwise.
- **Copying the realistic AI-video look of the big faceless pages.** Lost:
  see "How a Reel is told".
- **Waiting for stories to settle before posting.** Lost: speed is fine as
  long as the one fact used is confirmed.

## Risks and open issues

- A wrong fact in a published Reel. The error rate of the checking stage
  is unknown until measured.
- Legal exposure: police complaints, takedowns and election-period rules
  in India have not been researched. See a lawyer before the first
  election he covers.
- The name: Champak is also a children's magazine whose publisher has
  defended the name in court. Low risk for a page, unchecked for
  merchandise.
- Time: if each Reel costs hours, the project is dropped.
- The animation method is untested. Nobody has yet seen Champak move.
- Fifteen to 25 shots a Reel means many more drawings, and more chances
  of a Champak who looks wrong. The four checks in `AVATAR.md` apply to
  every new pose.
- The claims about Edits, Higgsfield and the publishing API are reported,
  not tested. Each gets a small trial before anything depends on it.

Still to be decided by the human:

1. Shadow mode before the first post: yes or no, and for how long.
2. Where Champak says how he is made: bio or pinned post.
3. What "most active" around elections means in practice.
4. Whether to open a Facebook Page, and under which name.
5. "Oye Champak" as the opening call and hashtag.

## Implementation outline

1. **One test scene, made two ways** (small). The same short script as a
   presenter version and as a story version. Publish neither. Watch both
   on a phone, muted, and keep the one that holds.
2. **Pose library** (medium). The set of Champak drawings and mouth
   shapes the pipeline assembles from.
3. **Trial of Edits driven by Claude** (small). See whether it can do
   captions, sound and export without hand work.
4. **Script stage** (medium). Story finding, sourcing, claim checking and
   the pack handed to the human.
5. **Reel builder** (large). Shot list, mouth sync, document shots,
   captions, export in Instagram's format.
6. **Intro Reel** (small). Script approved, recorded, built, published.
7. **Measurement** (small). Minutes per Reel, share of drafts with a wrong
   fact, share approved unchanged, followers and sends per Reel.
8. **Hand steps to the pipeline** (ongoing). One at a time, as the numbers
   in `SPIKE.md` section 4 allow.

## Go / no-go criteria

To start: the account exists (done) and the test scene works.

Stop if:

- The time per Reel stays in hours after the pipeline has been tuned.
- The checking stage keeps passing wrong facts.
- It takes time away from the science channel.
- A legal notice arrives that cannot be answered by taking the post down.
