# Code Quality & Linting with Biome

This project uses **Biome** for unified formatting and linting. Biome catches style issues, unused code, and type problems in a single tool.

## Why Biome?

After integrating TypeScript, we discovered smart quotes (`'` instead of `'`) breaking the build silently. A linter catches this automatically:

```typescript
// ❌ Smart quote breaks esbuild
const msg = 'We've counted your items';

// ✓ Biome auto-fixes to ASCII
const msg = "We've counted your items";
```

Biome also enforces:
- Double quotes (ASCII only, no smart quotes)
- Trailing commas in ES5-compatible style
- No unused imports
- `const` by default (no `var`)
- Semicolon-free style (optional, enforced)
- Max line width 100 chars

## Usage

### Check (read-only)
```bash
npm run lint:check    # Report violations only
```

### Fix (write changes)
```bash
npm run lint          # Lint + auto-fix all issues
npm run format        # Format only (no linting rules)
```

### Pre-commit Hook (Optional)

To prevent commits with linting issues, install the hook:

```bash
# Copy the pre-commit script to git hooks
cp .githooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit

# Or configure git to use the hooks directory
git config core.hooksPath .githooks
```

Then every `git commit` will run Biome on staged files. If linting fails, fix with:
```bash
npm run lint
git add .
git commit
```

### CI Integration

In a CI/CD pipeline, run:
```bash
npm run lint:check    # Fail if linting violations found
npm test              # Run tests
```

## Configuration (biome.json)

Key settings:
- **quoteStyle**: `"double"` (ASCII quotes only, never smart quotes)
- **lineWidth**: 100 (matches TypeScript max)
- **indentSize**: 2 (consistent with package.json)
- **rules**: Recommended rules + strictness for style/correctness/suspicious categories
- **ignore**: node_modules, dist, output, compiled .js files

## Known Suppressions

None currently. All files pass linting.

## Smart Quote Recovery

If you paste code from Word, Slack, or other rich-text sources:

```bash
npm run lint    # Biome will auto-convert smart quotes to ASCII
git diff        # Review changes
git add .
git commit
```

## References

- [Biome docs](https://biomejs.dev/)
- [AngularJS commit format](https://github.com/angular/angular.js/blob/master/DEVELOPERS.md#commit) (enforced in commit hook)
