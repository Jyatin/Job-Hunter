import { useState, useEffect } from "react";
import { Server, Database, Cpu, Trash2, Download, RefreshCw } from "lucide-react";
import { WalkingMonitor } from "../ui/HilosDoodles";
import { apiFetch } from "../../api";

export default function SettingsPage() {
  const [providerStatus, setProviderStatus] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [resetConfirm, setResetConfirm] = useState(false);

  const fetchProviders = async () => {
    setLoadingProviders(true);
    try {
      const res = await apiFetch("/jobs/providers/status");
      if (res.ok) {
        const data = await res.json();
        setProviderStatus(data.providers || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingProviders(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleExportData = () => {
    const saved = localStorage.getItem("jobhunter_saved_jobs") || "[]";
    const apps = localStorage.getItem("jobhunter_applications") || "[]";

    const exportObj = {
      saved_jobs: JSON.parse(saved),
      applications: JSON.parse(apps),
      exported_at: new Date().toISOString(),
      platform: "JobHunter Agent International",
    };

    const blob = new Blob([JSON.stringify(exportObj, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jobhunter_export_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetData = () => {
    localStorage.removeItem("jobhunter_saved_jobs");
    localStorage.removeItem("jobhunter_applications");
    window.dispatchEvent(new Event("jobhunter_saved_updated"));
    window.dispatchEvent(new Event("storage"));
    setResetConfirm(false);
  };

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
              SYSTEM
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              System &amp; Settings
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Monitor connected job providers, AI runtime environment, and manage local data.
            </p>
          </div>
          <div className="hidden sm:flex bg-[#B3D7F9] rounded-2xl p-2 shrink-0">
            <WalkingMonitor />
          </div>
        </div>

        {/* Provider Connectivity Status */}
        <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-neutral-400" />
              <h2 className="text-sm font-semibold text-white">
                Job Source Providers
              </h2>
            </div>
            <button
              onClick={fetchProviders}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-xs text-neutral-300 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Check Now
            </button>
          </div>

          {loadingProviders ? (
            <div className="text-xs text-neutral-500 py-4">
              Checking provider health...
            </div>
          ) : (
            <div className="divide-y divide-neutral-800/80 border border-neutral-800 rounded-xl overflow-hidden bg-[#141414]">
              {providerStatus.map((p) => {
                const isActive = p.status === "WORKING";
                return (
                  <div
                    key={p.name}
                    className="p-3.5 flex items-center justify-between text-xs gap-4"
                  >
                    <div>
                      <div className="font-medium text-white">{p.name}</div>
                      <div className="text-neutral-400 text-[11px] mt-0.5">
                        {p.message || "International & Regional Coverage"}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                        isActive
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-neutral-800 text-neutral-400 border-neutral-700"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI Engine */}
        <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">
              AI Intelligence Core
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-[#141414] border border-neutral-800 rounded-xl">
              <span className="text-neutral-500 block text-[10px] uppercase font-semibold">
                Local LLM Service
              </span>
              <span className="font-medium text-white mt-1 block">
                Ollama (llama3.2 / qwen2.5)
              </span>
              <span className="text-neutral-400 text-[11px]">
                Direct JSON generation &amp; career advice
              </span>
            </div>
            <div className="p-3.5 bg-[#141414] border border-neutral-800 rounded-xl">
              <span className="text-neutral-500 block text-[10px] uppercase font-semibold">
                Agent Workflow Engine
              </span>
              <span className="font-medium text-white mt-1 block">
                LangGraph State Machine
              </span>
              <span className="text-neutral-400 text-[11px]">
                Autonomous query routing &amp; resume matching
              </span>
            </div>
          </div>
        </div>

        {/* Local Storage */}
        <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-neutral-400" />
            <h2 className="text-sm font-semibold text-white">
              Local Data &amp; Privacy
            </h2>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Your saved jobs, tracked applications, and cached searches reside locally in your browser storage. You can export a backup or wipe them at any time.
          </p>

          <div className="pt-2 flex items-center gap-3 flex-wrap">
            <button
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-neutral-800 bg-[#141414] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export All Records (.json)
            </button>

            {!resetConfirm ? (
              <button
                onClick={() => setResetConfirm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Local Data
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/30">
                <span className="text-xs text-rose-400 font-medium px-2">
                  Are you sure?
                </span>
                <button
                  onClick={handleResetData}
                  className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Wipe
                </button>
                <button
                  onClick={() => setResetConfirm(false)}
                  className="px-2 py-1 text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
