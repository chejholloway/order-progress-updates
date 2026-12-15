# DECISIONS.md — Order Progress Updates Engine

## Phase 0: Recon & Categorization

### Decision 1: items_counted → IMMEDIATE (not digest-only)
- **Choice**: Announce items_counted immediately to families
- **Alternative**: Queue it into the daily digest (digest-only approach)
- **Reason**: Standing decision from rehearsal. items_counted is the first concrete proof of progress and a lifecycle milestone. Early wins matter for family confidence. Waiting until end-of-day digest feels like lost momentum when the milestone is achieved mid-morning.

### Decision 2: item_needs_attention → IMMEDIATE, bypasses digest
- **Choice**: Send attention alerts immediately with no queueing
- **Alternative**: Include in next daily digest batch
- **Reason**: Rule 4 (PROMPT.md): "If something's wrong with one of their items, they hear about it without waiting days." Actionable urgency requires immediate notification, not delayed batching.

### Decision 3: "Still in care" state rendering for unrecovered attention items
- **Choice**: Render attention state as ongoing status ("Still in care: Wedding VHS — tape being repaired") rather than re-announcing the problem in each digest
- **Alternative**: Re-announce the item_needs_attention in each digest until resolved
- **Reason**: Flagged as contestable per PROMPT.md directive E. The data's reason field (tape_broken_repairing, cannot_play_mold) indicates actions LegacyBox handles, not customer actions. Restatement as "we're on it, keep watching" is calm, specific, action-available. Re-announcing the problem in every digest would feel like alarm escalation rather than transparency.

### Decision 4: UTC day boundaries (not customer-local timezone)
- **Choice**: Digest watermarking uses UTC day boundaries (all timestamps are Z)
- **Alternative**: Customer-local timezone digests (would require timezone mapping)
- **Reason**: Timestamps are all Z; no customer timezone in the data. Inventing one would violate the "no invented facts" rule. Upgrade path noted as future work if timezone data becomes available.

### Decision 5: Order isolation keying on order_id (not customer_id)
- **Choice**: All digests and notifications key on order_id exclusively
- **Alternative**: Aggregate digests by customer_id when customer has multiple concurrent orders
- **Reason**: Two-order customer (cus_77, ord_1042 and ord_1043) has overlapping timelines. Separating by order_id preserves clarity: family sees "Order 1042: 5 items digitized" and "Order 1043: 10 items digitized", not a confusing combined total. Tested explicitly for isolation.

## Phase 1: Engine Architecture

### Decision 6: Two-layer dedupe strategy
- **Choice**: 
  - Layer 1: Global event_id dedupe (single pass, seen_event_ids Set)
  - Layer 2: Semantic batching (item_digitized never fires individually)
- **Alternative**: Per-order dedupe only (would miss evt_0067 non-adjacent duplicate)
- **Reason**: File contains evt_0067 at lines 86 and 88 with evt_0068 between them. Per-order or per-line dedupe misses this. Global Set catches all duplicates regardless of adjacency or order.

### Decision 7: Monotonic lifecycle suppression
- **Choice**: Track lifecycle_stage per order; suppress announcements for events that happened before current stage
- **Alternative**: Announce all milestones in file order (would announce box_received after order_ready)
- **Reason**: File order is unreliable (evt_0001 for ord_1042 is at line 42 but occurred Dec 1 15:02, while evt_0002 at line 7 occurred at 18:40). Process by occurred_at timestamp; suppress redundant announcements for older milestones.

### Decision 8: Per-order per-day digest keying
- **Choice**: Digest key = `${order_id}:${UTC_date}` where date is YYYY-MM-DD from occurred_at
- **Alternative**: Single digest per customer per day (across all their orders)
- **Reason**: Follows from decision 5 (order isolation). Also matches PROMPT.md directive C: "at most one digest per order per day."

## Phase 2: Rendering & Presentation

### Decision 9: Label-aware copy with graceful degradation
- **Choice**: 
  - If item has non-empty label, include it: "including Christmas 1994, Beach '91, Dad's films"
  - If all labels empty, use count-based framing: "10 items digitized"
- **Alternative**: Always use counts; ignore labels
- **Reason**: PROMPT.md directive F: "surface labeled items by name when labels exist, degrade gracefully to clean counts when they don't." ord_1042 has 6/7 items labeled (clear product detail); ord_1043 has 0/97 (all empty—clean fallback to counts). Measured against real data shape.

### Decision 10: Progress framing (items_done / items_total)
- **Choice**: When both items_counted and digitized item count are known, show progress: "96 of 142 items digitized"
- **Alternative**: Only show absolute counts; don't imply completeness
- **Reason**: Directive F and G require honest in-progress framing. ord_1043 has 142 items counted, 97 touched (96 digitized + 1 in care). Final digests for this order must read "96 of 142" to avoid implying completion and to surface discrepancies.

## Phase 3: Recovery Arc & Attention Handling

### Decision 11: Attention recovery arc acknowledgment
- **Choice**: When an item in attention_items is later digitized, the follow-up digest acknowledges recovery: "Good news: Wedding VHS (repaired) is now digitized"
- **Alternative**: Silent recovery—just remove from attention, don't mention in digest
- **Reason**: Directive G: "An engine that renders 'good news, the Wedding tape was repaired and digitized' is a product; one that renders '1 item digitized' is homework." Recovery arcs are product differentiators. Measured: itm_3 (Wedding VHS, ord_1042) flagged 2026-12-03T04:12:40Z, digitized 2026-12-03T20:05:31Z same day—data exercises both paths.

### Decision 12: Unrecovered items surfaced in final digest
- **Choice**: Render unrecovered attention items in final digest as "Still in care" status line; note in README as measured data discrepancy
- **Alternative**: Omit unrecovered items from digests; surface only in a separate "pending" report
- **Reason**: Directive E and G. Mold item (ord_1043, itm_88) never digitized in window. Final digest for ord_1043 must surface this: "96 of 142 items digitized (1 still in care: mold condition assessment)." Honest incompleteness is the product story.

## Code Architecture Decisions

### Decision 13: TypeScript with minimal dependencies
- **Choice**: TypeScript on Node, Vitest for tests, zero runtime dependencies
- **Alternative**: Runtime libraries for date handling, collections, HTML rendering
- **Reason**: PROMPT.md standing decision: "near-zero dependencies." All logic is deterministic and self-contained. Digest rendering is vanilla HTML string concatenation (no template engine).

### Decision 14: State machine approach for per-order processing
- **Choice**: OrderState tracks lifecycle_stage and per-item state (digitized_items Set, attention_items Map)
- **Alternative**: Event log replay model (store all events, derive state on render)
- **Reason**: Single-pass processing avoids rescanning for digest generation. Per-order isolation is explicit in the state structure, testable in isolation.

## Notes for README

The key contested decision is Decision 3 (item_needs_attention rendering). The alternative (re-announce in every digest) is valid but softer. The chosen approach requires more copy discipline to avoid sounding dismissive, but delivers better UX: families see one alert, then periodic "still working on it" updates that feel like progress rather than alarm repetition.

Decisions 1 and 4 are reversals from rehearsal plans and should be briefly defended in README as measured against the real data.
