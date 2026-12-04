# Routing, state and output contracts
The parent `ketshopweb` SKILL.md is the single registered router; the design workflow is its design-specific router. Specialist modules are references, not independently registered skills or parallel agents. Open files only for decisions required in the current phase. Never read the entire directory just to discover what it contains. The index of each module is its workflow.md.

| Intent | Initial reads | Conditional reads after context/gate |
|---|---|---|
| New / full redesign | 00, 01 | 02 for concept; after approval 04 then 03/05/06, 07/08 per selected section, 09/10; adapter if tools |
| Header edit | 03 | 02 if visual changes; 07 if CTA copy; 08 if artwork; 09/10 for affected scope |
| Footer edit | 06 | 02 if style; 07 if copy; 08 only if artwork; 09/10 |
| Section addition / hero | 05 | 04 if sequence changes, 02 if tokens, 07/08 per need, 09/10 |
| Reorder sections | 04, 01 as needed | 05 only if internal layout changes; 09/10; preserve section IDs |
| Prompt only | 08 | 00/01 if material context absent; 02 if visual direction missing; 10 prompt checks only |
| Copy only | 07 | 01 as needed; 10 scoped checks |
| Audit | 09, 10 | Specialist module for detected issue, read-only adapter if applicable |
| Plan only | relevant design route | Stop before mutation; new site still requires concepts and approval before detailed execution plan |

## State and persistence
Host passes tenant/site, project_id, page/locale, scope, revision, existing tokens, verified facts + provenance, selected concept and approval evidence, actual media references and permissions. No credentials. Host maintains the source of truth and validates all output, merges patches by stable IDs, rejects cross-tenant and stale revision writes. A local JSON file is not an authorization token. Reset affected approval when objective, concept, target or scope changes materially. Prior approvals may not apply to a different site or revision. For plan-only and prompt-only requests do not change CMS state.

New/full lifecycle: received -> discovery_pending -> concepts_pending -> approved -> draft -> validated -> publish_approved -> published. An approved plan may remain approved without a draft. Never advance without actual evidence. Audit and prompt-only can deliver scoped reports without advancing lifecycle. Ask unanswered questions only once across modules; if incomplete stop or label noncritical assumptions. Preserve existing `sections` and `pages` outside requested scope; use `page_id` and stable section IDs. Global header/footer IDs may be shared across pages only where actually configured. Body owns `pages[].section_ids`; Content owns details of those IDs. No module changes another's output silently.

| Stage | User-facing output | Host data |
|---|---|---|
| Discovery | 2–5 questions when needed | known facts, unanswered items, asset preferences |
| Concept | 1–2 directions + recommended option + explicit selection request | concept IDs, tradeoffs, pending approval |
| Approved design | page order, header/footer, section-level rationale, asset list | design tokens, pages/sections, image slots, scope |
| Image prompts | summary counts, blocked references, copy-ready prompt per slot | media.assets (prompt_ready != generated) |
| Draft/QA | preview if actually available, tests, blockers and next action | capability evidence, checks, exact revision |
| Publish | the server's step-1 summary shown to the user, then confirmation only after a verified successful call | verified target and revision, result |

Use [design-context.schema.json](../assets/design-context.schema.json) for accumulated project state; [website-plan.template.json](../assets/website-plan.template.json) for handoff snapshot. Stage outputs may be partial; don't invent fields to satisfy schema. Host can initialize missing fields with template and mark unknown. For each actual visual slot record no_image/reuse_selected/prompt_ready/blocked; do not create prompts for nonexistent optional slots. For a required asset not yet ready, record planned or blocked. Distinguish prompt-level QA from rendered/image QA. Only mark operations executed if tools confirm them.
