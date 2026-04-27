import type { AllInputs } from './types';
import { getStandardDeduction } from './calculator';

export const defaultInputs: AllInputs = {
  buy: {
    homePrice: 400000,
    downPaymentPercent: 20,
    mortgageRate: 6.5,
    mortgageTerm: 30,
    closingCostBuyPercent: 3,
    closingCostSellPercent: 6,
    propertyTaxRate: 1.2,
    homeInsurance: 1800,
    hoaMonthly: 0,
    maintenancePercent: 1,
    homeAppreciation: 3.5,
    pmiRate: 0.5,
  },
  rent: {
    monthlyRent: 2000,
    rentersInsurance: 200,
    rentIncrease: 4,
  },
  shared: {
    timeHorizon: 7,
    investmentReturn: 8,
    inflationRate: 2.5,
    marginalTaxRate: 24,
    filingStatus: 'single',
    itemizeDeductions: true,
    standardDeduction: getStandardDeduction('single'),
  },
};
