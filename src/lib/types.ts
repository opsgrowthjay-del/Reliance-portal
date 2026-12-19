import type { LeadStatus, QualificationStage } from "./constants";

export type UserRole = "admin" | "client";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId: string | null;
  companyName: string | null;
  companySlug: string | null;
};

export type LeadRecord = {
  id: string;
  company_id: string;
  company_name?: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  zip: string;
  utility_provider: string;
  monthly_bill: string | number | null;
  is_homeowner: boolean | null;
  credit_tier: string;
  credit_notes: string;
  submitted_at: string;
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  ad_id: string;
  creative_hook: string;
  source: string;
  status: LeadStatus;
  qualification_stage: QualificationStage | null;
  verified_monthly_bill: string | number | null;
  roof_shade_fit: string;
  credit_financing_fit: string;
  appointment_date: string | null;
  qualification_notes: string;
  qualification_answers: string[];
  form_owns_home: string;
  form_bill_range: string;
  form_sun_exposure: string;
  form_credit_range: string;
  form_existing_solar: string;
  disqualification_reasons: string[];
  disqualification_notes: string;
  replacement_requested: boolean;
  created_at: string;
  updated_at: string;
};

export type LeadEvent = {
  id: string;
  lead_id: string;
  actor_label: string;
  event_type: string;
  summary: string;
  created_at: string;
};

export type CompanyRecord = {
  id: string;
  name: string;
  slug: string;
  service_area: string;
  webhook_secret: string;
  webhook_rotated_at: string;
  created_at: string;
};
