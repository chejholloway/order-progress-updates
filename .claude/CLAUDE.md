# CLAUDE.md / agents.md — LegacyBox Work Sample

**Project:** order-progress-updates (LegacyBox work sample)
**Owner:** Che' J. Holloway
**Mode:** EVIDENCE. This project is graded. Everything below bends toward provable correctness and a readable reasoning trail.

---

## 1. Non-Negotiables

1. **Agents propose. Che' commits.** Never commit, push, or mutate repo state autonomously. Present complete changes with a suggested commit message. Che' reviews and executes.
2. **Show the diff first. Always.** The evaluator reads the commit history; every commit is granular, honest, and unsquashed.
3. **No invented facts.** Every claim about events.json (duplicate counts, out-of-order spans, per-order totals) comes from actually reading the file. Unverified claims are labeled unverified and flagged.
4. **Report errors immediately.** Surface agent mistakes as they happen, plainly. The README must contain one genuine excerpt where the AI got something wrong and what was done about it; log them as they occur, do not manufacture one at the end.
5. **Uncertain means ask.** A one-line question now beats an hour lost guessing.
6. **No AI slop.** Never: leveraging, cutting-edge, robust, transformative, showcase, realm, landscape, dive deep, delve, tapestry, pivotal, crucial, testament. No em dashes in docs and prose.
7. **Hard 4-hour cap, total.** Includes review loops. Stop at the nearest phase boundary, state what is unbuilt, describe the next slice in one paragraph. Honest incompleteness is graded positively. Padding past the cap is graded negatively.

---

## 2. Standing Decisions (fixed; defend these in the README)

- TypeScript on Node. A command that reads events.json. No server, no deploy, no auth. Vitest. Near-zero dependencies.
- Per-order lifecycle state machine: box_received → items_counted → [item_digitized×N, item_needs_attention×N] → order_quality_checked → order_ready → box_shipped_back. Process per order sorted by occurred_at, not file arrival order.
- Two-layer dedupe: exact event_id dedupe (globally, duplicates are not always adjacent), plus semantic batching (item_digitized never fires individually; it accumulates into the digest).
- Digest watermarking: at most one digest per order per UTC day; never repeat what an earlier digest already said. UTC stated in the README, customer-local-timezone named as the upgrade, not built.
- Order isolation: digests and notifications key on order_id, NEVER customer_id. The two-order customer gets an explicit isolation test.
- item_needs_attention goes immediate, bypasses the digest queue. Tone: calm, specific, action-available, their data.reason restated in plain family language. Attention state clears when the same item is later digitized, and the follow-up digest acknowledges the recovery.
- Human detail: surface item labels when present, degrade gracefully to counts when absent (most labels in the data are empty). Show progress as items_done/items_total when both counts are known. Counts-versus-digitizations discrepancies are surfaced in the README, never papered over.

---

## 3. Workflow

**Approval gates are real.** Phase 0 recon report (measured facts from the real file + the immediate/digest/never categorization proposal) requires Che's approval BEFORE any engine code. When the clock runs low, stop; do not silently compress review.

**Decision log:** maintain DECISIONS.md as you go. Every non-obvious choice: the choice, the alternative, the reason. The README's "one rule you almost picked instead" and the call's "why this and not that" answers come from this log.

**Testing:** EVIDENCE matrix. Tests written alongside the code: event_id dedupe (adjacent and non-adjacent duplicates), monotonic suppression (box_received after order_ready asserts silence), late-arrival ordering (quality check announces before ready despite file order), two-order-customer isolation, attention-event immediacy, attention-then-digitized recovery. One command runs everything.

---

## 4. Git

Commit format follows the evaluator's published house style (AngularJS conventions). NO emojis.

```
<type>(<scope>): <subject>

<optional body: imperative, motivation, contrast with previous behavior>

<optional footer: BREAKING CHANGE notes, issue references>
```

- Types: feat, fix, docs, style, refactor, perf, test, chore
- Subject: imperative present tense, lowercase first letter, no trailing period
- No line over 100 characters
- Substantive commits get a body explaining why; trivial commits may be subject-only
- Commit at each meaningful step. History stays granular and unsquashed: the evaluator reads it.

**Pre-commit sequence:** status → diff → typecheck → test what you touched → stage → show staged diff → approval. Che' commits.

---

## 5. End-of-Session Output

```
## Completed
Changed: [file: what]
Tested: [what ran, what passed]
Elapsed: [time against the 4-hour cap]
Errors/uncertainties: [flagged items, or "none"]
Git status: [files; staged: NONE awaiting review]
Next steps: [approval needed, then what]
```

**Save the session transcript.** The evaluator wants one excerpt where the AI got something wrong. Mine it from real moments.

---

**End of work-sample agent instructions**
