# Out of Scope: Good Ideas We Didn't Build

These are features and improvements we considered but deliberately excluded to honor the brief's constraints. Each is a natural next step and a good conversation point for the walkthrough with Adam.

## Accessibility (tatami-a11y)

Your own library. The HTML digests are semantic but not fully WCAG-compliant. In production, we'd integrate tatami-a11y for:
- Semantic markup (nav, main, aside, etc.)
- ARIA labels and roles
- Screen reader optimization
- Keyboard navigation testing

This is the library that sparked the whole conversation with Adam, so mentioning it here closes the loop: "We built the notification engine, and here's where your library would live if we shipped this."

## State Machine Library (xstate)

The current state machine is a simple enum + comparison logic. For a more complex lifecycle (retries, error states, timeouts), xstate would handle it cleanly without reinventing state behavior.

Tradeoff: adds a dependency. The brief locked in "near-zero dependencies," so we kept it vanilla. If scaling, this is the first upgrade.

## Persistence Layer

Currently everything is in-memory. For production:
- Store digests to a database (PostgreSQL, DynamoDB, etc.)
- Checkpoint processing progress so restarts don't repeat work
- Archive old digests for family retrieval

Decision: the brief asked for a command that reads events.json. No server, no persistence. We honored that scope.

## Email Integration

The HTML digests are ready to send. Hooking up SendGrid, AWS SES, or similar would complete the feedback loop.

You also built amanuensis (https://github.com/chejholloway/amanuensis), an email management and campaign library. The digests are purpose-built for it—they'd drop in cleanly, and amanuensis would handle scheduling, retries, unsubscribe logic, and delivery tracking.

Decision: same as persistence. The work sample scope is "generate the notifications." Sending them is the next phase. Using your own library here would blur the focus from the notification engine to the full email stack. But it's the obvious fit when this moves to production.

## Customer-Local Timezone Support

Currently we use UTC day boundaries. With customer timezone data, we could:
- Shift digest boundaries to customer-local time
- Digest arrives in the morning their time, not 2 AM UTC
- Measure customer response rates by timezone (product research angle)

Decision: data has no timezone field. Inventing one would be confident wrongness. We logged it as a known upgrade path in the README.

## Enhanced Testing

We could add:
- Performance benchmarks (how does the engine scale at 100x volume?)
- Chaos testing (what if events arrive out of order by days?)
- E2E testing of the HTML rendering against real browser DOM APIs

Decision: 9 unit tests cover the landmines. E2E testing adds environment dependencies (Playwright, etc.). The brief asked for "tests runnable with one command"—`npm test` does that now.

## Monitoring and Observability

For production, we'd add:
- Structured logging (which events triggered which decisions?)
- Metrics (how many digests generated? average items per digest?)
- Alerts (if deduplication fails or we see repeated event_ids, something is wrong)

Decision: not needed for a work sample. This is the ops layer that ships *after* core logic is solid.

---

## Why This List Matters

It shows deliberate scope management. You didn't skip these because you couldn't do them. You skipped them because the brief said "small piece of real work" and "stop at 4 hours." You honored the constraints and have a clear upgrade path.

In the conversation with Adam, this document proves you think in layers: core logic first, then persistence, then observability, then scale. That's how senior engineers think about shipping.
