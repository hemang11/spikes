# z3-solver

- **Started:** 2026-12-29
- **Last updated:** 2026-12-30
- **Status:** active

## Idea

Understand what Z3 is, why SMT solvers exist when ordinary equations can be
solved directly, and where they earn their keep in real systems. This is a
learning spike: the output is a clear mental model plus runnable examples, not
a product proposal.

Z3 is a theorem prover from Microsoft Research. You hand it a logical formula
over variables and it answers one of three things: `sat` (a solution exists,
and here are the values), `unsat` (no solution can exist), or `unknown` (it
gave up). The interesting use is not solving equations. It is asking "does any
input exist that breaks this rule?" and getting either a concrete breaking
input or a proof that there is none.

The audience is anyone here who writes rules, policies, or arithmetic-heavy
code and wants to know whether a solver is a useful tool for checking them.

## Questions to answer

1. What is Z3, and what does "SMT" mean?
2. Why is a solver needed when equations can be solved directly?
3. What does it look like in practice (runnable examples)?
4. Where is it used in the real world?
5. What are its limits?
6. How do you get started, and what does it cost to try?

## Findings

### 1. What Z3 is, and what SMT means

- The Z3 guide defines it as "a state-of-the art theorem prover from Microsoft
  Research" that checks "the satisfiability of logical formulas over one or
  more theories." (Verified: Z3 guide intro.)
- SMT stands for Satisfiability Modulo Theories. A SAT solver only handles
  true/false variables. An SMT solver adds "theories": built-in knowledge of
  integers, reals, fixed-width machine integers (bitvectors), arrays, strings,
  and so on. That lets a formula talk about the things programs and rule sets
  are made of. (The theory list is background knowledge. The guide confirms
  only that Z3 "supports all main theories in the SMTLIB2 format".)
- Three possible answers: `sat` with a model, `unsat`, or `unknown`. All three
  were observed in the prototype (see finding 3).
- The guide describes Z3 as "a low-level tool" meant to be a component inside
  other tools, not an end-user product. (Verified: Z3 guide intro.)
- Licence is MIT. Default input format is SMT-LIB 2. Bindings listed in the
  README: C, C++, .NET, Java, Go, OCaml, Python, Julia, Rust, Smalltalk, and
  WebAssembly/TypeScript/JavaScript. (Verified: Z3 README.)

### 2. Why a solver is needed

A system like `x + y = 10, x - y = 4` has a direct method (elimination), and
Z3 adds nothing there. The need appears when no direct method exists:

| Feature of the problem | Why direct solving fails |
| --- | --- |
| OR / if-else between constraints | Each one doubles the cases; 40 of them is 2^40 combinations |
| Machine arithmetic (32-bit wraparound) | School algebra gives answers that are wrong on real hardware |
| Mixed types in one formula | Booleans, integers, addresses, and arrays interact |
| Needing proof that nothing exists | Algebra finds a solution; it does not show that none exists |

The key technique is proof by refutation. To show a property P holds for every
input, assert `not P` and ask for a solution:

- `unsat` means no counterexample exists, so P holds for all inputs.
- `sat` means the model is a concrete input that breaks P.

Tests sample some inputs. This covers the whole input space, which for two
32-bit values is 2^64 pairs.

### 3. What it looks like in practice

All results below are from the prototype, run on 2026-12-29 with Z3 5.5.0
(Python package `z3-solver`) on Python 3.14.6. The prototype was a script at
the time and is now the notebook `research/prototype/examples.ipynb`, which holds the
same cases with outputs saved in the file. Timings are single runs on one
laptop and are indicative only. Counterexamples are not unique: a later run
of the rewrite check returned x=1074069504 instead of the value below. Both
are valid breaking inputs.

| Example | Question asked | Answer | Time |
| --- | --- | --- | --- |
| Toy linear system | Solve x+y=10, x-y=4, x>0 | `sat`, x=7, y=3 | 2.5 ms |
| Midpoint, buggy `(lo+hi)/2` | Any input where mid leaves [lo, hi]? | `sat`, lo=536870912, hi=1610612736, mid=-1073741824 | 14.5 ms |
| Midpoint, fixed `lo+(hi-lo)/2` | Same | `unsat` | 25.2 ms |
| Midpoint, fixed `(lo+hi)>>>1` | Same | `unsat` | 12.4 ms |
| Policy diff | Any request the new rules allow that the old did not? | `sat`, src=10.20.0.0, port=22, not admin, not encrypted | 6.5 ms |
| Policy diff, reverse | Any request the old rules allowed that the new do not? | `unsat` | 0.4 ms |
| Policy invariant | Any external source reaching a non-443 port? | `unsat` | 0.5 ms |
| Scheduling | Earliest finish for 3 jobs, one machine, a maintenance window | `sat`, finish = 11 | 3.4 ms |
| Rewrite `(x*2)/2` to `x` | Any 32-bit x where they differ? | `sat`, x=-2147480992 | 2.0 ms |
| Same, with x <= 0x3FFFFFFF | Same | `unsat` | 0.9 ms |
| Bit trick `x&(x-1)==0` | Does it differ from "zero or a power of two"? | `unsat` | 2.8 ms |
| a^3 + b^3 = c^3, positive integers | Any solution? | `unknown` after the 5 s limit | 5007 ms |

What the examples show:

- **Midpoint.** Under ideal arithmetic the property is obviously true. Under
  32-bit arithmetic the sum overflows and the midpoint goes negative. Z3 found
  the breaking input and then proved both standard fixes correct for every
  input pair.
- **Policy diff.** The rules in the prototype are invented for illustration.
  The pattern is the useful part: encode two versions of a rule set, ask for a
  request that one allows and the other denies. The solver returned the exact
  request that the "refactored" rules newly let through (SSH from the office
  range), and proved that the change removed no access.
- **Scheduling.** "A before B or B before A" constraints have no formula. The
  solver searched and also minimised the finish time.
- **The `unknown` case.** The true answer is "no solution" (Fermat's theorem
  for n=3), but Z3 could not establish that in 5 seconds. Solvers are not
  oracles.

### 4. Where it is used in the real world

Verified this session:

- **The binary search bug is real.** Joshua Bloch's 2006 post reports that the
  `(low + high) / 2` midpoint in the JDK's binary search overflowed when the
  sum exceeded the maximum int, after "lying in wait for nine years or so".
  The post proposes the same two fixes the prototype proves correct. Note the
  post does not involve Z3; it shows the class of bug a solver finds in
  milliseconds.
- **Alive2 and LLVM.** The Alive2 README describes "analysis and verification
  of LLVM code and transformations", lists a refinement check ("optimization
  verifier") and an "SMT abstraction layer", and names Z3 as a build
  requirement. The README does not state outright that Z3 performs the checks;
  that is the reasonable reading, not a quoted fact.
- **Software analysis generally.** The Z3 guide says it "offers a compelling
  match for software analysis and verification tools."

Not verified this session (assumptions from background knowledge):

- AWS uses SMT-based reasoning (a service called Zelkova) to answer questions
  about IAM and S3 policies, such as whether a bucket is publicly reachable.
  The AWS blog page did not load its article text, so neither the claim nor
  the solvers involved are confirmed.
- Microsoft's SAGE whitebox fuzzer used a constraint solver on program path
  conditions and found a large number of Windows security bugs. The ACM Queue
  article returned HTTP 403.
- Verification languages (Dafny, F*, Verus), symbolic execution tools (KLEE,
  angr), and smart contract checkers use Z3 or similar solvers as a backend.

### 5. Limits

- **Unpredictable performance.** The underlying problems are NP-hard or worse.
  (Background knowledge.) The prototype's easy cases took milliseconds and its
  hard case hit the time limit with no answer.
- **`unknown` is a real outcome.** Observed with nonlinear integer arithmetic.
  Quantifiers are a second common cause (background knowledge, not tested).
- **A proof is only as good as the encoding.** Z3 proves things about the
  formula you wrote. If the formula misdescribes the real system, the result
  is a proof about the wrong thing. In the policy example, the conclusion
  holds only if the encoded rules match what the enforcement code does.
- **It is a component, not a product.** Per the guide, there is no end-user
  interface. Someone has to write the translation from the real problem into
  constraints, and that translation is most of the work.

### 6. Getting started and cost to try

- Install: `pip install z3-solver` (Python). Other routes in the README:
  prebuilt binaries, NuGet, vcpkg, npm (WebAssembly), or building with CMake.
- The prototype is a Jupyter notebook, `research/prototype/examples.ipynb`, that runs
  only inside its own uv-managed virtualenv. Its setup cell stops if the
  kernel is system Python. From `research/prototype/`, run `uv sync` to create
  `.venv/` from `uv.lock`, open the notebook, and select `.venv` as the
  kernel. Run the setup cell once; after that each of the seven cases is one
  cell that runs on its own, in any order.
- To run the whole notebook from a terminal:
  `uv run jupyter nbconvert --to notebook --execute --inplace examples.ipynb`.
- Dependencies are declared in `pyproject.toml`: `z3-solver==5.5.0`, plus
  `ipykernel` and `nbconvert` as dev dependencies. `.venv/` is git-ignored.
  Add a package with `uv add <name>`.
- The uv environment uses Python 3.13.5, not the 3.14.6 used for the timings
  in finding 3. A re-run under 3.13.5 gave the same answers for all twelve
  checks.
- The guide runs examples in the browser in SMT-LIB syntax, with no install.
- Cost observed here: one pip install and about 200 lines of Python for six
  working examples. No licence cost (MIT).
- Suggested reading order in the guide: Logic (basic commands, propositional
  logic, uninterpreted functions), then Theories starting with Arithmetic,
  then Optimization. The Python tutorial URL tried during this spike returned
  404, so find the current link from the guide's "Programming Z3" tab.

## Recommendation

Research more, but only against a concrete question.

- The learning goal is met: there is a working mental model and a prototype
  that reproduces each claim.
- There is nothing to pursue or shelve yet, because no problem of ours has
  been named. A solver is a tool in search of a question.
- The most promising pattern from the prototype is rule-set comparison:
  "does this change to a policy allow anything new?" That is worth a second
  pass if we have rule or permission logic that changes often and is hard to
  review by eye. Whether we do is an open question, not a finding.
- If no such problem comes to mind, shelve this as a completed explainer.

## Open questions

1. Is there a specific problem you want to point this at (permission or
   policy rules, alert-routing logic, scheduling, arithmetic in a critical
   path)? The next step depends entirely on this.
2. If the answer is policy or permission rules: is there a rule set simple
   enough to encode by hand as a trial, and who owns it?
3. Should the two unverified real-world claims (AWS Zelkova, Microsoft SAGE)
   be confirmed from another source, or is the current evidence enough?
4. If there is no target problem, shelve now?

## Sources

- [Z3 guide: Logic, Introduction](https://microsoft.github.io/z3guide/docs/logic/intro)
- [Z3 README (Z3Prover/z3)](https://github.com/Z3Prover/z3)
- [Extra, Extra - Read All About It: Nearly All Binary Searches and Mergesorts are Broken](https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/)
- [Alive2 README (AliveToolkit/alive2)](https://github.com/AliveToolkit/alive2)
- Prototype run: `research/prototype/examples.ipynb` (originally a script), Z3 5.5.0, Python 3.14.6 and 3.13.5, 2026-12-29
- Tried and failed: [AWS Zelkova blog post](https://aws.amazon.com/blogs/security/protect-sensitive-data-in-the-cloud-with-automated-reasoning-zelkova/) (article body did not load), [SAGE: Whitebox Fuzzing for Security Testing](https://queue.acm.org/detail.cfm?id=2094081) (HTTP 403)
- Background knowledge (not verified this session): list of SMT theories;
  NP-hardness of the underlying problems; quantifiers as a cause of `unknown`;
  AWS Zelkova; Microsoft SAGE; Dafny, F*, Verus, KLEE, angr, and smart
  contract checkers using SMT backends

## Related files

- [Prototype: Z3 examples notebook](research/prototype/examples.ipynb)
