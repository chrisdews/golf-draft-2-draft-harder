import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6 text-gray-800">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="text-sm text-gray-600">
        Authentication is coming soon. Once enabled, you&apos;ll be able to save
        your drafts, manage leagues, and track picks with friends.
      </p>
      <Link
        href="/"
        className="inline-flex w-fit items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300"
      >
        Back to home
      </Link>
    </main>
  );
}
