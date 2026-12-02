import { useState } from "react";
import { BudgetPage } from "./pages/finance/BudgetPage";
import { FavouritesPage } from "./pages/favourites/FavouritesPage";

export function App() {
  const [activeTab, setActiveTab] = useState<"budget" | "favourites">("budget");

  const tabStyle = (active: boolean, accentBg: string, accentText: string): React.CSSProperties => ({
    padding: "8px 16px",
    borderRadius: "10px",
    border: active ? `1px solid ${accentText}` : "1px solid #e2e8f0",
    backgroundColor: active ? accentBg : "#ffffff",
    color: active ? accentText : "#334155",
    fontWeight: active ? 700 : 600,
    fontSize: "0.9rem",
    cursor: "pointer",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #f0f9ff 0%, #fffbeb 55%, #f8fafc 100%)",
        color: "#0f172a",
        colorScheme: "light",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "12px 24px",
        }}
      >
        <nav
          style={{
            maxWidth: "940px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              fontWeight: 800,
              fontSize: "1.1rem",
              background: "linear-gradient(90deg, #0f766e, #0284c7, #e11d48)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            TripMate · Trip Hub
          </span>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={() => setActiveTab("budget")}
              style={tabStyle(activeTab === "budget", "#ccfbf1", "#0f766e")}
            >
              Budget & Expenses
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("favourites")}
              style={tabStyle(activeTab === "favourites", "#ffe4e6", "#be123c")}
            >
              Favourites
            </button>
          </div>
        </nav>
      </header>

      <main>
        {activeTab === "budget" ? <BudgetPage /> : <FavouritesPage />}
      </main>
    </div>
  );
}

export default App;