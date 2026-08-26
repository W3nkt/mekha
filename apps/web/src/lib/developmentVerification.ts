type DevelopmentVerificationInput = {
  businessName: string;
  businessNameLao?: string | null;
  verifiedAt?: string | null;
};

const DEMO_VERIFIED_AT = "2026-08-26T08:00:00.000Z";

export function developmentVerifiedAt({
  businessName,
  businessNameLao,
  verifiedAt,
}: DevelopmentVerificationInput) {
  if (verifiedAt) return verifiedAt;
  if (!import.meta.env.DEV) return null;

  const searchableName = `${businessName} ${businessNameLao ?? ""}`.toLowerCase();
  return searchableName.includes("bitdoinstore") ? DEMO_VERIFIED_AT : null;
}
