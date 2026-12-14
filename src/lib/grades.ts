export const MIN_SCORE = 0;
export const MAX_SCORE = 100;

export type Classification = "Distinction" | "Merit" | "Pass" | "Fail";

export function classify(score: number): Classification {
  if (score >= 70) return "Distinction";
  if (score >= 60) return "Merit";
  if (score >= 40) return "Pass";
  return "Fail";
}
