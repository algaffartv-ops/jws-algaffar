import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PrayerTimeProvider } from "./contexts/PrayerTimeContext";
import { LayoutProvider } from "./contexts/LayoutContext";
import { AppStateProvider } from "./contexts/AppStateContext";
import { AuthProvider } from "./contexts/AuthContext";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <PrayerTimeProvider>
          <LayoutProvider>
            <AppStateProvider>
              <AuthProvider>
                <App />
              </AuthProvider>
            </AppStateProvider>
          </LayoutProvider>
        </PrayerTimeProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
