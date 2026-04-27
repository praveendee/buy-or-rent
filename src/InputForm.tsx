import React from 'react';
import type { AllInputs } from './types';
import { getStandardDeduction } from './calculator';

interface Props {
  inputs: AllInputs;
  onChange: (inputs: AllInputs) => void;
}

const Tip: React.FC<{ text: string }> = ({ text }) => (
  <span className="tooltip-container">
    <span style={{ cursor: 'help', opacity: 0.5 }}>ⓘ</span>
    <span className="tooltip-content">{text}</span>
  </span>
);

function Field({
  label, value, onChange, suffix, tip, min, max, step,
}: {
  label: string; value: number; onChange: (v: number) => void;
  suffix?: string; tip?: string; min?: number; max?: number; step?: number;
}) {
  return (
    <div className="input-group">
      <label>
        <span>{label} {tip && <Tip text={tip} />}</span>
        {suffix && <span style={{ fontSize: '0.75rem' }}>{suffix}</span>}
      </label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        step={step || 1}
      />
    </div>
  );
}

export const InputForm: React.FC<Props> = ({ inputs, onChange }) => {
  const setBuy = (key: string, val: number) => {
    onChange({ ...inputs, buy: { ...inputs.buy, [key]: val } });
  };
  const setRent = (key: string, val: number) => {
    onChange({ ...inputs, rent: { ...inputs.rent, [key]: val } });
  };
  const setShared = (key: string, val: number | string | boolean) => {
    const updated = { ...inputs, shared: { ...inputs.shared, [key]: val } };
    if (key === 'filingStatus') {
      updated.shared.standardDeduction = getStandardDeduction(val as 'single' | 'married');
    }
    onChange(updated);
  };

  return (
    <div className="form-section">
      <div className="card">
        <div className="card-title">🏠 Buying Costs</div>
        <Field label="Home Price" value={inputs.buy.homePrice} onChange={(v) => setBuy('homePrice', v)} suffix="$" tip="Total purchase price of the home" step={10000} />
        <div className="input-row">
          <Field label="Down Payment" value={inputs.buy.downPaymentPercent} onChange={(v) => setBuy('downPaymentPercent', v)} suffix="%" tip="Percentage of home price. Below 20% triggers PMI." step={1} />
          <Field label="Mortgage Rate" value={inputs.buy.mortgageRate} onChange={(v) => setBuy('mortgageRate', v)} suffix="%" tip="Annual fixed mortgage interest rate" step={0.125} />
        </div>
        <div className="input-row">
          <Field label="Loan Term" value={inputs.buy.mortgageTerm} onChange={(v) => setBuy('mortgageTerm', v)} suffix="yrs" />
          <Field label="Home Appreciation" value={inputs.buy.homeAppreciation} onChange={(v) => setBuy('homeAppreciation', v)} suffix="%" tip="Annual increase in home value. Historical average ≈ 3-4%" step={0.5} />
        </div>
        <hr className="section-divider" />
        <div className="input-row">
          <Field label="Property Tax Rate" value={inputs.buy.propertyTaxRate} onChange={(v) => setBuy('propertyTaxRate', v)} suffix="%" tip="Annual property tax as % of home value" step={0.1} />
          <Field label="Home Insurance" value={inputs.buy.homeInsurance} onChange={(v) => setBuy('homeInsurance', v)} suffix="$/yr" step={100} />
        </div>
        <div className="input-row">
          <Field label="HOA Monthly" value={inputs.buy.hoaMonthly} onChange={(v) => setBuy('hoaMonthly', v)} suffix="$/mo" step={50} />
          <Field label="Maintenance" value={inputs.buy.maintenancePercent} onChange={(v) => setBuy('maintenancePercent', v)} suffix="%" tip="Annual maintenance cost as % of home value. Rule of thumb: 1%" step={0.25} />
        </div>
        <div className="input-row">
          <Field label="Closing (Buy)" value={inputs.buy.closingCostBuyPercent} onChange={(v) => setBuy('closingCostBuyPercent', v)} suffix="%" tip="One-time buying closing costs as % of price" step={0.5} />
          <Field label="Closing (Sell)" value={inputs.buy.closingCostSellPercent} onChange={(v) => setBuy('closingCostSellPercent', v)} suffix="%" tip="Selling costs including agent fees (typically 5-6%)" step={0.5} />
        </div>
        {inputs.buy.downPaymentPercent < 20 && (
          <Field label="PMI Rate" value={inputs.buy.pmiRate} onChange={(v) => setBuy('pmiRate', v)} suffix="%" tip="Private Mortgage Insurance rate on loan balance" step={0.1} />
        )}
      </div>

      <div className="card">
        <div className="card-title">🏢 Renting Costs</div>
        <Field label="Monthly Rent" value={inputs.rent.monthlyRent} onChange={(v) => setRent('monthlyRent', v)} suffix="$/mo" step={100} />
        <div className="input-row">
          <Field label="Annual Increase" value={inputs.rent.rentIncrease} onChange={(v) => setRent('rentIncrease', v)} suffix="%" tip="Expected yearly rent increase. National average ≈ 3-5%" step={0.5} />
          <Field label="Renter's Insurance" value={inputs.rent.rentersInsurance} onChange={(v) => setRent('rentersInsurance', v)} suffix="$/yr" step={25} />
        </div>
      </div>

      <div className="card">
        <div className="card-title">⚙️ Assumptions</div>
        <Field label="Time Horizon" value={inputs.shared.timeHorizon} onChange={(v) => setShared('timeHorizon', v)} suffix="years" tip="How long you plan to stay. Key factor in the decision!" min={1} max={40} />
        <div className="input-row">
          <Field label="Investment Return" value={inputs.shared.investmentReturn} onChange={(v) => setShared('investmentReturn', v)} suffix="%" tip="Expected annual return on invested savings. S&P 500 avg ≈ 7-10%" step={0.5} />
          <Field label="Inflation Rate" value={inputs.shared.inflationRate} onChange={(v) => setShared('inflationRate', v)} suffix="%" step={0.5} />
        </div>
        <hr className="section-divider" />
        <div className="section-label">Tax Information</div>
        <div className="input-row">
          <Field label="Marginal Tax Rate" value={inputs.shared.marginalTaxRate} onChange={(v) => setShared('marginalTaxRate', v)} suffix="%" tip="Your federal marginal tax bracket" step={1} />
          <div className="input-group">
            <label>Filing Status</label>
            <select
              value={inputs.shared.filingStatus}
              onChange={(e) => setShared('filingStatus', e.target.value)}
            >
              <option value="single">Single</option>
              <option value="married">Married Filing Jointly</option>
            </select>
          </div>
        </div>
        <div className="input-group">
          <label>
            <span>
              <input
                type="checkbox"
                checked={inputs.shared.itemizeDeductions}
                onChange={(e) => setShared('itemizeDeductions', e.target.checked)}
                style={{ marginRight: 6 }}
              />
              Itemize deductions
              <Tip text="If checked, mortgage interest and property tax deductions are calculated against the standard deduction. Only the amount ABOVE standard deduction saves taxes." />
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
