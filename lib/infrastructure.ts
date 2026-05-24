/** Map connection / schema errors to a user-facing dev hint. */
export function getInfrastructureErrorMessage(error: unknown): string | null {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (lower.includes("does not exist") && lower.includes("relation")) {
    return "Database tables are missing. Run: npm run db:migrate && npm run db:seed";
  }

  if (
    lower.includes("econnrefused") ||
    lower.includes("connect timeout") ||
    lower.includes("connection terminated") ||
    lower.includes("postgres unreachable")
  ) {
    return "Database is not running. Start Docker, then run: docker compose up -d";
  }

  return null;
}
