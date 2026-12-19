export const QUALIFICATION_STAGES = [
  "Contacted",
  "Appointment Set",
  "Proposal Sent",
  "Closed Won",
] as const;

export const DISQUALIFICATION_REASONS = [
  "Invalid phone number",
  "Not the homeowner",
  "Out of service area",
  "Low credit / didn't qualify",
  "No answer / unreachable",
  "Duplicate lead",
  "Didn't submit / wrong person",
  "Shaded / roof issue",
  "Other",
] as const;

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
export type LeadStatus = (typeof LEAD_STATUSES)[number];
