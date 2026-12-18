// Real organisations that could help a youth-led event in Al Dhafra, from official sources checked on
// 18 December 2026. Rules for this file:
// - Never invent a grant, an amount, a deadline, a contact or a partnership. If a source doesn't say it, leave it out.
// - "Funding" means the organisation publishes a way to ask for money. Most others support in other ways
//   (volunteers, venues, partners) or run company community programmes without a public application form.
// - Hayya has no partnership with any of these organisations. The app says so next to the list.
// - Status is what the official source showed on the date checked. People must confirm on the official site.

export type OppKind = "Funding" | "Partner programme" | "Company community programme" | "Requirement";
export type OppStatus = "Open" | "Annual" | "Closed" | "Check";
export type Theme = "sports" | "culture" | "youth" | "education" | "environment" | "markets" | "recreation" | "tourism" | "volunteering" | "community";
/** Who can apply directly. Young people who are none of these usually apply together with one that is. */
export type Applicant = "individual" | "emirati" | "licensed-group" | "school-university" | "business";

export interface Opportunity {
  id: string;
  org: string;
  orgAr?: string;
  name: string;
  kind: OppKind;
  /** What it supports, in a sentence. */
  supports: string;
  themes: Theme[];
  /** Who may apply directly. */
  applicants: Applicant[];
  /** How a young person can take part if they can't apply directly. */
  youthRoute: string;
  geography: string;
  eligibility: string[];
  howToApply: string[];
  /** Only what the source publishes. */
  limits?: string;
  status: OppStatus;
  statusNote: string;
  /** Official pages only. The first one is the place to start. */
  links: { label: string; url: string }[];
  /** What support to ask this organisation for. */
  askFor: ("cash" | "in-kind" | "venue" | "volunteers" | "partnership" | "permit")[];
  checked: string;
}

export const CHECKED = "18 Dec 2026";

export const opportunities: Opportunity[] = [
  {
    id: "maan-fund-request",
    org: "Authority of Social Contribution – Ma'an",
    orgAr: "هيئة المساهمات المجتمعية – معاً",
    name: "Fund support requests",
    kind: "Funding",
    supports: "Funding for social initiatives and programmes in Abu Dhabi, through an online request form.",
    themes: ["community", "youth", "education", "volunteering", "sports", "culture", "environment"],
    applicants: ["licensed-group", "business", "school-university"],
    youthRoute: "Apply with a licensed organisation (a non-profit, a social enterprise, a club or your university) as the applicant.",
    geography: "Abu Dhabi emirate, including Al Dhafra",
    eligibility: ["Government or private entities, SMEs, social enterprises, NGOs/NPOs, foundations, associations and charities", "The initiative has to match one of Ma'an's social priorities"],
    howToApply: ["Open the programme page on Ma'an's programmes portal", "Fill in the request form: your initiative and the social priority it serves", "Upload the supporting documents the form asks for"],
    status: "Check",
    statusNote: "The request form is listed on Ma'an's portal. No deadline or funding amount is published.",
    links: [
      { label: "Ma'an programmes portal", url: "https://programs.maan.gov.ae/en-US/programs/program-details/?id=f1b4900b-e139-ed11-9db0-0022480dadc2" },
      { label: "Ma'an FAQ", url: "https://maan.gov.ae/en/more/faq/" },
    ],
    askFor: ["cash"],
    checked: CHECKED,
  },
  {
    id: "maan-cvap",
    org: "Authority of Social Contribution – Ma'an",
    orgAr: "هيئة المساهمات المجتمعية – معاً",
    name: "Community Volunteering Activation Programme",
    kind: "Funding",
    supports: "Grants to run a community volunteering programme that directly benefits Abu Dhabi: an existing Ma'an programme or a new one you propose.",
    themes: ["volunteering", "community", "environment", "youth"],
    applicants: ["licensed-group", "business", "school-university"],
    youthRoute: "Volunteer groups can apply if they are licensed in Abu Dhabi. Otherwise, apply through a licensed group or your university.",
    geography: "Abu Dhabi emirate",
    eligibility: ["Licensed in Abu Dhabi by the relevant licensing body", "A Ma'an Certificate of Social Enterprise where it applies", "Has to benefit priority groups in Abu Dhabi and fit Ma'an's strategy", "Ma'an decides at its own discretion"],
    howToApply: ["Read the programme's terms and conditions", "Check Ma'an's portal for the current call", "Prepare your licence and a plan for the volunteering programme"],
    limits: "Grants of up to AED 100,000 were reported for the 2023 round.",
    status: "Check",
    statusNote: "Calls were published in 2023 and 2024. Check Ma'an's portal for the current call.",
    links: [
      { label: "Terms and conditions (PDF)", url: "https://programs.maan.gov.ae/Maan_CVAP_T_C_ENG.pdf" },
      { label: "Ma'an website", url: "https://maan.gov.ae/" },
    ],
    askFor: ["cash"],
    checked: CHECKED,
  },
  {
    id: "maan-incubator",
    org: "Authority of Social Contribution – Ma'an",
    orgAr: "هيئة المساهمات المجتمعية – معاً",
    name: "Social Incubator",
    kind: "Funding",
    supports: "A cohort programme for social ventures that want to grow into a lasting organisation.",
    themes: ["community", "youth", "education", "environment"],
    applicants: ["licensed-group", "business", "individual"],
    youthRoute: "For an idea that should become an ongoing venture rather than a single event.",
    geography: "Abu Dhabi emirate",
    eligibility: ["A social venture with a clear social purpose", "Requirements are set out in each cohort's call"],
    howToApply: ["Watch Ma'an's website for the next cohort", "Apply in the cohort's application window"],
    status: "Closed",
    statusNote: "The latest cohort call found (Cohort 9) has closed. No date for the next one is published.",
    links: [{ label: "Ma'an website", url: "https://maan.gov.ae/" }],
    askFor: ["cash", "partnership"],
    checked: CHECKED,
  },
  {
    id: "moc-national-grant",
    org: "UAE Ministry of Culture",
    orgAr: "وزارة الثقافة",
    name: "National Grant Program for Culture and Creativity",
    kind: "Funding",
    supports: "Grants for cultural and creative projects that promote UAE culture and national identity.",
    themes: ["culture", "education", "tourism"],
    applicants: ["emirati"],
    youthRoute: "Open to UAE citizens and children of Emirati mothers aged 18 and over (younger with exceptional talent).",
    geography: "UAE-wide",
    eligibility: ["UAE citizen or child of an Emirati mother", "Qualifications or a record of achievement in culture and creativity", "18 or over, unless exceptionally talented", "The project is finished within a year of the grant"],
    howToApply: ["Choose a grant category on the Ministry's page", "Prepare a project overview: concept, objectives, approach", "List any permits the project needs", "Apply on the Ministry's website in the next cycle"],
    limits: "Up to AED 100,000 (creation and production; documentation and archiving), AED 80,000 (promotion), AED 50,000 (distribution; capacity development), as listed by the Ministry.",
    status: "Annual",
    statusNote: "Runs every year. The 2026 round closed on 1 September 2026. The next round has not been announced.",
    links: [{ label: "Ministry of Culture grant page", url: "https://moc.gov.ae/en/initiative/national-grant-program-for-culture-and-creativity/" }],
    askFor: ["cash"],
    checked: CHECKED,
  },
  {
    id: "dct-rocop",
    org: "Department of Culture and Tourism – Abu Dhabi",
    orgAr: "دائرة الثقافة والسياحة – أبوظبي",
    name: "Register of Cultural Organisations and Professionals (ROCOP)",
    kind: "Requirement",
    supports: "Registration that DCT Abu Dhabi asks for before cultural proposals or requests for grants or other support.",
    themes: ["culture", "tourism", "education"],
    applicants: ["individual", "emirati", "licensed-group", "business", "school-university"],
    youthRoute: "Individuals working in culture, heritage, crafts, arts or publishing can register themselves.",
    geography: "Abu Dhabi emirate",
    eligibility: ["Any organisation or individual active in culture: arts, crafts, heritage, music, film, publishing and similar"],
    howToApply: ["Register on the ROCOP site", "Then send cultural proposals or support requests to DCT"],
    status: "Open",
    statusNote: "Registration is open. DCT says it will become mandatory for funding requests.",
    links: [
      { label: "ROCOP registration", url: "https://rocop.abudhabiculture.ae/" },
      { label: "About the registers", url: "https://abudhabiculture.ae/en/cultural-resources/registers" },
    ],
    askFor: ["partnership"],
    checked: CHECKED,
  },
  {
    id: "dct-event-permit",
    org: "Department of Culture and Tourism – Abu Dhabi",
    orgAr: "دائرة الثقافة والسياحة – أبوظبي",
    name: "Event permit (through TAMM)",
    kind: "Requirement",
    supports: "The permit public events in Abu Dhabi need. Community and fundraising events have extra requirements.",
    themes: ["sports", "culture", "youth", "education", "environment", "markets", "recreation", "tourism", "volunteering", "community"],
    applicants: ["licensed-group", "business"],
    youthRoute: "Usually applied for by the venue or a licensed organiser. Ask your venue or partner organisation to apply.",
    geography: "Abu Dhabi emirate",
    eligibility: ["Set out in DCT's Event Licensing Manual", "Held at an approved venue", "Performers and speakers may need separate approvals first"],
    howToApply: ["Read DCT's Event Licensing Manual", "Agree the venue and who will apply", "Apply on TAMM well before the event (the manual asks for speaker approvals at least 14 days before)"],
    status: "Open",
    statusNote: "A standing requirement, not a funding call.",
    links: [
      { label: "DCT Event Licensing Manual (PDF)", url: "https://dct.gov.ae/DataFolder/Licensing%20Handbook.pdf" },
      { label: "TAMM", url: "https://www.tamm.abudhabi/" },
    ],
    askFor: ["permit"],
    checked: CHECKED,
  },
  {
    id: "adsc",
    org: "Abu Dhabi Sports Council",
    orgAr: "مجلس أبوظبي الرياضي",
    name: "Community sport",
    kind: "Partner programme",
    supports: "Community sports events and programmes across the emirate. No public grant form was found.",
    themes: ["sports", "recreation", "youth", "community"],
    applicants: ["licensed-group", "business", "school-university"],
    youthRoute: "Ask the Council about support for a community sports event, or run it with a licensed club.",
    geography: "Abu Dhabi emirate",
    eligibility: ["Not published for community events: ask the Council directly"],
    howToApply: ["Use the contact details on the Council's website", "Describe the event, who it's for and what support you need"],
    status: "Check",
    statusNote: "No published call for community event support. Contact them to ask.",
    links: [{ label: "Abu Dhabi Sports Council", url: "https://adsc.gov.ae/" }],
    askFor: ["partnership", "in-kind", "venue"],
    checked: CHECKED,
  },
  {
    id: "mz-community-centre",
    org: "Abu Dhabi Community Centre, Madinat Zayed",
    orgAr: "مركز أبوظبي المجتمعي، مدينة زايد",
    name: "Community centre programmes",
    kind: "Partner programme",
    supports: "A community centre in Madinat Zayed, activated by Ma'an and ENEC in January 2026 and run with the Abu Dhabi Sports Council, focused on sport, recreation and community activities.",
    themes: ["sports", "recreation", "community", "youth"],
    applicants: ["individual", "licensed-group", "business", "school-university"],
    youthRoute: "A possible venue or partner for an event in Madinat Zayed. Ask Ma'an how to propose an activity.",
    geography: "Madinat Zayed, Al Dhafra",
    eligibility: ["No public process for proposing activities was found"],
    howToApply: ["Contact Ma'an through its website", "Ask whether the centre can host or support your event"],
    status: "Check",
    statusNote: "The centre was announced in January 2026. How residents propose activities isn't published.",
    links: [
      { label: "ENEC announcement", url: "https://www.enec.ae/news/latest-news/enec-and-the-authority-of-social-contribution-ma-an-sign-collaboration-agreement/" },
      { label: "Ma'an website", url: "https://maan.gov.ae/" },
    ],
    askFor: ["venue", "partnership"],
    checked: CHECKED,
  },
  {
    id: "dhafra-youth-council",
    org: "Al Dhafra Youth Council (Federal Youth Authority)",
    orgAr: "مجلس شباب الظفرة",
    name: "Youth-led initiatives",
    kind: "Partner programme",
    supports: "Youth circles, workshops and youth initiatives in Al Dhafra, such as the Youth Imprint initiative at the Liwa International Festival 2026 (workshops, dialogue sessions, sports tournaments).",
    themes: ["youth", "sports", "education", "culture", "community"],
    applicants: ["individual", "emirati", "school-university"],
    youthRoute: "The most direct route for young people in Al Dhafra: ask the Council to back or co-host your initiative.",
    geography: "Al Dhafra",
    eligibility: ["Not published: ask the Federal Youth Authority"],
    howToApply: ["Contact the Federal Youth Authority through its website", "Ask to reach the Al Dhafra Youth Council and present your idea"],
    status: "Check",
    statusNote: "No public application form found. The Council runs youth initiatives every year.",
    links: [
      { label: "Federal Youth Authority", url: "https://fya.gov.ae/en" },
      { label: "Youth Imprint initiative (news)", url: "https://www.mediaoffice.abudhabi/en/community/al-dhafra-youth-council-launches-youth-imprint-initiative/" },
    ],
    askFor: ["partnership", "volunteers", "venue"],
    checked: CHECKED,
  },
  {
    id: "emirates-foundation",
    org: "Emirates Foundation",
    orgAr: "مؤسسة الإمارات",
    name: "Youth volunteering (Takatof and others)",
    kind: "Partner programme",
    supports: "Youth programmes including Takatof volunteering. A route to trained volunteers rather than money for your event.",
    themes: ["volunteering", "youth", "community", "education"],
    applicants: ["individual", "emirati", "licensed-group", "school-university"],
    youthRoute: "Young people can volunteer through the Foundation's programmes, and organisers can ask about volunteer support.",
    geography: "UAE-wide",
    eligibility: ["Set per programme on the Foundation's website"],
    howToApply: ["Check the Foundation's website for current programmes", "Ask about volunteers for your event"],
    status: "Check",
    statusNote: "Programmes run all year. Check the website for current ones.",
    links: [{ label: "Emirates Foundation", url: "https://www.emiratesfoundation.ae/" }],
    askFor: ["volunteers", "partnership"],
    checked: CHECKED,
  },
  {
    id: "ead-naha",
    org: "Environment Agency – Abu Dhabi",
    orgAr: "هيئة البيئة – أبوظبي",
    name: "Naha volunteering platform",
    kind: "Partner programme",
    supports: "Environmental volunteering, including the Youth Green Majlis (ages 18–35, beach clean-ups and discussions) and the Murshed Youth Rangers (ages 14–17). No grants were found.",
    themes: ["environment", "volunteering", "youth", "education"],
    applicants: ["individual", "emirati", "school-university"],
    youthRoute: "Join a programme, or ask EAD to support an environmental event with guidance or volunteers.",
    geography: "Abu Dhabi emirate",
    eligibility: ["Youth Green Majlis: 18–35", "Murshed Youth Rangers: Abu Dhabi school students aged 14–17"],
    howToApply: ["Read about the programmes on EAD's website", "Contact EAD through its website about your event"],
    status: "Check",
    statusNote: "Volunteering programmes are running. No funding call found.",
    links: [{ label: "EAD volunteering opportunities", url: "https://www.ead.gov.ae/en/Media-Centre/News/Four-Unique-Community-Volunteering-Opportunities" }],
    askFor: ["volunteers", "partnership"],
    checked: CHECKED,
  },
  {
    id: "adnoc-dhafra",
    org: "ADNOC",
    orgAr: "أدنوك",
    name: "Corporate responsibility in Al Dhafra",
    kind: "Company community programme",
    supports: "Community projects in Al Dhafra (Ruwais traditional souk and beach) and support for events such as the Liwa Date Festival and Al Dhafra Festival.",
    themes: ["culture", "community", "tourism", "markets", "sports"],
    applicants: ["licensed-group", "business"],
    youthRoute: "No public application form. Approach through your school, club or a licensed partner, with a short proposal.",
    geography: "Al Dhafra (Ruwais and wider region)",
    eligibility: ["Not published"],
    howToApply: ["Read ADNOC's Al Dhafra page", "Use the official contact channel on adnoc.ae", "Send a one-page proposal through a partner organisation"],
    status: "Check",
    statusNote: "Company programme without a public application form.",
    links: [{ label: "ADNOC in Al Dhafra", url: "https://adnoc.ae/en/corporate-responsibility/al-dhafra-region/" }],
    askFor: ["cash", "in-kind", "partnership"],
    checked: CHECKED,
  },
  {
    id: "enec-community",
    org: "Emirates Nuclear Energy Company (ENEC)",
    orgAr: "مؤسسة الإمارات للطاقة النووية",
    name: "Community investment in Al Dhafra",
    kind: "Company community programme",
    supports: "Community investment near Barakah, such as activating the Madinat Zayed community centre with Ma'an and recognising top students from Al Dhafra.",
    themes: ["community", "education", "youth", "sports"],
    applicants: ["licensed-group", "business", "school-university"],
    youthRoute: "No public application form. Approach through your school or a licensed partner.",
    geography: "Al Dhafra",
    eligibility: ["Not published"],
    howToApply: ["Use the contact details on enec.ae", "Send a short proposal through your school or a partner organisation"],
    status: "Check",
    statusNote: "Company programme without a public application form.",
    links: [{ label: "ENEC news", url: "https://www.enec.ae/news/latest-news/enec-and-the-authority-of-social-contribution-ma-an-sign-collaboration-agreement/" }],
    askFor: ["cash", "in-kind", "partnership"],
    checked: CHECKED,
  },
  {
    id: "adports-youth",
    org: "AD Ports Group",
    orgAr: "مجموعة موانئ أبوظبي",
    name: "Al Dhafra youth partnership",
    kind: "Company community programme",
    supports: "A May 2025 agreement with the Federal Youth Authority for Al Dhafra youth: jobs, youth development, community development and youth roles in local tourism.",
    themes: ["youth", "tourism", "community", "education"],
    applicants: ["licensed-group", "school-university"],
    youthRoute: "Reach it through the Al Dhafra Youth Council, which runs the partnership with the Federal Youth Authority.",
    geography: "Al Dhafra",
    eligibility: ["Not published"],
    howToApply: ["Contact the Federal Youth Authority / Al Dhafra Youth Council", "Mention the AD Ports Group partnership if your idea is about youth and local tourism"],
    status: "Check",
    statusNote: "A partnership, not an open call.",
    links: [{ label: "AD Ports Group announcement", url: "https://www.adportsgroup.com/en/news-and-media/2025/05/13/ad-ports-group-partners-with-federal-youth-authority-to-enhance-youth-empowerment" }],
    askFor: ["partnership"],
    checked: CHECKED,
  },
];

export const oppById = (id: string) => opportunities.find((o) => o.id === id);

export const themeLabel: Record<Theme, string> = {
  sports: "Sports and fitness",
  culture: "Culture and heritage",
  youth: "Youth gatherings",
  education: "Workshops and learning",
  environment: "Environment",
  markets: "Community markets",
  recreation: "Recreation and entertainment",
  tourism: "Local tourism",
  volunteering: "Volunteering",
  community: "Community",
};

export const applicantLabel: Record<Applicant, string> = {
  individual: "Just me, as an individual",
  emirati: "UAE national (or child of an Emirati mother)",
  "licensed-group": "With a licensed group, club or non-profit",
  "school-university": "Through my school or university",
  business: "Through a business",
};

/** Documents most funders and venues ask for. Shown as a checklist; not every funder needs all of them. */
export const documentChecklist = [
  "A one-page summary: what, where, when, who it's for",
  "A budget with your own estimates, and what's already covered",
  "Your Emirates ID (and a guardian's consent if you're under 18)",
  "Your partner organisation's licence, if they apply for you",
  "Venue confirmation or a letter from the venue",
  "The permits you will need, and who will apply for them",
  "Photos or results from anything you've organised before",
];

/** How to approach a sponsor, in order. */
export const approachSteps = [
  "Start with what's in it for their community, not what you need",
  "Ask for one clear thing: an amount, an item, a venue or volunteers",
  "Use the official contact channel, not personal numbers",
  "Send a short message first; offer the full proposal on request",
  "Follow up once after a week, politely",
  "Thank them publicly only with their permission",
];
