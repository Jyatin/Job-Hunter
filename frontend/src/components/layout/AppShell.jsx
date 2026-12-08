import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { apiFetch } from "../../api";

export function AppShell({ currentTab, onSelectTab, onGoHome, theme = "dark", onToggleTheme, children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [cvProfile, setCvProfile] = useState(null);
  const [showProvidersModal, setShowProvidersModal] = useState(false);
  const [providerStatuses, setProviderStatuses] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [backendStatus, setBackendStatus] = useState("waking");

  useEffect(() => {
    function loadCv() {
      apiFetch("/cv/latest")
        .then((r) => r.json())
        .then((d) => setCvProfile(d.cv || null))
        .catch(() => setCvProfile(null));
    }

    loadCv();
    apiFetch("/health")
      .then((r) => setBackendStatus(r.ok ? "online" : "offline"))
      .catch(() => setBackendStatus("offline"));

    window.addEventListener("jobhunter_cv_updated", loadCv);
    return () => window.removeEventListener("jobhunter_cv_updated", loadCv);
  }, []);

  function openProviders() {
    setShowProvidersModal(true);
    setLoadingProviders(true);
    apiFetch("/jobs/providers/status")
      .then((r) => r.json())
      .then((d) => setProviderStatuses(d.providers || []))
      .catch(() => setProviderStatuses([]))
      .finally(() => setLoadingProviders(false));
  }

  return (
    <div className={`flex h-screen w-full bg-[#0A0A0A] overflow-hidden font-sans text-neutral-100 ${theme === "light" ? "theme-light" : ""}`}>
      <Sidebar
        currentTab={currentTab}
        onSelectTab={onSelectTab}
        onGoHome={onGoHome}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        cvProfile={cvProfile}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header
          currentTab={currentTab}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          onOpenProviders={openProviders}
          backendStatus={backendStatus}
          theme={theme}
          onToggleTheme={onToggleTheme}
        />
        <main className="flex-1 overflow-y-auto bg-[#0A0A0A]">
          {children}
        </main>
      </div>

      {/* Dark-mode Providers Modal */}
      {showProvidersModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setShowProvidersModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#0F0F0F] border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800">
              <h3 className="text-sm font-semibold text-white">
                Connected Job Providers &amp; APIs
              </h3>
              <button
                onClick={() => setShowProvidersModal(false)}
                className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-[75vh] overflow-y-auto space-y-3">
              <p className="text-xs text-neutral-400 leading-relaxed">
                JobHunter aggregates live listings across verified public job APIs and official regional providers.
              </p>
              {loadingProviders ? (
                <p className="text-xs text-neutral-500 py-4 text-center">
                  Checking provider connectivity...
                </p>
              ) : (
                <div className="space-y-2.5">
                  {providerStatuses.map((p) => {
                    const isWorking = p.status === "WORKING";
                    return (
                      <div
                        key={p.name}
                        className="p-3.5 rounded-xl border border-neutral-800 bg-[#141414] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            {p.name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isWorking
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-neutral-800 text-neutral-400 border border-neutral-700"
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400 leading-relaxed">
                          {p.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AppShell;
