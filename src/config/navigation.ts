import type { LucideIcon } from "lucide-react";
import {
  AlertOctagon,
  Banknote,
  Building2,
  Calculator,
  FileDown,
  Flag,
  Globe,
  Hand,
  Presentation,
  Trophy,
  Landmark,
  Scale,
  Users,
  CalendarClock,
  Coins,
  HeartCrack,
  Network,
  Route,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** One-line summary of the feature group, used as the page subtitle. */
  description: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

/** Each tab is one feature group; every tab states the rules found in that group and shows them in the data.
 * Pages follow how a payment is built: parties, then amount and currency, then route, then what goes wrong, then impact and action. */
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Who & where",
    items: [
      { label: "Accounts & Names", path: "/accounts", icon: Users, description: "Who the customers are, and how their details are written" },
      { label: "Banks & Countries", path: "/geography", icon: Building2, description: "Which banks and countries send and receive" },
    ],
  },
  {
    title: "What & when",
    items: [
      { label: "Payment Values", path: "/values", icon: Banknote, description: "How big payments are, and why" },
      { label: "Currencies & FX", path: "/currency", icon: Coins, description: "Which currency is used, and at what exchange rate" },
      { label: "Time & Calendar", path: "/time", icon: CalendarClock, description: "When payments are made" },
    ],
  },
  {
    title: "How it travels",
    items: [
      { label: "Routing & Speed", path: "/routing", icon: Route, description: "How payments travel between banks, and how long it takes" },
      { label: "Correspondent Banking", path: "/correspondent", icon: Landmark, description: "How banks hold each other's currencies" },
    ],
  },
  {
    title: "What goes wrong",
    items: [
      { label: "Mistakes & Recalls", path: "/mistakes", icon: AlertOctagon, description: "Fat-finger amounts, duplicate payments and customer recalls" },
      { label: "Scams", path: "/scams", icon: HeartCrack, description: "Romance scams, CEO scams and invoice fraud" },
      { label: "Mule Network", path: "/mules", icon: Network, description: "The accounts that receive scam money" },
      { label: "Country & Bank Risk", path: "/risk", icon: Globe, description: "Where scam money lands, where mules come from, who loses" },
    ],
  },
  {
    title: "Money & impact",
    items: [
      { label: "Settlement & Liquidity", path: "/settlement", icon: Scale, description: "Netting, cash needs, typo shocks and time zones" },
      { label: "Cost & Risk", path: "/cost", icon: Calculator, description: "What payments cost, what scams lose, and where risk hides" },
    ],
  },
  {
    title: "What Swift should do",
    items: [
      { label: "Swift Goals Scorecard", path: "/goals", icon: Flag, description: "The data measured against Swift's own goals" },
      { label: "Stop the Money", path: "/action", icon: Hand, description: "Who can catch what, how much time there is to act, and a five-control playbook" },
    ],
  },
];

export interface NavEntry extends NavItem {
  section: string;
}

export const NAV_ITEMS: NavEntry[] = NAV_SECTIONS.flatMap((section) =>
  section.items.map((item) => ({ ...item, section: section.title })),
);

/** Print view: every tab on its own sheet, for the PDF submission. */
export const REPORT_ITEM: NavItem = {
  label: "PDF report",
  path: "/report",
  icon: FileDown,
  description: "All tabs as printable pages",
};

/** Presentation view: the 16:9 slide deck, printable to PDF. */
export const DECK_ITEM: NavItem = {
  label: "Slide deck",
  path: "/deck",
  icon: Presentation,
  description: "The 20-slide presentation (16:9)",
};

/** Grand Finale pitch: the deck without its methodology slides, adjusted separately for the final. */
export const FINAL_ITEM: NavItem = {
  label: "Final pitch",
  path: "/final",
  icon: Trophy,
  description: "The Grand Finale pitch slides (16:9)",
};

/** Copyright line shown at the foot of every dashboard page and printed sheet. */
export const COPYRIGHT = "© 2026 Amaze Amaze Amaze. Prepared for the Swift × UM Datathon 2026 (UMDAC) only; not for any other use.";
