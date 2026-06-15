import { useState } from 'react';
import { BudgetProvider } from './context/BudgetContext';
import AppShell from './components/AppShell';
import SplashScreen from './components/SplashScreen';

function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      {!showSplash && (
        <BudgetProvider>
          <AppShell />
        </BudgetProvider>
      )}
    </>
  );
}

export default App;
