import { useState, useMemo } from 'react';
import './App.css';
import { InputForm } from './InputForm';
import { Results } from './Results';
import { defaultInputs } from './defaults';
import { runAnalysis } from './calculator';
import type { AllInputs } from './types';

function App() {
  const [inputs, setInputs] = useState<AllInputs>(defaultInputs);

  const result = useMemo(() => {
    try {
      return runAnalysis(inputs);
    } catch {
      return null;
    }
  }, [inputs]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Buy or Rent?</h1>
        <p>
          A comprehensive financial analysis tool that compares the true cost of buying vs. renting,
          including opportunity cost, tax benefits, and the maximum home price you should pay.
        </p>
      </header>

      <div className="main-layout">
        <InputForm inputs={inputs} onChange={setInputs} />
        <div>
          {result && <Results result={result} inputs={inputs} />}
        </div>
      </div>
    </div>
  );
}

export default App;
