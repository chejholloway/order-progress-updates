# Operations and Deployment Guide

## Rollout Strategy

**Phase 1: Silent mode (week 1)**
- Deploy the notification engine with logging enabled
- Process events without sending notifications
- Verify digest content, totals, and ordering against expected output
- Monitor for any anomalies in duplicate detection or state transitions

**Phase 2: Beta (week 2)**
- Enable notifications for internal test customers only
- Send digests and immediate notifications to a small subset of real customers
- Collect feedback on message tone, timing, and content accuracy
- Verify that families understand the status codes and reason descriptions

**Phase 3: Staged rollout (week 3-4)**
- Enable notifications for 25% of active customers
- Monitor unsubscribe rates, support tickets, email bounce rates
- If metrics are healthy, move to 50%, then 100%
- Maintain rollback capability at each stage

## Kill Switch

If notifications become problematic in production, the system can be disabled without code changes:

1. Set an environment variable: `NOTIFICATIONS_DISABLED=true`
2. The pipeline will process events normally but skip the `renderDigestFiles()` and `renderNotificationFiles()` calls
3. No emails are sent, but internal processing continues

**Implementation:**
```typescript
if (process.env.NOTIFICATIONS_DISABLED !== "true") {
  renderer.writeDigestFiles(...)
  renderer.writeNotificationFiles(...)
}
```

Add this to `src/pipeline.ts` before line 63.

## Support Notes

**Customer-facing issues to anticipate:**

1. "Why did I get the same message twice?" (Deduplication)
   - Response: Duplicates are filtered by our system. If you received duplicate messages, please report with timestamps.

2. "The count doesn't match what I sent" (Partial orders)
   - Response: Some orders arrive in phases. The count represents items in this shipment, which may be fewer than your total collection.

3. "I haven't heard anything in days" (Silent orders mid-processing)
   - Response: Once we count your items, we'll send daily updates showing progress. No news is good news until then.

4. "What does 'tape repair in progress' mean?" (Reason codes)
   - Response: We detected an issue with that tape (broken cassette, mold, etc.). Our team is treating it, and you'll hear from us when it's ready.

**Support team escalation paths:**

- Multiple items in "Still in care" for over 30 days: Escalate to repair team lead
- Zero notifications for a known order: Check if order exists in system (reconciliation issue)
- Unusually high item counts (600+): Verify data quality in intake, may indicate counting error

## Success Metrics

**Track these in your analytics dashboard:**

1. **Notification metrics:**
   - Emails sent per day (trend should be stable)
   - Unique orders notified (should cover 100% of active orders)
   - Digest consolidation rate (should be 1 digest per order per day, not 1 per item)

2. **Engagement metrics:**
   - Email open rate (target: 60%+ for first immediate notification)
   - Digest open rate (target: 40%+ for daily digests)
   - Unsubscribe rate (alert if above 2%)

3. **Data quality metrics:**
   - Duplicate events caught (should be 0 sent duplicates after deduplication)
   - Digest accuracy (spot-check: do totals match the data?)
   - Recovery arcs rendered (count of "good news" messages, should match repair completions)

4. **System health:**
   - Pipeline runtime (should be <5 seconds for 134 events)
   - Typecheck and test pass rate (should be 100% before each deploy)
   - Notification rendering errors (should be 0)

## Questions for the Floor

**Before ship, clarify these with product and operations:**

1. What happens if a customer is mid-digitization when this ships? Do they get a digest for work-in-progress items? (Answer: Yes, with counts.)

2. Should there be a digest on the day an order is marked "ready" and shipped back, or does that milestone replace the digest? (Current: Milestone is immediate, digests continue until ship event.)

3. For families with multiple concurrent orders, should they get separate emails or one consolidated email per day with both orders? (Current: Separate emails per order. Future: Could consolidate by customer_id if desired.)

4. If we discover a corrupt event mid-stream, should the system fail hard or silently skip it? (Current: Hard fail on JSON parse; deduplication is forgiving for event_id only.)

5. Do we have a timezone database for customer-local digest delivery, or will all digests arrive in UTC? (Current: UTC only. Known upgrade: use customer timezone.)

## Rollback Procedure

If critical issues arise:

1. Stop the notification pipeline (`kill <pid>`)
2. Revert to previous commit: `git checkout <previous-commit>`
3. Run tests: `npm test` (must pass 100%)
4. Rerun pipeline: `node src/index.js`
5. Verify digest files are correct before sending
6. If issues persist, use the kill switch (set `NOTIFICATIONS_DISABLED=true`)
7. Post-incident: add test case for the bug that wasn't caught

## Maintenance

**Weekly:**
- Spot-check 2-3 digests by opening HTML files and verifying totals match raw event data
- Review support ticket volume for notification-related issues

**Monthly:**
- Run `npm test && npm run typecheck && npm run lint` to ensure code quality
- Review success metrics dashboard for trends

**Quarterly:**
- Evaluate whether customer-local timezone support is worth implementing
- Assess if xstate library would simplify state machine logic as volume scales
