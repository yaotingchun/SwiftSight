import type { ComponentType } from "react";
import { AccountsPage } from "./Accounts/AccountsPage";
import { ActionPage } from "./Action/ActionPage";
import { CostPage } from "./Cost/CostPage";
import { CorrespondentPage } from "./Correspondent/CorrespondentPage";
import { CurrencyPage } from "./Currency/CurrencyPage";
import { GeographyPage } from "./Geography/GeographyPage";
import { GoalsPage } from "./Goals/GoalsPage";
import { MistakesPage } from "./Mistakes/MistakesPage";
import { MulesPage } from "./Mules/MulesPage";
import { RiskPage } from "./Risk/RiskPage";
import { RoutingPage } from "./Routing/RoutingPage";
import { ScamsPage } from "./Scams/ScamsPage";
import { SettlementPage } from "./Settlement/SettlementPage";
import { TimePage } from "./Time/TimePage";
import { ValuesPage } from "./Values/ValuesPage";

/** Maps each sidebar path to the page that renders that feature group. `part` is only used by the print report. */
export const PAGE_COMPONENTS: Record<string, ComponentType<{ part?: number }>> = {
  "/goals": GoalsPage,
  "/time": TimePage,
  "/currency": CurrencyPage,
  "/values": ValuesPage,
  "/geography": GeographyPage,
  "/routing": RoutingPage,
  "/correspondent": CorrespondentPage,
  "/settlement": SettlementPage,
  "/accounts": AccountsPage,
  "/scams": ScamsPage,
  "/mistakes": MistakesPage,
  "/mules": MulesPage,
  "/risk": RiskPage,
  "/cost": CostPage,
  "/action": ActionPage,
};

/** Tabs too long for one printed sheet, and how many sheets they are split over (the page renders `part` 1..n). */
export const REPORT_PARTS: Record<string, number> = {};
