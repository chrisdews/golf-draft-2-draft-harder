# PR Review Instructions

These instructions live at the root of the default branch (`review.md`).
Every Gemini PR review reads this file **from the PR's target (base) branch**, so a PR that edits `review.md` is still reviewed under the previous version.

## Project Context
- **Framework:** Next.js 13.4 (App Router), React 18, TypeScript 5.1, Tailwind CSS 3.3
- **State:** Redux Toolkit (`src/store/`)
- **API Routes:** `src/app/rapidapi/*` (uses `NEXT_PUBLIC_API_KEY`), `src/app/openai/route.ts` (uses `OPENAI_API_KEY`)
- **Runtime:** Node 24

## What to Focus On
1. **Correctness & error handling**
   - API routes should validate required env vars, check `res.ok`, and guard against missing/empty upstream fields before indexing or calling `.length`.
   - Flag hardcoded `http://localhost:3000` URLs in Server Components or code that will break outside local dev.
   - Check client/server boundary mistakes (`"use client"`, `process.env` leaks of server-only secrets like `OPENAI_API_KEY`).
2. **Security**
   - Never expose server-only API keys via `NEXT_PUBLIC_*` or client components.
   - Flag unvalidated request parameters passed to upstream URLs or prompts.
3. **Types & maintainability**
   - Flag `any` when a clear type exists or can be reused from `src/types/`.
   - Keep changes focused on the PR goal; avoid unrelated refactors.
4. **Performance & Next.js conventions**
   - Note accidental caching pitfalls in App Router `fetch` calls and unused imports/state.

## Output Format
- Start with a 1-2 sentence summary.
- List findings grouped by severity (**High**, **Medium**, **Low**) with file paths and line numbers.
- If there are no actionable issues, say so clearly and briefly.
- Only suggest changes; never claim to have pushed commits or edited files.
