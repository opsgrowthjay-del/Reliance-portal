import { DEMO_ACCOUNTS } from "./constants";
import { newId, newWebhookSecret, randomToken } from "./crypto";
import { query } from "./db";
import { hashPassword, verifyPassword } from "./password";

type SeedLead = {
  company: "sunpeak" | "brightharbor";
  daysAgo: number;
  hour: number;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  zip: string;
  utility: string;
  bill: number;
  homeowner: boolean;
  creditTier: string;
  creditNotes: string;
  campaign: string;
  adset: string;
  ad: string;
  adId: string;
  hook: string;
  source: string;
  status: "new" | "qualified" | "disqualified";
  stage?: "Contacted" | "Appointment Set" | "Proposal Sent" | "Closed Won";
  verifiedBill?: number;
  roof?: string;
  creditFit?: string;
  appointmentInDays?: number;
  notes?: string;
  reasons?: string[];
  dqNotes?: string;
  replacement?: boolean;
};

const SEED_LEADS: SeedLead[] = [
  {
    company: "sunpeak",
    daysAgo: 0,
    hour: 14,
    fullName: "Marisol Vega",
    phone: "4805550142",
    email: "marisol.vega@example.com",
    city: "Mesa",
    state: "AZ",
    zip: "85201",
    utility: "SRP",
    bill: 286,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Homeowner, wants battery quote this week.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Lower SRP Bill",
    adId: "12021088011",
    hook: "Your SRP bill does not have to stay this high",
    source: "facebook",
    status: "new",
  },
  {
    company: "sunpeak",
    daysAgo: 0,
    hour: 16,
    fullName: "Chris Lang",
    phone: "6025550198",
    email: "chris.lang@example.com",
    city: "Phoenix",
    state: "AZ",
    zip: "85016",
    utility: "APS",
    bill: 241,
    homeowner: true,
    creditTier: "Excellent",
    creditNotes: "Asked about cash vs loan.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Own Your Power",
    adId: "12021088018",
    hook: "Own the power on your roof before summer rates climb",
    source: "instagram",
    status: "new",
  },
  {
    company: "sunpeak",
    daysAgo: 1,
    hour: 11,
    fullName: "Denise Harper",
    phone: "4805550177",
    email: "denise.harper@example.com",
    city: "Gilbert",
    state: "AZ",
    zip: "85234",
    utility: "SRP",
    bill: 312,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Two EVs, high summer usage.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Lower SRP Bill",
    adId: "12021088011",
    hook: "Your SRP bill does not have to stay this high",
    source: "facebook",
    status: "qualified",
    stage: "Appointment Set",
    verifiedBill: 318,
    roof: "South-facing tile, light shade after 4pm",
    creditFit: "680+ and employed, loan eligible",
    appointmentInDays: 2,
    notes: "Confirmed homeowner. Appointment Thursday 5:30pm with spouse present.",
  },
  {
    company: "sunpeak",
    daysAgo: 1,
    hour: 18,
    fullName: "Owen Patel",
    phone: "6235550133",
    email: "owen.patel@example.com",
    city: "Glendale",
    state: "AZ",
    zip: "85308",
    utility: "APS",
    bill: 198,
    homeowner: true,
    creditTier: "Fair",
    creditNotes: "Wants monthly payment under current bill.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Own Your Power",
    adId: "12021088018",
    hook: "Own the power on your roof before summer rates climb",
    source: "facebook",
    status: "qualified",
    stage: "Contacted",
    verifiedBill: 205,
    roof: "Composite, minimal shade",
    creditFit: "Fair credit, needs co-borrower check",
    notes: "Reached Owen. Sending usage history tonight.",
  },
  {
    company: "sunpeak",
    daysAgo: 2,
    hour: 10,
    fullName: "Priya Shah",
    phone: "4805550119",
    email: "priya.shah@example.com",
    city: "Chandler",
    state: "AZ",
    zip: "85224",
    utility: "SRP",
    bill: 354,
    homeowner: true,
    creditTier: "Excellent",
    creditNotes: "Ready to review proposal.",
    campaign: "AZ Battery Backup Retarget",
    adset: "Site Visitors 7d",
    ad: "Hook Storm Season Battery",
    adId: "12021088102",
    hook: "Keep the house on when the monsoon knocks the grid out",
    source: "instagram",
    status: "qualified",
    stage: "Proposal Sent",
    verifiedBill: 349,
    roof: "Tile, no shade, 8.4 kW fit",
    creditFit: "Cash buyer, excellent credit",
    notes: "Proposal sent for 8.4 kW plus one battery. Follow up Monday.",
  },
  {
    company: "sunpeak",
    daysAgo: 3,
    hour: 15,
    fullName: "Luis Romero",
    phone: "6025550164",
    email: "luis.romero@example.com",
    city: "Phoenix",
    state: "AZ",
    zip: "85044",
    utility: "APS",
    bill: 267,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Closed after site survey.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Lower SRP Bill",
    adId: "12021088011",
    hook: "Your SRP bill does not have to stay this high",
    source: "facebook",
    status: "qualified",
    stage: "Closed Won",
    verifiedBill: 271,
    roof: "Good south roof, HOA approved",
    creditFit: "Approved for 25-year loan",
    notes: "Contract signed. Install window in three weeks.",
  },
  {
    company: "sunpeak",
    daysAgo: 2,
    hour: 13,
    fullName: "Kayla Brooks",
    phone: "4805550100",
    email: "kayla.b@example.com",
    city: "Tempe",
    state: "AZ",
    zip: "85281",
    utility: "SRP",
    bill: 176,
    homeowner: false,
    creditTier: "Unknown",
    creditNotes: "Form said renter.",
    campaign: "AZ Summer Bill Relief",
    adset: "Mesa Broad Interest",
    ad: "Hook Free Solar Quote",
    adId: "12021088044",
    hook: "See if your roof qualifies for a free solar quote",
    source: "facebook",
    status: "disqualified",
    reasons: ["Not the homeowner"],
    dqNotes: "Kayla rents the Tempe condo. Landlord is not interested.",
  },
  {
    company: "sunpeak",
    daysAgo: 3,
    hour: 9,
    fullName: "Unknown Caller",
    phone: "4805550000",
    email: "lead.az@example.com",
    city: "Mesa",
    state: "AZ",
    zip: "85204",
    utility: "SRP",
    bill: 220,
    homeowner: true,
    creditTier: "Unknown",
    creditNotes: "",
    campaign: "AZ Summer Bill Relief",
    adset: "Mesa Broad Interest",
    ad: "Hook Free Solar Quote",
    adId: "12021088044",
    hook: "See if your roof qualifies for a free solar quote",
    source: "facebook",
    status: "disqualified",
    reasons: ["Invalid phone number"],
    dqNotes: "Number disconnected on first and second dial. Replacement review requested.",
    replacement: true,
  },
  {
    company: "sunpeak",
    daysAgo: 4,
    hour: 12,
    fullName: "Hannah Cole",
    phone: "9285550188",
    email: "hannah.cole@example.com",
    city: "Flagstaff",
    state: "AZ",
    zip: "86001",
    utility: "APS",
    bill: 189,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Outside Phoenix metro.",
    campaign: "AZ Summer Bill Relief",
    adset: "Mesa Broad Interest",
    ad: "Hook Free Solar Quote",
    adId: "12021088044",
    hook: "See if your roof qualifies for a free solar quote",
    source: "instagram",
    status: "disqualified",
    reasons: ["Out of service area"],
    dqNotes: "SunPeak does not install in Flagstaff. Lead is a homeowner but out of area.",
  },
  {
    company: "sunpeak",
    daysAgo: 4,
    hour: 17,
    fullName: "Brett Nguyen",
    phone: "6025550121",
    email: "brett.nguyen@example.com",
    city: "Phoenix",
    state: "AZ",
    zip: "85032",
    utility: "APS",
    bill: 233,
    homeowner: true,
    creditTier: "Poor",
    creditNotes: "Self-reported recent collections.",
    campaign: "AZ Battery Backup Retarget",
    adset: "Site Visitors 7d",
    ad: "Hook Storm Season Battery",
    adId: "12021088102",
    hook: "Keep the house on when the monsoon knocks the grid out",
    source: "facebook",
    status: "disqualified",
    reasons: ["Credit didn't qualify"],
    dqNotes: "Credit pull declined. Not a cash buyer.",
  },
  {
    company: "sunpeak",
    daysAgo: 5,
    hour: 11,
    fullName: "Sofia Alvarez",
    phone: "4805550155",
    email: "sofia.alvarez@example.com",
    city: "Scottsdale",
    state: "AZ",
    zip: "85251",
    utility: "SRP",
    bill: 298,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Did not pick up.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Own Your Power",
    adId: "12021088018",
    hook: "Own the power on your roof before summer rates climb",
    source: "facebook",
    status: "disqualified",
    reasons: ["No answer / unreachable"],
    dqNotes: "Five attempts over two days, voicemail full, no text reply.",
  },
  {
    company: "sunpeak",
    daysAgo: 5,
    hour: 19,
    fullName: "Marisol Vega",
    phone: "4805550142",
    email: "marisol.vega@example.com",
    city: "Mesa",
    state: "AZ",
    zip: "85201",
    utility: "SRP",
    bill: 286,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Second submit from same household.",
    campaign: "AZ Summer Bill Relief",
    adset: "Mesa Broad Interest",
    ad: "Hook Free Solar Quote",
    adId: "12021088044",
    hook: "See if your roof qualifies for a free solar quote",
    source: "facebook",
    status: "disqualified",
    reasons: ["Duplicate lead"],
    dqNotes: "Same phone and address as the Mesa lead already in the queue.",
  },
  {
    company: "sunpeak",
    daysAgo: 6,
    hour: 14,
    fullName: "Grant Ellis",
    phone: "6235550190",
    email: "grant.ellis@example.com",
    city: "Peoria",
    state: "AZ",
    zip: "85382",
    utility: "APS",
    bill: 154,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Heavy tree cover.",
    campaign: "AZ Battery Backup Retarget",
    adset: "Site Visitors 7d",
    ad: "Hook Storm Season Battery",
    adId: "12021088102",
    hook: "Keep the house on when the monsoon knocks the grid out",
    source: "instagram",
    status: "disqualified",
    reasons: ["Mostly shaded roof"],
    dqNotes: "Mature palo verde covers most of the south roof. Not a fit without tree removal.",
    replacement: true,
  },
  {
    company: "sunpeak",
    daysAgo: 6,
    hour: 8,
    fullName: "Nina Brooks",
    phone: "4805550181",
    email: "nina.brooks@example.com",
    city: "Mesa",
    state: "AZ",
    zip: "85207",
    utility: "SRP",
    bill: 261,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Submitted overnight.",
    campaign: "AZ Summer Bill Relief",
    adset: "Phoenix Homeowners 40-70",
    ad: "Hook Lower SRP Bill",
    adId: "12021088011",
    hook: "Your SRP bill does not have to stay this high",
    source: "facebook",
    status: "new",
  },
  {
    company: "brightharbor",
    daysAgo: 0,
    hour: 13,
    fullName: "Alicia Grant",
    phone: "8135550148",
    email: "alicia.grant@example.com",
    city: "Tampa",
    state: "FL",
    zip: "33609",
    utility: "TECO",
    bill: 274,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Wants hurricane backup options.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook FPL Bill Shock",
    adId: "12033044011",
    hook: "Cut the TECO bill and keep the fridge on after the storm",
    source: "facebook",
    status: "new",
  },
  {
    company: "brightharbor",
    daysAgo: 0,
    hour: 17,
    fullName: "Marcus Hill",
    phone: "4075550162",
    email: "marcus.hill@example.com",
    city: "Orlando",
    state: "FL",
    zip: "32803",
    utility: "Duke Energy Florida",
    bill: 229,
    homeowner: true,
    creditTier: "Fair",
    creditNotes: "Asked about $0 down.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Florida Lookalike",
    ad: "Hook $0 Down Solar",
    adId: "12033044055",
    hook: "Florida homeowners can start solar with $0 down",
    source: "instagram",
    status: "new",
  },
  {
    company: "brightharbor",
    daysAgo: 1,
    hour: 10,
    fullName: "Elena Ruiz",
    phone: "8135550173",
    email: "elena.ruiz@example.com",
    city: "Brandon",
    state: "FL",
    zip: "33511",
    utility: "TECO",
    bill: 301,
    homeowner: true,
    creditTier: "Excellent",
    creditNotes: "Pool pump and AC drive the bill.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook Backup Power",
    adId: "12033044019",
    hook: "Solar plus battery for the next named storm",
    source: "facebook",
    status: "qualified",
    stage: "Appointment Set",
    verifiedBill: 296,
    roof: "Shingle, west shade from oak after 3pm",
    creditFit: "Excellent credit, prefers cash",
    appointmentInDays: 1,
    notes: "Elena confirmed homeowner. Site visit Friday 10am.",
  },
  {
    company: "brightharbor",
    daysAgo: 2,
    hour: 16,
    fullName: "Jamal Wright",
    phone: "9045550137",
    email: "jamal.wright@example.com",
    city: "Jacksonville",
    state: "FL",
    zip: "32207",
    utility: "JEA",
    bill: 248,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Comparing two quotes.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook FPL Bill Shock",
    adId: "12033044011",
    hook: "Cut the TECO bill and keep the fridge on after the storm",
    source: "facebook",
    status: "qualified",
    stage: "Contacted",
    verifiedBill: 252,
    roof: "Metal roof, strong sun",
    creditFit: "Good credit, loan likely",
    notes: "Reached Jamal. Sending production estimate tonight.",
  },
  {
    company: "brightharbor",
    daysAgo: 3,
    hour: 12,
    fullName: "Paula Kim",
    phone: "4075550184",
    email: "paula.kim@example.com",
    city: "Winter Park",
    state: "FL",
    zip: "32789",
    utility: "Duke Energy Florida",
    bill: 333,
    homeowner: true,
    creditTier: "Excellent",
    creditNotes: "Proposal under review.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook Backup Power",
    adId: "12033044019",
    hook: "Solar plus battery for the next named storm",
    source: "instagram",
    status: "qualified",
    stage: "Proposal Sent",
    verifiedBill: 340,
    roof: "Tile, clear south face",
    creditFit: "Cash buyer",
    notes: "Proposal sent for 9.1 kW and two batteries.",
  },
  {
    company: "brightharbor",
    daysAgo: 4,
    hour: 15,
    fullName: "Robert Hale",
    phone: "8135550112",
    email: "robert.hale@example.com",
    city: "Tampa",
    state: "FL",
    zip: "33647",
    utility: "TECO",
    bill: 288,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Signed after HOA approval.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook FPL Bill Shock",
    adId: "12033044011",
    hook: "Cut the TECO bill and keep the fridge on after the storm",
    source: "facebook",
    status: "qualified",
    stage: "Closed Won",
    verifiedBill: 284,
    roof: "Good shingle roof",
    creditFit: "Approved",
    notes: "Closed won. Install scheduled next month.",
  },
  {
    company: "brightharbor",
    daysAgo: 1,
    hour: 19,
    fullName: "Casey Dunn",
    phone: "8135550199",
    email: "casey.dunn@example.com",
    city: "Tampa",
    state: "FL",
    zip: "33606",
    utility: "TECO",
    bill: 165,
    homeowner: false,
    creditTier: "Unknown",
    creditNotes: "Apartment lead.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Florida Lookalike",
    ad: "Hook $0 Down Solar",
    adId: "12033044055",
    hook: "Florida homeowners can start solar with $0 down",
    source: "facebook",
    status: "disqualified",
    reasons: ["Not the homeowner"],
    dqNotes: "Casey rents a downtown apartment. The $0 down creative is pulling renters.",
  },
  {
    company: "brightharbor",
    daysAgo: 2,
    hour: 9,
    fullName: "Test Form",
    phone: "1111111111",
    email: "nobody@example.com",
    city: "Orlando",
    state: "FL",
    zip: "32801",
    utility: "Duke Energy Florida",
    bill: 190,
    homeowner: true,
    creditTier: "Unknown",
    creditNotes: "",
    campaign: "FL Hurricane Ready Solar",
    adset: "Florida Lookalike",
    ad: "Hook $0 Down Solar",
    adId: "12033044055",
    hook: "Florida homeowners can start solar with $0 down",
    source: "instagram",
    status: "disqualified",
    reasons: ["Invalid phone number", "Didn't submit / wrong person"],
    dqNotes: "Placeholder phone and the person who answered said they never filled a form.",
    replacement: true,
  },
  {
    company: "brightharbor",
    daysAgo: 3,
    hour: 18,
    fullName: "Megan Foster",
    phone: "8505550126",
    email: "megan.foster@example.com",
    city: "Tallahassee",
    state: "FL",
    zip: "32301",
    utility: "City of Tallahassee",
    bill: 210,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Outside BrightHarbor counties.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Florida Lookalike",
    ad: "Hook $0 Down Solar",
    adId: "12033044055",
    hook: "Florida homeowners can start solar with $0 down",
    source: "facebook",
    status: "disqualified",
    reasons: ["Out of service area"],
    dqNotes: "BrightHarbor covers Tampa, Orlando, and Jacksonville metros only.",
  },
  {
    company: "brightharbor",
    daysAgo: 5,
    hour: 14,
    fullName: "Andre Collins",
    phone: "9045550170",
    email: "andre.collins@example.com",
    city: "Jacksonville",
    state: "FL",
    zip: "32256",
    utility: "JEA",
    bill: 256,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "No pickup.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook Backup Power",
    adId: "12033044019",
    hook: "Solar plus battery for the next named storm",
    source: "facebook",
    status: "disqualified",
    reasons: ["No answer / unreachable"],
    dqNotes: "Called and texted four times. Number rings but nobody answers.",
  },
  {
    company: "brightharbor",
    daysAgo: 6,
    hour: 11,
    fullName: "Riley Chen",
    phone: "4075550108",
    email: "riley.chen@example.com",
    city: "Orlando",
    state: "FL",
    zip: "32819",
    utility: "Duke Energy Florida",
    bill: 142,
    homeowner: true,
    creditTier: "Poor",
    creditNotes: "Credit below lender floor.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Florida Lookalike",
    ad: "Hook $0 Down Solar",
    adId: "12033044055",
    hook: "Florida homeowners can start solar with $0 down",
    source: "instagram",
    status: "disqualified",
    reasons: ["Credit didn't qualify", "Low energy bill", "Other"],
    dqNotes: "Credit did not qualify and the roof is a flat modified bitumen with ponding.",
  },
  {
    company: "brightharbor",
    daysAgo: 6,
    hour: 20,
    fullName: "Tasha Nguyen",
    phone: "8135550166",
    email: "tasha.nguyen@example.com",
    city: "St. Petersburg",
    state: "FL",
    zip: "33701",
    utility: "Duke Energy Florida",
    bill: 219,
    homeowner: true,
    creditTier: "Good",
    creditNotes: "Weekend submit.",
    campaign: "FL Hurricane Ready Solar",
    adset: "Tampa Homeowners",
    ad: "Hook Backup Power",
    adId: "12033044019",
    hook: "Solar plus battery for the next named storm",
    source: "facebook",
    status: "new",
  },
];

function submittedAt(daysAgo: number, hour: number): string {
  const hoursBack = daysAgo * 24 + (hour % 10) + 1;
  return new Date(Date.now() - hoursBack * 60 * 60 * 1000 - 20 * 60 * 1000).toISOString();
}

function appointmentDate(daysFromNow: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

export async function ensureSeeded(): Promise<void> {
  const existing = await query<{ count: string }>("select count(*)::text as count from companies");
  if (Number(existing[0]?.count ?? 0) > 0) {
    await query("update users set name = $1 where email = $2 and name = $3", [
      "Reliance Admin",
      "admin@leadreliance.demo",
      "Lead Reliance Admin",
    ]);
    await backfillFormAnswers();
    await ensureGlobalSecret();
    await applyAdminPassword();
    return;
  }

  const sunpeakId = "11111111-1111-4111-8111-111111111111";
  const harborId = "22222222-2222-4222-8222-222222222222";
  const adminId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const sunpeakUserId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const harborUserId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

  const admin = DEMO_ACCOUNTS[0];
  const sunpeak = DEMO_ACCOUNTS[1];
  const harbor = DEMO_ACCOUNTS[2];

  await query(
    `insert into companies (id, name, slug, service_area, webhook_secret)
     values
       ($1, $2, $3, $4, $5),
       ($6, $7, $8, $9, $10)
     on conflict (slug) do nothing`,
    [
      sunpeakId,
      "SunPeak Solar",
      "sunpeak-solar",
      "Phoenix, Mesa, Scottsdale, Chandler, Gilbert, Glendale, Tempe, Peoria",
      newWebhookSecret(),
      harborId,
      "BrightHarbor Energy",
      "brightharbor-energy",
      "Tampa, St. Petersburg, Brandon, Orlando, Winter Park, Jacksonville",
      newWebhookSecret(),
    ],
  );

  await query(
    `insert into users (id, company_id, email, password_hash, name, role)
     values
       ($1, null, $2, $3, $4, 'admin'),
       ($5, $6, $7, $8, $9, 'client'),
       ($10, $11, $12, $13, $14, 'client')
     on conflict (email) do nothing`,
    [
      adminId,
      admin.email,
      await hashPassword(randomToken()),
      "Reliance Admin",
      sunpeakUserId,
      sunpeakId,
      sunpeak.email,
      await hashPassword(randomToken()),
      "SunPeak Solar Ops",
      harborUserId,
      harborId,
      harbor.email,
      await hashPassword(randomToken()),
      "BrightHarbor Lead Desk",
    ],
  );

  const companyIds = { sunpeak: sunpeakId, brightharbor: harborId };
  const actorIds = { sunpeak: sunpeakUserId, brightharbor: harborUserId };
  const actorNames = { sunpeak: "SunPeak Solar Ops", brightharbor: "BrightHarbor Lead Desk" };

  for (const lead of SEED_LEADS) {
    const leadId = newId();
    const companyId = companyIds[lead.company];
    const submitted = submittedAt(lead.daysAgo, lead.hour);
    await query(
      `insert into leads (
        id, company_id, full_name, phone, email, city, state, zip, utility_provider,
        monthly_bill, is_homeowner, credit_tier, credit_notes, submitted_at,
        campaign_name, adset_name, ad_name, ad_id, creative_hook, source, status,
        qualification_stage, verified_monthly_bill, roof_shade_fit, credit_financing_fit,
        appointment_date, qualification_notes, disqualification_reasons, disqualification_notes,
        replacement_requested, created_at, updated_at
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,
        $10,$11,$12,$13,$14,
        $15,$16,$17,$18,$19,$20,$21,
        $22,$23,$24,$25,
        $26,$27,$28::jsonb,$29,
        $30,$31,$31
      )`,
      [
        leadId,
        companyId,
        lead.fullName,
        lead.phone,
        lead.email,
        lead.city,
        lead.state,
        lead.zip,
        lead.utility,
        lead.bill,
        lead.homeowner,
        lead.creditTier,
        lead.creditNotes,
        submitted,
        lead.campaign,
        lead.adset,
        lead.ad,
        lead.adId,
        lead.hook,
        lead.source,
        lead.status,
        lead.stage ?? null,
        lead.verifiedBill ?? null,
        lead.roof ?? "",
        lead.creditFit ?? "",
        lead.appointmentInDays != null ? appointmentDate(lead.appointmentInDays) : null,
        lead.notes ?? "",
        JSON.stringify(lead.reasons ?? []),
        lead.dqNotes ?? "",
        lead.replacement ?? false,
        submitted,
      ],
    );

    await query(
      `insert into lead_events (id, lead_id, company_id, actor_user_id, actor_label, event_type, summary, payload, created_at)
       values ($1,$2,$3,null,$4,'ingested',$5,$6::jsonb,$7)`,
      [
        newId(),
        leadId,
        companyId,
        "Inbound webhook",
        `Lead received from ${lead.source} · ${lead.ad}`,
        JSON.stringify({ ad_id: lead.adId, campaign_name: lead.campaign }),
        submitted,
      ],
    );

    if (lead.status !== "new") {
      const summary =
        lead.status === "qualified"
          ? `Marked Qualified · ${lead.stage}`
          : `Marked Disqualified · ${(lead.reasons ?? []).join(", ")}`;
      await query(
        `insert into lead_events (id, lead_id, company_id, actor_user_id, actor_label, event_type, summary, payload, created_at)
         values ($1,$2,$3,$4,$5,'disposition',$6,$7::jsonb,$8)`,
        [
          newId(),
          leadId,
          companyId,
          actorIds[lead.company],
          actorNames[lead.company],
          summary,
          JSON.stringify({ status: lead.status, stage: lead.stage ?? null, reasons: lead.reasons ?? [] }),
          submitted,
        ],
      );
    }
  }

  await backfillFormAnswers();
  await ensureGlobalSecret();
  await applyAdminPassword();
}

async function backfillFormAnswers(): Promise<void> {
  await query(`
    update leads
    set form_owns_home = case
      when is_homeowner is true then 'Yes'
      when is_homeowner is false then 'No'
      else form_owns_home
    end
    where coalesce(form_owns_home, '') = ''
  `);
  await query(`
    update leads
    set form_bill_range = case
      when monthly_bill is null then form_bill_range
      when monthly_bill < 100 then 'Under $100'
      when monthly_bill < 150 then '$100-150'
      when monthly_bill < 250 then '$150-250'
      when monthly_bill < 350 then '$250-350'
      else '$350+'
    end
    where coalesce(form_bill_range, '') = ''
  `);
  await query(`
    update leads
    set form_credit_range = case
      when credit_tier ilike '%excellent%' or credit_tier ilike '%720%' then 'Excellent (720+)'
      when credit_tier ilike '%good%' or credit_tier ilike '%680%' then 'Good (680-719)'
      when credit_tier ilike '%fair%' or credit_tier ilike '%640%' then 'Fair (640-679)'
      when credit_tier ilike '%poor%' or credit_tier ilike '%below%' or credit_tier ilike '%low%' then 'Below 640'
      when coalesce(credit_tier, '') = '' then ''
      else 'Not sure'
    end
    where coalesce(form_credit_range, '') = ''
  `);
  await query(`
    update leads
    set form_sun_exposure = case
      when roof_shade_fit ilike '%mostly%' or roof_shade_fit ilike '%heavy%' or roof_shade_fit ilike '%shaded%' then 'Mostly shaded'
      when roof_shade_fit ilike '%partial%' or roof_shade_fit ilike '%light shade%' or roof_shade_fit ilike '%shade%' then 'Partial shade'
      when coalesce(roof_shade_fit, '') <> '' then 'Full sun'
      when disqualification_reasons::text ilike '%Shaded%' or disqualification_reasons::text ilike '%Mostly shaded%' then 'Mostly shaded'
      else 'Not sure'
    end
    where coalesce(form_sun_exposure, '') = ''
  `);
  await query(`
    update leads
    set form_existing_solar = 'No'
    where coalesce(form_existing_solar, '') = ''
  `);
  await query(`
    update leads
    set qualification_answers = '["Homeowner","Monthly bill qualifies","Roof gets enough sun","Credit qualifies","In service area","No existing solar system","Single-family home"]'::jsonb
    where status = 'qualified' and qualification_answers = '[]'::jsonb
  `);
  await query(`
    update leads
    set disqualification_reasons = replace(replace(disqualification_reasons::text, 'Low credit / didn''t qualify', 'Credit didn''t qualify'), 'Shaded / roof issue', 'Mostly shaded roof')::jsonb
    where disqualification_reasons::text ilike '%Low credit%' or disqualification_reasons::text ilike '%Shaded / roof%'
  `);
}

const ADMIN_EMAIL = "admin@leadreliance.demo";

async function applyAdminPassword(): Promise<void> {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (password.length < 10) return;
  const rows = await query<{ id: string; password_hash: string }>(
    "select id, password_hash from users where lower(email) = lower($1) and role = 'admin' limit 1",
    [ADMIN_EMAIL],
  );
  const admin = rows[0];
  if (!admin) return;
  if (await verifyPassword(password, admin.password_hash)) return;
  await query("update users set password_hash = $1 where id = $2", [await hashPassword(password), admin.id]);
  await query("delete from sessions where user_id = $1", [admin.id]);
}

async function ensureGlobalSecret(): Promise<void> {
  const rows = await query<{ value: string }>("select value from app_settings where key = $1", [
    "global_webhook_secret",
  ]);
  if (rows[0]?.value) return;
  await query(
    `insert into app_settings (key, value) values ($1, $2)
     on conflict (key) do nothing`,
    ["global_webhook_secret", newWebhookSecret()],
  );
}
