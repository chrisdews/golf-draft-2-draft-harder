import PrimaryButton from "@/components/primary-button/PrimaryButton";
import NextTournament from "@/components/next-tournament/NextTournament";
import NextTournamentAiImage from "@/components/ai-generated-image/NextTournamentAiImage";
import UserDraftsList from "@/components/user-drafts/UserDraftsList";

export const dynamic = "force-dynamic";

export default async function Home() {
  return (
    <div className="flex flex-col items-center gap-6 p-4 max-w-5xl m-auto">
      <div className="w-full">
        <h1 className="text-2xl font-bold mb-2">Next Tournament</h1>
        <div className="flex flex-col-reverse gap-4 w-full sm:flex-row items-start">
          <NextTournament />
          <NextTournamentAiImage />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <PrimaryButton
          path="/create"
          className="bg-blue-600 hover:bg-blue-700 w-32 font-medium"
        >
          CREATE DRAFT
        </PrimaryButton>
        <PrimaryButton
          path="/join"
          className="bg-emerald-600 hover:bg-emerald-700 w-32 font-medium"
        >
          JOIN DRAFT
        </PrimaryButton>
      </div>

      <UserDraftsList />
    </div>
  );
}
