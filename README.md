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

## AI PR Review (Google AI / Gemini)

This repo includes a read-only GitHub Actions PR review setup ([`.github/workflows/gemini-review.yml`](.github/workflows/gemini-review.yml)) powered by [`google-github-actions/run-gemini-cli`](https://github.com/google-github-actions/run-gemini-cli):

- **Triggers:** Opening, reopening, or marking a PR ready for review (drafts are ignored). Comment `@gemini-review` on a PR to pull it into a thread (read-only suggestions only).
- **Read-only by design:** Uses `contents: read` / `pull-requests: write` with `persist-credentials: false` — it can comment, never push.
- **Review rules:** Edit [`review.md`](review.md) on the default branch. Reviews always read `review.md`, [`.github/gemini/config.json`](.github/gemini/config.json), and [`.github/gemini/prompts/review.md`](.github/gemini/prompts/review.md) from the PR's **target (base) branch**.
- **Branch-based config:** Branches named `<TICKET>-<slug>` can override `model` and `prompt` under `teams` in `.github/gemini/config.json`.

### One-time GitHub Setup
1. Create a Gemini API key in Google AI Studio.
2. Add it in GitHub under **Settings → Secrets and variables → Actions → Repository secrets** as `GEMINI_API_KEY`.
3. *(Optional)* Set a repository variable `GEMINI_MODEL` to override the default model (`gemini-2.5-pro`) without editing files.
4. *(Optional, enterprise)* Uncomment the Vertex AI / Workload Identity Federation block in `.github/workflows/gemini-review.yml` to route calls through Google Cloud Vertex AI instead of an API key.

## Automated Issue-to-PR Pipeline

You can create GitHub Issues and tag them to have Gemini CLI automatically implement the change, verify lint/typecheck/build, and open a ready-for-review PR:

- [`.github/workflows/ai-issue-to-pr.yml`](.github/workflows/ai-issue-to-pr.yml) — thin caller importing the shared reusable workflow from [`chrisdews/ci-workflows`](https://github.com/chrisdews/ci-workflows/blob/main/.github/workflows/ai-issue-to-pr.yml) (triggers when `ai-ready` is applied, or manually via **Actions → AI Issue to PR → Run workflow**).
- **AI Task (Auto-PR) Issue Form** — inherited automatically from [`chrisdews/.github`](https://github.com/chrisdews/.github) so any repo under `chrisdews` gets the ticket form without duplicating files.

### Ticket Lifecycle
1. Open a new GitHub Issue (using the **AI Task (Auto-PR)** form or a blank issue).
2. Add the **`ai-ready`** label when you want Gemini to start.
3. The workflow swaps labels automatically:
   - `ai-ready` → `ai-in-progress` while Gemini implements and verifies (`npm run lint`, `npx tsc --noEmit`, `npm test --if-present`, `npm run build`).
   - `ai-in-progress` → `ai-pr-open` once a ready-for-review PR targeting `master` is opened (`Closes #<issue>`).
   - `ai-in-progress` → `ai-failed` if verification fails or no changes are made (clarify the issue and re-apply `ai-ready` to retry).

### One-time Setup for Auto-PRs
1. **Merge into `master`:** GitHub only activates Issue Forms and `issues: [labeled]` workflows from the default branch.
2. **Create the `ai-ready` label** once in GitHub (**Issues → Labels → New label**, name `ai-ready`). The workflow auto-creates the status labels (`ai-task`, `ai-in-progress`, `ai-pr-open`, `ai-failed`) on first run.
3. **Allow Actions to open PRs:** Under **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests**.
4. **Auto-trigger CI & Gemini PR Review on AI PRs (recommended):** PRs created with the default `GITHUB_TOKEN` do not trigger other workflows. Create a fine-grained Personal Access Token scoped to this repo with **Contents**, **Issues**, and **Pull requests** set to *Read and write*, and save it as a repository secret named `AI_PR_TOKEN`.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
