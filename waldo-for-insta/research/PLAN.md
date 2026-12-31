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

How the cartoon is animated and which tools run each stage have not been
chosen. That is the first piece of work in the new project.

## Alternatives considered

- **A synthetic or cloned voice from day one.** Lost because it triggers
  Meta's label for realistic digital audio and removes the human from the
  one step that gives the character his voice. Kept as a later option.
- **Fully automated publishing.** Lost: approval is always the human's.
- **A realistic human presenter.** Lost: the character is openly a
  cartoon, simple enough for anyone to draw.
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

Still to be decided by the human:

1. Shadow mode before the first post: yes or no, and for how long.
2. Where Champak says how he is made: bio or pinned post.
3. What "most active" around elections means in practice.
4. Whether to open a Facebook Page, and under which name.
5. "Oye Champak" as the opening call and hashtag.

## Implementation outline

1. **One test scene** (small). Champak speaks a recorded line and points
   at a line in a real document. Check it reads on a phone and on mute.
2. **Script stage** (medium). Story finding, sourcing, claim checking and
   the pack handed to the human.
3. **Reel builder** (large). Mouth sync, document shots, captions, export
   in Instagram's format.
4. **Intro Reel** (small). Script approved, recorded, built, published.
5. **Measurement** (small). Minutes per Reel, share of drafts with a wrong
   fact, share approved unchanged, followers and sends per Reel.
6. **Hand steps to the pipeline** (ongoing). One at a time, as the numbers
   in `SPIKE.md` section 4 allow.

## Go / no-go criteria

To start: the account exists (done) and the test scene works.

Stop if:

- The time per Reel stays in hours after the pipeline has been tuned.
- The checking stage keeps passing wrong facts.
- It takes time away from the science channel.
- A legal notice arrives that cannot be answered by taking the post down.
