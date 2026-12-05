import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Search,
  Bookmark,
  Briefcase,
  Bot,
  FileText,
  Sliders,
  Settings,
} from "lucide-react";

export function Sidebar({
  currentTab,
  onSelectTab,
  onGoHome,
  isMobileOpen,
  onCloseMobile,
  cvProfile,
}) {
  const [savedCount, setSavedCount] = useState(0);
  const [appCount, setAppCount] = useState(0);

  useEffect(() => {
    function updateCounts() {
      try {
        const saved = JSON.parse(
          localStorage.getItem("jobhunter_saved_jobs") || "[]"
        );
        const apps = JSON.parse(
          localStorage.getItem("jobhunter_applications") || "[]"
        );
        setSavedCount(saved.length);
        setAppCount(apps.length);
      } catch {
        setSavedCount(0);
        setAppCount(0);
      }
    }
    updateCounts();
    window.addEventListener("storage", updateCounts);
    window.addEventListener("jobhunter_saved_updated", updateCounts);
    return () => {
      window.removeEventListener("storage", updateCounts);
      window.removeEventListener("jobhunter_saved_updated", updateCounts);
    };
  }, []);

  const navGroups = [
    {
      label: "Workspace",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "find_jobs", label: "Find Jobs", icon: Search },
        { id: "saved_jobs", label: "Saved Jobs", icon: Bookmark, badge: savedCount },
        { id: "applications", label: "Applications", icon: Briefcase, badge: appCount },
      ],
    },
    {
      label: "AI Tools",
      items: [
        { id: "assistant", label: "AI Career Assistant", icon: Bot },
        { id: "resume_analyzer", label: "Resume Analyzer", icon: FileText },
      ],
    },
    {
      label: "Preferences",
      items: [
        { id: "preferences", label: "Job Preferences", icon: Sliders },
        { id: "settings", label: "Settings", icon: Settings },
      ],
    },
  ];

  const userName = cvProfile?.name || "Candidate";
  const userRole = cvProfile?.target_role || "International Search";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#0A0A0A] border-r border-neutral-800/90 flex flex-col transition-transform duration-200 md:static md:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-neutral-800/90 shrink-0">
          <button
            onClick={() => (onGoHome ? onGoHome() : onSelectTab("overview"))}
            title="Return to Landing Page"
            className="flex items-center gap-2.5 text-left cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="w-7 h-7 rounded-md bg-white text-neutral-950 flex items-center justify-center font-bold text-xs tracking-tighter">
              JH
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-white tracking-tight text-sm">
                jobhunter
              </span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-400 border border-neutral-800">
                IN
              </span>
            </div>
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
                {group.label}
              </div>
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectTab(item.id);
                        if (isMobileOpen) onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
                        isActive
                          ? "bg-neutral-900 text-white font-medium border border-neutral-800"
                          : "text-neutral-400 hover:bg-neutral-900/60 hover:text-neutral-200 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-white" : "text-neutral-500"
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                            isActive
                              ? "bg-neutral-800 text-white"
                              : "bg-neutral-900 text-neutral-400 border border-neutral-800"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Candidate Profile Footer */}
        <div className="p-3 border-t border-neutral-800/90 shrink-0 space-y-2">
          <button
            onClick={() => onSelectTab("resume_analyzer")}
            className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-neutral-900 transition-colors text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-200 flex items-center justify-center text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-neutral-200 truncate">
                {userName}
              </p>
              <p className="text-[11px] text-neutral-500 truncate">{userRole}</p>
            </div>
          </button>
          {(cvProfile?.linkedin || cvProfile?.github || cvProfile?.website) && (
            <div className="flex items-center gap-1.5 px-2">
              {cvProfile.linkedin && (
                <a
                  href={cvProfile.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
              )}
              {cvProfile.github && (
                <a
                  href={cvProfile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors"
                >
                  GitHub
                </a>
              )}
              {cvProfile.website && (
                <a
                  href={cvProfile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white transition-colors"
                >
                  Portfolio
                </a>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
