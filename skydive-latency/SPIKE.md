# skydive-latency

- **Started:** 2026-12-17
- **Last updated:** 2026-12-17
- **Status:** active

## Idea

Explain how OpenAI's Skydive reacted to a new visual target in 179 ms in the supplied frame, compared with 4,561 ms for ChatGPT Computer Use. Both systems used GPT-6.1 Terra. The experiment compares two ways to put that model in control of a desktop. The older ChatGPT feature was already on its Fast tier. [OpenAI launch report](https://openai.com/index/meet-skydive/)

## Questions to answer

1. What did the grid measure, and how does the result compare with a whole desktop task?
2. What happens between a change on the Mac screen and the next click?
3. What can developers reproduce with public interfaces, and which implementation details remain undisclosed?

## Findings

### 1. Reading the counters

The grid isolates a short feedback loop. A blue cell appears, the system clicks it, and the next target appears elsewhere. The instruction stays the same. Each new position has to be observed. [OpenAI demo at 21:17](https://www.youtube.com/watch?v=suIHOhNhgao&t=1277s)

| In the supplied frame | Average reaction | Clicks per minute | Reaction speedup vs. baseline |
|---|---:|---:|---:|
| Existing ChatGPT Computer Use, Fast tier | 4,561 ms | 12.7 | 1.00× |
| Skydive Default | 277 ms | 209 | 16.47× |
| Skydive Fastest | 179 ms | 319 | 25.48× |

The final frame of the one-minute demo is transcribed as 4,656, 276 and 178 ms respectively. Dividing the baseline by each Skydive time gives 16.87× and 26.16×, consistent with the published rounded 17× and 26×. In the supplied frame, 319 clicks per minute is 5.32 clicks per second, or one click every 188 ms across the observed time. The separate 179 ms field is the reported average reaction. The public material does not specify the exact timing boundaries, handling of misses, run-to-run variance, or tail latency. The roughly 9 ms gap between those two derived and displayed values cannot be assigned to a particular stage. [Final counters and demo, figure 5](https://orfloat.com/notes/openai-skydive/#what-fits-between-two-clicks) · [OpenAI benchmark description](https://openai.com/index/meet-skydive/)

### 2. Where the earlier implementation waited

In OpenAI's description of its earlier product, the model asked for a screenshot, received the image, chose an action and requested another look to see the effect. For a target that has just changed position, the next decision depends on getting an updated image through that loop. [OpenAI architecture description](https://openai.com/index/meet-skydive/)

The structured `computer` tool in the Responses API illustrates this interface. A model can return a `computer_call` containing multiple actions. The developer's runtime executes the actions in order, captures the resulting screen, and sends a `computer_call_output` with the matching `call_id`. A batch can save a turn when the next step is predictable, such as clicking a known field and typing into it. On the grid, the next click coordinate depends on pixels exposed by the previous successful click. The API illustrates that dependency. The 4,561 ms figure belongs to the ChatGPT benchmark configuration. [Computer use developer guide](https://developers.openai.com/api/docs/guides/tools-computer-use)

### 3. Following a click through Skydive

```mermaid
flowchart LR
    Desktop["Visible Mac desktop"] -->|ongoing screen frames| Inference["GPT-6.1 Terra"]
    Mic["Microphone"] -->|streaming audio input| Inference
    Inference -->|proposed action| Check["First-stage safety check"]
    Check -->|clear| Client["Mac input handler"]
    Check -->|flagged| Review["Second-stage reasoning check"]
    Review -->|allowed| Client
    Client -->|click or keystroke| Desktop
```

The diagram shows data dependencies. Frames continue to arrive while decisions, checks and actions are underway. The launch team says audio and video inputs are interleaved with the model's ongoing reasoning. Spoken instructions reach the model as audio tokens. It can begin an unambiguous first step before the speaker finishes. Speech streaming explains responsiveness to a person. The grid's repeated clicks exercise the visual feedback path. [Engineering walkthrough at 5:38](https://www.youtube.com/watch?v=suIHOhNhgao&t=338s) · [OpenAI architecture description](https://openai.com/index/meet-skydive/)

| Layer | Public technical evidence | What it explains |
|---|---|---|
| Capture | The Mac app requests Screen Recording permission. Independent inspection found Apple's ScreenCaptureKit in the launch build. | The client can supply a stream of visible desktop changes across apps. |
| Transport | Justin Uberti identified WebRTC as the desktop video transport. Inspectors found a LiveKit WebRTC framework, H.264 and Opus support, and command/result event names. | A real-time session can carry incoming media and returning control events without opening a screenshot request on each change. Codec negotiation and production settings can vary. |
| Inference | OpenAI optimized the serving stack for incoming images and audio. The launch team credits work across pretraining, reinforcement learning, post-training and inference. | Terra can incorporate a newly opened menu or a changed target into its next decision. OpenAI gives no per-optimization timing. |
| Input delivery | macOS requires separate control permission for clicks and typing. Inspectors identified Quartz, IOKit and Accessibility input paths and commands for clicks, drags, typing and hotkeys. | The client can translate an action into local OS input. The next rendered state re-enters the running feed. |
| Safety | Fast probes inspect model activations. Flagged actions wait for a second reasoning check before they can proceed. | A common action can clear the first stage. The cost of the second stage applies when a probe escalates, including false positives. |

The client evidence comes from static inspection. It identifies available paths. Establishing which codec, input path or frame rate a particular run used would require runtime evidence. The presence of macOS Accessibility support alone cannot establish that the model received an accessibility tree in the grid test. [Mac permissions and controls](https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac) · [Transport statement](https://x.com/juberti/status/2132623396823523543) · [Launch-build inspection](https://www.ayautomate.com/blog/openai-skydive) · [Independent framework inventory](https://valen-team.github.io/open-skydive/reference/observations/#static-inspection-summary) · [Training discussion at 20:39](https://www.youtube.com/watch?v=suIHOhNhgao&t=1239s) · [System-card appendix](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive)

### 4. What can fit in 179 ms

An engineering model for one target is the time from its appearance to the first captured frame that shows it, plus the remaining work on that frame's path through media delivery, visual processing, action generation, clearance, command delivery and local input. Some stages can overlap. Throughput and reaction latency answer different questions. A pipeline could process many frames per second and still make decisions on old frames if a queue builds up.

For example, assume useful frames reach a capture stage periodically and a target appears at a random point between samples. At 10 frames/s the mean wait for the next sample is 50 ms. At 30 frames/s it is about 17 ms. Those are illustrative calculations. The launch materials do not specify how often Terra consumes a useful frame. Likewise, 319 clicks/min measures action throughput. It cannot establish the video frame rate or the number of model tokens generated per second.

Removing a screenshot request eliminates one serial dependency. It cannot eliminate the time for evidence of the new target to reach the model, nor the time for a decision to reach the Mac. OpenAI reports changes to the client, network and inference stack together. Assigning a percentage of the 4,382 ms improvement to any one of them would require stage timings or controlled comparisons with each optimization disabled. [OpenAI engineering walkthrough](https://www.youtube.com/watch?v=suIHOhNhgao&t=338s)

### 5. Default, Fastest and real desktop work

Moving from Default to Fastest in this frame saves 98 ms, a further 35.4% latency reduction or 1.55× in reaction speed. Moving from the earlier product to Default had already saved 4,284 ms. Model speed and action speed are independent settings. A person can select Fastest inference while asking the Mac to click and type more slowly. OpenAI's launch estimates for Pro 500 were 25 hours/week at Default and 2.7 at Fastest if the whole shared allowance was spent on Skydive. That indicates a user-facing cost tradeoff. It cannot tell us the amount of accelerator capacity a session consumes. [Mac speed controls](https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac) · [Launch usage estimates](https://openai.com/index/meet-skydive/)

On OSWorld 2.1, OpenAI reported roughly 11 minutes per desktop task with the older setup and 2 minutes with Skydive, with similar completion accuracy. The rounded times imply about 5.5×. Whole tasks include interpreting instructions, choosing steps and waiting for applications to render, load or finish work. A 179 ms next-click response cannot shorten an export already running inside an application. The launch text gives neither exact paired success rates nor separate task times for Default and Fastest. [OpenAI task comparison](https://openai.com/index/meet-skydive/) · [OSWorld benchmark](https://osworld-v2.xlang.ai/)

### 6. Developer access and what remains unknown

The public `gpt-6.1-terra` model page lists text and image inputs, computer use, and no native audio or video input. The documented structured computer tool returns actions and accepts screen images. I found no documented public switch or endpoint that enables Skydive's interleaved Terra session. Developers can implement local screen capture and input, or send selected screenshots through the public interface. OpenAI also documents a voice application that delegates image analysis to a vision-capable Responses model. Those are different interfaces with their own timing characteristics. [Terra API model card](https://developers.openai.com/api/docs/models/gpt-6.1-terra) · [Computer use guide](https://developers.openai.com/api/docs/guides/tools-computer-use) · [Public voice and screenshot example](https://developers.openai.com/api/training/gpt-live/5-built-in-delegation-with-responses)

OpenAI's sources do not specify the benchmark's network distance, server hardware, effective frame sampling, image token count, context or KV-cache reuse, action token representation, decoding algorithm, reasoning budget, or hardware and scheduling differences between tiers. Interleaving input with reasoning is disclosed. How the model implements that interleaving is still open. In particular, none of these measurements identifies the use of speculative decoding, a second model dedicated to clicking, or a specific accelerator.

## Recommendation

- Use the grid to reason about time from visible change to correct input. Use successful task completion and elapsed time together when judging a workflow.
- For an independent latency experiment, timestamp target presentation and accepted click on the same machine with a monotonic clock. Record misses, click rate, median and p95 over multiple runs. Instrument capture, command receipt and input dispatch separately, and record the model tier, cursor setting and network conditions. A server-side trace would be needed to split model processing from network transit accurately.

## Open questions

1. How much of the gain comes from streaming observation versus faster inference and input delivery on otherwise identical infrastructure?
2. What changes inside serving when a user switches from Default to Fastest?
3. How do reaction-time distributions and task completion vary with network distance, desktop resolution and application workload?

## Sources

- [OpenAI — Meet Skydive](https://openai.com/index/meet-skydive/)
- [OpenAI launch livestream — architecture](https://www.youtube.com/watch?v=suIHOhNhgao&t=338s)
- [OpenAI launch livestream — safety monitoring](https://www.youtube.com/watch?v=suIHOhNhgao&t=1069s)
- [OpenAI launch livestream — research and synthetic benchmark](https://www.youtube.com/watch?v=suIHOhNhgao&t=1239s)
- [GPT-6.1 Terra system card — Skydive appendix](https://deploymentsafety.openai.com/gpt-6-1-terra/skydive)
- [OpenAI Help Center — Using Skydive on your Mac](https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac)
- [OpenAI developer guide — Computer use](https://developers.openai.com/api/docs/guides/tools-computer-use)
- [OpenAI developer reference — GPT-6.1 Terra modalities](https://developers.openai.com/api/docs/models/gpt-6.1-terra)
- [OpenAI API training — GPT-Live delegation with Responses](https://developers.openai.com/api/training/gpt-live/5-built-in-delegation-with-responses)
- [Justin Uberti — desktop video transport](https://x.com/juberti/status/2132623396823523543)
- [Valen Team — static inspection of the distributed Mac app](https://valen-team.github.io/open-skydive/reference/observations/#static-inspection-summary)
- [AY Automate — launch Mac build inspection](https://www.ayautomate.com/blog/openai-skydive)
- [Orfloat — final counters from OpenAI's target-test video, figure 5](https://orfloat.com/notes/openai-skydive/#what-fits-between-two-clicks)
- [XLANG Lab — OSWorld benchmark](https://osworld-v2.xlang.ai/)
- The supplied screenshot is the source of the intermediate counters. Ratios and illustrative frame waits are calculated here. No independent benchmark was run for this note.
