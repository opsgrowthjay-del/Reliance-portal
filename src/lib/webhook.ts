import type { InboundLead } from "./leads";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function pick(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function pickNumber(source: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/[^0-9.]/g, ""));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function pickBoolean(source: Record<string, unknown>, keys: string[]): boolean | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["yes", "true", "y", "1", "homeowner"].includes(normalized)) return true;
      if (["no", "false", "n", "0", "renter"].includes(normalized)) return false;
    }
  }
  return null;
}

export function parseInboundPayload(body: unknown): InboundLead {
  const root = asRecord(body);
  const contact = asRecord(root.contact);
  const custom = { ...asRecord(root.customData), ...asRecord(root.custom_fields), ...asRecord(root.customFields) };
  const attribution = { ...asRecord(root.attribution), ...asRecord(root.meta), ...asRecord(root.facebook) };
  const merged = { ...custom, ...attribution, ...contact, ...root };

  const first = pick(merged, ["first_name", "firstName", "First Name"]);
  const last = pick(merged, ["last_name", "lastName", "Last Name"]);
  const fullName =
    pick(merged, ["full_name", "fullName", "name", "Name", "contact_name"]) || `${first} ${last}`.trim();

  if (!fullName) {
    throw new Error("Lead name is required");
  }

  return {
    full_name: fullName.slice(0, 160),
    phone: pick(merged, ["phone", "phone_number", "phoneNumber", "Phone"]).slice(0, 40),
    email: pick(merged, ["email", "Email", "email_address"]).slice(0, 160),
    city: pick(merged, ["city", "City"]).slice(0, 80),
    state: pick(merged, ["state", "State", "region"]).slice(0, 40),
    zip: pick(merged, ["zip", "postal_code", "postalCode", "zip_code", "Zip"]).slice(0, 20),
    utility_provider: pick(merged, ["utility_provider", "utility", "utilityProvider", "electric_utility"]).slice(0, 120),
    monthly_bill: pickNumber(merged, [
      "monthly_bill",
      "monthly_electric_bill",
      "electric_bill",
      "monthlyBill",
      "average_bill",
    ]),
    is_homeowner: pickBoolean(merged, ["is_homeowner", "homeowner", "home_owner", "Homeowner"]),
    credit_tier: pick(merged, ["credit_tier", "credit", "creditTier", "credit_score_range"]).slice(0, 80),
    credit_notes: pick(merged, ["credit_notes", "notes", "message", "comments"]).slice(0, 2000),
    campaign_name: pick(merged, ["campaign_name", "campaign", "utm_campaign", "Campaign Name"]).slice(0, 200),
    adset_name: pick(merged, ["adset_name", "ad_set_name", "adset", "ad_set", "Ad Set Name"]).slice(0, 200),
    ad_name: pick(merged, ["ad_name", "ad", "Ad Name"]).slice(0, 200),
    ad_id: pick(merged, ["ad_id", "adId", "facebook_ad_id"]).slice(0, 80),
    creative_hook: pick(merged, ["creative_hook", "hook", "ad_hook", "primary_text"]).slice(0, 500),
    source: pick(merged, ["source", "utm_source", "lead_source", "platform"]).slice(0, 80) || "webhook",
    submitted_at: pick(merged, ["submitted_at", "created_at", "timestamp", "date_created"]) || undefined,
  };
}

export const SAMPLE_GHL_PAYLOAD = {
  full_name: "Jordan Hale",
  first_name: "Jordan",
  last_name: "Hale",
  phone: "4805550108",
  email: "jordan.hale@example.com",
  city: "Mesa",
  state: "AZ",
  postal_code: "85204",
  utility_provider: "SRP",
  monthly_electric_bill: 264,
  homeowner: "yes",
  credit_tier: "Good",
  notes: "Wants a battery quote before monsoon season.",
  campaign_name: "AZ Summer Bill Relief",
  adset_name: "Phoenix Homeowners 40-70",
  ad_name: "Hook Lower SRP Bill",
  ad_id: "12021088011",
  creative_hook: "Your SRP bill does not have to stay this high",
  source: "facebook",
};

export const SAMPLE_FL_PAYLOAD = {
  full_name: "Jordan Hale",
  first_name: "Jordan",
  last_name: "Hale",
  phone: "8135550108",
  email: "jordan.hale@example.com",
  city: "Tampa",
  state: "FL",
  postal_code: "33609",
  utility_provider: "TECO",
  monthly_electric_bill: 248,
  homeowner: "yes",
  credit_tier: "Good",
  notes: "Wants solar plus battery before hurricane season.",
  campaign_name: "FL Hurricane Ready Solar",
  adset_name: "Tampa Homeowners",
  ad_name: "Hook FPL Bill Shock",
  ad_id: "12033044011",
  creative_hook: "Cut the TECO bill and keep the fridge on after the storm",
  source: "facebook",
};

export function samplePayloadForSlug(slug: string) {
  return slug.includes("brightharbor") || slug.includes("florida") ? SAMPLE_FL_PAYLOAD : SAMPLE_GHL_PAYLOAD;
}
