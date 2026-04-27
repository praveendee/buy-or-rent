import React, { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ResponsiveContainer, BarChart, Bar, ReferenceLine, Area, AreaChart,
} from 'recharts';
import type { AnalysisResult, AllInputs } from './types';
import { sensitivityAnalysis } from './calculator';

const fmt = (n: number) => '$' + Math.round(Math.abs(n)).toLocaleString();
const fmtK = (n: number) => '$' + Math.round(n / 1000) + 'k';

const Tip: React.FC<{ text: string }> = ({ text }) => (
  <span className="tooltip-container">
    <span style={{ cursor: 'help', opacity: 0.5, marginLeft: 4 }}>ⓘ</span>
    <span className="tooltip-content">{text}</span>
  </span>
);

export const Results: React.FC<{ result: AnalysisResult; inputs: AllInputs }> = ({ result, inputs }) => {
  const [tab, setTab] = useState<'overview' | 'breakdown' | 'sensitivity'>('overview');

  return (
    <div>
      {/* Verdict */}
      <div className={`card verdict-card ${result.recommendation}`}>
        <div className={`verdict-badge ${result.recommendation}`}>
          {result.recommendation === 'buy' ? '🏠 Buy' : result.recommendation === 'rent' ? '🏢 Rent' : '⚖️ Toss-up'}
        </div>
        <div className={`verdict-amount ${result.netAdvantage >= 0 ? 'positive' : 'negative'}`}>
          {result.netAdvantage >= 0 ? '+' : '-'}{fmt(result.netAdvantage)}
        </div>
        <div className="verdict-text">{result.summaryText}</div>
      </div>

      {/* Breakeven Stats */}
      <div className="card">
        <div className="card-title">📊 Key Metrics</div>
        <div className="breakeven-card">
          <div className="breakeven-item">
            <div className="label">
              Max Home Price to Buy
              <Tip text="The highest home price at which buying still beats renting over your time horizon. Above this price, you're better off renting and investing the difference." />
            </div>
            <div className="value">{fmt(result.breakevenHomePrice)}</div>
          </div>
          <div className="breakeven-item">
            <div className="label">
              Breakeven Year
              <Tip text="The year at which buying overtakes renting in net worth. Before this year, renting is financially better. After it, buying pulls ahead thanks to equity buildup and appreciation." />
            </div>
            <div className="value">{result.breakevenYear ? `Year ${result.breakevenYear}` : 'N/A'}</div>
          </div>
          <div className="breakeven-item">
            <div className="label">
              Buy Net Worth
              <Tip text="Your total wealth from buying at the end of the time horizon: home equity (home value minus remaining loan) minus selling costs (agent fees, closing costs)." />
            </div>
            <div className="value">{fmt(result.buyNetWorthFinal)}</div>
          </div>
          <div className="breakeven-item">
            <div className="label">
              Rent Net Worth
              <Tip text="Your total wealth from renting: the down payment and monthly savings (difference between buy and rent costs) invested in the stock market over the full time horizon." />
            </div>
            <div className="value">{fmt(result.rentNetWorthFinal)}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Charts</button>
        <button className={`tab ${tab === 'breakdown' ? 'active' : ''}`} onClick={() => setTab('breakdown')}>Year-by-Year</button>
        <button className={`tab ${tab === 'sensitivity' ? 'active' : ''}`} onClick={() => setTab('sensitivity')}>Sensitivity</button>
      </div>

      {tab === 'overview' && <OverviewCharts result={result} />}
      {tab === 'breakdown' && <BreakdownTable result={result} />}
      {tab === 'sensitivity' && <SensitivityPanel inputs={inputs} />}
    </div>
  );
};

const OverviewCharts: React.FC<{ result: AnalysisResult }> = ({ result }) => {
  const data = result.yearlyBreakdown.map((y) => ({
    year: `Y${y.year}`,
    'Buy Net Worth': Math.round(y.buyNetWorth),
    'Rent Net Worth': Math.round(y.rentNetWorth),
    'Annual Buy Cost': Math.round(y.totalBuyCost),
    'Annual Rent Cost': Math.round(y.totalRentCost),
    'Advantage (Rent)': Math.round(y.cumulativeAdvantage),
  }));

  return (
    <>
      <div className="card">
        <div className="card-title">Net Worth Over Time</div>
        <div className="chart-container">
          <ResponsiveContainer>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3347" />
              <XAxis dataKey="year" tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <YAxis tickFormatter={fmtK} tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <RTooltip
                contentStyle={{ background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8 }}
                formatter={(v) => fmt(Number(v))}
              />
              <Legend />
              <Area type="monotone" dataKey="Buy Net Worth" stroke="#22c55e" fill="#22c55e22" strokeWidth={2} />
              <Area type="monotone" dataKey="Rent Net Worth" stroke="#6c63ff" fill="#6c63ff22" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Annual Cost Comparison</div>
        <div className="chart-container">
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3347" />
              <XAxis dataKey="year" tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <YAxis tickFormatter={fmtK} tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <RTooltip
                contentStyle={{ background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8 }}
                formatter={(v) => fmt(Number(v))}
              />
              <Legend />
              <Bar dataKey="Annual Buy Cost" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Annual Rent Cost" fill="#6c63ff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Cumulative Advantage (Positive = Rent Better)</div>
        <div className="chart-container">
          <ResponsiveContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3347" />
              <XAxis dataKey="year" tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <YAxis tickFormatter={fmtK} tick={{ fill: '#8b8fa3', fontSize: 12 }} />
              <RTooltip
                contentStyle={{ background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8 }}
                formatter={(v) => fmt(Number(v))}
              />
              <ReferenceLine y={0} stroke="#8b8fa3" />
              <Bar
                dataKey="Advantage (Rent)"
                fill="#6c63ff"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
};

const BreakdownTable: React.FC<{ result: AnalysisResult }> = ({ result }) => (
  <div className="card">
    <div className="card-title">Year-by-Year Breakdown</div>
    <div className="table-scroll">
      <table className="breakdown-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Home Value</th>
            <th>Mortgage P&I</th>
            <th>Prop Tax</th>
            <th>Maint+Ins</th>
            <th>Tax Savings</th>
            <th>Buy Total</th>
            <th>Rent</th>
            <th>Rent Total</th>
            <th>Buy NW</th>
            <th>Rent NW</th>
          </tr>
        </thead>
        <tbody>
          {result.yearlyBreakdown.map((y) => (
            <tr key={y.year}>
              <td>{y.year}</td>
              <td>{fmt(y.homeValue)}</td>
              <td>{fmt(y.mortgagePayment)}</td>
              <td>{fmt(y.propertyTax)}</td>
              <td>{fmt(y.maintenance + y.homeInsurance + y.hoa)}</td>
              <td style={{ color: '#22c55e' }}>{fmt(y.taxSavingsBuy)}</td>
              <td>{fmt(y.totalBuyCost)}</td>
              <td>{fmt(y.rentPayment)}</td>
              <td>{fmt(y.totalRentCost)}</td>
              <td style={{ fontWeight: 600 }}>{fmt(y.buyNetWorth)}</td>
              <td style={{ fontWeight: 600 }}>{fmt(y.rentNetWorth)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const SensitivityPanel: React.FC<{ inputs: AllInputs }> = ({ inputs }) => {
  const analyses = useMemo(() => ({
    homePrice: sensitivityAnalysis(inputs, 'buy.homePrice',
      Array.from({ length: 11 }, (_, i) => inputs.buy.homePrice * (0.7 + i * 0.06))
    ),
    mortgageRate: sensitivityAnalysis(inputs, 'buy.mortgageRate',
      Array.from({ length: 11 }, (_, i) => 3 + i * 0.5)
    ),
    timeHorizon: sensitivityAnalysis(inputs, 'shared.timeHorizon',
      Array.from({ length: 15 }, (_, i) => i + 1)
    ),
    rentIncrease: sensitivityAnalysis(inputs, 'rent.rentIncrease',
      Array.from({ length: 11 }, (_, i) => i * 1)
    ),
    appreciation: sensitivityAnalysis(inputs, 'buy.homeAppreciation',
      Array.from({ length: 11 }, (_, i) => i * 1)
    ),
    investReturn: sensitivityAnalysis(inputs, 'shared.investmentReturn',
      Array.from({ length: 11 }, (_, i) => 2 + i * 1)
    ),
  }), [inputs]);

  const charts: { key: keyof typeof analyses; title: string; xLabel: string; fmt: (v: number) => string }[] = [
    { key: 'homePrice', title: 'Home Price', xLabel: 'Price', fmt: fmtK },
    { key: 'mortgageRate', title: 'Mortgage Rate', xLabel: 'Rate %', fmt: (v) => v.toFixed(1) + '%' },
    { key: 'timeHorizon', title: 'Time Horizon', xLabel: 'Years', fmt: (v) => v + 'y' },
    { key: 'rentIncrease', title: 'Rent Increase Rate', xLabel: 'Rate %', fmt: (v) => v + '%' },
    { key: 'appreciation', title: 'Home Appreciation', xLabel: 'Rate %', fmt: (v) => v + '%' },
    { key: 'investReturn', title: 'Investment Return', xLabel: 'Return %', fmt: (v) => v + '%' },
  ];

  return (
    <div className="sensitivity-grid">
      {charts.map(({ key, title, fmt: xFmt }) => (
        <div className="card" key={key}>
          <div className="card-title" style={{ fontSize: '0.9rem' }}>{title}</div>
          <div className="sensitivity-chart">
            <ResponsiveContainer>
              <LineChart data={analyses[key].map((d) => ({
                x: xFmt(d.value),
                'Buy Advantage': Math.round(d.netAdvantage),
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e3347" />
                <XAxis dataKey="x" tick={{ fill: '#8b8fa3', fontSize: 10 }} interval={1} />
                <YAxis tickFormatter={fmtK} tick={{ fill: '#8b8fa3', fontSize: 10 }} />
                <RTooltip
                  contentStyle={{ background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8, fontSize: 12 }}
                  formatter={(v) => fmt(Number(v))}
                />
                <ReferenceLine y={0} stroke="#8b8fa3" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="Buy Advantage" stroke="#6c63ff" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
};
