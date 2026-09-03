/**
 * scripts/seed-markets.ts
 *
 * Seeds all 16 official election markets from seedings/seed.md into Supabase.
 * Usage:
 *   npx tsx --env-file=.env.local scripts/seed-markets.ts [--status=open|draft] [--closes-at=ISO_DATE] [--force]
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

function getArg(name: string, fallback: string): string {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=").slice(1).join("=") : fallback;
}

// Default close time is set to 7 days from now (customizable via --closes-at)
const defaultClosesAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const CLOSES_AT = getArg("closes-at", defaultClosesAt);
const STATUS = getArg("status", "open") as "draft" | "open";
const FORCE = process.argv.includes("--force");

interface MarketSeed {
  slug: string;
  question: string;
  category: string;
  b: number;
  description: string;
  resolutionSource: string;
  outcomes: string[];
}

export const MARKETS_TO_SEED: MarketSeed[] = [
  {
    slug: "su-president-2026",
    question: "Who will win the BITS Pilani Students' Union President election?",
    category: "SU Election",
    b: 60000,
    description:
      "Resolves to the candidate officially declared as the elected President of the Students' Union for the 2026 term by the Election Commission, BITS Pilani. If NOTA receives the plurality or no candidate is elected, this market resolves to 'None of the Above'.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)",
    outcomes: [
      "Anirudh Jyothiraditya Panguluri",
      "Dhaval Rakesh Bothra",
      "Pulkit Bhardwaj",
      "Vansh Malik",
      "None of the Above",
    ],
  },
  {
    slug: "su-gensec-2026",
    question: "Who will win the BITS Pilani Students' Union General Secretary election?",
    category: "SU Election",
    b: 60000,
    description:
      "Resolves to the candidate officially declared as the elected General Secretary of the Students' Union for the 2026 term by the Election Commission, BITS Pilani. If NOTA receives the plurality or no candidate is elected, this market resolves to 'None of the Above'.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)",
    outcomes: [
      "Kushal Poosala",
      "Moksh Goel",
      "Pratyush Goenka",
      "Rajay Vardhan Rai",
      "None of the Above",
    ],
  },
  {
    slug: "drep-2026",
    question: "Who will win the BITS Pilani Day Scholar Representative (D-Rep) election?",
    category: "Day Scholar Representative",
    b: 30000,
    description:
      "Resolves to the candidate officially declared as the elected Day Scholar Representative by the Election Commission, BITS Pilani. If NOTA receives the plurality, resolves to 'None of the Above'.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)",
    outcomes: [
      "Krishna Sharma",
      "Mohit Singh Bhati",
      "Vansh Lahora",
      "None of the Above",
    ],
  },
  {
    slug: "hrep-ashok-2026",
    question: "Who will win the Ashok Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Ashok Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Aryam Aman", "Kshitij Maheshwari", "None of the Above"],
  },
  {
    slug: "hrep-bhagirath-2026",
    question: "Who will win the Bhagirath Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Bhagirath Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Anurodh Sahu", "Ishan Garg", "Omkar Raju Thote", "None of the Above"],
  },
  {
    slug: "hrep-budh-2026",
    question: "Who will win the Budh Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Budh Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Ansh Agarwal", "None of the Above"],
  },
  {
    slug: "hrep-cvr-2026",
    question: "Who will win the CVR Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for CVR Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Arin Samant", "Shreyash Jha", "None of the Above"],
  },
  {
    slug: "hrep-gandhi-2026",
    question: "Who will win the Gandhi Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Gandhi Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Arsh Sood", "Kritanshu Jaiswal", "None of the Above"],
  },
  {
    slug: "hrep-krishna-2026",
    question: "Who will win the Krishna Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Krishna Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Anuj Miglani", "Daksh Singhal", "None of the Above"],
  },
  {
    slug: "hrep-malviya-2026",
    question: "Who will win the Malviya Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Malviya Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Ajay Sehrawat", "None of the Above"],
  },
  {
    slug: "hrep-meera-2026",
    question: "Who will win the Meera Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Meera Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Bhoomika Santosh Avadhani", "None of the Above"],
  },
  {
    slug: "hrep-ram-2026",
    question: "Who will win the Ram Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Ram Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Atrey Raj Singh", "Laksh Khetrapal", "Rudra Mohit", "None of the Above"],
  },
  {
    slug: "hrep-rana-pratap-2026",
    question: "Who will win the Rana Pratap Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Rana Pratap Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Aryan Nair", "Nishque Sanodiya", "Shrey Dhorajiya", "None of the Above"],
  },
  {
    slug: "hrep-shankar-2026",
    question: "Who will win the Shankar Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Shankar Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Utsav Relan", "None of the Above"],
  },
  {
    slug: "hrep-vishwakarma-2026",
    question: "Who will win the Vishwakarma Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Vishwakarma Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: ["Anagh Kaushik", "Avi Dubey", "Priyanshu Satpathy", "None of the Above"],
  },
  {
    slug: "hrep-vyas-2026",
    question: "Who will win the Vyas Bhawan Hostel Representative (H-Rep) election?",
    category: "Hostel Representative",
    b: 30000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Representative for Vyas Bhawan by the Election Commission, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)",
    outcomes: [
      "Arnav Jain",
      "Jaideep Rankawat",
      "Manas Agrawal",
      "Raman Gupta",
      "Shashank Bansal",
      "Vinayak Raj",
      "None of the Above",
    ],
  },
  {
    slug: "mrep-vkb-2026",
    question: "Who will win the VKB Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for VKB Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Kartikay Kukreja", "Suyash Tyagi", "None of the Above"],
  },
  {
    slug: "mrep-cvr-2026",
    question: "Who will win the CVR Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for CVR Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Sinthoju Mohan Kumar", "Yashvardhan Singroha", "None of the Above"],
  },
  {
    slug: "mrep-rpa-2026",
    question: "Who will win the RPA Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for RPA Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: [
      "Manan Todi",
      "Kavish",
      "Krishna Pankajkumar Bhalodiya",
      "None of the Above",
    ],
  },
  {
    slug: "mrep-kg-2026",
    question: "Who will win the KG Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for KG Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Arnav Gupta", "Vedansh Sharma", "None of the Above"],
  },
  {
    slug: "mrep-sv-2026",
    question: "Who will win the SV Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for SV Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Varenya Vyas", "Patrank Rai", "Abhishek Kumar", "None of the Above"],
  },
  {
    slug: "mrep-rb-2026",
    question: "Who will win the RB Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 30000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for RB Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: [
      "Rishabh Dahiya",
      "Vishva Vardhan Kapur",
      "Anmol Anand",
      "Garvit Verma",
      "None of the Above",
    ],
  },
  {
    slug: "mrep-mal-2026",
    question: "Who will win the MAL Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for MAL Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Eshan Ratnesh Srivastava", "None of the Above"],
  },
  {
    slug: "mrep-sr-2026",
    question: "Who will win the SR Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for SR Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Rajesh Yerni", "None of the Above"],
  },
  {
    slug: "mrep-meera-2026",
    question: "Who will win the Meera Mess Representative (M-Rep) election?",
    category: "Mess Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Mess Representative for Meera Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani",
    outcomes: ["Vidhi Lohia", "None of the Above"],
  },
  {
    slug: "hsr-ashok-2026",
    question: "Who will win the Ashok Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Ashok Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Piyush Kholiya", "None of the Above"],
  },
  {
    slug: "hsr-bhagirath-2026",
    question: "Who will win the Bhagirath Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Bhagirath Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Hem Shah", "Sanjay Srinivasan", "None of the Above"],
  },
  {
    slug: "hsr-budh-2026",
    question: "Who will win the Budh Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Budh Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Adheet Agrawal", "Aditya Maheshwary", "None of the Above"],
  },
  {
    slug: "hsr-cvr-2026",
    question: "Who will win the CVR Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for CVR Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Japjeetsingh Khalsa", "Medhansh Sharma", "None of the Above"],
  },
  {
    slug: "hsr-gandhi-2026",
    question: "Who will win the Gandhi Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Gandhi Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Hitesh P S", "None of the Above"],
  },
  {
    slug: "hsr-krishna-2026",
    question: "Who will win the Krishna Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Krishna Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Harsh Singh", "None of the Above"],
  },
  {
    slug: "hsr-meera-2026",
    question: "Who will win the Meera Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Meera Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Navya Mangal", "None of the Above"],
  },
  {
    slug: "hsr-ram-2026",
    question: "Who will win the Ram Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Ram Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Kavya Gupta", "None of the Above"],
  },
  {
    slug: "hsr-rana-pratap-2026",
    question: "Who will win the Rana Pratap Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Rana Pratap Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Aryan Gupta", "Aditya Rai", "None of the Above"],
  },
  {
    slug: "hsr-shankar-2026",
    question: "Who will win the Shankar Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Shankar Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: [
      "Kotra Keshav Gupta",
      "Panth Vora",
      "Anant Kumar",
      "None of the Above",
    ],
  },
  {
    slug: "hsr-vishwakarma-2026",
    question: "Who will win the Vishwakarma Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 20000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Vishwakarma Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: ["Subham Jalan", "None of the Above"],
  },
  {
    slug: "hsr-vyas-2026",
    question: "Who will win the Vyas Bhawan Hostel Sports Representative (HSR) election?",
    category: "Hostel Sports Representative",
    b: 25000,
    description:
      "Resolves to the candidate officially declared as the elected Hostel Sports Representative for Vyas Bhawan by the SFC, BITS Pilani.",
    resolutionSource:
      "Official declaration and notification by the SFC, BITS Pilani",
    outcomes: [
      "Prakhar Sarawaga",
      "Pratham Shishir",
      "Hardik Chhabra",
      "None of the Above",
    ],
  },
];

function lmsrPriceCalc(q: number[], b: number, idx: number): number {
  const m = Math.max(...q) / b;
  let s = 0;
  for (const x of q) s += Math.exp(x / b - m);
  return Math.exp(q[idx] / b - m) / s;
}

async function refreshSnapshot() {
  console.log("\nComputing and refreshing Storage snapshot...");
  const { data: markets, error: marketsErr } = await supabase
    .from("markets")
    .select("id, slug, question, description, category, status, closes_at, b")
    .neq("status", "draft")
    .neq("category", "Live Round");

  if (marketsErr || !markets) {
    console.error("Failed to query markets for snapshot:", marketsErr?.message);
    return;
  }

  const marketIds = markets.map((m) => m.id);
  const guard = marketIds.length ? marketIds : ["00000000-0000-0000-0000-000000000000"];

  // market_volume_24h() aggregates in Postgres (one row per market) rather
  // than fetching every trade — see 0014_market_volume_24h.sql for why
  // (PostgREST's 1000-row response cap silently truncated the raw fetch on
  // a busy day, understating volume for every market sharing the query).
  const [{ data: outcomes }, { data: volumeRows }, { data: profiles }, { data: positions }] =
    await Promise.all([
      supabase.from("outcomes").select("id, market_id, label, ord, q").in("market_id", guard),
      supabase.rpc("market_volume_24h"),
      supabase.from("profiles").select("id, display_name, balance, is_admin"),
      supabase.from("positions").select("user_id, outcome_id, shares"),
    ]);

  const volumeByMarket = new Map<string, number>();
  for (const v of (volumeRows ?? []) as { market_id: string; volume: number }[]) {
    volumeByMarket.set(v.market_id, Number(v.volume));
  }

  const outcomesByMarket = new Map<string, { id: string; market_id: string; label: string; ord: number; q: number }[]>();
  for (const o of (outcomes ?? []) as { id: string; market_id: string; label: string; ord: number; q: number }[]) {
    const list = outcomesByMarket.get(o.market_id) ?? [];
    list.push(o);
    outcomesByMarket.set(o.market_id, list);
  }

  const priceByOutcome = new Map<string, number>();

  const snapshotMarkets = markets.map((m) => {
    const mOutcomes = (outcomesByMarket.get(m.id) ?? []).slice().sort((a, b) => a.ord - b.ord);
    const qVec = mOutcomes.map((o) => Number(o.q));
    const outcomesOut = mOutcomes.map((o, i) => {
      const price = lmsrPriceCalc(qVec, m.b, i);
      priceByOutcome.set(o.id, price);
      return { id: o.id, label: o.label, price, q: Number(o.q) };
    });
    return {
      id: m.id,
      slug: m.slug,
      question: m.question,
      description: m.description,
      category: m.category,
      status: m.status,
      closes_at: m.closes_at,
      volume_24h: volumeByMarket.get(m.id) ?? 0,
      outcomes: outcomesOut,
    };
  });

  const netWorthByUser = new Map<string, number>();
  for (const p of (profiles ?? []) as { id: string; balance: number }[]) {
    netWorthByUser.set(p.id, Number(p.balance));
  }
  for (const pos of (positions ?? []) as { user_id: string; outcome_id: string; shares: number }[]) {
    const price = priceByOutcome.get(pos.outcome_id) ?? 0;
    netWorthByUser.set(pos.user_id, (netWorthByUser.get(pos.user_id) ?? 0) + Number(pos.shares) * price);
  }

  const leaderboard = ((profiles ?? []) as { id: string; display_name: string; balance: number; is_admin?: boolean }[])
    .filter((p) => !p.is_admin)
    .map((p) => ({ display_name: p.display_name, net_worth: netWorthByUser.get(p.id) ?? Number(p.balance) }))
    .sort((a, b) => b.net_worth - a.net_worth)
    .slice(0, 20);

  const snapshot = {
    generated_at: new Date().toISOString(),
    markets: snapshotMarkets,
    leaderboard,
  };

  const body = new TextEncoder().encode(JSON.stringify(snapshot));
  const { error: uploadErr } = await supabase.storage.from("snapshot").upload("latest.json", body, {
    contentType: "application/json",
    cacheControl: "2",
    upsert: true,
  });

  if (uploadErr) {
    console.warn("⚠️ Storage snapshot direct upload error:", uploadErr.message);
  } else {
    console.log(`📸 Storage snapshot updated with ${snapshotMarkets.length} markets!`);
  }

  try {
    const { error: funcErr } = await supabase.functions.invoke("publish-snapshot");
    if (!funcErr) {
      console.log("⚡ publish-snapshot Edge Function invoked successfully.");
    }
  } catch {
    // Edge function invocation is best-effort fallback
  }
}

async function seed() {
  console.log(`Starting market seed (Status: ${STATUS}, Closes At: ${CLOSES_AT})...`);

  for (const m of MARKETS_TO_SEED) {
    const { data: existing } = await supabase
      .from("markets")
      .select("id, status")
      .eq("slug", m.slug)
      .maybeSingle();

    if (existing) {
      if (!FORCE) {
        console.log(`⏭️  Skipping existing market: ${m.slug} (use --force to overwrite)`);
        continue;
      }
      console.log(`🔄 Updating existing market: ${m.slug}`);
      await supabase
        .from("markets")
        .update({
          question: m.question,
          description: m.description,
          resolution_source: m.resolutionSource,
          category: m.category,
          b: m.b,
          closes_at: CLOSES_AT,
          status: STATUS,
        })
        .eq("id", existing.id);
      continue;
    }

    // Insert new market
    const { data: newMarket, error: marketErr } = await supabase
      .from("markets")
      .insert({
        slug: m.slug,
        question: m.question,
        description: m.description,
        resolution_source: m.resolutionSource,
        category: m.category,
        b: m.b,
        closes_at: CLOSES_AT,
        status: STATUS,
      })
      .select("id")
      .single();

    if (marketErr || !newMarket) {
      console.error(`❌ Failed to insert market ${m.slug}:`, marketErr?.message);
      continue;
    }

    // Insert outcomes
    const outcomesToInsert = m.outcomes.map((label, ord) => ({
      market_id: newMarket.id,
      label,
      ord,
      q: 0,
    }));

    const { error: outcomesErr } = await supabase.from("outcomes").insert(outcomesToInsert);
    if (outcomesErr) {
      console.error(`❌ Failed to insert outcomes for ${m.slug}:`, outcomesErr.message);
      await supabase.from("markets").delete().eq("id", newMarket.id);
      continue;
    }

    console.log(`✅ Seeded market: ${m.slug} (${m.outcomes.length} outcomes)`);
  }

  await refreshSnapshot();
  console.log("\n🎉 Seeding complete!");
}

seed().catch((err) => {
  console.error("Fatal seed error:", err);
  process.exit(1);
});
