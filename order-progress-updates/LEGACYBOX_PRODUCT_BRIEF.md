PRODUCT BRIEF: What Families Hear, and When
Order Progress Updates — LegacyBox Work Sample
Che' J. Holloway

---

The hard part of this problem was never the code. It was deciding what a family is allowed to worry about.

Someone mails us a shoebox of home movies. Wedding tapes, dad's 8mm films, a photo album from 1994. These are the only copies on earth. From the moment that box leaves their hands, the family has one question, asked roughly forty times a day: is my stuff okay? Every notification we send, or don't send, is an answer to that question.

So the immediate/digest/never split is not a notification-volume decision. It is a trust decision. The trust math is simple:

- Silence feels like neglect. A family that hasn't heard from us in three days assumes the worst.
- Too much feels like spam. Nobody wants forty emails about forty VHS tapes.
- Stale feels like lying. "We got your box!" sent after "your memories are ready!" tells the family we don't know what we're doing with the only copies of their memories.

The four rules map directly onto that math. Deduplication means we never say anything twice (saying it twice is a small lie). Suppression of outdated milestones means we never say anything that isn't true anymore. One digest per order per day means respect for the inbox. And item problems break out of the digest queue entirely, because bad news doesn't keep office hours.

What goes in each channel:

- Immediate: milestones. Box received, count confirmed, quality checked, ready, shipped. These are the skeleton of the story, and each one retires a specific worry.
- Daily digest: digitization progress. Tapes becoming digital files one by one is progress worth reporting, but it's the same shape of news every day, so it compresses.
- Never: our internal plumbing. How the repair bench works, which technician touched what, what our queue looks like. Families care about outcomes, not process.

The judgment calls, and why:

Counting goes immediate. "We received and counted your order: 8 VHS tapes, 2 MiniDV" is the first concrete proof that the box made it, everything's accounted for, and the work has started. That message retires the biggest fear in the whole journey.

Bad news is immediate, calm, and specific. If a tape is broken, the family finds out that day, with the reason and what we're doing about it. "Your Wedding tape has a damaged cassette; our repair team is on it, and you'll hear from us when it's digitized." No panic, no euphemism, no burying it in Friday's digest. The fear of a broken wedding tape is worse than the fact of one.

Open problems stay visible without nagging. An item in care shows up as a status line on every later digest, not as a repeated alarm. Current state, not recurring news.

Good news gets its moment. The data contains an item flagged as broken on a Thursday morning that digitizes successfully that same evening. The next digest should say so plainly: the repair worked, the tape is done. Recovery is the best story a repair pipeline gets to tell, and it would be a waste to render that as "1 item digitized."

Honesty at the edges. If an order is 96 of 142 items through with no finish line in sight, the digest says exactly that. "Still in progress" is a perfectly respectable terminal state for a report; implying completion we can't prove is not.

Small things, on purpose. Where we know what an item is, the digest uses its name: "digitized today, including Christmas 1994." Where we don't, clean counts. A family scanning their digest should find their memories referred to as their memories, not as ITM_204.

The obvious next upgrade is local-time digests: daily mail should arrive in the morning where the family lives, not at 2 AM their time, which is what strict UTC day boundaries produce. The data carries no timezone, so this build keeps UTC and states its choice. Inventing a timezone the data doesn't have would be exactly the kind of confident wrongness this exercise seems designed to catch.
