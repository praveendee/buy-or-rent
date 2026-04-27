import type { AllInputs, AnalysisResult, YearlyBreakdown } from './types';

/**
 * Calculate monthly mortgage payment (P&I) using standard amortization formula.
 */
function monthlyMortgagePayment(principal: number, annualRate: number, termYears: number): number {
  if (annualRate === 0) return principal / (termYears * 12);
  const r = annualRate / 100 / 12;
  const n = termYears * 12;
  return principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * Generate full amortization schedule returning principal and interest per year.
 */
function amortizationSchedule(
  principal: number,
  annualRate: number,
  termYears: number
): { principalPaid: number; interestPaid: number; endBalance: number }[] {
  const monthlyRate = annualRate / 100 / 12;
  const monthlyPmt = monthlyMortgagePayment(principal, annualRate, termYears);
  let balance = principal;
  const schedule: { principalPaid: number; interestPaid: number; endBalance: number }[] = [];

  for (let year = 0; year < termYears; year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    for (let m = 0; m < 12; m++) {
      const interest = balance * monthlyRate;
      const principal = Math.min(monthlyPmt - interest, balance);
      yearPrincipal += principal;
      yearInterest += interest;
      balance -= principal;
      if (balance < 0) balance = 0;
    }
    schedule.push({ principalPaid: yearPrincipal, interestPaid: yearInterest, endBalance: balance });
  }
  return schedule;
}

/**
 * Standard deduction amounts (2025 values, inflation-adjusted in calculation).
 */
export function getStandardDeduction(filingStatus: 'single' | 'married'): number {
  return filingStatus === 'married' ? 30000 : 15000;
}

/**
 * Core analysis: computes year-by-year comparison and final recommendation.
 */
export function runAnalysis(inputs: AllInputs): AnalysisResult {
  const { buy, rent, shared } = inputs;

  const downPayment = buy.homePrice * (buy.downPaymentPercent / 100);
  const loanAmount = buy.homePrice - downPayment;
  const closingCostsBuy = buy.homePrice * (buy.closingCostBuyPercent / 100);

  const monthlyPmt = monthlyMortgagePayment(loanAmount, buy.mortgageRate, buy.mortgageTerm);
  const amortization = amortizationSchedule(loanAmount, buy.mortgageRate, buy.mortgageTerm);

  // Upfront cash outlay for buying
  const upfrontCashBuy = downPayment + closingCostsBuy;

  // If renting, that upfront cash gets invested
  let rentInvestmentBalance = upfrontCashBuy;

  const yearlyBreakdown: YearlyBreakdown[] = [];
  let totalBuyCost = upfrontCashBuy;
  let totalRentCost = 0;
  let currentHomeValue = buy.homePrice;
  let currentRent = rent.monthlyRent;
  const monthlyInvReturn = Math.pow(1 + shared.investmentReturn / 100, 1 / 12) - 1;

  for (let year = 0; year < shared.timeHorizon; year++) {
    const amort = year < buy.mortgageTerm
      ? amortization[year]
      : { principalPaid: 0, interestPaid: 0, endBalance: 0 };

    // Home value appreciates
    if (year > 0) {
      currentHomeValue *= 1 + buy.homeAppreciation / 100;
    }

    // Property tax on current value
    const propertyTax = currentHomeValue * (buy.propertyTaxRate / 100);
    const homeInsurance = buy.homeInsurance * Math.pow(1 + shared.inflationRate / 100, year);
    const hoa = buy.hoaMonthly * 12 * Math.pow(1 + shared.inflationRate / 100, year);
    const maintenance = currentHomeValue * (buy.maintenancePercent / 100);

    // PMI: required if equity < 20% of current home value
    const loanBalance = amort.endBalance;
    const equityPercent = (currentHomeValue - loanBalance) / currentHomeValue;
    const pmi = equityPercent < 0.2 ? loanBalance * (buy.pmiRate / 100) : 0;

    // Tax savings from itemizing (mortgage interest + property tax + state/local)
    // SALT cap is $10,000
    const deductibleInterest = amort.interestPaid;
    const saltDeduction = Math.min(propertyTax, 10000);
    const totalItemized = deductibleInterest + saltDeduction;
    const standardDed = shared.standardDeduction * Math.pow(1 + shared.inflationRate / 100, year);
    const taxBenefit = shared.itemizeDeductions
      ? Math.max(0, totalItemized - standardDed) * (shared.marginalTaxRate / 100)
      : 0;

    const annualMortgage = monthlyPmt * 12;
    const totalBuyYearlyCost =
      annualMortgage + propertyTax + homeInsurance + hoa + maintenance + pmi - taxBenefit;

    // Rent side
    if (year > 0) {
      currentRent *= 1 + rent.rentIncrease / 100;
    }
    const annualRent = currentRent * 12;
    const rentersIns = rent.rentersInsurance * Math.pow(1 + shared.inflationRate / 100, year);
    const totalRentYearlyCost = annualRent + rentersIns;

    // Monthly savings from renting vs buying (could be negative)
    const monthlySavings = (totalBuyYearlyCost - totalRentYearlyCost) / 12;

    // Grow renter's investment balance monthly
    for (let m = 0; m < 12; m++) {
      rentInvestmentBalance *= 1 + monthlyInvReturn;
      // Add monthly savings if renting is cheaper
      rentInvestmentBalance += monthlySavings;
    }

    // Appreciate at end of year 0 too
    if (year === 0) {
      currentHomeValue *= 1 + buy.homeAppreciation / 100;
    }
    const homeEquity = currentHomeValue - loanBalance;

    totalBuyCost += totalBuyYearlyCost;
    totalRentCost += totalRentYearlyCost;

    // Buy net worth: home equity minus selling costs
    const sellingCosts = currentHomeValue * (buy.closingCostSellPercent / 100);
    const buyNetWorth = homeEquity - sellingCosts;

    yearlyBreakdown.push({
      year: year + 1,
      mortgagePayment: annualMortgage,
      principalPaid: amort.principalPaid,
      interestPaid: amort.interestPaid,
      propertyTax,
      homeInsurance,
      hoa,
      maintenance,
      pmi,
      taxSavingsBuy: taxBenefit,
      totalBuyCost: totalBuyYearlyCost,
      homeValue: currentHomeValue,
      loanBalance,
      homeEquity,
      buyNetWorth,
      rentPayment: annualRent,
      rentersInsurance: rentersIns,
      totalRentCost: totalRentYearlyCost,
      rentInvestmentBalance,
      rentNetWorth: rentInvestmentBalance,
      monthlySavingsByRenting: monthlySavings,
      cumulativeAdvantage: rentInvestmentBalance - buyNetWorth,
    });
  }

  const last = yearlyBreakdown[yearlyBreakdown.length - 1];
  const buyNetWorthFinal = last.buyNetWorth;
  const rentNetWorthFinal = last.rentNetWorth;
  const netAdvantage = buyNetWorthFinal - rentNetWorthFinal;

  // Find breakeven year
  let breakevenYear: number | null = null;
  for (let i = 1; i < yearlyBreakdown.length; i++) {
    const prev = yearlyBreakdown[i - 1].cumulativeAdvantage;
    const curr = yearlyBreakdown[i].cumulativeAdvantage;
    // Breakeven = when buy net worth exceeds rent net worth (cumulativeAdvantage goes negative)
    if (prev > 0 && curr <= 0) {
      breakevenYear = yearlyBreakdown[i].year;
      break;
    }
  }

  // Determine recommendation
  let recommendation: 'buy' | 'rent' | 'neutral';
  const threshold = buy.homePrice * 0.02; // 2% of home price as noise threshold
  if (netAdvantage > threshold) {
    recommendation = 'buy';
  } else if (netAdvantage < -threshold) {
    recommendation = 'rent';
  } else {
    recommendation = 'neutral';
  }

  // Breakeven home price: binary search
  const breakevenHomePrice = findBreakevenHomePrice(inputs);

  const formatted = (n: number) => '$' + Math.round(Math.abs(n)).toLocaleString();
  const summaryText =
    recommendation === 'buy'
      ? `Buying is better by ${formatted(netAdvantage)} over ${shared.timeHorizon} years. ` +
        (breakevenYear ? `Buying breaks even in year ${breakevenYear}.` : 'Buying is better from day one.') +
        ` You could afford up to ${formatted(breakevenHomePrice)} and still be better off buying.`
      : recommendation === 'rent'
      ? `Renting is better by ${formatted(netAdvantage)} over ${shared.timeHorizon} years. ` +
        `The maximum home price that makes buying worthwhile is ${formatted(breakevenHomePrice)}.`
      : `It's roughly a wash over ${shared.timeHorizon} years (difference: ${formatted(netAdvantage)}). ` +
        `The breakeven home price is approximately ${formatted(breakevenHomePrice)}.`;

  return {
    yearlyBreakdown,
    totalBuyCost,
    totalRentCost,
    buyNetWorthFinal,
    rentNetWorthFinal,
    netAdvantage,
    recommendation,
    breakevenYear,
    breakevenHomePrice,
    summaryText,
  };
}

/**
 * Binary search to find the maximum home price where buying net worth >= renting net worth.
 */
function findBreakevenHomePrice(inputs: AllInputs): number {
  let lo = 0;
  let hi = inputs.buy.homePrice * 5; // search up to 5x current price
  const tolerance = 500;

  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    const testInputs: AllInputs = {
      ...inputs,
      buy: { ...inputs.buy, homePrice: mid },
    };
    const result = quickNetAdvantage(testInputs);
    if (result > 0) {
      lo = mid; // buying still wins, try higher price
    } else {
      hi = mid; // buying loses, try lower price
    }
    if (hi - lo < tolerance) break;
  }
  return Math.round((lo + hi) / 2);
}

/**
 * Lightweight version of analysis that just returns net advantage (buy - rent).
 */
function quickNetAdvantage(inputs: AllInputs): number {
  const { buy, rent, shared } = inputs;
  const downPayment = buy.homePrice * (buy.downPaymentPercent / 100);
  const loanAmount = buy.homePrice - downPayment;
  const closingCostsBuy = buy.homePrice * (buy.closingCostBuyPercent / 100);
  const monthlyPmt = monthlyMortgagePayment(loanAmount, buy.mortgageRate, buy.mortgageTerm);
  const amortization = amortizationSchedule(loanAmount, buy.mortgageRate, buy.mortgageTerm);
  const upfrontCashBuy = downPayment + closingCostsBuy;
  let rentInvestmentBalance = upfrontCashBuy;
  let currentHomeValue = buy.homePrice;
  let currentRent = rent.monthlyRent;
  const monthlyInvReturn = Math.pow(1 + shared.investmentReturn / 100, 1 / 12) - 1;

  for (let year = 0; year < shared.timeHorizon; year++) {
    const amort = year < buy.mortgageTerm ? amortization[year] : { principalPaid: 0, interestPaid: 0, endBalance: 0 };
    if (year > 0) currentHomeValue *= 1 + buy.homeAppreciation / 100;
    const propertyTax = currentHomeValue * (buy.propertyTaxRate / 100);
    const homeInsurance = buy.homeInsurance * Math.pow(1 + shared.inflationRate / 100, year);
    const hoa = buy.hoaMonthly * 12 * Math.pow(1 + shared.inflationRate / 100, year);
    const maintenance = currentHomeValue * (buy.maintenancePercent / 100);
    const loanBalance = amort.endBalance;
    const equityPercent = (currentHomeValue - loanBalance) / currentHomeValue;
    const pmi = equityPercent < 0.2 ? loanBalance * (buy.pmiRate / 100) : 0;
    const deductibleInterest = amort.interestPaid;
    const saltDeduction = Math.min(propertyTax, 10000);
    const totalItemized = deductibleInterest + saltDeduction;
    const standardDed = shared.standardDeduction * Math.pow(1 + shared.inflationRate / 100, year);
    const taxBenefit = shared.itemizeDeductions
      ? Math.max(0, totalItemized - standardDed) * (shared.marginalTaxRate / 100)
      : 0;
    const totalBuyYearlyCost = monthlyPmt * 12 + propertyTax + homeInsurance + hoa + maintenance + pmi - taxBenefit;
    if (year > 0) currentRent *= 1 + rent.rentIncrease / 100;
    const rentersIns = rent.rentersInsurance * Math.pow(1 + shared.inflationRate / 100, year);
    const totalRentYearlyCost = currentRent * 12 + rentersIns;
    const monthlySavings = (totalBuyYearlyCost - totalRentYearlyCost) / 12;
    for (let m = 0; m < 12; m++) {
      rentInvestmentBalance *= 1 + monthlyInvReturn;
      rentInvestmentBalance += monthlySavings;
    }
    if (year === 0) currentHomeValue *= 1 + buy.homeAppreciation / 100;
  }

  const sellingCosts = currentHomeValue * (buy.closingCostSellPercent / 100);
  const loanBalance = shared.timeHorizon <= buy.mortgageTerm
    ? amortization[shared.timeHorizon - 1].endBalance : 0;
  const buyNetWorth = currentHomeValue - loanBalance - sellingCosts;
  return buyNetWorth - rentInvestmentBalance;
}

/**
 * Sensitivity analysis: vary one parameter and return net advantage for each value.
 */
export function sensitivityAnalysis(
  inputs: AllInputs,
  param: string,
  values: number[]
): { value: number; netAdvantage: number }[] {
  return values.map((v) => {
    const modified = JSON.parse(JSON.stringify(inputs)) as AllInputs;
    // Navigate to the correct nested property
    const parts = param.split('.');
    let obj: Record<string, unknown> = modified as unknown as Record<string, unknown>;
    for (let i = 0; i < parts.length - 1; i++) {
      obj = obj[parts[i]] as Record<string, unknown>;
    }
    obj[parts[parts.length - 1]] = v;
    return { value: v, netAdvantage: quickNetAdvantage(modified) };
  });
}
