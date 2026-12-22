This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## AI PR Review & CI

CI and read-only Gemini PR review are imported from the shared [`chrisdews/ci-workflows`](https://github.com/chrisdews/ci-workflows) repository:

- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — calls the shared Node 24 CI workflow (`lint`, `tsc --noEmit`, `npm test --if-present`, `build`).
- [`.github/workflows/gemini-review.yml`](.github/workflows/gemini-review.yml) — calls the shared read-only Gemini PR review workflow (triggers on `opened`, `reopened`, `ready_for_review`, `synchronize`, skipping drafts; comment `@gemini-review` to reply in a thread).
- [`review.md`](review.md) — repo-specific review instructions read from the PR's **target (base) branch** (overrides the shared prompt in `ci-workflows`).

### One-time GitHub Setup
1. Add `GEMINI_API_KEY` under **Settings → Secrets and variables → Actions → Repository secrets**.
2. *(Optional)* Set a repository variable `GEMINI_MODEL` to override the shared default model.
3. In your `master` branch ruleset, require these checks:
   - `ci / CI (Lint, Typecheck & Build)`
   - `review / Automated PR Review`

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
