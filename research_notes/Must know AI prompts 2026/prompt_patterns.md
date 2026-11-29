# Must-know reusable prompt patterns and templates for everyday AI use (2026)

Research note on method: in this session WebFetch could not reach arxiv.org, ar5iv.labs.arxiv.org, learnprompting.org or gail.wharton.upenn.edu (hosts outside the session's allowed network). All findings below come from web-search result summaries of those and other pages, not full-text reads. Exact numbers that were only in secondary write-ups are flagged. Template wording marked "(source wording)" is paraphrased closely from the cited source; wording marked "(composed template)" is a practical phrasing assembled by the researcher from the cited guidance and should not be quoted as a source's words.

## Which patterns are most widely recommended (candidate list, 18 patterns)

### Takeaway
The patterns that keep showing up across academic catalogs, vendor docs (Anthropic, OpenAI) and practitioner writing, and that still hold for 2025-2026 frontier models, are: rich context briefs (context and goal, not personas), examples (few-shot), clarifying questions first (flipped interaction), structured inputs and outputs, decomposition and chaining, verification and self-critique, meta-prompting and reverse-engineering prompts, and many-options generation. "Tricks" (threats, tips, "think step by step" on reasoning models, expert personas for accuracy) have weak or negative evidence on current models.

### Cited Findings

**1. Context brief (who you are, goal, audience, constraints, format)**
- What/when: the default everyday prompt; supply background, purpose and constraints rather than a bare question. Mollick calls supplying context the biggest lever and says the model only works from the context given; his closest thing to a "trick" is to tell the model who it is and who you are — [One Useful Thing, "Working with AI: Two paths to prompting"](https://www.oneusefulthing.org/p/working-with-ai-two-paths-to-prompting); [Possible podcast with Ethan Mollick](https://www.possible.fm/podcasts/ethanmollick/)
- Anthropic: Claude 4.x models respond well to clear, explicit instructions — [Anthropic best practices, distilled](https://software-engineer-blog.com/content/anthropics-prompt-engineering-best-practices-distilled?id=84). Giving the context or motivation behind an instruction (why it matters) helps Claude deliver more targeted responses; the official page has an "Add context to improve performance" section — [Claude Platform Docs: Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices); [GitHub mirror of the guide](https://github.com/johnzfitch/claude-wiki/blob/master/10-Prompting-Guides/build-with-claude-prompt-engineering-claude-prompting-best-practices.md)
- Wharton Executive Education (July 2025) lists giving context and constraints, asking for diverse approaches, assigning a role, and iterating as core tactics — [Wharton: Six tactics to get better results from AI](https://executiveeducation.wharton.upenn.edu/thought-leadership/wharton-at-work/2025/07/six-tactics-to-get-better-results-from-ai/)
- OpenAI GPT-5 guide: GPT-5 often needs less scaffolding; shorter, clearer instructions can perform better — [OpenAI GPT-5 prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide)
- Template (composed template): "I'm a [role] working on [project]. The goal is [outcome] for [audience], who care about [X]. Constraints: [length, tone, must/must not]. Here is the background: [paste]. Produce [deliverable] in [format]. This matters because [reason]."

**2. Positive instructions ("say what to do, not what not to do")**
- Anthropic's official example: instead of "Do not use markdown in your response," try "Your response should be composed of smoothly flowing prose paragraphs." (source wording) — [Claude Platform Docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)

**3. Few-shot examples**
- Simon Willison calls examples "the single most powerful prompting tip I know"; he drops several full examples of what he wants into the prompt — [Simon Willison, "Here's how I use LLMs to help me write code" (Mar 2025)](https://simonwillison.net/2025/Mar/11/using-llms-for-code/); [simonwillison.net prompt-engineering tag](https://simonwillison.net/tags/prompt-engineering/?page=2)
- Prompt Report MMLU comparison (GPT-3.5 Turbo): few-shot combined with chain-of-thought performed best among tested techniques (older model; secondary summary) — [Latent Space, "The Ultimate Guide to Prompting"](https://latent.space/p/learn-prompting/); [Learn Prompting blog on The Prompt Report](https://learnprompting.org/blog/the_prompt_report)
- Guides summarizing Anthropic docs recommend wrapping examples in `<example>`/`<examples>` tags, ~3-5 examples, diverse enough to cover edge cases — [prompt-architects.com on XML tags](https://prompt-architects.com/blog/163-using-xml-tags-in-claude-prompts-with-examples); [Claude prompting best practices 2026 (blog)](https://huunguyencs.github.io/blogs/claude-prompting-best-practices/)
- Template (composed template): "Here are 3 examples of the style I want: <examples><example>[A]</example><example>[B]</example><example>[C]</example></examples> Now write one for [new input]. Match tone and length, not content."

**4. Clarifying questions first (Flipped Interaction / "interview me")**
- Vanderbilt catalog (White et al., 2023): model questions the user instead of answering; prompt should state the goal and a stopping condition; better to scope the length; variants ask one or two questions at a time — [Vanderbilt Prompt Patterns](https://www.vanderbilt.edu/generative-ai/prompt-patterns/); [White et al. catalog PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/prompt-patterns.pdf)
- Mollick (2023) predicted the AI itself would increasingly prompt the user rather than wait to be prompted — [One Useful Thing, Two paths](https://www.oneusefulthing.org/p/working-with-ai-two-paths-to-prompting)
- Template (close to source structure): "I want you to ask me questions to achieve [goal]. Ask one question at a time. When you have enough information, [produce X]." 

**5. Question Refinement**
- Model suggests a better version of the user's question and asks whether to use it (Vanderbilt, 2023) — [Vanderbilt Prompt Patterns](https://www.vanderbilt.edu/generative-ai/prompt-patterns/)
- Template (source wording, paraphrased): "Whenever I ask a question, suggest a better version of the question and ask me if I would like to use it instead."

**6. Cognitive Verifier (decompose into sub-questions)**
- Template (source wording, paraphrased): "When I ask a question, generate three additional questions that would help you give a more accurate answer. When I have answered them, combine the answers to produce the final answer." Can be combined with Question Refinement — [White et al. catalog PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/prompt-patterns.pdf); [Vanderbilt Prompt Patterns](https://www.vanderbilt.edu/generative-ai/prompt-patterns/)

**7. Structured input with XML/section delimiters**
- Anthropic-docs-derived guidance: use tags like `<instructions>`, `<example>`, `<formatting>` to keep instructions separate from examples/context; consistent tag names; nest for hierarchy. The claim that Claude was specially fine-tuned on XML is not in current documentation — [GitHub copy of Anthropic "use XML tags" doc](https://github.com/swilliams9772/anthropic-docs/blob/main/anthropic_docs_backup_20260109_151013/anthropic_docs_md/build-with-claude_prompt-engineering_use-xml-tags.md); [prompt-architects.com](https://prompt-architects.com/blog/163-using-xml-tags-in-claude-prompts-with-examples)

**8. Long-document / "paste the source" pattern (documents first, quotes then answer)**
- Put long documents near the top, above the query; wrap multiple docs in `<document>` tags with index attributes — [gopenai Claude developer guide](https://blog.gopenai.com/the-claude-developer-guide-prompt-engineering-8558762ee874?gi=788862504aa6); [aiwithgrant summary of Anthropic guide](https://www.aiwithgrant.com/guides/anthropic-prompt-engineering-overview)
- Willison summarizes Anthropic advice: long documents above the query, ask Claude to extract quotes before answering; he dumps existing code/docs into the chat to seed context — [Simon Willison, Long context prompting tips (Aug 2024)](https://simonwillison.net/2024/Aug/26/long-context-prompting-tips/); [Willison, using LLMs for code](https://simonwillison.net/2025/Mar/11/using-llms-for-code/)
- Template (composed template): "<document index='1'>[paste]</document> First, pull out the quotes most relevant to [question] in <quotes> tags. Then answer using only those quotes, citing them."

**9. Summarize / extract templates**
- Follows from #7-#8 plus structured output; Willison pipes tool output into a model with a system prompt asking for documentation "as markdown" — [simonwillison.net documentation tag](https://simonwillison.net/tags/documentation/)
- Template (composed template): "Summarize the document above for [audience] in [N] bullets: key decisions, open questions, action items with owner and date. Flag anything uncertain."

**10. Structured output (JSON / tables / schema)**
- Claude API structured outputs: define a JSON schema and the response is constrained at sampling time to match it; only structured outputs (vs. prompt instructions) guarantee schema compliance — [Claude Platform Docs: Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs); [Towards Data Science hands-on guide](https://towardsdatascience.com/hands-on-with-anthropics-new-structured-output-capabilities/); [certsafari study page](https://www.certsafari.com/anthropic/claude-developer-foundations/learn/structured-outputs-and-strict-tool-use-for-reliable-json)
- For everyday chat users (no API), the pattern is just to specify the table/JSON shape in the prompt. (composed template): "Return a markdown table with columns: Option | Cost | Pros | Cons | Risk (Low/Med/High). No prose outside the table."

**11. Decomposition and prompt chaining**
- Break complex work into stages, each prompt doing one thing well, when results are unreliable (Claude-related article, not official docs) — [claude.com: Prompt engineering best practices for 2026](https://claude.com/resources/articles/best-practices-for-prompt-engineering)
- Anthropic official guide for long tasks: use the first context window to set up a framework, then iterate on a todo-list in later windows — [Claude Platform Docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Catalogued in DAIR.AI's guide alongside Tree of Thoughts, Reflexion, Generate Knowledge — [promptingguide.ai TOC mirror](https://yaknetwork.github.io/YAK/pe/pe.html)
- Template (composed template): "Step 1: outline only, wait for my OK. Step 2: draft section by section. Step 3: critique against the brief. Step 4: revise."

**12. Step-by-step reasoning / "explain your thinking briefly"**
- Wharton Prompting Science Report 2 (June 2025): for reasoning models, CoT prompting gives marginal gains (o3, o4-mini about +2.9 and +3.1 points; Gemini Flash 2.5 little change) at 20-80% more time; for non-reasoning models modest average gains but more variability, Gemini Pro 1.5 declined 17.2%; many models already do CoT unasked — [Wharton GAIL tech report](https://gail.wharton.upenn.edu/research-and-insights/tech-report-chain-of-thought/); [arXiv 2506.07142](https://arxiv.org/pdf/2506.07142) (exact percentages partly from secondary summaries)
- OpenAI GPT-5 guide recommends asking for a brief summary of its thought process at the start of the final answer for harder tasks, and controlling depth via reasoning_effort (GPT-5 default medium; GPT-5.1/5.2 default none) — [OpenAI GPT-5 prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide); [GPT-5.2 prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5-2_prompting_guide)
- Implication for 2026: instead of "think step by step," pick a reasoning/"thinking" mode and ask for a short rationale.

**13. Self-critique / verify before finishing**
- Anthropic docs: add "Before you finish, verify your answer against [test criteria]" — catches errors reliably for coding and math. But newer docs say Claude Opus 5 verifies its own work well without instruction and carried-over verification instructions cause over-verification (extra tokens/latency); remove them for that model — [Claude Platform Docs: Prompting best practices](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/prompt-improver)
- Vanderbilt catalog includes Reflection and Fact Check List patterns (2023) — [White et al. catalog PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/prompt-patterns.pdf)
- Practitioner advice: treat first answer as a draft and ask for critique — [appliedagents: How to prompt AI](https://www.appliedagents.com.au/resources/how-to-prompt-ai/)
- Template (source wording + composed): "Before you finish, verify your answer against [criteria]. List any claims you're unsure of as a fact-check list."

**14. Rubric-based evaluation**
- Same mechanism as #13 with explicit criteria ("verify against [test criteria]") — [Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/prompt-improver)
- Template (composed template): "Score this draft 1-5 on: clarity, accuracy, fit for [audience], actionability. Quote the weakest sentence for each criterion and propose a fix. Then rewrite."

**15. Meta-prompting (have the AI write/improve the prompt)**
- OpenAI GPT-5 guide: the model is good at improving its own prompts; ask which phrases to add or remove to get the desired behavior while keeping the prompt mostly intact. OpenAI ships a Prompt Optimizer in the Playground — [OpenAI GPT-5 prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_prompting_guide)
- Anthropic's prompt improver refines existing prompts with Claude and accepts further feedback iteratively (older announcement) — [Anthropic: prompt improver](https://www.anthropic.com/news/prompt-improver)
- Template (close to OpenAI's metaprompt structure): "Here's a prompt: [PROMPT]. The desired behavior is [X], but instead it [Y]. While keeping as much of the existing prompt intact as possible, what minimal edits/additions would you make to get the desired behavior consistently?"

**16. Reverse-engineer a prompt from an example output**
- Practitioner sense: analyze existing examples of desired output to create a reusable prompt template — [Haptik: Reverse prompt engineering](https://www.haptik.ai/tech/reverse-prompt-engineering); pass finished content in and ask the AI to write a prompt that would produce similar output; section by section gives richer output — [I'd Rather Be Writing: reverse engineering prompts](https://idratherbewriting.com/ai/reverse-engineering-prompts.html)
- Academic sense (prompt inversion from black-box outputs) is a different thing — [Li & Klabjan, Reverse Prompt Engineering, EMNLP 2025](https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.1333.pdf)
- Template (composed template): "Here is an output I love: [paste]. Write the prompt that would reliably produce outputs like this for new topics — capture structure, tone, length and audience as fill-in-the-blank variables."

**17. Many options / alternative approaches**
- Wharton: ask the model to explore several strategies or perspectives — [Wharton Executive Education](https://executiveeducation.wharton.upenn.edu/thought-leadership/wharton-at-work/2025/07/six-tactics-to-get-better-results-from-ai/); Vanderbilt catalog has an Alternative Approaches pattern — [White et al.](https://www.dre.vanderbilt.edu/~schmidt/PDF/prompt-patterns.pdf)
- "Ask for 30 ideas, not 5" is attributed to Mollick only secondhand — [viralbrain on Mollick idea generation](https://www.viralbrain.ai/blog/ethan-mollick-idea-generation-evidence)
- Template (composed template): "Give me 20 genuinely different approaches to [problem], from conventional to unusual. Then pick the 3 strongest and explain why."

**18. Persona / role (use for perspective and tone, not accuracy), incl. devil's advocate, persona interviews, "explain like I'm X"**
- Vanderbilt Persona template: "Act as Persona X" and perform task Y — [Vanderbilt Prompt Patterns](https://www.vanderbilt.edu/generative-ai/prompt-patterns/); extended into a persona pattern language — [Schreiber, White, Schmidt](https://www.cs.wm.edu/~dcschmidt/PDF/Extending_the_Persona_Pattern_in_Prompt_Engineering_for_LLMs.pdf)
- Evidence against personas for accuracy: Prompting Science Report 4 (Dec 2025), six models incl. GPT-4o and o4-mini, ~200 GPQA Diamond + 300 MMLU-Pro questions: no expert or low-knowledge persona reliably improved accuracy for any model; mismatched personas sometimes hurt (Gemini 2.5 Flash refused under an "unrelated expert" persona); authors recommend task-specific instructions instead — [Wharton GAIL: Playing Pretend](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/); [alphaXiv 2512.05858](https://www.alphaxiv.org/abs/2512.05858)
- Templates (composed): devil's advocate — "Act as a skeptical [investor/editor] whose job is to find the three strongest objections to this plan. Be specific; don't soften." Audience-level — "Explain [topic] to a [smart 12-year-old / new hire in finance / board member] in under 200 words, with one analogy." Persona interview — "Role-play [customer segment]. I'll interview you about [problem]; answer in character, and say when you're guessing."

**Patterns to de-emphasize (evidence-based)**
- Threats and tips: Prompting Science Report 3 (Aug 2025) tested across five models on GPQA Diamond and MMLU-Pro; no meaningful overall effect — [Wharton GAIL: I'll pay you or I'll kill you](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/); [arXiv 2508.00614](https://arxiv.org/pdf/2508.00614)
- Politeness: Report 1 (Mar 2025, GPT-4o/4o-mini) mixed; per-question effects cancel out in aggregate — [Wharton GAIL search summaries](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/) (Report 1 page itself not retrieved)

### Inferences
- The candidate "everyday 2026 kit" is roughly: context brief (+ positive instructions), paste-the-source, few-shot, interview-me-first, structured output, outline-then-draft chaining, verify/rubric critique, meta-prompt/improve, reverse-engineer from an example, many-options, and personas for perspective (devil's advocate, audience-level explanation, simulated interviews).
- The direction of travel since 2023: less "magic words" (CoT trigger phrases, threats, expert personas), more specification and context ("management, not magic"); verification instructions may become unnecessary on the newest models (Anthropic's Opus 5 note).

### Gaps
- Could not read full text of The Prompt Report, the Vanderbilt catalog, Learn Prompting or Wharton GAIL pages (network blocked); exact numeric tables (e.g., Prompt Report MMLU accuracies, exemplar-ordering effects) are not captured.
- No sourced evidence found specifically quantifying "explain like I'm X," persona interviews, or devil's advocate prompts; these rest on practitioner convention plus the Vanderbilt Persona pattern.
- Could not confirm the "ask 30 ideas" Mollick quote or Mollick's role-play skepticism from primary posts.

## Which pattern catalogs exist and what they rank highly

### Takeaway
Four main catalogs: Vanderbilt Prompt Pattern Catalog (2023, pattern-language framing; Persona, Flipped Interaction, Question Refinement, Cognitive Verifier, etc.), The Prompt Report (2024-25, 58 text techniques; few-shot + CoT best in its MMLU test), DAIR.AI Prompt Engineering Guide (technique encyclopedia), and Learn Prompting (course/docs, co-produced The Prompt Report). Vendor guides (Anthropic, OpenAI) are the most current.

### Cited Findings
- The Prompt Report (Schulhoff et al., arXiv 2406.06608; six versions June 2024-Feb 2025): PRISMA-based systematic review; 33 vocabulary terms, taxonomy of 58 text prompting techniques, 40 techniques for other modalities, meta-analysis; benchmarked techniques on MMLU; later versions retitled "...Prompt Engineering Techniques" — [arXiv abs](https://arxiv.org/abs/2406.06608v6); [arXiv PDF](https://arxiv.org/pdf/2406.06608)
- Prompt Report findings (secondary): on GPT-3.5 Turbo MMLU, few-shot + CoT performed best; self-consistency (3 iterations, majority vote) showed limited effectiveness despite popularity; exemplar ordering listed as its own factor — [Latent Space](https://latent.space/p/learn-prompting/); [Learn Prompting blog](https://learnprompting.org/blog/the_prompt_report); [ResearchGate copy](https://www.researchgate.net/publication/381318099_The_Prompt_Report_A_Systematic_Survey_of_Prompting_Techniques)
- Vanderbilt catalog (White, Schmidt et al., arXiv 2302.11382, Feb 2023): prompt patterns as reusable solutions to recurring problems; includes Persona, Flipped Interaction, Question Refinement, Cognitive Verifier, Alternative Approaches, Reflection, Fact Check List, Template and others; Vanderbilt hosts simplified templates — [Catalog PDF](https://www.dre.vanderbilt.edu/~schmidt/PDF/A_Prompt_Pattern_Catalog_to_Enhance_Prompt_Engineering_with_ChatGPT.pdf); [Vanderbilt Prompt Patterns site](https://www.vanderbilt.edu/generative-ai/prompt-patterns/); [W&B news summary](https://wandb.ai/byyoung3/ml-news/reports/Vanderbilt-Researchers-Create-Prompt-Catalog--Vmlldzo0NTg0NzU0)
- DAIR.AI Prompt Engineering Guide: collection of papers, techniques, model guides; techniques include Self-Consistency, Generate Knowledge, Prompt Chaining, Tree of Thoughts, Reflexion — [promptingguide.ai TOC mirror](https://yaknetwork.github.io/YAK/pe/pe.html)
- Other: "The Prompt Canvas" literature-based practitioner guide (Dec 2024) — [arXiv 2412.05127](https://arxiv.org/pdf/2412.05127); Mollick & Mollick "Assigning AI: Seven approaches for students with prompts" (2023) — [arXiv 2306.10052](https://arxiv.org/pdf/2306.10052); Wharton GAIL Prompting Science Reports 1-4 (2025) — [Wharton GAIL](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/)

### Inferences
- The Vanderbilt and Prompt Report catalogs are 2023-early 2025 and tested older models (ChatGPT/GPT-3.5); their interaction patterns (flipped interaction, cognitive verifier) age well, but their reasoning-trigger findings should be read alongside the 2025 Wharton reports.

### Gaps
- No ranked "top N" list from Learn Prompting or DAIR.AI was retrieved.

## Which patterns expert practitioners highlight now

### Takeaway
Mollick: context and conversational iteration over tricks, structured prompts as a way to share expertise; Willison: examples and pasting lots of context; Anthropic: explicit instructions, context/motivation, XML structure, examples, verification (model-dependent); OpenAI: concise explicit prompts, metaprompting, reasoning-effort control.

### Cited Findings
- Mollick: conversational prompting suffices for most everyday work; structured prompts valuable for repeatable tasks and sharing expertise, likely temporary — [One Useful Thing, Two paths](https://www.oneusefulthing.org/p/working-with-ai-two-paths-to-prompting); prompting as management / applying existing skills — [Michael Rowe notes](https://michael-rowe.github.io/home-michael/Notes/prompt-engineering); "Getting Started with AI: Good Enough Prompting" frames prompting as dialogue (2024) — [mirror](https://raw.githubusercontent.com/huaminghuangtw/Brainfoodie/main/posts/getting-started-with-ai-good-enough-prompting.md)
- Willison: examples are the most powerful tip; dumps code/docs into context; prefers putting as much context as possible for RAG, in tension with OpenAI's reasoning-model advice to include only the most relevant info — [Willison, OpenAI reasoning models advice (Feb 2025)](https://simonwillison.net/2025/Feb/2/openai-reasoning-models-advice-on-prompting/); he maintains a "Prompts I use" page in his Agentic Engineering Patterns guide — [simonwillison.net guide](https://simonwillison.net/guides/agentic-engineering-patterns/prompts/)
- Context engineering vocabulary (context poisoning/distraction/confusion/clash; pruning, summarization) appears on Willison's blog, author of the taxonomy not confirmed — [simonwillison.net rag tag](https://simonwillison.net/tags/rag/)
- Anthropic and OpenAI guidance as cited under patterns 1, 2, 7, 8, 12, 13, 15 above.

### Inferences
- Shared practitioner theme for 2026: treat the model like a capable new colleague, give full briefing materials and examples, iterate conversationally, and check its work.

### Gaps
- No 2025-2026 primary statements found from Riley Goodside in this search.

## Data on which techniques give the biggest gains

### Takeaway
Strongest evidence: examples (few-shot) and rich task-specific context. CoT now gives small gains on reasoning models at real time cost; expert personas, threats, tips and politeness show no reliable accuracy gain on current benchmarks.

### Cited Findings
- Few-shot + CoT best in Prompt Report's GPT-3.5 MMLU test; self-consistency limited — [Latent Space](https://latent.space/p/learn-prompting/)
- CoT: +~3 points on o3/o4-mini, ~0 on Gemini Flash 2.5, 20-80% more time; -17.2% for Gemini Pro 1.5 — [Wharton GAIL Report 2](https://gail.wharton.upenn.edu/research-and-insights/tech-report-chain-of-thought/)
- Personas: no reliable gain on GPQA/MMLU-Pro across six models — [Wharton GAIL Report 4](https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/)
- Threats/tips: no meaningful effect across five models — [Wharton GAIL Report 3](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/)
- Verification instructions: reliably catch errors for coding/math on most Claude models, but unnecessary and costly on Opus 5 — [Claude Platform Docs](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/prompt-improver)
- Structured outputs via API schemas guarantee schema compliance (vs. instructions alone) — [Claude Platform Docs: Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)

### Inferences
- Benchmarks (GPQA, MMLU) measure factual accuracy on multiple-choice; they say little about tone, usefulness, or creative/writing tasks, where personas, examples and clarifying questions likely matter more. Treat "personas don't work" as "personas don't raise accuracy."

### Gaps
- No controlled data found for clarifying-questions-first, meta-prompting, reverse-engineering prompts, or rubric critique on everyday (non-benchmark) tasks.
- Exact Prompt Report accuracy figures not retrieved.
