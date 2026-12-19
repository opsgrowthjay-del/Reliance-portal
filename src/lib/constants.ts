export const QUALIFICATION_STAGES = [
  "Contacted",
  "Appointment Set",
  "Proposal Sent",
  "Closed Won",
] as const;

export const BILL_RANGES = ["Under $100", "$100-150", "$150-250", "$250-350", "$350+"] as const;

export const OWNS_HOME_OPTIONS = ["Yes", "No"] as const;

export const SUN_EXPOSURE_OPTIONS = ["Full sun", "Partial shade", "Mostly shaded", "Not sure"] as const;

export const CREDIT_RANGE_OPTIONS = [
  "Excellent (720+)",
  "Good (680-719)",
  "Fair (640-679)",
  "Below 640",
  "Not sure",
] as const;

export const YES_NO_OPTIONS = ["Yes", "No"] as const;

export const QUALIFICATION_ANSWERS = [
  "Homeowner",
  "Monthly bill qualifies",
  "Roof gets enough sun",
  "Credit qualifies",
  "In service area",
  "No existing solar system",
  "Single-family home",
] as const;

export const DISQUALIFICATION_REASONS = [
  "Not the homeowner",
  "Low energy bill",
  "Mostly shaded roof",
  "Credit didn't qualify",
  "Existing solar system",
  "Mobile home or multi-family",
  "Out of service area",
  "Invalid phone number",
  "No answer / unreachable",
  "Duplicate lead",
  "Didn't submit / wrong person",
  "Other",
] as const;

export const LEGACY_DISQUALIFICATION_REASONS = ["Low credit / didn't qualify", "Shaded / roof issue"] as const;

export const LEAD_STATUSES = ["new", "qualified", "disqualified"] as const;

export const BUSINESS_TIMEZONE = "America/New_York";

export const DEMO_ACCOUNTS = [
  {
    key: "admin",
    role: "admin" as const,
    label: "Lead Reliance Admin",
    email: "admin@leadreliance.demo",
    password: "AdminDemo123!",
    description: "See every installer, webhook, and daily quality report.",
  },
  {
    key: "sunpeak",
    role: "client" as const,
    label: "SunPeak Solar",
    email: "ops@sunpeaksolar.demo",
    password: "ClientDemo123!",
    description: "Arizona installer. Reviews only SunPeak leads.",
  },
  {
    key: "brightharbor",
    role: "client" as const,
    label: "BrightHarbor Energy",
    email: "leads@brightharbor.demo",
    password: "HarborDemo123!",
    description: "Florida installer. Reviews only BrightHarbor leads.",
  },
] as const;

export type QualificationStage = (typeof QUALIFICATION_STAGES)[number];
export type DisqualificationReason = (typeof DISQUALIFICATION_REASONS)[number];
export type QualificationAnswer = (typeof QUALIFICATION_ANSWERS)[number];
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function billRangeFromAmount(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "";
  if (amount < 100) return "Under $100";
  if (amount < 150) return "$100-150";
  if (amount < 250) return "$150-250";
  if (amount < 350) return "$250-350";
  return "$350+";
}

export function creditRangeFromTier(tier: string): string {
  const value = tier.trim().toLowerCase();
  if (!value) return "";
  if (value.includes("excellent") || value.includes("720")) return "Excellent (720+)";
  if (value.includes("good") || value.includes("680")) return "Good (680-719)";
  if (value.includes("fair") || value.includes("640")) return "Fair (640-679)";
  if (value.includes("poor") || value.includes("below") || value.includes("low")) return "Below 640";
  if (CREDIT_RANGE_OPTIONS.includes(tier as (typeof CREDIT_RANGE_OPTIONS)[number])) return tier;
  return "Not sure";
}

export function sunExposureFromText(text: string): string {
  const value = text.trim().toLowerCase();
  if (!value) return "";
  if (value.includes("mostly") || value.includes("heavy") || value.includes("shaded")) return "Mostly shaded";
  if (value.includes("partial") || value.includes("light shade") || value.includes("shade")) return "Partial shade";
  if (value.includes("full") || value.includes("no shade") || value.includes("clear") || value.includes("minimal")) return "Full sun";
  if (SUN_EXPOSURE_OPTIONS.includes(text as (typeof SUN_EXPOSURE_OPTIONS)[number])) return text;
  return "Not sure";
}

export function suggestedQualificationAnswers(form: {
  form_owns_home: string;
  form_bill_range: string;
  form_sun_exposure: string;
  form_credit_range: string;
  form_existing_solar: string;
}): QualificationAnswer[] {
  const answers: QualificationAnswer[] = [];
  if (form.form_owns_home === "Yes") answers.push("Homeowner");
  if (form.form_bill_range && form.form_bill_range !== "Under $100") answers.push("Monthly bill qualifies");
  if (form.form_sun_exposure === "Full sun" || form.form_sun_exposure === "Partial shade") {
    answers.push("Roof gets enough sun");
  }
  if (form.form_credit_range && form.form_credit_range !== "Below 640") answers.push("Credit qualifies");
  if (form.form_existing_solar === "No") answers.push("No existing solar system");
  return answers;
}

export function suggestedDisqualificationReasons(form: {
  form_owns_home: string;
  form_bill_range: string;
  form_sun_exposure: string;
  form_credit_range: string;
  form_existing_solar: string;
}): DisqualificationReason[] {
  const reasons: DisqualificationReason[] = [];
  if (form.form_owns_home === "No") reasons.push("Not the homeowner");
  if (form.form_bill_range === "Under $100") reasons.push("Low energy bill");
  if (form.form_sun_exposure === "Mostly shaded") reasons.push("Mostly shaded roof");
  if (form.form_credit_range === "Below 640") reasons.push("Credit didn't qualify");
  if (form.form_existing_solar === "Yes") reasons.push("Existing solar system");
  return reasons;
}
