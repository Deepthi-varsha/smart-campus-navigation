import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavigationProvider } from './context/NavigationContext.jsx';
import { WelcomePage } from './pages/WelcomePage.jsx';
import { NavigationPage } from './pages/NavigationPage.jsx';
import { LocationSearchPage } from './pages/LocationSearchPage.jsx';
import GlowCursor from './components/GlowCursor.jsx';

export default function App() {
  return (
    <GlowCursor
      className="app-glow-wrapper"
      color="#5f8bff"
      intensity={0.95}
      trailWidth={2.5}
      linger={1.1}
      glow={1.0}
      clickBurst
      quality="medium"
      theme="light"
    >
      <NavigationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/navigate" element={<NavigationPage />} />
            <Route path="/search" element={<LocationSearchPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </NavigationProvider>
    </GlowCursor>
  );
}
