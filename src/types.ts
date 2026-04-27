export interface BuyInputs {
  homePrice: number;
  downPaymentPercent: number;
  mortgageRate: number; // annual %
  mortgageTerm: number; // years
  closingCostBuyPercent: number;
  closingCostSellPercent: number;
  propertyTaxRate: number; // annual % of home value
  homeInsurance: number; // annual $
  hoaMonthly: number;
  maintenancePercent: number; // annual % of home value
  homeAppreciation: number; // annual %
  pmiRate: number; // annual % of loan if <20% down
}

export interface RentInputs {
  monthlyRent: number;
  rentersInsurance: number; // annual $
  rentIncrease: number; // annual %
}

export interface SharedInputs {
  timeHorizon: number; // years
  investmentReturn: number; // annual % (opportunity cost)
  inflationRate: number; // annual %
  marginalTaxRate: number; // %
  filingStatus: 'single' | 'married';
  itemizeDeductions: boolean;
  standardDeduction: number; // auto-filled from filing status
}

export interface AllInputs {
  buy: BuyInputs;
  rent: RentInputs;
  shared: SharedInputs;
}

export interface YearlyBreakdown {
  year: number;
  // Buy
  mortgagePayment: number;
  principalPaid: number;
  interestPaid: number;
  propertyTax: number;
  homeInsurance: number;
  hoa: number;
  maintenance: number;
  pmi: number;
  taxSavingsBuy: number;
  totalBuyCost: number;
  homeValue: number;
  loanBalance: number;
  homeEquity: number;
  buyNetWorth: number; // equity - selling costs + investment balance
  // Rent
  rentPayment: number;
  rentersInsurance: number;
  totalRentCost: number;
  rentInvestmentBalance: number; // money saved by renting invested
  rentNetWorth: number;
  // Comparison
  monthlySavingsByRenting: number;
  cumulativeAdvantage: number; // positive = renting better
}

export interface AnalysisResult {
  yearlyBreakdown: YearlyBreakdown[];
  totalBuyCost: number;
  totalRentCost: number;
  buyNetWorthFinal: number;
  rentNetWorthFinal: number;
  netAdvantage: number; // positive = buy better
  recommendation: 'buy' | 'rent' | 'neutral';
  breakevenYear: number | null; // year when buying becomes better
  breakevenHomePrice: number; // max home price where buying = renting
  summaryText: string;
}
