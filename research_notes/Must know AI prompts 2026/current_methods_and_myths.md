# Current Prompting Methods vs. Outdated Tricks (2025-2026 frontier and reasoning models)

Research access note: arxiv.org, gail.wharton.upenn.edu, platform.openai.com and developers.openai.com could not be fetched from this session, because the network blocks them. Findings from those domains come from search-result abstracts and summaries, not full-text reads, and are marked "(via search abstract)". The Anthropic engineering post and the Anthropic prompting docs were fetched in full.

## What do recent studies show about chain-of-thought prompting on reasoning models, and about threats, tipping and politeness (Wharton Prompting Science Reports, 2025)?

### Takeaway
Wharton's Generative AI Labs tested on GPQA Diamond with many repeated runs and found these effects:
- Adding "think step by step" to reasoning models adds little or nothing and costs time and tokens.
- Threats and tips have no meaningful aggregate effect.
- Politeness helps on some questions and hurts on others, with near-zero net effect.
- Explicit formatting instructions were the most consistent lever.
Across all the reports, any single trick has small average effects but large swings on individual questions in both directions. The conclusion is to test on your own task rather than trust folklore.

### Cited Findings
**Report 1, "Prompt Engineering is Complicated and Contingent" (Mar 2025; Meincke, E. Mollick, L. Mollick, Shapiro; arXiv:2503.04818)**
- Setup: GPT-4o and GPT-4o-mini on GPQA Diamond (198 PhD-level multiple-choice questions in biology, physics and chemistry), with each question run 100 times. — [arXiv 2503.04818](https://arxiv.org/abs/2503.04818v1) (via search abstract); [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/tech-report-prompt-engineering-is-complicated-and-contingent/)
- Politeness ("please") versus commanding sometimes helps and sometimes hurts on individual questions. The aggregate effect is minimal. — [arXiv 2503.04818](https://arxiv.org/pdf/2503.04818) (via search abstract)
- Removing formatting instructions consistently degraded performance for both GPT-4o variants. Formatting was the most consistent factor, though its effect can vary by model. — [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/tech-report-prompt-engineering-is-complicated-and-contingent/); [Mike Kentz summary](https://mikekentz.substack.com/p/prompting-is-an-art-not-a-science)
- The report also argues that the measured result depends heavily on the benchmark standard you choose, for example 100% correct versus 51% majority-correct across repeated runs. — [arXiv 2503.04818](https://arxiv.org/abs/2503.04818v1) (via search abstract)

**Report 2, "The Decreasing Value of Chain of Thought in Prompting" (Jun 2025; arXiv:2506.07142; SSRN 5285532)**
- Setup: GPQA Diamond, 25 trials per question per condition. — [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/tech-report-chain-of-thought/)
- Non-reasoning models get a small average gain from chain-of-thought (CoT). Gemini Flash 2.0 gained about 13.5%, while GPT-4o-mini's 4.4% gain was not significant. CoT also adds answer-to-answer variability, which can cause errors on questions the model would otherwise get right. — [arXiv 2506.07142](https://arxiv.org/abs/2506.07142v1); [Wharton GAIL](https://gail.wharton.upenn.edu/?p=16955) (via search abstract)
- Many recent models already reason step by step without being asked, so the explicit instruction has little effect on them. — [arXiv 2506.07142](https://arxiv.org/abs/2506.07142?context=cs)
- Reasoning models gain little or nothing: from a 3.3% drop (Gemini Flash 2.5) to small gains (o3-mini, o4-mini). Meanwhile response time and token use rise substantially. The authors conclude CoT is "not worth the cost" for dedicated reasoning models. — [SSRN 5285532](https://papers.ssrn.com/abstract=5285532); [Wharton GAIL](https://gail.wharton.upenn.edu/?p=16955)

**Report 3, "I'll pay you or I'll kill you — but will you care?" (Aug 1, 2025; arXiv:2508.00614)**
- The study tested Sergey Brin's public claim that threatening models improves output. It also tested tipping, a commonly shared tactic. — [arXiv 2508.00614](https://arxiv.org/pdf/2508.00614); [Search Engine Journal](https://www.searchenginejournal.com/researchers-test-if-threats-improve-ai-improves-performance/552813/)
- Conditions included tips of $1,000 and of a trillion dollars, threats to report the model to HR or to punch it, and others. Runs used GPQA Diamond (198 questions, 4,950 runs per prompt per model) and MMLU-Pro (100 questions, 2,500 runs per prompt per model). — [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/) (via search abstract)
- Threats and tips had no meaningful effect on aggregate benchmark scores. The one exception was a roughly 10-point gain from a "Mom has cancer" emotional prompt on Gemini Flash 2.0 alone, which the authors treat as a model-specific quirk. Individual questions swung in both directions, so the authors say it is hard to know in advance whether a prompt variant will help or harm a given question. — [Wharton GAIL](https://gail.wharton.upenn.edu/?p=17154); [arXiv 2508.00614](https://arxiv.org/abs/2508.00614v1)

**Other politeness and emotion evidence**
- "Mind Your Tone" (Oct 2025; Dobariya & Kumar; arXiv:2510.04950; not peer-reviewed) ran 50 questions in 5 tone variants (250 prompts) on ChatGPT-4o. Accuracy ran from 80.8% for "very polite" to 84.8% for "very rude", with neutral at 82.2% and rude at 82.8%. The sample is small, and the authors do not recommend hostile interfaces. Sources disagree on the venue (NeurIPS 2025 workshop versus submission to Findings of ACL). — [arXiv 2510.04950](https://arxiv.org/abs/2510.04950); [Decrypt](https://decrypt.co/344059/want-better-results-from-ai-chatbot-be-jerk); [Live Science](https://www.livescience.com/technology/artificial-intelligence/being-mean-to-chatgpt-increases-its-accuracy-but-you-may-end-up-regretting-it-scientists-warn)
  - One proposed explanation is that rude prompts are more imperative and contain less hedging, so the effect may be about directness rather than rudeness. — [arXiv 2510.04950](https://arxiv.org/abs/2510.04950v1) (via search abstract)
- "EmotionPrompt" (Li et al., Jul 2023, arXiv:2307.11760) was the origin of "This is very important to my career" (stimulus EP02). It reported an 8% relative gain on Instruction Induction and 115% on BIG-Bench, tested on 2023-era models. — [arXiv 2307.11760](https://arxiv.org/pdf/2307.11760); [alphaXiv overview](https://alphaxiv.org/overview/2307.11760v7)
  - A replication by Vaugrante & Niepert (arXiv:2409.20303, run June 2024) argues the original study's own numbers do not support its strong claims, and frames the case as part of a "looming replication crisis" in LLM behavior evaluation. — [arXiv 2409.20303](https://arxiv.org/pdf/2409.20303)

### Inferences
- **Chain of thought:** On reasoning models (o-series, GPT-5 thinking, Claude with adaptive thinking, Gemini 2.5+ thinking), "think step by step" is redundant. Reasoning depth is now set by an API parameter (reasoning effort or effort level), not by prompt wording. On non-reasoning models, CoT still gives a modest gain.
- **Threats, tips and emotional appeals:** These are folklore from the GPT-3.5/GPT-4 era (2023). Current evidence shows no reliable aggregate benefit. Any single-model gain looks idiosyncratic.
- **Politeness:** Neither politeness nor rudeness matters much for accuracy. What seems to matter is clarity and directness, plus explicit format specifications.
- **Variance:** The variance finding is the durable lesson. A small tweak can flip individual answers, so the only reliable way to judge a prompt change is to evaluate it on your own task with repeated runs.

### Gaps
- The full PDFs of the Wharton reports and the per-model tables could not be fetched, because arXiv and Wharton were blocked. Exact numbers come from abstracts and secondary summaries.
- The Vaugrante & Niepert replication's own numeric results were not retrieved.
- No 2026 Wharton follow-up reports beyond Report 4 were found within the search budget, so newer reports may exist.

## What does research say about persona / role prompting ("You are an expert...") and accuracy?

### Takeaway
Two controlled studies find that adding a persona does not reliably improve factual accuracy:
- Zheng et al. (Findings of EMNLP 2024) tested 2,410 factual questions.
- Wharton Prompting Science Report 4 (Dec 2025) tested 6 models on graduate-level questions.
Low-knowledge personas can actively hurt accuracy. Personas still legitimately shape tone, focus and style, and vendors such as Anthropic still recommend a short role line for that purpose. A 2026 critique argues the null results may reflect insensitive study designs.

### Cited Findings
- **Zheng, Pei et al., "Is 'A Helpful Assistant' the Best Role for Large Language Models?"** (v1 Nov 2023, arXiv:2311.10054). It was later retitled "When 'A Helpful Assistant' Is Not Really Helpful: Personas in System Prompts Do Not Improve Performances of Large Language Models", Findings of EMNLP 2024. — [ACL Anthology](https://aclanthology.org/2024.findings-emnlp.888/); [arXiv 2311.10054](https://arxiv.org/abs/2311.10054v2)
  - Across 2,410 factual questions, adding personas to system prompts did not improve performance compared with a no-persona control. — [arXiv 2311.10054](https://arxiv.org/html/2311.10054v3) (via search abstract)
  - Picking the best persona for each question after the fact did improve accuracy. However, automatically predicting the best persona performed no better than random selection. — [arXiv 2311.10054](https://arxiv.org/pdf/2311.10054v3.pdf) (via search abstract)
  - Version 1 had reported that gender-neutral roles, and specifying the role as the audience, did better. The final version's headline is the null result. — [arXiv 2311.10054v1](https://arxiv.org/abs/2311.10054v1)
- **Wharton Prompting Science Report 4, "Playing Pretend: Expert Personas Don't Improve Factual Accuracy"** (Dec 2025; Basil, Shapiro, Mollick, Meincke et al.; arXiv:2512.05858; SSRN 5879722). — [SSRN](https://papers.ssrn.com/abstract=5879722); [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/)
  - Six models were tested on graduate-level questions in science, engineering and law. Expert personas gave no consistent accuracy boost, were in most cases no better than a no-persona baseline, and sometimes worsened results. Less knowledgeable roles often hurt accuracy. — [Wharton Knowledge](https://knowledge.wharton.upenn.edu/article/why-you-shouldnt-ask-chatbots-to-act-like-an-expert/); [Penn Today](https://penntoday.upenn.edu/news/wharton-why-you-shouldnt-ask-chatbots-act-expert)
  - The authors limit the conclusion to accuracy and note that personas may serve other purposes, such as tone. — [arXiv 2512.05858](https://arxiv.org/abs/2512.05858) (via search abstract)
- **Critique:** arXiv:2603.20225 (Mar 2026) argues that Report 4's null result may reflect a study design that cannot distinguish the absence of an effect from insensitivity to one. — [arXiv 2603.20225](https://arxiv.org/pdf/2603.20225) (via search abstract)
- **Vendor guidance** still recommends a brief role for focus and tone. Anthropic's current prompting docs say: "Setting a role in the system prompt focuses Claude's behavior and tone for your use case. Even a single sentence makes a difference." Its example is "You are a helpful coding assistant specializing in Python." — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

### Inferences
- "You are a world-class expert" as an accuracy booster is a myth. Elaborate role-play backstories add tokens without adding correctness.
- A one-line role that sets the domain, audience and tone is still reasonable. It works by giving the model context, not by unlocking hidden ability.
- The more effective way to get expert-quality output is to provide expert context: domain constraints, success criteria and examples.

### Gaps
- No 2026 study was found testing personas specifically on the newest reasoning models (GPT-5.x, Claude 5-series, Gemini 3).
- The specific models tested in Report 4 were not confirmed, because the full text was blocked.

## What is "context engineering" and why is it replacing "prompt engineering"?

### Takeaway
"Context engineering" was popularized in June 2025 by Tobi Lütke (Shopify CEO) and Andrej Karpathy, and formalized by Anthropic in September 2025. It reframes the job from wording a single prompt to curating the whole token set the model sees at each step:
- system prompt
- tools
- examples
- retrieved data
- message history
- memory
The driver is agents. Long multi-turn loops accumulate context, and model performance degrades as context grows ("context rot"), so what goes in, and in what order, matters more than clever phrasing.

### Cited Findings
- **Lütke (X, ~June 18, 2025):** the core skill is "providing all the necessary context for the LLM" rather than clever prompts. — [The Decoder](https://the-decoder.com/shopify-ceo-and-ex-openai-researcher-agree-that-context-engineering-beats-prompt-engineering/); [Simon Willison, Jun 27 2025](https://simonwillison.net/2025/Jun/27/context-engineering/)
- **Karpathy (X, June 25, 2025):** "+1 for 'context engineering' over 'prompt engineering'". He described it as "the delicate art and science of filling the context window with just the right information for the next step." — [Simon Willison](https://simonwillison.net/2025/jun/27/context-engineering/); [The Decoder](https://the-decoder.com/shopify-ceo-and-ex-openai-researcher-agree-that-context-engineering-beats-prompt-engineering/)
- **Willison's argument:** the term better matches what practitioners actually do, which is providing all the context needed for the task to be plausibly solvable. Critics call it partly a rebrand, and some note that prompt engineering is still the main lever in simple single-turn apps. — [Simon Willison](https://simonwillison.net/2025/Jun/27/context-engineering/); [Towards AI](https://pub.towardsai.net/karpathy-said-kill-prompt-engineering-heres-what-he-actually-meant-8c735fbabd20)

**Anthropic, "Effective context engineering for AI agents" (Sep 29, 2025)** — [Anthropic Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- Definition: "curating and maintaining the optimal set of tokens (information) during LLM inference". It is iterative and happens every time something is passed to the model, unlike one-off prompt writing.
- **Context rot and the "attention budget":** recall falls as context grows, so context is a finite resource and every token draws down the budget.
- **System prompts at the "right altitude":** the "Goldilocks zone" between brittle hard-coded if-else logic and vague high-level guidance. Start minimal, then add instructions and examples based on observed failures.
- **Examples:** use a curated set of diverse, canonical examples rather than a laundry list of edge-case rules. The post calls examples "pictures" worth a thousand words.
- **Tools:** keep them token-efficient, clearly scoped and non-overlapping. "If a human engineer can't definitively say which tool should be used in a given situation", the AI agent can't either.
- **Just-in-time retrieval:** agents hold lightweight references (file paths, queries, links) and load data at runtime instead of pre-stuffing embeddings. Hybrid approaches are common.
- **Long-horizon techniques:**
  - Compaction: summarize the context and restart. Clearing old tool results is the lightest form.
  - Structured note-taking: persistent memory outside the context window.
  - Sub-agents: work in clean context windows and return condensed summaries of roughly 1,000 to 2,000 tokens.
- Closing advice: "do the simplest thing that works."

**Chroma "Context Rot" report (Jul 2025; Hong, Troynikov, Huber)**
- Across 18 LLMs, performance degraded as input length increased, even on trivial tasks, "often in surprising and non-uniform ways." — [Chroma Research](https://research.trychroma.com/context-rot); [GitHub toolkit](https://github.com/chroma-core/context-rot)
- Degradation was worse with distractors and with lower semantic similarity between the query and the target information. Context structure mattered, not just content. — [ZenML summary](https://www.zenml.io/llmops-database/context-rot-evaluating-llm-performance-degradation-with-increasing-input-tokens); [The Decoder](https://the-decoder.com/yet-another-study-finds-that-overloading-llms-with-information-leads-to-worse-results/)
- Caveats: Chroma sells a vector database, and longer inputs are confounded with harder tasks. — [ZenML](https://www.zenml.io/llmops-database/context-rot-evaluating-llm-performance-degradation-with-increasing-input-tokens)

### Inferences
- "Context engineering" includes prompt engineering as a subset. The shift is from "magic words" to an information-architecture problem: what to include, what to exclude, the order, and when to fetch.
- Because of context rot, more context is not automatically better. Curation and pruning are now core skills.

### Gaps
- The original tweets were not fetched directly; the wording comes from Willison and The Decoder, which agree with each other.

## What are current best practices for prompting (structure, examples, long context, reasoning effort, chaining, agents, verification, evals)?

### Takeaway
Current vendor guidance from Anthropic and OpenAI converges on these practices:
- Write clear, explicit instructions, and explain why each one matters.
- Delimit sections with XML tags.
- Give 3 to 5 diverse examples.
- Put long documents first and the question last.
- Control reasoning with effort parameters instead of "think harder" wording.
- Decompose tasks with chaining or sub-agents.
- Give agents state files, tests and git for long tasks.
- Ask for self-verification where the model does not already do it.
- Iterate against evaluations.

### Cited Findings
**Explicit instructions plus reasons**
- Anthropic says to think of the model as "a brilliant but new employee who lacks context." Its test: show the prompt to a colleague with minimal context, and if they would be confused, the model will be too. — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Context or motivation behind an instruction helps. The docs contrast "NEVER use ellipses" with "Your response will be read aloud by a text-to-speech engine, so never use ellipses since the text-to-speech engine will not know how to pronounce them," and the second version generalizes better. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Examples**
- Few-shot examples are "one of the most reliable ways to steer Claude's output format, tone, and structure." Make them relevant, diverse and wrapped in `<example>` tags, and use 3 to 5 for best results. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Worked examples still work with thinking models: they shape how the model reasons in its thinking blocks. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**XML structure**
- XML tags help the model parse prompts that mix instructions, context, examples and inputs (for example `<instructions>`, `<context>`, `<input>`), which "reduces misinterpretation." — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Long-context ordering**
- For inputs of 20k+ tokens, put long documents at the top, above the query, instructions and examples. "Queries at the end can improve response quality by up to 30 percent in tests, especially with complex, multidocument inputs." — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Wrap each document in `<document>` tags with `<source>` and `<document_content>`, and ask the model to extract relevant quotes before answering. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Reasoning-effort controls**
- Claude 4.6 and later use "adaptive thinking", which calibrates to the `effort` parameter and to query complexity. In internal evaluations, adaptive thinking "reliably drives better performance than extended thinking."
- `budget_tokens` is deprecated and returns a 400 error on Claude 4.7 and later.
- Manual CoT ("think before answering, put the answer in `<answer>` tags") is described only as a fallback when thinking is off. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- OpenAI's GPT-5 prompting guide (Aug 2025) uses `reasoning_effort` to tune "agentic eagerness":
  - Lower it for less exploration and lower latency. Many workflows give consistent results at medium or low.
  - Raise it, together with persistence instructions, for more initiative.
  - GPT-5 is very literal, and contradictory or vague instructions waste reasoning tokens and degrade output.
  — [OpenAI Cookbook GPT-5 prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide) (via search summary); [The Decoder](https://the-decoder.com/prompting-gpt-5-for-agentic-workflows-and-advanced-coding-applications/)

**Prefill is going away**
- Prefilled final assistant turns return a 400 error starting with the Claude 4.6 models. Use direct instructions ("Respond directly without preamble"), XML output tags, structured outputs or tool calling instead. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Prompt chaining and workflows**
- Anthropic's "Building effective agents" (Dec 2024) describes these patterns:
  - Prompt chaining: sequential calls, each building on the previous output, with programmatic "gates" between steps.
  - Evaluator-optimizer: one model generates and another critiques in a loop. It fits when evaluation criteria are clear and iterative refinement adds measurable value.
  - The post also advises starting with the simplest solution.
  — [Anthropic, Building effective agents](https://www.anthropic.com/research/building-effective-agents); [Simon Willison](https://simonwillison.net/2024/Dec/20/building-effective-agents)

**Agents and long-running tasks** (Anthropic docs, current) — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Use a different prompt for the first context window to set up the framework: tests and setup scripts.
- Track tests in a structured file (`tests.json`) and state in `progress.txt`. Tell the model "It is unacceptable to remove or edit tests."
- Use git for state tracking.
- When starting fresh, tell the model: "Review progress.txt, tests.json, and the git logs."
- Starting a fresh context can beat compaction, because models "are extremely effective at discovering state from the local filesystem."
- Give agents verification tools, such as browser or computer use for UI work.
- Parallel tool calls are steerable to about 100% with a short instruction block.
- Use sub-agents when tasks can run in parallel or need isolated context.
- To minimize hallucination in agentic coding, instruct the model never to speculate about code it has not opened.

**Self-verification**
- Appending "Before you finish, verify your answer against [test criteria]" catches errors reliably, especially in coding and math.
- Exception: newer models that already self-verify, such as Claude Opus 5, can over-verify when given carried-over verification instructions. The docs say to remove them on those models. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Eval-driven iteration**
- Anthropic: start with a minimal prompt on the best model, then add instructions and examples based on observed failure modes. — [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- Wharton: prompt effects are contingent and per-question variance is high, so measure with repeated trials and an explicit correctness threshold. — [arXiv 2503.04818](https://arxiv.org/abs/2503.04818v1)

### Inferences
- The working playbook in 2026 has five parts: clear specification with reasons, structure, examples, ordering, and evaluation. Wording tricks are not part of it.
- Model-specific guidance changes quickly. Vendors now publish per-model prompting pages, and instructions tuned for one generation can misfire on the next. Re-test prompts whenever you migrate models.

### Gaps
- The OpenAI Cookbook and the reasoning best-practices pages could not be fetched, because those hosts were blocked. Exact quotes are missing, such as OpenAI's "avoid chain-of-thought prompts" advice for o-series models and the Tau-bench gain from `previous_response_id`.
- No independent (non-vendor) controlled study was found quantifying the gains from XML tags or from putting documents first. The "up to 30%" figure is Anthropic's internal claim.

## Over-prompting risks: does aggressive language (ALL CAPS, "CRITICAL: You MUST") backfire on newer models?

### Takeaway
Yes, according to vendor guidance. Anthropic explicitly says its newer models are more responsive to system prompts, so emphatic language written to fix undertriggering in older models now causes overtriggering, over-exploration and over-verification. The fix is to soften the language to plain instructions, or to lower effort. OpenAI similarly warns that GPT-5's literalism makes contradictory or over-insistent prompts costly.

### Cited Findings
- "Claude Opus 4.5 and Claude Opus 4.6 are also more responsive to the system prompt than previous models. If your prompts were designed to reduce undertriggering on tools or skills, these models might now overtrigger. The fix is to soften any aggressive language. Where you might have said 'CRITICAL: You MUST use this tool when...,' you can use more normal prompting such as 'Use this tool when...' instead." — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- "Remove over-prompting. Tools that undertriggered in previous models are likely to trigger appropriately now. Instructions such as 'If in doubt, use [tool]' cause overtriggering." If the model is still too aggressive, use a lower `effort` setting. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Migration checklist: "If your prompts previously encouraged the model to be more thorough or use tools more aggressively, reduce that guidance. Claude 4.6 models are more proactive and might overtrigger." — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Newer models tend to overengineer, adding extra files and abstractions. The docs supply a "keep solutions minimal" prompt. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Verification instructions carried over from older prompts cause over-verification on models that already self-check. — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- OpenAI GPT-5 guide: contradictory instructions were a major source of performance problems in OpenAI's work with teams, and the model burns reasoning tokens trying to reconcile them. — [The Decoder](https://the-decoder.com/prompting-gpt-5-for-agentic-workflows-and-advanced-coding-applications/); [OpenAI Cookbook](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide) (via search summary)

### Inferences
- ALL CAPS and "CRITICAL/MUST/NEVER" emphasis was a workaround for weaker instruction-following. On 2025-2026 models it tends to over-weight the emphasized rule at the expense of judgment.
- Stating the reason behind a rule calmly, as in the ellipses / text-to-speech example, is the recommended replacement.
- Old prompt libraries and "mega-prompts" carried over from 2023-2024 should be audited. Remove emphatic language, anti-laziness nagging and redundant CoT or verification instructions.

### Gaps
- No peer-reviewed controlled study was found that isolates ALL CAPS emphasis as a variable on current models. The evidence is vendor guidance.
- Jailbreak-style tricks (DAN, "developer mode", "ignore previous instructions", role-play to bypass rules) were not researched within the tool budget, so no citable 2025-2026 sources are included here. Anthropic's docs do say prefills once used "to steer around unnecessary refusals" are unnecessary because "Claude is much better at appropriate refusals now." — [Anthropic docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
