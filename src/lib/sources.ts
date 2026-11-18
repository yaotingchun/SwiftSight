export interface Source {
  /** Full APA 7 reference, without the URL. */
  apa: string;
  url: string;
}

/** Shared outside references, cited in APA style. Only used to explain or scale patterns, never as payment data. */
export const SOURCES = {
  wbGdp: { apa: "World Bank. (n.d.). GDP per capita (current US$) [Data set]. World Development Indicators. Retrieved November 17, 2026, from", url: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD" },
  wbPop: { apa: "World Bank. (n.d.). Population, total [Data set]. World Development Indicators. Retrieved November 17, 2026, from", url: "https://data.worldbank.org/indicator/SP.POP.TOTL" },
  wbIncome: { apa: "World Bank. (n.d.). World Bank country and lending groups. Retrieved November 17, 2026, from", url: "https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups" },
  fatfGrey: { apa: "Financial Action Task Force. (2023a, June 23). Jurisdictions under increased monitoring – June 2023.", url: "https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/Increased-monitoring-june-2023.html" },
  fatfBlack: { apa: "Financial Action Task Force. (2023b, June 23). High-risk jurisdictions subject to a call for action – June 2023.", url: "https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/Call-for-action-June-2023.html" },
  fsb: { apa: "Financial Stability Board. (2021, October 13). Targets for addressing the four challenges of cross-border payments: Final report.", url: "https://www.fsb.org/2021/10/targets-for-addressing-the-four-challenges-of-cross-border-payments-final-report/" },
  swiftRetail: { apa: "Swift. (2026, March 5). Swift accelerates transformation of consumer payments as banks roll out new framework for retail transactions [Press release].", url: "https://www.swift.com/about-us/media-centre/press-releases/swift-accelerates-transformation-consumer-payments-banks-roll-out-new-framework-retail-transactions" },
  swiftFraud: { apa: "Swift. (2025, September 15). Swift AI innovation creates blueprint for banks to stop fraud faster through cross-border collaboration [Press release].", url: "https://www.swift.com/about-us/media-centre/press-releases/swift-ai-innovation-creates-blueprint-banks-stop-fraud-faster-through-cross-border-collaboration" },
  ofac: { apa: "Office of Foreign Assets Control. (n.d.). Sanctions programs and country information. U.S. Department of the Treasury. Retrieved November 18, 2026, from", url: "https://ofac.treasury.gov/sanctions-programs-and-country-information" },
  swiftAddress: { apa: "Swift. (2026, August 27). Swift accepts community request to extend structured address migration for ISO 20022 payment messages [News].", url: "https://www.swift.com/insights/news/swift-accepts-community-request-extend-structured-address-migration-iso-20022-payment-messages" },
  psrApp: { apa: "Payment Systems Regulator. (n.d.). APP scams. Retrieved November 18, 2026, from", url: "https://www.psr.org.uk/our-work/app-scams/" },
} satisfies Record<string, Source>;
