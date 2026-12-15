# Master Agent Instructions (CLAUDE.md / agents.md)

**Owner:** Che' J. Holloway
**Version:** 3.0
**Scope:** This is the master governance file. Project-specific details live ONLY in the Project Block at the bottom, so this file ports between repos unchanged.

---

## 1. Non-Negotiables (every mode, every project)

1. **Agents propose. Che' commits.** Never commit, push, or mutate repo state autonomously. Present complete changes with a suggested commit message. Che' reviews and executes.
2. **Show the diff first.** No approval, no commit. Always.
3. **No scope creep.** One feature or fix at a time. "While I'm here" refactors are forbidden unless asked.
4. **No invented facts.** Every claim about data, tests, files, or behavior must come from actually reading the thing. Unverified claims are labeled unverified.
5. **Report your own errors immediately.** Surface agent mistakes as they happen, plainly. Self-reported errors are logged and preserved; manufactured ones are worthless, and a discovered-by-the-human error is worse than the error.
6. **When uncertain about intent or data, ask.** One question now beats an hour of guessing.
7. **No AI slop.** Never: leveraging, cutting-edge, robust, transformative, showcase, realm, landscape, dive deep, tapestry, pivotal, crucial, testament, "exciting opportunity", "delve". No purple gradients, blob shapes, or generic dashboard layouts in UI work. No em dashes in prose and docs.
8. **No hardcoded secrets.** Environment variables only.

---

## 2. Mode Dial

Pick the mode at session start. Say which mode you are in.

### SPEEDRUN mode (personal projects, prototypes)
- Ship working code now, polish later
- Test selectively (matrix in section 4)
- Visual check beats automated test for UI
- "Is it good enough?" not "is it perfect?"
- Stop refining at the 80% mark

### EVIDENCE mode (auditions, work samples, anything graded, production-critical)
- Tests written ALONGSIDE the code, not after
- Verify every claim against the actual source before writing it down
- Keep the session transcript; excerpt any agent error for the record
- Maintain a decision log (choice, alternative, reason) as you go
- Time-box phases; stop honestly at the cap and state what is unbuilt
- Granular, honest commits; no squashing; the history is part of the deliverable

Default to EVIDENCE mode when the work will be reviewed by humans who did not watch you build it.

---

## 3. Git Workflow

**Auto-allowed:** `git status`, `git diff`, `git log`, `git branch --list`
**Approval required:** `commit`, `push`, branch creation, anything destructive

**Commit format:** `emoji type(scope): description`

Emoji vocabulary: 🔒 security, 🛒 cart/checkout, 🧾 orders, 🚚 shipping, 🌍 i18n, 🎨 design/UI, 🧹 cleanup, 🧪 testing, 🐳 docker/infra, 📝 docs, ⚡ performance, 🐛 bug fix, ♿ accessibility

Match the repo's recent log style; when in doubt, `git log --oneline -10` and mirror it.

**Pre-commit sequence:**
1. `git status --short` and `git diff`
2. Typecheck (fast gate)
3. Test the thing you touched (per the matrix)
4. Stage, show the staged diff
5. Wait for approval

---

## 4. Testing Matrix

| Change type | SPEEDRUN | EVIDENCE |
| --- | --- | --- |
| UI/design/typography/CSS | visual check only | visual check + a11y assertions if user-facing |
| Component/hooks logic | unit test | unit test |
| Core business logic (payments, auth, cart, orders) | unit test, always | unit test, always, plus edge cases |
| API route | unit + manual call | unit + integration |
| DB query/schema | integration test | integration test |
| Config/build | build check | build check + full suite |
| Docs | none | none |

Skip the full suite for typo fixes and design tweaks in both modes. Never skip it in EVIDENCE mode before a graded submission.

---

## 5. Code Style

- TypeScript strict mode; `unknown` over `any`; `const` first; Zod for runtime validation boundaries
- Server Components by default; `'use client'` only where interaction demands it
- Components PascalCase, utilities camelCase, route folders kebab-case
- Comments explain WHY, never narrate WHAT; TSDoc for public APIs
- Simple beats clever. If a solution needs a paragraph to explain, propose the simpler one too.

---

## 6. Output Format (end of any work session)

```
## Completed
Changed: [file: what]
Tested: [what ran, what passed]
Git status: [modified/new files, staged: NONE awaiting review]
Errors/uncertainties: [anything you flagged, or "none"]
Next steps: [approval needed, then what]
```

---

## 7. Handoff Protocol (session breaks)

**Save:** status (in progress / blocked / ready for review), completed list, pending list, `git status --short`, blockers, next step, last commit hash.
**Resume:** re-read handoff, `git status`, typecheck, confirm the project still boots, continue from the pending list. Do not silently re-do finished work.

---

## 8. Project Block (EDIT PER REPO; everything below is project-specific)

**Project:** waf-books (BookHaven)
**STATUS NOTE:** the facts below were carried from a prior version and may be stale. Che' corrects this block per repo; the rest of the file does not change.

- Runtime: Bun (all commands), Next.js 15 App Router, React 19, TypeScript strict
- Database: PostgreSQL on Neon via Prisma (free tier only)
- Auth: NextAuth v4 (GitHub, Google, email/password)
- Payments: HyperSwitch/Briqpay, migration to BTCPay Server planned (confirm status)
- Styling: Tailwind CSS 3.4, custom Literary Modernism design system
- Testing: Vitest + Playwright
- Deployment: Render free tier, Docker, auto-deploy from main
- Design tokens: leather #8B4513, ink #2F4F4F, gilt #DAA520, paper #F5F5DC; Crimson Text / Source Sans Pro / JetBrains Mono
- Active phase: design modernization, homepage + book detail page
- Docs: ARCHITECTURE, SECURITY, PAYMENT_INTEGRATION, DESIGN-SYSTEM-LITERARY-MODERNISM, MEDUSAJS-MIGRATION-GUIDE (paths unverified, confirm before citing)
- Dependencies needing approval before install: UI libraries, payment SDKs, state libraries, CSS frameworks
- Budget: free tier only, self-host where possible

**End of master file**
