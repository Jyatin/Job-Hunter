import { Menu, Sun, Moon } from "lucide-react";

export function Header({
  currentTab,
  onOpenMobileMenu,
  onOpenProviders,
  backendStatus = "online",
  theme = "dark",
  onToggleTheme,
}) {
  const titles = {
    overview: "Overview",
    find_jobs: "Find Jobs",
    saved_jobs: "Saved Jobs",
    applications: "Applications",
    assistant: "AI Career Assistant",
    resume_analyzer: "Resume Analyzer",
    preferences: "Job Preferences",
    settings: "Settings",
  };

  return (
    <header className="h-14 bg-[#0A0A0A] border-b border-neutral-800/90 px-4 md:px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-900 rounded-md cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <span className="font-medium text-neutral-500">JobHunter</span>
          <span>/</span>
          <span className="font-medium text-neutral-200">
            {titles[currentTab] || "Workspace"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900/70 hover:bg-neutral-800 text-neutral-300 transition-colors cursor-pointer"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-neutral-700" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        )}

        <button
          onClick={onOpenProviders}
          className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900/70 hover:bg-neutral-800 text-neutral-300 transition-colors cursor-pointer"
          title="Check Connected Job API Providers"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              backendStatus === "online"
                ? "bg-emerald-500"
                : backendStatus === "waking"
                ? "bg-amber-400 animate-pulse"
                : "bg-rose-500"
            }`}
          />
          <span className="hidden sm:inline">
            {backendStatus === "waking"
              ? "Waking API..."
              : backendStatus === "offline"
              ? "API Offline"
              : "Providers & APIs"}
          </span>
        </button>
      </div>
    </header>
  );
}
