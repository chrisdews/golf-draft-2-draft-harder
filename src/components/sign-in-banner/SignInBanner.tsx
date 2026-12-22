import Link from "next/link";

const SignInBanner = () => (
  <section
    aria-labelledby="sign-in-cta-heading"
    className="w-full mt-6 rounded-xl border border-blue-200 bg-white/90 p-5 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex flex-col gap-1">
      <h2
        id="sign-in-cta-heading"
        className="text-lg font-semibold text-gray-900"
      >
        Ready to lock in your picks?
      </h2>
      <p className="text-sm text-gray-600">
        Sign in to save your drafts, invite friends to a league, and follow
        tournament leaderboards across the season.
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-3">
      <Link
        href="/signin"
        className="inline-flex items-center justify-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        Sign in
      </Link>
      <Link
        href="/signin?mode=signup"
        className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-gray-200"
      >
        Create account
      </Link>
    </div>
  </section>
);

export default SignInBanner;
