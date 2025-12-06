import React, { useState, useEffect } from "react";
import Layout from "./components/Layout";
import AttendancePage from "./pages/AttendancePage";
import EmployeesPage from "./pages/EmployeesPage";
import ReportsPage from "./pages/ReportsPage";
import { ViewState } from "./types";
import { isSupabaseConfigured } from "./config";

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>("attendance");
  const [isConfigured, setIsConfigured] = useState(true);

  useEffect(() => {
    // Check config on load
    setIsConfigured(isSupabaseConfigured());
  }, []);

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center border border-red-100">
          <h1 className="text-2xl font-bold text-red-600 mb-4">
            Chưa cấu hình Supabase
          </h1>
          <p className="text-gray-600 mb-6">
            Bạn cần mở file <code>config.ts</code> và dán{" "}
            <strong>Supabase URL</strong> và <strong>Anon Key</strong> của bạn
            vào đó để ứng dụng hoạt động.
          </p>
          <div className="bg-gray-100 p-4 rounded text-left text-sm font-mono overflow-auto">
            /config.ts
          </div>
        </div>
      </div>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case "attendance":
        return <AttendancePage />;
      case "employees":
        return <EmployeesPage />;
      case "reports":
        return <ReportsPage />;
      default:
        return <AttendancePage />;
    }
  };

  return (
    <Layout currentView={currentView} onNavigate={setCurrentView}>
      {renderView()}
    </Layout>
  );
};

export default App;
