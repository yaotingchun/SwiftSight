# SwiftSight

Cross-border payments dashboard for the UMDAC Datathon 2026 (Swift dataset), by team Amaze Amaze Amaze.
It shows the rules we reconstructed from Swift's 10-million-payment dataset, the evidence behind each one, and what
they mean for Swift. Built with Vite + React + TypeScript; styling via CSS Modules and shared design tokens.

## Why this matters

Swift moves payments for over 11,000 institutions, but real payment data is confidential. Banks that want to test
fraud checks need payments that behave like real ones without being real ones. In the preliminary round we
reconstructed **61 rules** that explain how Swift's dataset was built. In the Grand Finale we turned those rules into a
dataset generator (`../dataset_generator`) that copies no real record but closely matches the original. This
dashboard is the evidence behind every rule.

## How a payment is built

Every payment in the data is built in six steps, in a fixed order:

1. **Who pays whom**: the sender, the receiver and their banks and countries
2. **How much**: the amount
3. **Which currency**: the payment currency and the day's exchange rate
4. **When**: the timestamp
5. **Which route**: the middle banks, the delays and the "…" gaps
6. **What goes wrong**: typos, duplicates, recalls and scams

We know the order because each step leaves traces on later steps, never on earlier ones. For example, scam payments
never have a noisy receiving bank, so the mule must be swapped in after the route is built. The generator follows
the same six steps. Its reference tables are rebuilt from the original data, and every output is checked against our
evaluation script.

## What we found

### 1. Who sends: one hidden customer list (Accounts & Names)

- Every sender comes from one hidden list of about **1 million customers**, sorted A to Z by country. The list is
  encoded in the account numbers, which is why the customers form continuous country blocks.
- A few large senders dominate: the **top 1% of senders make 46% of payments**.
- **Small firms carry 6× more CEO-scam risk** per payment. Scammers target companies, not payments, and a small firm
  often has one person approving payments, so one fake email is enough.

### 2. Where they sit: countries behave predictably (Banks & Countries)

- A country's payment volume follows its **population and wealth**, which together explain **71%** of the
  differences between countries. Financial centres handle far more than their size: the **Isle of Man about 13×**.
- Scams have a fingerprint here: they are much more likely to **cross borders** (CEO scams 6× more), because mule
  accounts often sit abroad. Mistakes such as typos and duplicates do not.

### 3. How much: two factors set the amount (Payment Values)

- Payment size follows two factors: **who pays whom** and **the sender country's wealth (GDP)**.
- Every payment type follows the same bell-shaped spread on a log scale, shifted by a steady **7× step** per
  business on the payment: B2C and C2B are about 7× bigger than C2C, and B2B about **49×**.
- A **10× richer** sending country sends **10× bigger** payments.

### 4. Which currency: the choice gives scams away (Currencies & FX)

- **89%** of payments use the sender's home currency.
- The hidden **daily exchange rates** can be rebuilt from round local amounts (such as 1,000 or 5,000) that repeat
  hundreds of times a day: a round local amount always converts to the same dollar figure on the same day.
- Normal payments use the receiver's currency **19%** of the time; scams only **4%**. This is not a coincidence. The
  currency is chosen with the original payee in mind, then the receiver is swapped for a mule, usually in a
  different country, so the currency rarely fits the mule's country.

### 5. When: one office-hours clock (Time & Calendar)

- On the world clock the countries look messy. Shifted to **local time**, all of them follow the same
  **office-hours curve**.
- Weekends carry about **a third** of a weekday's volume, and there are **no holidays**.
- Scams follow the same clock, so **time of day alone cannot catch fraud**, and any timing check must use the
  sender's local time.

### 6. Which route: a simple random rule (Routing & Speed)

- **63%** of payments go direct, and each extra middle bank is about **3× less likely**: an exact **1/e decay**, so
  route length is drawn by one simple random rule.
- Middle banks are chosen by **size**, with the **Frankfurt, London and Zurich** hubs used **2–3× more** than their
  size suggests.
- The **"…"** in some routes changes nothing in the data. In the real world it marks a hop that does not send
  tracking updates.

### 7. Which middle bank: currencies stay home (Correspondent Banking)

- **A currency never leaves home**: dollar payments between two non-US banks pass through a US bank **3× more** often.
- Small currencies hang on a few banks: the **top five carry over half** of their traffic (pound, franc and yen). That
  is concentration risk: if one bank fails, those payments have nowhere to go.
- **68–84%** of scam payments use a **bank pair never seen before**, against 13% of normal payments. Swift can see
  this signal from **bank codes alone**. It is the first sign of things going wrong.

### 8. Mistakes: typos and duplicates (Mistakes & Recalls)

- **A typo is a normal amount with the decimal point moved.** Typos are rare but carry **18% of all money**, more
  than all scams combined.
- Most typos are small and invisible; the money sits in a few huge slips. One **confirmation check at 10,000×** the
  sender's usual amount would catch **93% of typo money**.
- **Duplicates** are **2–5 exact copies** of the same payment, always **within 2 hours**, so a short copy check
  could stop them.
- **Benford's first-digit test**, which auditors use to spot fake numbers, **misses typos**, because moving a decimal
  point never changes the first digit. It only flags duplicates, whose first digit gets counted several times.

### 9. Scams: clear patterns (Scams)

- **Romance scams escalate.** A victim who has usually never paid anyone before sends **2–8 payments**, about
  **4 minutes apart**, each about **1.5× the last**. Because the amounts grow, stopping at the **second payment saves
  95%** of the money.
- **Scam money flows to poorer countries**: each 10× poorer country receives about **16× more**. FATF listing adds
  nothing once income is accounted for.

### 10. Every scam ends at a mule (Mule Network)

- All scam money lands in just **1,068 mule accounts**, which receive all three scam types. It is **one shared pool of
  mules**, not separate gangs.
- Mules are not fake accounts: **95% are existing bank customers** (109× more likely to be on the customer list than
  chance), so onboarding checks cannot stop them.
- Victims sit in very different places in the payment network:
  - **Romance victims sit at the edge (6%).** These scams are one-to-one and target isolated people: 79% had never
    paid anyone before.
  - **CEO and invoice victims sit in the busy centre (83–92%).** They are busy firms, where one fake invoice hides
    among many real ones.
  - Both end at the **same shared mules**, which only the network can see.

## The takeaway: fraud ends at the receiving side, and only the network can see it

- **One bank vs the network.** For CEO scams, the paying bank's own reports show the receiver is a mule only
  **0.3%** of the time. Combine reports from all banks and it is **49%** (invoice: 0.6% vs 54%). Both figures count
  only scams reported before each payment.
- **Scams leave traces along the way:**
  - 68–84% travel on **bank routes never seen before**;
  - they pay in the **receiver's currency only 4%** of the time, against 19% normally;
  - they land with mules who are **existing customers**, so onboarding checks cannot stop them.
- **There is time to act.** Scam payments are slower than normal ones, because mules tend to sit at slow receiving
  banks: **53%** are still in flight after 15 minutes, against 28% of normal payments.
- **It matters most where Swift is speeding up first.** The markets Swift is speeding up first are scam hotspots:
  **Pakistan receives 211× its fair share** of scams.

## What Swift can do

1. **Share confirmed mules.** When any bank confirms a scam, flag that receiving account for everyone. That alone lifts
   CEO-scam detection from **0.3% to 49%**.
2. **Flag brand-new bank-to-bank routes**, using bank codes only, with no customer data.
3. **Rank receiving banks by past scam rate.** Watching just **1% of traffic catches half** of later scams.
4. **Link mules across banks.** One mule in the data collected from **22 victims, each at a different bank**.
5. **Use the 15-minute window** to alert the receiving bank to hold the payment before it settles.

> One bank sees a victim. Swift sees the mule.

## From rules to a generator

The generator applies the 61 rules in the six steps above, then each rule was fine-tuned against a gap we measured:

| Fix | Before → after |
|---|---|
| Rebuild free text to match the original's layout lengths | text score 95.0 → 99.8 |
| Cap decimal shifts at the original's top ($15.7B) | typo mean $65M (target $90M) |
| Rank-map the top 1% of payment amounts | overall mean $97.0K vs $97.2K |
| Give each scam type the original's delays | median 747 s vs 741 s (CEO), 1,272 s vs 1,148 s (romance) |

**Result: 95.93 on the Grand Finale leaderboard** (distributions 97.4, text 99.7, network 88.3), with no original
record copied. Most gaps sit close to the noise floor, which is how much two random samples of the original differ
from each other. The one real gap is how often bank pairs repeat, which is why the network score is 88.

## The dashboard

Fifteen tabs, ordered the way a payment is built:

| Section | Tabs |
|---|---|
| Who & where | Accounts & Names · Banks & Countries |
| What & when | Payment Values · Currencies & FX · Time & Calendar |
| How it travels | Routing & Speed · Correspondent Banking |
| What goes wrong | Mistakes & Recalls · Scams · Mule Network · Country & Bank Risk |
| Money & impact | Settlement & Liquidity · Cost & Risk |
| What Swift should do | Swift Goals Scorecard · Stop the Money |

Each tab states its rules with a confidence tag (Exact, Strong or Likely), shows a chart for every rule, and ends
with what the rules mean in the real world. Outside figures (World Bank, FATF, OFAC, G20 targets) are used only to
explain patterns and are cited in APA style.

Three print views sit below the tabs in the sidebar:
- **PDF report** (`/report`): every tab on its own A3 sheet (15 pages). A ready-made copy is in `../SwiftSight_Report.pdf`.
- **Slide deck** (`/deck`): the preliminary-round presentation, 20 slides at 16:9.
- **Final pitch** (`/final`): the Grand Finale presentation, 18 slides plus 5 backup slides at 16:9.

In each view, click **Save as PDF**, choose "Save as PDF" and tick "Background graphics".

## Run

```bash
npm install
npm run dev
```

Requires **Node.js 22.12+** (Vite 8). On older Node, npm skips the native bundler/linter binaries.

## Structure

```
src/
  styles/        tokens.css (colours, spacing, type) + global.css (reset/base)
  config/        navigation.ts – feature tabs grouped into sections (single source for sidebar + routes)
  hooks/         reusable hooks (e.g. sidebar collapsed state)
  components/
    layout/      AppLayout (shell) and Sidebar (brand, nav items, footer)
    charts/      shared chart components (dot plots, ring graph, world map, heat table, ...)
    ui/          page building blocks (page header, rule list, chart card, sources, ...)
  pages/         one folder per tab, plus Report (/report), Deck (/deck) and Final (/final)
  assets/        logos
```

Each component owns a `*.module.css` file next to it; colours and spacing come only from `styles/tokens.css`.

## Data

Every tab reads one JSON file from `public/data/`. They are produced from the cached parquet by
`python analysis/export_dashboard_data.py` (run from the project root, takes about 15 minutes), except
`ml.json` (machine-learning results shown on Time, Routing, Detection and Mule Network), which comes from `python analysis/ml_insights.py` (about 4 minutes).
Extra fields (typo money by size of slip, duplicate groups, bank hubs, domestic vs cross-border risk, the receiving-bank watchlist,
CEO risk by company size, FATF lists vs income, the largest payments, and the data behind the Stop the Money and
Country & Bank Risk tabs: action.json, risk.json) are added afterwards by
`python analysis/export_visual_extras.py` (about 1 minute); run it after the main export.
The Cost & Risk tab (`cost.json`: payment cost vs the G20 targets, extra conversions, scam loss in basis points, money per alert,
the typo risk model and high-risk middle banks) comes from `python analysis/export_cost_risk.py` (about 2 minutes); run it last.
