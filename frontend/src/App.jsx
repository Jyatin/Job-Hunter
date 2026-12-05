import { useState } from "react";
import AppShell from "./components/layout/AppShell";
import LandingPage from "./components/pages/LandingPage";
import OverviewPage from "./components/pages/OverviewPage";
import FindJobsPage from "./components/pages/FindJobsPage";
import AssistantPage from "./components/pages/AssistantPage";
import ResumeAnalyzerPage from "./components/pages/ResumeAnalyzerPage";
import SavedJobsPage from "./components/pages/SavedJobsPage";
import ApplicationsPage from "./components/pages/ApplicationsPage";
import PreferencesPage from "./components/pages/PreferencesPage";
import SettingsPage from "./components/pages/SettingsPage";

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [currentTab, setCurrentTab] = useState("overview");
  const [selectedJobForDetail, setSelectedJobForDetail] = useState(null);
  const [initialSearchParams, setInitialSearchParams] = useState(null);
  const [assistantInitialPrompt, setAssistantInitialPrompt] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("jobhunter_theme") || "dark");

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("jobhunter_theme", next);
      return next;
    });
  };

  const handleEnterApp = (tab = "overview", params = {}) => {
    setCurrentTab(tab);
    if (params.searchQuery !== undefined || params.searchCity !== undefined) {
      setInitialSearchParams({
        keywords: params.searchQuery || "",
        city: params.searchCity || "",
      });
    }
    setShowLanding(false);
  };

  const handleNavigate = (tab, params = {}) => {
    setCurrentTab(tab);
    if (params.initialPrompt) {
      setAssistantInitialPrompt(params.initialPrompt);
    }
  };

  const handleSelectJob = (job) => {
    setSelectedJobForDetail(job);
    setCurrentTab("find_jobs");
    setShowLanding(false);
  };

  if (showLanding) {
    return <LandingPage onEnterApp={handleEnterApp} onSelectJob={handleSelectJob} />;
  }

  const renderContent = () => {
    switch (currentTab) {
      case "overview":
        return <OverviewPage onNavigate={handleNavigate} onSelectJob={handleSelectJob} />;
      case "find_jobs":
        return (
          <FindJobsPage
            initialSelectedJob={selectedJobForDetail}
            onClearSelectedJob={() => setSelectedJobForDetail(null)}
            initialSearchParams={initialSearchParams}
            onClearInitialSearch={() => setInitialSearchParams(null)}
          />
        );
      case "saved_jobs":
        return <SavedJobsPage onNavigate={handleNavigate} onSelectJob={handleSelectJob} />;
      case "applications":
        return <ApplicationsPage onNavigate={handleNavigate} />;
      case "assistant":
        return <AssistantPage initialPrompt={assistantInitialPrompt} />;
      case "resume_analyzer":
        return <ResumeAnalyzerPage onNavigate={handleNavigate} />;
      case "preferences":
        return <PreferencesPage />;
      case "settings":
        return <SettingsPage />;
      default:
        return <OverviewPage onNavigate={handleNavigate} onSelectJob={handleSelectJob} />;
    }
  };

  return (
    <AppShell
      currentTab={currentTab}
      onSelectTab={handleNavigate}
      onGoHome={() => setShowLanding(true)}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      {renderContent()}
    </AppShell>
  );
}
