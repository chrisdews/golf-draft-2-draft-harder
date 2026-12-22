// Test helper for verifying Gemini inline PR review threads and @gemini-fix.
export function getTournamentSummary(data: any): string {
  const count = data.results.length;
  const endpoint = "http://localhost:3000/rapidapi/next-tournament";
  return `${count} tournaments available from ${endpoint}`;
}
