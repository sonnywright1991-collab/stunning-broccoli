# Specify outcomes, drop the magic words

As of late 2026, the prompts most worth knowing are not clever phrasings. They are reusable structures that give the model what a capable new colleague would need. Ranked by strength of evidence and how often you'll use them, the core kit is: an outcome-first context brief, paste-the-source with the question last, few-shot examples, an "interview me first" opener, a structured-output spec, outline-then-draft chaining, verify-against-criteria, the metaprompt fix, reverse-engineering a prompt from an output you like, many-options-then-pick, and perspective personas such as a devil's advocate. Anthropic, OpenAI and Google now say the same thing about method. Current models follow instructions literally. That makes **clear goals, success criteria, reasons behind rules, examples and sensible ordering** pay off, and it makes 2023-era tricks either useless or harmful: ALL-CAPS "CRITICAL/MUST" emphasis, "think step by step" on reasoning models, "you are a world-class expert" for accuracy, threats and tips, prefill, and manual thinking budgets. Wharton's 2025 Prompting Science Reports back this up with controlled tests. Threats, tips and expert personas gave no reliable accuracy gain, chain-of-thought added little on reasoning models at real time cost, and formatting instructions were the most consistent lever. All three vendors now publish per-model guidance and tell developers to re-baseline prompts when they switch models instead of stacking new rules on old ones. For your Muse prompt-builder, the restate → one question → copy-ready prompt with success checklist → stop workflow already matches the 2026 consensus closely. The upgrades are small: make the clarifying question conditional, write a reason into each rule, and remove leftover emphatic or reasoning-trigger boilerplate from generated prompts.

> **How to read the sourcing in this report.** Anthropic's "Prompting best practices" page, Anthropic's context-engineering post and OpenAI's GPT-5 prompting guide (via its GitHub source) were **read in full** by the research team. Everything about **GPT-5.5, GPT-6 and Google Gemini 3** comes from **search-engine snippets of the official pages or trade-press write-ups**. So does most of the **academic and Wharton material**: arXiv, Wharton and Vanderbilt pages were blocked, so those findings come from abstracts and summaries. Claims from these sources are tagged **[snippet/secondary]**. OpenAI's 2026 model names ("GPT-6 Astra", "6.2 Astra/Sol", a "gpt-5p6" URL) are inconsistent across sources and unverified. Each template below is labelled **Source wording** (close to a cited source's own words) or **Composed** (assembled by the researchers or the writer from the cited guidance; don't quote it as a vendor's words).

## Eleven reusable prompts, ranked by evidence and everyday payoff

The ranking weighs three things: how strongly vendor docs and controlled research back the pattern, how often an ordinary user needs it, and how well it holds up on 2026 models. Patterns 1–3 have the strongest support from both vendors and research. Patterns 4–8 are vendor-endorsed or long-catalogued patterns with little controlled data on everyday tasks. Patterns 9–11 rest mostly on practitioner convention and catalog patterns.

| Rank | Prompt | What it fixes | Evidence base |
|---|---|---|---|
| 1 | Outcome-first context brief | Vague asks, generic output | Anthropic (full read); OpenAI GPT-5.5 [snippet/secondary]; Mollick |
| 2 | Paste the source, ask last, quote first | Hallucination on documents | Anthropic (full read), "up to 30%" internal figure |
| 3 | Few-shot examples | Wrong tone, format, length | Anthropic, Google [snippet], Willison, Prompt Report [secondary] |
| 4 | Interview me first | Missing context | Vanderbilt catalog [secondary]; tension with GPT-6.2 advice |
| 5 | Structured output spec | Unparseable or rambling output | Anthropic Structured Outputs docs; Wharton formatting finding |
| 6 | Outline → draft → critique → revise | Unreliable long work | Anthropic chaining and evaluator-optimizer |
| 7 | Verify against criteria / rubric critique | Errors, weak drafts | Anthropic (model-dependent) |
| 8 | Metaprompt: minimal edits to fix a prompt | A prompt that misbehaves | OpenAI GPT-5 guide (full read) |
| 9 | Reverse-engineer a prompt from an output | Reproducing a style or format | Practitioner sources only |
| 10 | Many options, then pick | Shallow ideation | Wharton Exec Ed; Vanderbilt [secondary] |
| 11 | Perspective persona (devil's advocate, audience level) | Blind spots, wrong register | Vanderbilt [secondary]; personas don't raise accuracy |

### 1. The outcome-first context brief is the default prompt

Every vendor now centers the same move: tell the model the goal, the audience, the constraints and why they matter, then let it choose the path. Anthropic tells you to treat Claude as **"a brilliant but new employee who lacks context on your norms and workflows."** Its test is to show the prompt to a colleague with minimal context: "If they'd be confused, Claude will be too." Anthropic also shows that explaining a rule's purpose generalizes better than stating the bare rule ([Anthropic: Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI's GPT-5.5 guidance says the model "is strongest when the prompt defines the target outcome, success criteria, constraints, and available context, then lets the model choose the path" **[snippet/secondary]** ([OpenAI: GPT-5.5 prompt guidance](https://developers.openai.com/api/docs/guides/prompt-guidance?model=gpt-5.5)). A trade-press summary describes a skeleton of role, goal, success criteria, constraints, output and **stop rules** **[secondary]** ([aihola](https://aihola.com/article/gpt-5-5-prompting-guide)). Ethan Mollick likewise calls supplying context the biggest lever ([One Useful Thing](https://www.oneusefulthing.org/p/working-with-ai-two-paths-to-prompting)). Write rules as positive instructions. Anthropic's own example replaces "Do not use markdown" with "Your response should be composed of smoothly flowing prose paragraphs."

```text
# Composed (from Anthropic "explain why" + OpenAI GPT-5.5 outcome/success-criteria/stop-rule guidance)
I'm a [role] working on [project]. I need [deliverable] for [audience], who care about [X].

Goal: [the outcome, in one sentence].
Success looks like:
- [criterion 1]
- [criterion 2]
- [criterion 3]

Constraints: [length, tone, must-include]. [Rule] — because [reason it matters].
Background: [paste context].

Output: [format]. Write it as [positive description of the style you want].
Stop when [the deliverable meets the success criteria]; don't add extras I didn't ask for.
```

### 2. Paste the source, put the question last, and quote before answering

Anthropic's long-context rules are some of the most concrete in any vendor doc. For inputs of 20k+ tokens, put documents at the top, above the instructions and query. Anthropic reports that **"queries at the end can improve response quality by up to 30 percent in tests, especially with complex, multidocument inputs."** Wrap each document in indexed tags and ask the model to pull relevant quotes into `<quotes>` before doing the task ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). The 30% figure is Anthropic's internal number, and the researchers found no independent study replicating it. Google's Gemini 3 guidance agrees on putting critical constraints late: the model may drop negative or quantitative constraints that appear too early, so restate them at the end **[snippet]** ([Vertex AI: Gemini 3 prompting guide](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)).

```text
# Composed (tag structure is Anthropic's documented format; wording composed)
<documents>
  <document index="1">
    <source>[file name / URL]</source>
    <document_content>[paste]</document_content>
  </document>
  <document index="2"> ... </document>
</documents>

First, extract the quotes most relevant to [question] into <quotes> tags.
Then answer [question] using only those quotes, citing the document index for each claim.
If the documents don't answer it, say so rather than guessing.
Keep the answer under [N] words.
```

### 3. Few-shot examples remain the most reliable style lever

Anthropic calls examples **"one of the most reliable ways to steer Claude's output format, tone, and structure"** and recommends **3–5 relevant, diverse examples** wrapped in `<example>` tags. It adds that examples still shape how thinking models reason ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). Google is even firmer and says to always include few-shot examples **[snippet]** ([Google AI: Prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)). Simon Willison calls examples "the single most powerful prompting tip I know" ([Simon Willison](https://simonwillison.net/2025/Mar/11/using-llms-for-code/)). Anthropic's context-engineering post recommends a few canonical examples over a "laundry list" of edge-case rules ([Anthropic Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Make the examples diverse so the model copies the pattern, not the content.

```text
# Composed (structure from Anthropic's <examples> guidance)
Here are examples of the style I want:
<examples>
  <example>[A]</example>
  <example>[B — deliberately different topic/length]</example>
  <example>[C — an edge case]</example>
</examples>

Now write one for: [new input].
Match the tone, structure and length of the examples, not their content.
```

### 4. "Interview me first" fills gaps, but only ask questions that change the answer

The Vanderbilt prompt-pattern catalog's **Flipped Interaction** pattern has the model question you before it produces anything. It recommends stating the goal and a stopping condition, and asking one or two questions at a time **[secondary]** ([Vanderbilt Prompt Patterns](https://www.vanderbilt.edu/generative-ai/prompt-patterns/)). Its sibling **Question Refinement** has the model propose a better version of your question first ([same](https://www.vanderbilt.edu/generative-ai/prompt-patterns/)). Recent vendor guidance pulls the other way, though. Coverage of OpenAI's GPT-6.2 guidance says to prompt the model to **infer intent and produce a reviewable result instead of asking unnecessary follow-up questions** **[secondary]** ([Search Engine Journal](https://www.searchenginejournal.com/openai-gpt-6-2-astra-prompting-guidance/597877/); [The Decoder](https://the-decoder.com/openai-shares-new-prompting-tips-for-gpt-6-2-astra-and-sol-to-fix-brief-answers-and-unnecessary-questions/)). Use it in a hybrid form: questions are worth asking only when the answer would change the output, and otherwise the model should state its assumption and proceed. No controlled study of this pattern on everyday tasks was found.

```text
# Close to source structure (Vanderbilt Flipped Interaction), with a composed guardrail
I want to [goal]. Before you start, ask me questions to get the information you need.
Ask one question at a time, and only ask questions whose answers would change what you produce.
For anything else, state your assumption and move on.
When you have enough, produce [deliverable] and list the assumptions you made.
```

### 5. Specify the output shape, and enforce it with the API where you can

The Wharton team's first Prompting Science Report found that **removing formatting instructions consistently degraded performance** for both GPT-4o variants. It was the most consistent factor they measured **[secondary]** ([Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/tech-report-prompt-engineering-is-complicated-and-contingent/)). In the API, a schema is stronger than any instruction. Anthropic's Structured Outputs constrain sampling to a JSON schema, and only that mechanism guarantees compliance ([Claude Docs: Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)). OpenAI's GPT-5.5 guidance likewise says to move schemas out of the prompt and into Structured Outputs **[secondary]** ([Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)). In a chat window, spell out the shape.

```text
# Composed
Return a markdown table with columns: Option | Cost | Pros | Cons | Risk (Low/Med/High).
One row per option, at most [N] rows. Put any caveats in a single line under the table.
```

### 6. Outline, draft, critique, revise: chaining for work you need to inspect

Anthropic now says adaptive thinking and subagents handle most multistep reasoning internally. Explicit chaining is still useful **"when you need to inspect intermediate outputs or enforce a specific pipeline structure,"** and the most common chain is draft → review against criteria → refine ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). Its "Building effective agents" essay names this the **evaluator-optimizer** pattern. The pattern fits when evaluation criteria are clear and iteration adds measurable value ([Anthropic: Building effective agents](https://www.anthropic.com/research/building-effective-agents)).

```text
# Composed
We'll do this in stages. Don't move to the next stage until I say "go".
Stage 1: Give me an outline only.
Stage 2: Draft section by section.
Stage 3: Critique the draft against the brief: [criteria].
Stage 4: Revise based on the critique and show what changed.
```

### 7. "Verify against criteria" works, except on models that already self-check

Anthropic's docs say that appending "Before you finish, verify your answer against [test criteria]" **catches errors reliably, especially in coding and math**. The same page warns that **Claude Opus 5 already verifies its own work**, and that verification instructions carried over from older prompts cause over-verification, wasting tokens and latency, so remove them on that model ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). A rubric critique applies the same idea to writing. It has no controlled data behind it, but it gives the model explicit criteria, which is what the vendors keep asking for.

```text
# Source wording (first line, Anthropic) + Composed (rest)
Before you finish, verify your answer against [test criteria].
Then list any claims you're not confident in as a short fact-check list.
```

```text
# Composed (rubric critique)
Score this draft 1–5 on: clarity, accuracy, fit for [audience], actionability.
For each criterion, quote the weakest sentence and propose a fix. Then rewrite the draft.
```

### 8. The metaprompt: ask the model for minimal edits to a misbehaving prompt

OpenAI's GPT-5 guide recommends using the model to debug its own prompts. Describe the desired behavior and what happened instead, then ask what minimal edits would fix it **"while keeping as much of the existing prompt intact as possible"** ([OpenAI GPT-5 prompting guide, GitHub source](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)). Coverage of OpenAI's GPT-6 guidance adds a related debugging move: have the model name the file and quote the instruction that caused it to stall **[snippet]** ([OpenAI: Using GPT-6](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)).

```text
# Close to source structure (OpenAI GPT-5 metaprompt)
Here's a prompt: [PROMPT]
The desired behavior is [X], but instead it [Y].
While keeping as much of the existing prompt intact as possible, what minimal edits or additions
would you make to get the desired behavior consistently? Quote the instruction that most likely caused [Y].
```

### 9. Reverse-engineer a prompt from an output you love

This is the practitioner version of "reverse prompt engineering": you paste finished content and ask for the prompt that would reproduce outputs like it. Working section by section gives richer results ([I'd Rather Be Writing](https://idratherbewriting.com/ai/reverse-engineering-prompts.html); [Haptik](https://www.haptik.ai/tech/reverse-prompt-engineering)). Don't confuse it with the academic task of recovering a hidden prompt from black-box outputs ([Li & Klabjan, EMNLP 2025](https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.1333.pdf)). The researchers found no controlled evidence for this pattern. It works because it turns one example into a context brief plus an example, which combines patterns 1 and 3.

```text
# Composed
Here is an output I love: [paste].
Write the prompt that would reliably produce outputs like this for new topics.
Capture structure, tone, length, audience and any implicit rules as fill-in-the-blank [VARIABLES],
and include the original as an <example>. Then test the prompt on [new topic] and show the result.
```

### 10. Ask for many genuinely different options, then have the model choose

Wharton's executive-education guidance lists asking for diverse approaches as a core tactic ([Wharton Executive Education](https://executiveeducation.wharton.upenn.edu/thought-leadership/wharton-at-work/2025/07/six-tactics-to-get-better-results-from-ai/)). The Vanderbilt catalog has an **Alternative Approaches** pattern **[secondary]** ([White et al.](https://www.dre.vanderbilt.edu/~schmidt/PDF/prompt-patterns.pdf)). The popular "ask for 30 ideas, not 5" line is attributed to Mollick only secondhand and was not confirmed.

```text
# Composed
Give me 20 genuinely different approaches to [problem], from conventional to unusual.
No near-duplicates. Then pick the 3 strongest for [constraint/goal] and explain why.
```

### 11. Personas work for perspective and register, not for accuracy

Use a role to change *whose* view you get, not to make the model smarter. Anthropic still recommends a short role line because it "focuses Claude's behavior and tone... Even a single sentence makes a difference" ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). The accuracy evidence is negative, as the outdated-tricks section below explains. That leaves devil's advocate critiques, audience-level explanations and simulated customer interviews as the legitimate uses. None has controlled evidence; they rest on the Vanderbilt Persona pattern and convention.

```text
# Composed (three variants)
Act as a skeptical [investor/editor] whose job is to find the three strongest objections to this plan. Be specific.

Explain [topic] to a [new hire in finance / board member] in under 200 words, with one analogy.

Role-play [customer segment]. I'll interview you about [problem]. Answer in character and say when you're guessing.
```

## Five methods the vendors and the data still back

**First, specify clearly and give the reason.** This is the one point on which Anthropic, OpenAI and Google fully agree. Anthropic's ellipsis example makes the case. "NEVER use ellipses" is weaker than "Your response will be read aloud by a text-to-speech engine, so never use ellipses since the text-to-speech engine will not know how to pronounce them," because "Claude can generalize from the explanation" ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI's GPT-5 guide found that **contradictory or vague instructions hurt GPT-5 more than earlier models**, because it burns reasoning tokens trying to reconcile them. One worked example in the guide fixed a healthcare prompt by resolving conflicts about consent and lookup order ([OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)). Coverage of the GPT-6 guidance says the model "can also be more sensitive to information in context," so unclear guidance in a skill file can make it stall early **[snippet]** ([OpenAI: Using GPT-6](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)).

**Second, structure and ordering.** Anthropic recommends XML tags such as `<instructions>`, `<context>` and `<input>` because they help the model "parse complex prompts unambiguously." It puts long documents first and the query last ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). Google's guidance puts persona and format first and negative constraints last **[snippet]** ([Google AI](https://ai.google.dev/gemini-api/docs/prompting-strategies); [Vertex AI](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)). OpenAI's caching advice is stable content first, dynamic content last **[secondary]** ([Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)). These fit together into one layout. Put role, format and stable reference material at the top, the specific task near the end, and restate critical constraints at the very end. Anthropic also notes that your prompt's own style bleeds into the output: "removing markdown from your prompt can reduce the volume of markdown in the output."

**Third, set reasoning depth with API controls, not wording.** Claude 4.6 and later use adaptive thinking. On Fable 5.x, Mythos 5.x and Opus 5.5, **thinking is always on, and its depth is set by the `effort` parameter**. Anthropic reports that adaptive thinking "reliably drives better performance than extended thinking." On Fable 5.2, a prompt telling the model not to deliberate "didn't stop the model from thinking at `medium` effort and above," so you have to lower the effort setting instead ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI steers "agentic eagerness" through `reasoning_effort` and a separate `verbosity` parameter ([OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)). Its GPT-5.5 guidance reportedly pushes back on raising effort by reflex **[secondary]** ([Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)). Google's `thinking_level` defaults to high and replaces the legacy `thinking_budget`. Google also tells migrating users to swap Gemini 2.5 chain-of-thought scaffolding for simpler prompts **[snippet]** ([Google AI: Gemini 3](https://ai.google.dev/gemini-api/docs/gemini-3)), and strongly recommends keeping Gemini 3's temperature at 1.0 **[snippet]** ([Vertex AI](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)). If you want visible reasoning, OpenAI's guide suggests asking for a brief summary of the thought process at the start of the final answer.

**Fourth, curate the context rather than just adding to it.** "Context engineering" became the field's name for this in 2025, through Tobi Lütke and Andrej Karpathy ([Simon Willison](https://simonwillison.net/2025/Jun/27/context-engineering/)), and Anthropic formalized it as "curating and maintaining the optimal set of tokens." Anthropic advises writing system prompts at the "right altitude" and treating context as a finite attention budget ([Anthropic Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Chroma's 2025 study found that **performance degraded as input length grew across 18 models**, even on trivial tasks. Chroma sells a vector database, though, and its longer inputs were confounded with harder tasks ([Chroma Research](https://research.trychroma.com/context-rot)). More context is not automatically better: paste what's relevant, not everything.

**Fifth, iterate against your own tests.** The Wharton reports' most durable finding is about variance. Any single tweak has a small average effect, but individual answers swing both ways, so the only reliable way to judge a prompt change is repeated runs on your own task **[secondary]** ([arXiv 2503.04818](https://arxiv.org/abs/2503.04818v1)). The vendors agree. Anthropic says to start minimal on the best model and add instructions based on observed failures ([Anthropic Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)), and to re-check model-specific techniques "against your own evals before applying it to another" ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI's GPT-5.5 migration advice is to begin "with a fresh baseline instead of carrying over every instruction from an older prompt stack" **[secondary]** ([The Decoder](https://the-decoder.com/openai-says-old-prompts-are-holding-gpt-5-5-back-and-developers-need-a-fresh-baseline/)). Default behavior now changes between minor versions. Anthropic says Opus 5 runs longer while Fable 5.1 formats less. Gemini 3 is terse by default **[snippet]**. Coverage of GPT-6.2 says it fixes answers that were too brief **[secondary]**. So a prompt tuned for one model is a draft for the next.

## Seven tricks that now cost more than they return

**ALL-CAPS emphasis and "CRITICAL: You MUST"** are the clearest reversal. Anthropic says its newer models "are also more responsive to the system prompt than previous models," so prompts written to fix undertriggering "might now overtrigger. The fix is to soften any aggressive language." Its example swaps "CRITICAL: You MUST use this tool when..." for "Use this tool when..." It also flags "If in doubt, use [tool]" as a cause of overtriggering and tells users to reduce old anti-laziness and "be thorough" guidance ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI reports the same pattern: Cursor's ALL-CAPS "Be THOROUGH" instruction made GPT-5 overuse search on small tasks ([OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)). The GPT-5.5 advice reportedly reserves ALWAYS/NEVER for true invariants such as safety rules or required output fields **[secondary]** ([MindWired AI](https://mindwiredai.com/2026/05/07/gpt-5-5-prompting-guide/)). The evidence here is vendor guidance; no peer-reviewed study isolating caps emphasis was found.

**"Think step by step" on reasoning models** is redundant. Wharton's Report 2 found that reasoning models gained little or nothing from chain-of-thought prompting while response time and token use rose substantially, and concluded it is "not worth the cost" for dedicated reasoning models. Non-reasoning models still see modest, noisy gains **[secondary]** ([Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/tech-report-chain-of-thought/); [SSRN 5285532](https://papers.ssrn.com/abstract=5285532)). The per-model numbers differ between the two summaries the researchers read. One reports Gemini Flash 2.5 dropping about 3.3%; the other reports little change for it and a 17.2% drop for Gemini Pro 1.5. Treat the direction as solid and the exact figures as unverified.

**"You are a world-class expert" as an accuracy booster** has failed two controlled tests. Zheng et al. (Findings of EMNLP 2024) found that personas in system prompts did not improve performance across 2,410 factual questions **[snippet]** ([ACL Anthology](https://aclanthology.org/2024.findings-emnlp.888/)). Wharton's Report 4 (Dec 2025) found that expert personas gave no consistent gain across six models on graduate-level questions, and that low-knowledge personas often hurt **[secondary]** ([Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/)). A March 2026 critique argues the study design may be too insensitive to detect an effect **[snippet]** ([arXiv 2603.20225](https://arxiv.org/pdf/2603.20225)). No one has tested personas on the newest 2026 models. The practical point stands: expert *context* beats an expert *label*.

**Threats, tips and emotional appeals** are 2023 folklore. Wharton's Report 3 tested $1,000 and trillion-dollar tips and threats such as reporting the model to HR, at thousands of runs per prompt, and found **no meaningful aggregate effect**. The one outlier was a single-model quirk **[secondary]** ([Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/)). The "this is very important to my career" line traces back to 2023's EmotionPrompt, and a 2024 replication argued its own numbers don't support its claims **[snippet]** ([arXiv 2409.20303](https://arxiv.org/pdf/2409.20303)). **Politeness versus rudeness** nets out near zero. The small "Mind Your Tone" study (50 questions, not peer-reviewed) found rude prompts slightly more accurate on GPT-4o. Its authors suggest directness, not rudeness, may explain the gap ([arXiv 2510.04950](https://arxiv.org/abs/2510.04950)).

**Prefilling the assistant turn and manual thinking budgets** are gone as API levers on Claude. Prefilled final assistant messages **return a 400 error starting with Claude 4.6 models**, and `budget_tokens` returns a 400 error on Claude 4.7 and later. Anthropic maps each old use of prefill to a replacement: Structured Outputs for format, a "Respond directly without preamble" instruction to skip throat-clearing, and the user turn for continuations ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). Gemini's `thinking_budget` is likewise legacy **[snippet]** ([Google AI](https://ai.google.dev/gemini-api/docs/gemini-3)).

**Old patch blocks carried forward** are the subtlest trap. Instructions that fixed one model's habits can break the next one. Anthropic's anti-markdown block "can suppress structure the content needs" on Fable 5.1, which already formats less, and verification reminders cause over-verification on Opus 5 ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)). OpenAI's GPT-6 coverage says to trim bloated AGENTS.md and skill files and to revisit "be concise" instructions now that the models are terser **[secondary]** ([Search Engine Journal](https://www.searchenginejournal.com/openai-gpt-6-2-astra-prompting-guidance/597877/); [The Decoder](https://the-decoder.com/openai-shares-prompting-tips-for-gpt-6-astra-including-a-blocklist-of-slop-words/)). Jailbreak-style tricks were outside the research scope. Anthropic says only that prefill once used to steer around refusals is unnecessary because "Claude is much better at appropriate refusals now."

## What this means for the Muse prompt-builder and REA

Your builder workflow (restate → one clarifying question → copy-ready prompt with success checklist → stop) independently lands on the 2026 consensus. The **restate** step catches misreadings before the model's literalism amplifies them. The **success checklist** is the "success criteria" OpenAI's GPT-5.5 guidance puts at the center, and the **stop** step is its "stop rules." Three changes would sharpen it. First, make the single question conditional: ask it only when the answer would change the prompt, and otherwise have the builder state its assumption. That follows the GPT-6.2 coverage's warning about unnecessary questions **[secondary]** while keeping the Flipped Interaction pattern's strength. Second, have every generated prompt carry the reason behind each constraint, use positive instructions, follow docs-first/task-last ordering, and include an `<examples>` slot whenever tone or format matters. Third, add a lint pass that removes ALL-CAPS emphasis, "think step by step," expert-persona boilerplate, threats and tips, and leftover "be thorough" or "verify" nagging from the output. This report could not identify which underlying model Muse runs on. Whatever it is, the per-model findings mean the builder's templates should be re-tested whenever that model changes.

The REA reverse-engineer-anything prompt is pattern 9, and it's on solid conceptual ground even without controlled evidence. The upgrade the research suggests is to make REA's output a full context brief (pattern 1) with the original artifact embedded as a few-shot example (pattern 3) and the variables explicit. Then add a final step that runs the reconstructed prompt on a fresh input and compares the result to the original. That turns REA from a one-shot guess into a small evaluator-optimizer loop of the kind Anthropic describes ([Anthropic: Building effective agents](https://www.anthropic.com/research/building-effective-agents)). If REA is used on outputs from other systems, note that the academic "prompt inversion" problem is a different, harder task, and a reconstructed prompt is a working approximation, not the original.

## Conclusion

The shift since 2023 is that prompting has become specification and management rather than incantation. The model's literalism means each word in a prompt now acts as an instruction, so a stray emphatic rule or stale patch costs as much as a missing one. Practically, the most valuable prompt skill in late 2026 is subtraction: auditing old prompts, removing emphasis and reasoning triggers, and keeping only clearly reasoned constraints plus good examples. The second most valuable is testing, because per-model drift is now fast enough that no template is finished.

There are two open questions. The strongest controlled evidence (Wharton, Zheng et al.) was measured on multiple-choice accuracy with 2024–2025 models. It says little about writing quality, tone or usefulness, which are the dimensions where personas, examples and clarifying questions plausibly matter most and where no one has run controlled tests. And the GPT-5.5, GPT-6 and Gemini 3 guidance in this report rests on snippets and trade press, so it should be checked against the live official pages before anyone builds on its exact wording.
