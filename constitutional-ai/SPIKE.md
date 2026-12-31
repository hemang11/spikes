# Constitutional AI: Harmlessness from AI Feedback

- **Started:** 2026-11-30
- **Last updated:** 2026-11-30
- **Status:** active

**Paper:** [arXiv:2212.08073](https://arxiv.org/abs/2212.08073) (Dec 2022, Anthropic)
**Authors:** Yuntao Bai, Saurav Kadavath, Sandipan Kundu, Amanda Askell, Jared Kaplan, et al.

## One-Line Summary

Replace human harmlessness labels with AI self-supervision guided by a short written constitution. Two-stage process: (1) SL — model critiques and revises its own outputs against principles, (2) RL — model evaluates response pairs, trains preference model, then RLAIF.

## Problem

- RLHF needs tens of thousands of human labels for harmlessness
- Human labels: slow, expensive, opaque, hard to iterate
- Prior HH RLHF models were evasive — would say "I can't answer" instead of engaging
- Tension between helpfulness and harmlessness (more helpful = more willing to comply with harmful requests)

## Key Ideas

### Two-Stage Training Pipeline

**Stage 1: Supervised Learning (Constitutional SL)**
1. Start with helpful-only RLHF model
2. Feed it red-teaming prompts (designed to elicit harm)
3. Model generates harmful response
4. Model critiques its own response against a randomly sampled constitutional principle
5. Model revises its response based on critique
6. Repeat critique→revision for multiple rounds (4 in paper)
7. Fine-tune pretrained model on final revised (prompt, response) pairs + helpfulness data

**Stage 2: Reinforcement Learning (RLAIF)**
1. Use SL-CAI model to generate pairs of responses to harmful prompts
2. Present pair to feedback model with constitutional principle as multiple-choice question
3. Feedback model chooses which response is better → AI-generated preference label
4. Train preference model (PM) on mix of human helpfulness labels + AI harmlessness labels
5. RL fine-tune using PM as reward signal (standard PPO)

### The Constitution

- 16 principles for SL (critique/revision instructions)
- 16 principles for RL (evaluation criteria)
- Randomly sampled per step → ensembling effect, more diverse behavior
- Principles are short natural language instructions
- Examples in paper Appendix C

### Chain-of-Thought in Feedback

- CoT prompting on feedback model improves label quality
- "Let's think step-by-step" before choosing (A) or (B)
- CoT produces overconfident probabilities (near 0 or 1)
- Fix: clamp probabilities to 40-60% range — prevents extreme policy behavior (Goodharting)

## Key Findings

### AI Can Judge Harmlessness
- LMs approach human-level accuracy at identifying harmful responses
- CoT significantly improves accuracy
- 52B model: ~75%+ accuracy on subtle HHH comparisons
- Trend suggests larger models will match/exceed human feedback PMs

### SL Stage Results
- Critiques + revisions progressively reduce harmfulness (monotonic PM score improvement)
- Critiques matter more for small models; large models do fine with direct revision
- Number of principles doesn't significantly affect harmlessness score, but increases diversity (good for RL exploration)
- SL-CAI models: more harmless than helpful-only RLHF, more helpful than HH RLHF

### RL Stage Results
- RL-CAI matches or exceeds HH RLHF in harmlessness Elo
- RL-CAI virtually never evasive — engages with harmful queries by explaining objections
- RL-CAI + CoT slightly less helpful but more harmless than RL-CAI without CoT
- RL-CAI achieves pareto improvement: less harmful at same helpfulness level

### Evasiveness Solved
- Prior HH RLHF models: often evasive ("I can't answer", "I'm sorry I won't respond")
- RL-CAI: engages thoughtfully, explains why request is harmful
- Key: constitutional principles reward engagement, crowdworkers instructed to prefer non-evasive responses
- This reduces tension between helpfulness and harmlessness

### Robustness & Overoptimization
- RL-CAI can over-train → Goodharting
- Symptoms: overly harsh, boilerplate language ("you are valid, valued, and cared for")
- Mitigations: better constitutional principles, ensembling over principles, soft labels, probability clamping

## Technical Details

### Data
- 42,496 human-written red team prompts + 140,335 model-generated = 182,831 total
- 135,296 human-written helpfulness prompts
- 4 critique-revision pairs per prompt
- Models: various sizes up to 52B parameters
- Training: 1 epoch, constant LR 0.5× pretraining LR, batch size 1024

### RL-CAI Label Strategies
- **Without CoT:** soft labels from normalized log-probabilities (well-calibrated)
- **With CoT:** clamped at 40-60% (CoT makes model commit → near 0/1 probs)
- Ensembling over 16 random principles → more robust PM

### Evaluation
- Crowdworker Elo scores from A/B model comparisons
- 10,274 helpfulness + 8,135 harmlessness comparisons
- Absolute harmfulness scores (0-4 scale) from red teaming
- Preference model evaluation on HHH comparisons

## Architecture of the Training Pipeline

```
Helpful RLHF Model
       │
       ├──→ [SL Stage] Sample harmful response → Critique → Revise (×N)
       │         │
       │         └──→ Fine-tune → SL-CAI Model
       │                              │
       └──→ [RL Stage] Generate response pairs from SL-CAI
                              │
                        Feedback Model evaluates pairs
                        using constitutional principles
                              │
                        AI Preference Dataset (harmlessness)
                        + Human Preference Dataset (helpfulness)
                              │
                        Train Preference Model
                              │
                        RL (PPO) from PM reward → RL-CAI Model
```

## Comparison to Other Methods

| Method | Human Labels Needed | Evasiveness | Harmlessness | Transparency |
|--------|---------------------|-------------|--------------|--------------|
| RLHF (Helpful) | ~135K helpfulness | Low | Poor | Low |
| HH RLHF | ~135K + harmlessness | High | Good | Low |
| SL-CAI | ~135K helpfulness | Low | Moderate | Medium (critiques visible) |
| RL-CAI | ~135K helpfulness | Very Low | Excellent | Medium-High |
| RL-CAI + CoT | ~135K helpfulness | Very Low | Best | High (CoT reasoning) |

## Limitations & Open Questions

1. **Still needs human labels for helpfulness** — paper says this could also be automated
2. **Constitution is ad hoc** — principles chosen iteratively by researchers. Needs multi-stakeholder process
3. **Potential for constitutional "jailbreaking"** — what if someone trains with a harmful constitution?
4. **Dual use** — lowers barrier to training models that behave as creator intends (good or bad)
5. **Reduced human oversight** — easier to deploy models without thorough human testing
6. **Critiques often inaccurate** — model sometimes makes wrong/overstated criticisms, but revisions still improve
7. **Scalability to superhuman systems** — paper is proof of concept with 52B models; does this hold as models surpass humans?

## Relevance to Current AI Landscape (2025)

- Claude (Anthropic) is trained with Constitutional AI — this paper is the blueprint
- RLAIF now standard practice; extended in Claude 3 with more sophisticated constitutions
- "Scalable oversight" remains central alignment research agenda
- Constitution-based training enables faster iteration than collecting human labels
- CoT-based self-evaluation is precursor to current decomposition/reasoning approaches

## Key Takeaways

1. **AI can supervise AI** for harmlessness at near-human quality
2. **Written principles + self-critique + self-revision** = effective alternative to human labels
3. **Two-stage process matters**: SL gets on-distribution, RL refines
4. **Evasiveness is solvable** with proper training objectives
5. **Constitution is a steering mechanism**: tiny bit of human input (principles) controls broad behavior
6. **Ensembling over principles** improves robustness
7. **CoT improves evaluation quality** but needs probability clamping

## Repository

https://github.com/anthropics/ConstitutionalHarmlessnessPaper — contains prompts, principles, and model responses
