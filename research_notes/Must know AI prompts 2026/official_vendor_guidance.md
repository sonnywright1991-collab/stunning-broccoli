# Official Vendor Prompt Engineering Guidance (Anthropic, OpenAI, Google), late 2026

Research date: 2026-11-29.

**Method note for the report writer.** I read Anthropic's live "Prompting best practices" page in full through platform.claude.com. The fetch tool could not reach developers.openai.com, cookbook.openai.com, ai.google.dev or docs.cloud.google.com, because those hosts are not on this session's network allowlist. For OpenAI:
- I read the GPT-5 prompting guide in full from its GitHub source (raw.githubusercontent.com).
- The GPT-5.5 and GPT-6 guidance comes from search-engine snippets of the official pages plus trade-press write-ups. Those items are marked "(snippet/secondary)".

All Google findings come from search snippets of the official pages and are marked the same way. Model names in 2026 sources are inconsistent ("GPT-6 Astra", "GPT-6.2 Astra/Sol", "gpt-5p6" URL), so verify them before quoting.

## Q1. What are the core recommendations in Anthropic's prompt engineering docs?

### Takeaway
Anthropic's current single reference page covers Claude Fable/Mythos 5.x, Opus 5.5/5/4.8/4.7/4.6, Sonnet 5.5/5/4.6 and Haiku 5.5/4.5. It keeps the classic techniques: clarity, context and motivation, 3–5 examples, XML tags, a role in the system prompt, and long documents placed first. The big 2026 changes are three:
- Prefill is removed on newer models.
- Manual thinking budgets are replaced by adaptive thinking plus an `effort` parameter.
- Users are told to tone down aggressive, emphatic prompting written for older models, because current models follow instructions precisely and can overtrigger.

### Cited Findings
**Scope and structure of the docs**
- The page lists the models it covers (Fable 5.2, Mythos 5.2, Fable 5.1, Mythos 5.1, Fable 5, Mythos 5, Opus 5.5, Opus 5, Opus 4.8, 4.7, 4.6, Sonnet 5.5, Sonnet 5, Sonnet 4.6, Haiku 5.5, Haiku 4.5). It is organized as model-specific guidance first, then techniques for all models, then migration. — [Anthropic: Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Each model has its own prompting page, and Anthropic says to "Read the one for your model first." Per-model topics include:
  - effort calibration
  - finishing long tasks
  - user-facing progress updates
  - subagent delegation
  - literal instruction following (Sonnet 5, Opus 4.8)
  - response length (Opus 5 runs longer)
  - safeguard refusals

  Source: [Anthropic: Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Techniques tied to a named model should be treated "as measured on that model" and re-checked "against your own evals before applying it to another." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Clarity and being explicit**
- "Claude responds well to clear, explicit instructions... If you want Claude to do more than the task strictly requires, explicitly request it rather than relying on the model to infer this from vague prompts." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Anthropic's metaphor is to treat Claude as "a brilliant but new employee who lacks context on your norms and workflows." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Its "Key test": show the prompt to a colleague with minimal context; "If they'd be confused, Claude will be too." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Use numbered or bulleted sequential steps when order or completeness matters. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Example of being explicit: "Create an analytics dashboard" becomes "...Include as many relevant features and interactions as possible. Go beyond the basics to create a fully-featured implementation." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Context and motivation (explain why)**
- Explaining why a rule exists helps. "NEVER use ellipses" is less effective than "Your response will be read aloud by a text-to-speech engine, so never use ellipses since the text-to-speech engine will not know how to pronounce them." Anthropic adds: "Claude can generalize from the explanation." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Examples (few-shot)**
- Examples are "one of the most reliable ways to steer Claude's output format, tone, and structure." They should be:
  - relevant
  - diverse, covering edge cases and avoiding unintended patterns
  - wrapped in `<example>` / `<examples>` tags

  "Include 3–5 examples for best results." You can ask Claude to evaluate your examples or generate more. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**XML tags**
- XML tags "help Claude parse complex prompts unambiguously," especially when a prompt mixes instructions, context, examples and inputs, for example `<instructions>`, `<context>`, `<input>`. Use consistent, descriptive names and nest them for hierarchy. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Role / system prompt**
- "Setting a role in the system prompt focuses Claude's behavior and tone... Even a single sentence makes a difference." The example is "You are a helpful coding assistant specializing in Python." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Long context (20k+ tokens)**
- Put long documents at the top, above the query, instructions and examples. "Queries at the end can improve response quality by up to 30 percent in tests, especially with complex, multidocument inputs." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Wrap each document in `<document index="n">` with `<source>` and `<document_content>` subtags. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Ask Claude to extract relevant quotes into `<quotes>` tags first, then perform the task. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Output formatting**
- Tell Claude what to do instead of what not to do. Instead of "Do not use markdown," say "Your response should be composed of smoothly flowing prose paragraphs." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Use XML format indicators. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Match your prompt's style to the output you want: "removing markdown from your prompt can reduce the volume of markdown in the output." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Give detailed formatting guidance when needed. The page includes a sample `<avoid_excessive_markdown_and_bullet_points>` block. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Model caveat: Fable 5.1 "already formats less than earlier models," so that anti-markdown block "can suppress structure the content needs." This is an example of older prompt patches becoming counterproductive. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Verbosity: the latest models are "more direct and grounded," "more conversational," and "less verbose," and may skip summaries after tool calls. Exceptions:
  - Opus 5 runs longer, and changing `effort` "does not reliably change visible response length," so prompt explicitly for conciseness.
  - Fable 5.1 writes fewer progress updates during agentic work.

  Source: [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Prefilling (major change)**
- "Starting with Claude 4.6 models and Claude Mythos Preview, prefilled responses... on the last assistant turn are no longer supported. Requests with prefilled assistant messages to these models return a 400 error." Earlier models still support prefill. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Replacements for each former use of prefill:
  - **Forcing a format:** use Structured Outputs, or enum tools for classification.
  - **Skipping preamble:** add a system instruction such as "Respond directly without preamble. Do not start with phrases like 'Here is...'"
  - **Avoiding refusals:** "Claude is much better at appropriate refusals now."
  - **Continuations:** move them into the user turn.
  - **Context hydration:** inject reminders in the user turn, through tools, or through compaction.

  Source: [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Over-emphasis / ALL CAPS**
- "Claude Opus 4.5 and Claude Opus 4.6 are also more responsive to the system prompt than previous models. If your prompts were designed to reduce undertriggering on tools or skills, these models might now overtrigger. The fix is to soften any aggressive language. Where you might have said 'CRITICAL: You MUST use this tool when...,' you can use more normal prompting such as 'Use this tool when...' instead." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- "Remove over-prompting... Instructions such as 'If in doubt, use [tool]' cause overtriggering." Replace blanket defaults with targeted conditions, and use a lower `effort` as a fallback. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Migration item: "Tune anti-laziness prompting: If your prompts previously encouraged the model to be more thorough or use tools more aggressively, reduce that guidance." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Tool use and action**
- Models are "trained for precise instruction following." "Can you suggest some changes" may yield suggestions only, while "Change this function..." yields edits. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- The page provides two opposite system-prompt blocks: `<default_to_action>` and `<do_not_act_before_instructions>`. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Parallel tool calls happen by default. A `<use_parallel_tool_calls>` block can boost this "to about 100 percent," and a sequential-execution instruction can reduce it. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Chain of thought / thinking (major change)**
- "Claude 4.6 and later models... use adaptive thinking (`thinking: {type: "adaptive"}`), where Claude dynamically determines when and how much to think." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- On Fable 5.x, Mythos 5.x and Opus 5.5, "thinking is always on and adaptive thinking is the only mode." Depth is set by the `effort` parameter and by query complexity. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- "In internal evaluations, adaptive thinking reliably drives better performance than extended thinking." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- `budget_tokens` is deprecated on Opus/Sonnet 4.6, and "On Claude 4.7 and later models, setting `budget_tokens` returns a 400 error." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Thinking can still be guided in the prompt, for example: "After receiving tool results, carefully reflect on their quality and determine optimal next steps." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Overthinking can be curbed with "choose an approach and commit to it." On Fable 5.2, however, an instruction to answer without deliberating "didn't stop the model from thinking at `medium` effort and above," so lower the effort level instead. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Prompt chaining**
- "With adaptive thinking and subagent orchestration, Claude handles most multistep reasoning internally. Explicit prompt chaining... is still useful when you need to inspect intermediate outputs or enforce a specific pipeline structure." The most common pattern is self-correction: draft, then review against criteria, then refine. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**Agentic / long-horizon work**
- Use a different prompt for the first context window. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Track tests in structured files such as `tests.json`, and use `progress.txt` plus git for state. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Create setup scripts such as `init.sh`. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Consider a fresh context window over compaction, because models are "extremely effective at discovering state from the local filesystem." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Opus 4.5/4.6 "tend to overengineer," so add guidance to keep solutions minimal. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Avoid test-focused hardcoding. — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Keep conversation history append-only and pass thinking blocks back unchanged. On 5.x models, editing earlier messages or rebuilding `system`/`tools` "invalidates every later thinking block." — [same](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

### Inferences
- Anthropic's 2026 guidance has moved from "techniques to coax the model" (prefill, CoT tags, budget tokens, emphatic rules) toward "state intent clearly, explain why, and use API controls (effort, structured outputs)."
- The per-model pages signal that behavior differences between models are now large enough that one prompt does not transfer cleanly.

### Gaps
- I did not fetch the individual per-model pages (for example Prompting Claude Opus 5.5 or Fable 5.2), so model-specific sample instructions are not captured here.
- The classic standalone pages for chain-of-thought (`<thinking>`/`<answer>` tags) and prompt chaining were not separately verified as still live. The main page now folds these topics in, with the caveats above.

## Q2. What do OpenAI's current guides say (GPT-5 → GPT-5.5 → GPT-6 family)?

### Takeaway
OpenAI's guidance is now versioned per model. The 2025 GPT-5 guide set the template:
- calibrate "agentic eagerness" through `reasoning_effort` and prompts
- steer tool preambles
- remove contradictions, because the model follows instructions precisely
- use the `verbosity` parameter
- use the Responses API
- metaprompt

The 2026 guides for GPT-5.5 (April 2026) and the GPT-6 family push "outcome-first" prompts. They tell developers to start from a fresh baseline instead of carrying old prompt stacks forward, keep ALWAYS/NEVER for true invariants, move schemas into Structured Outputs, and avoid bloated or conflicting AGENTS.md and skill files.

### Cited Findings
**GPT-5 prompting guide (2025, older but still the foundation)**
- **Less eagerness:** lower `reasoning_effort`, set clear exploration criteria, and set tool-call budgets (for example a maximum of 2 calls). Give an escape hatch such as "even if it might not be fully correct." — [OpenAI Cookbook: GPT-5 prompting guide (GitHub source)](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb) / [web version](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide)
- **More eagerness:** raise `reasoning_effort` and add a persistence prompt such as "keep going until the user's query is completely resolved," stating when the model may hand back to the user. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Reasoning effort:** the default is `medium`; raise it for complex multi-step tasks and split distinct tasks across agent turns. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- Reasoning effort also affects "how readily it decides to call tools." (snippet) — [OpenAI: Using GPT-5](https://developers.openai.com/api/docs/guides/latest-model/gpt-5)
- **Tool preambles:** GPT-5 is "trained to provide clear upfront plans and consistent progress updates via 'tool preamble' messages." The prompt can ask it to restate the goal, outline a plan, narrate progress, and summarize separately from the plan. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- Later docs say preambles "boost tool-calling accuracy" when reasoning effort is set to none. (snippet) — [OpenAI: Using GPT-5.2](https://developers.openai.com/api/docs/guides/latest-model/gpt-5.2)
- **Responses API:** pass `previous_response_id` to reuse reasoning between tool calls. Tau-Bench Retail improved from 73.9% to 78.2%. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Instruction following:** GPT-5 follows instructions precisely, so contradictory or vague prompts hurt it more than other models; review prompts for conflicts. The guide's example is a healthcare prompt fixed by resolving conflicts about consent and lookup order. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **`verbosity` API parameter:** it controls final-answer length, not reasoning. Cursor set it low globally but prompted "Use high verbosity for writing code and code tools." — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Markdown:** the API default is no Markdown. Prompt for Markdown "only where semantically correct," and re-append the instruction every 3–5 user messages in long chats. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Over-emphasis:** Cursor found that an ALL-CAPS "Be THOROUGH" instruction, useful for older models, made GPT-5 overuse search on small tasks, so they softened it. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Metaprompting:** ask GPT-5 what minimal edits would fix an undesired behavior "while keeping as much of the existing prompt intact as possible." — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
- **Minimal reasoning:** prompting at this setting is closest to GPT-4.1 prompting. Ask for a brief thought summary up front, detailed preambles, persistence reminders, and explicit planning. — [same](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)

**Reasoning models / developer messages (o-series era, older)**
- Since o1, reasoning models use developer messages instead of system messages, in line with the Model Spec's chain of command. A system message is converted to a developer message internally. (snippet/secondary) — [OpenAI: Reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices); [Simon Willison summary](https://simonwillison.net/2025/Feb/2/openai-reasoning-models-advice-on-prompting/)
- To re-enable Markdown on o1/o3, put "Formatting re-enabled" on the first line of the developer message. (secondary) — [Simon Willison](https://simonwillison.net/2025/Feb/2/openai-reasoning-models-advice-on-prompting/)
- For reasoning models, keep prompts simple and direct and avoid asking for step-by-step reasoning, because the models reason internally. I could not verify the exact wording on the official page this session. (secondary) — [OpenAI: Reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices); [Airoldi analysis](https://darioairoldi.github.io/Learn/03.00-tech/05.02-prompt-engineering/04-howto/08.01-appendix_openai_prompting_guide.html)
- Developer prompts should disambiguate between overlapping tools. (snippet) — [OpenAI Cookbook: o3/o4-mini function calling guide](https://developers.openai.com/cookbook/examples/o-series/o3o4-mini_prompting_guide)

**GPT-5.5 (April 2026)**
- "GPT-5.5 is strongest when the prompt defines the target outcome, success criteria, constraints, and available context, then lets the model choose the path." (snippet) — [OpenAI: Using GPT-5.5 / prompt guidance](https://developers.openai.com/api/docs/guides/prompt-guidance?model=gpt-5.5)
- Do not treat it as a drop-in replacement; begin migration "with a fresh baseline instead of carrying over every instruction from an older prompt stack." (secondary) — [The Decoder](https://the-decoder.com/openai-says-old-prompts-are-holding-gpt-5-5-back-and-developers-need-a-fresh-baseline/)
- Reserve ALWAYS/NEVER for "true invariants such as safety rules, required output fields, or actions that must never happen," and trim step-by-step process instructions. (secondary) — [MindWired AI](https://mindwiredai.com/2026/05/07/gpt-5-5-prompting-guide/); [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)
- "Move output schema definitions out of the prompt and into Structured Outputs." (secondary) — [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)
- Suggested prompt skeleton: role, personality, goal, success criteria, constraints, output, stop rules. Stop rules prevent looping and over-searching. (secondary) — [aihola](https://aihola.com/article/gpt-5-5-prompting-guide)
- The default effort is medium, and the guide pushes back on raising it reflexively. (secondary) — [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)
- For caching, put stable content first and dynamic content last. (secondary) — [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)

**GPT-6 family (latest, 2026; naming inconsistent)**
- "GPT-6 Astra is better able to follow longer instructions, but can also be more sensitive to information in context. For example, unclear or conflicting guidance in a skill file may cause the model to pause and block work early." (snippet) — [OpenAI: Using GPT-6](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)
- OpenAI suggests a debugging prompt that makes the model name the skill file and quote the instruction that caused a pause. (snippet) — [same](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)
- Trim bloated AGENTS.md and skill files, and state that user instructions take priority. (secondary) — [aicatchup](https://aicatchup.com/practices/prompting-gpt-6); [SEJ](https://www.searchenginejournal.com/openai-gpt-6-2-astra-prompting-guidance/597877/)
- Default to clear, concise paragraphs, with lists only for parallel or sequential content. Revisit "be concise" instructions, since the newer versions are terser. The guidance includes a blocklist of "slop" words. (secondary) — [The Decoder (Astra)](https://the-decoder.com/openai-shares-prompting-tips-for-gpt-6-astra-including-a-blocklist-of-slop-words/); [The Decoder (6.2)](https://the-decoder.com/openai-shares-new-prompting-tips-for-gpt-6-2-astra-and-sol-to-fix-brief-answers-and-unnecessary-questions/)
- Prompt the model to infer intent and produce a reviewable result instead of asking follow-up questions, drop unsolicited disclaimers, and limit over-testing on low-risk code changes. (secondary) — [SEJ](https://www.searchenginejournal.com/openai-gpt-6-2-astra-prompting-guidance/597877/)
- Reasoning effort runs from low to max. `none` reportedly returns a 400 error on Astra, and no default is documented, so set effort explicitly. (secondary, unverified) — [aicatchup](https://aicatchup.com/practices/prompting-gpt-6)

### Inferences
- OpenAI and Anthropic now give the same core message: newer models follow instructions literally and precisely, so contradictions, emphatic absolutes and leftover "be thorough" patches cause harm. Migrate by re-baselining, not by stacking new rules on old ones.
- OpenAI leans more on API parameters (`reasoning_effort`, `verbosity`, Structured Outputs, `previous_response_id`) than on prompt text.

### Gaps
- I could not fetch the official GPT-5.5 and GPT-6 pages directly, so exact wording and model names (Astra, Sol, Terra, Luna, 6.1 vs 6.2) are unverified.
- I could not confirm whether OpenAI's general "Prompt engineering" guide still recommends Markdown/XML delimiters and message-role ordering, as the 2025 GPT-4.1 guide did. That remains a gap.

## Q3. What does Google's Gemini guidance say?

### Takeaway
Google's general prompt-design page stresses:
- clear instructions
- explicit constraints
- a defined response format
- always including few-shot examples
- breaking tasks down

Its Gemini 3 guides add model-specific advice:
- keep temperature at 1.0
- control reasoning with `thinking_level` (default high) rather than chain-of-thought scaffolding
- expect terse defaults, and ask explicitly for chattier output when needed
- put persona and format at the top
- restate negative or quantitative constraints at the end

### Cited Findings
- Google says to always include few-shot examples. Examples are the main way to set response format and tone. (snippet) — [Google AI: Prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- Examples should show an input with its matching output for complex or format-specific tasks. (snippet) — [Google Cloud: Overview of prompting strategies](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/prompts/prompt-design-strategies)
- "Specify any constraints on reading the prompt or generating a response. You can tell the model what to do and not to do," for example a length limit on a summary. (snippet) — [Google AI: Prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- Recommended prompt components include a recap of key constraints and the response format at the end of the prompt. (snippet) — [Google Cloud: prompting strategies](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/prompts/prompt-design-strategies)
- Gemini 3 section: put essential behavioral constraints, persona and output format in the System Instruction or at the very beginning of the prompt. (snippet) — [Google AI: Prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- On complex requests, the model may drop negative, formatting or quantitative constraints that appear too early, so "negative constraints should be placed at the end of the instruction." (snippet) — [Vertex AI: Gemini 3 prompting guide](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- Gemini 3 temperature: "we strongly recommend keeping the temperature parameter at its default value of 1.0." Lowering it can cause looping or weaker results on complex reasoning. (snippet) — [Vertex AI: Gemini 3 prompting guide](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- Gemini 3 verbosity: "By default, Gemini 3 models are less verbose... If your use case requires a more conversational persona, you must explicitly steer the model to be chattier." (snippet) — [same](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- Latency: set the thinking level to LOW and use system instructions such as "think silently." (snippet) — [same](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- Prompts that contradict real-world facts can make the model fall back on its training data. The guide covers how to organize key information and constraints. (snippet) — [same](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- `thinking_level` controls the maximum reasoning depth and defaults to high. It cannot be combined with the legacy `thinking_budget` in the same request. (snippet) — [Google AI: Gemini 3 developer guide](https://ai.google.dev/gemini-api/docs/gemini-3)
- Migration: if you used chain-of-thought scaffolding to get Gemini 2.5 to reason, try Gemini 3 with `thinking_level: "high"` and simplified prompts. (snippet) — [Google AI: Gemini 3 developer guide](https://ai.google.dev/gemini-api/docs/gemini-3)
- Prefixes: input, output and example prefixes (such as "JSON:") signal the expected format. This is a long-standing technique on the Gemini prompt-design page; I saw it here only via secondary summaries. (secondary) — [DeepWiki: Gemini cookbook prompting](https://deepwiki.com/google-gemini/cookbook/8-prompting-techniques-and-use-cases)
- A Google DevRel practitioner (not official docs) says Gemini 3 favors directness over persuasion, and recommends concise prompts and consistent structure: XML or Markdown, not mixed. — [Phil Schmid: Gemini 3 prompting best practices](https://www.philschmid.de/gemini-3-prompt-practices)

### Inferences
- Google's guidance has a real tension on placement: one page says constraints and format go first, another says negative constraints go last. In practice, put persona and format first and restate the critical constraints at the end.
- Google is the most insistent of the three on few-shot examples ("always include"). Anthropic recommends 3–5 examples. OpenAI's newer guides emphasize outcome specification over examples (inferred from the sources above).

### Gaps
- I could not fetch the live ai.google.dev or Vertex pages, so the exact current wording is unverified.
- I could not confirm which Gemini model is current as of late 2026. Some third-party sites cite "Gemini 3.8 Flash" or "3.6," which is unconfirmed.

## Q4. What changed in recent model generations?

### Takeaway
All three vendors report the same shift. Models follow instructions more literally and precisely, so old emphasis, anti-laziness patches and chain-of-thought scaffolding now often backfire. Reasoning depth is set through API parameters (Anthropic `effort` with adaptive thinking, OpenAI `reasoning_effort`, Google `thinking_level`) rather than "think step by step." Each vendor also recommends re-baselining prompts when migrating.

### Cited Findings
- **Literalness.** Anthropic: models are "trained for precise instruction following"; Sonnet 5 and Opus 4.8 pages list "literal instruction following." — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - OpenAI: GPT-5 follows instructions precisely, so contradictions hurt more. — [OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
  - OpenAI: GPT-6 is "more sensitive to information in context." — [OpenAI: Using GPT-6](https://developers.openai.com/api/docs/guides/prompt-guidance-gpt-5p6)
- **Less emphasis.** Anthropic: replace "CRITICAL: You MUST..." with "Use this tool when..." — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - OpenAI: soften ALL-CAPS "Be THOROUGH." — [OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
  - OpenAI: keep ALWAYS/NEVER for invariants. — [MindWired summary of GPT-5.5 guide](https://mindwiredai.com/2026/05/07/gpt-5-5-prompting-guide/)
  - Google: Gemini 3 favors directness over persuasion. This is a practitioner view, not official docs. — [Phil Schmid](https://www.philschmid.de/gemini-3-prompt-practices)
- **Less chain-of-thought scaffolding.** Anthropic: adaptive thinking, with prompt chaining needed less. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google: replace Gemini 2.5 CoT scaffolding with `thinking_level: high` and simpler prompts. — [Google Gemini 3 guide](https://ai.google.dev/gemini-api/docs/gemini-3)
  - OpenAI: reasoning models reason internally. (secondary) — [OpenAI reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices)
- **Removed or deprecated levers.**
  - Anthropic prefill returns a 400 error on 4.6+ models, and `budget_tokens` returns a 400 error on 4.7+. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Gemini `thinking_budget` is legacy, replaced by `thinking_level`. — [Google](https://ai.google.dev/gemini-api/docs/gemini-3)
  - OpenAI reasoning effort `none` is reportedly rejected on GPT-6 Astra. (secondary) — [aicatchup](https://aicatchup.com/practices/prompting-gpt-6)
- **Re-baseline when migrating.** OpenAI GPT-5.5: start from a fresh baseline. — [The Decoder](https://the-decoder.com/openai-says-old-prompts-are-holding-gpt-5-5-back-and-developers-need-a-fresh-baseline/)
  - Anthropic: tune anti-laziness prompting and re-check per-model techniques against evals. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- **Default verbosity has shifted.**
  - Claude's latest models are less verbose, with Opus 5 as the exception. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Gemini 3 is terse by default. — [Vertex](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
  - GPT-6.x guidance addresses answers that are too brief. — [The Decoder](https://the-decoder.com/openai-shares-new-prompting-tips-for-gpt-6-2-astra-and-sol-to-fix-brief-answers-and-unnecessary-questions/)

### Inferences
- Default behavior now changes noticeably between minor versions (Opus 5 longer, Fable 5.1 terser, GPT-6.2 fixing brevity). Per-model prompt tuning and evals have become standard practice, and "universal" prompt tricks matter less.

### Gaps
- No vendor publishes quantitative cross-generation data on how much emphasis or CoT removal helps. Apart from Anthropic's "up to 30 percent" long-context figure and OpenAI's Tau-Bench numbers, the claims are qualitative.

## Q5. Where do the three vendors agree, and where do they differ?

### Takeaway
All three agree on:
- clear, specific instructions with context and success criteria
- explicit output format and constraints
- examples
- structured delimiters (XML or Markdown)
- system/developer-level role and constraint placement
- calm, non-emphatic language
- API reasoning controls in place of manual CoT
- removing contradictions
- iterating with evals

They differ on where key items go in the prompt, how central few-shot examples are, temperature advice, and which API levers replace prompt text.

### Cited Findings
- **Agreement: clarity and context.**
  - Anthropic: the "brilliant but new employee" metaphor and explaining why. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - OpenAI: outcome, success criteria, constraints, context. — [OpenAI GPT-5.5](https://developers.openai.com/api/docs/guides/prompt-guidance?model=gpt-5.5)
  - Google: clear instructions and constraints. — [Google](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- **Agreement: examples.**
  - Anthropic: 3–5 examples. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google: always include few-shot examples. — [Google](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- **Agreement: structured delimiters.**
  - Anthropic: XML tags. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google: "# Constraints" / "# Output format" headers, and consistent structure. — [Google](https://ai.google.dev/gemini-api/docs/prompting-strategies)
  - OpenAI: structured prompt sections (role, goal, constraints, output, stop rules). (secondary) — [aihola](https://aihola.com/article/gpt-5-5-prompting-guide)
- **Agreement: structured output via API.**
  - Anthropic: Structured Outputs in place of prefill. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - OpenAI: move schemas to Structured Outputs. — [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)
- **Difference: placement.**
  - Anthropic: long documents first, query last. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google: persona and format first, negative constraints at the end. — [Google](https://ai.google.dev/gemini-api/docs/prompting-strategies); [Vertex](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
  - OpenAI: stable content first for caching. — [Kingy AI](https://kingy.ai/news/gpt-5-5-prompting-guide-write-for-outcomes-not-ritual/)
- **Difference: role naming.**
  - OpenAI uses "developer" messages, part of its Model Spec chain of command. — [OpenAI reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices)
  - Anthropic uses the `system` parameter plus mid-conversation system messages on 5.x models. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google uses System Instructions. — [Google](https://ai.google.dev/gemini-api/docs/prompting-strategies)
- **Difference: sampling.** Google explicitly says keep temperature at 1.0 for Gemini 3. — [Vertex](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
  - I found no equivalent temperature advice in the Anthropic page I read.
- **Difference: output-length levers.**
  - OpenAI has a dedicated `verbosity` parameter. — [OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
  - Anthropic says effort "does not reliably change visible response length" on Opus 5, so prompt for it instead. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
  - Google says to prompt explicitly for chattiness. — [Vertex](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/gemini-3-prompting-guide)
- **Difference: agentic steering.**
  - OpenAI has "agentic eagerness," tool preambles and stop rules. — [OpenAI GPT-5 guide](https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/gpt-5/gpt-5_prompting_guide.ipynb)
  - Anthropic has `<default_to_action>` / `<do_not_act_before_instructions>`, parallel-call blocks, and state files across context windows. — [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

### Inferences
- A portable 2026 prompt across vendors would:
  - state the goal, success criteria and constraints plainly, with reasons
  - use clear sections (XML or Markdown, consistently)
  - put large reference material first and the task or query last
  - restate critical constraints at the end
  - include a few diverse examples where format matters
  - avoid ALL-CAPS or absolute language except for true invariants
  - set reasoning depth and output schemas through API parameters rather than prompt tricks

### Gaps
- No vendor publishes a cross-vendor comparison. The consensus points above are my synthesis of each vendor's own docs.
