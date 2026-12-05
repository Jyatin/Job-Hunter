import { useState, useEffect } from "react";
import {
  Send,
  Plus,
  ExternalLink,
  Trash2,
  Building2,
  MapPin,
  Calendar,
  X,
} from "lucide-react";
import { DuckOnScooter } from "../ui/HilosDoodles";

const STATUS_BADGE = {
  Saved: "bg-neutral-800 text-neutral-300 border-neutral-700",
  Applied: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Interview: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Offer: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Rejected: "bg-rose-500/10 text-rose-400 border-rose-500/20",
};

export default function ApplicationsPage({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newApp, setNewApp] = useState({
    title: "",
    company: "",
    location: "Bengaluru, India",
    status: "Applied",
    appliedDate: new Date().toISOString().split("T")[0],
    url: "",
    notes: "",
  });

  useEffect(() => {
    try {
      const items = JSON.parse(
        localStorage.getItem("jobhunter_applications") || "[]"
      );
      setApplications(items);
    } catch {
      setApplications([]);
    }
  }, []);

  const saveApplications = (updated) => {
    setApplications(updated);
    localStorage.setItem("jobhunter_applications", JSON.stringify(updated));
    window.dispatchEvent(new Event("jobhunter_saved_updated"));
    window.dispatchEvent(new Event("storage"));
  };

  const updateStatus = (id, newStatus) => {
    const updated = applications.map((app) =>
      app.id === id ? { ...app, status: newStatus } : app
    );
    saveApplications(updated);
  };

  const deleteApplication = (id) => {
    const updated = applications.filter((app) => app.id !== id);
    saveApplications(updated);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newApp.title || !newApp.company) return;

    const item = {
      id: "app_" + Date.now(),
      ...newApp,
    };
    saveApplications([item, ...applications]);
    setIsNewModalOpen(false);
    setNewApp({
      title: "",
      company: "",
      location: "Bengaluru, India",
      status: "Applied",
      appliedDate: new Date().toISOString().split("T")[0],
      url: "",
      notes: "",
    });
  };

  const filtered = applications.filter((app) =>
    selectedStatus === "all" ? true : app.status === selectedStatus
  );

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
              PIPELINE
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Application Tracker
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Track your job submission pipeline across interviews, offers, and follow-ups.
            </p>
          </div>
          <button
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Application
          </button>
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {["all", "Applied", "Interview", "Offer", "Rejected", "Saved"].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                selectedStatus === st
                  ? "bg-white border-white text-neutral-950"
                  : "bg-[#0F0F0F] border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700"
              }`}
            >
              {st === "all" ? "All Applications" : st} (
              {st === "all"
                ? applications.length
                : applications.filter((a) => a.status === st).length}
              )
            </button>
          ))}
        </div>

        {/* Applications List */}
        {applications.length === 0 ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center space-y-4">
            <div className="w-36 h-28 rounded-2xl bg-[#F6E289] mx-auto flex items-center justify-center p-2">
              <DuckOnScooter />
            </div>
            <h3 className="text-sm font-semibold text-white">
              No applications tracked yet
            </h3>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              When you apply to jobs from Find Jobs or Saved Jobs, they will appear in this pipeline tracker.
            </p>
            <button
              onClick={() => onNavigate("find_jobs")}
              className="px-4 py-2 rounded-lg bg-white text-neutral-950 text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Explore Jobs
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center text-xs text-neutral-400">
            No applications match the &ldquo;{selectedStatus}&rdquo; status filter.
          </div>
        ) : (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl divide-y divide-neutral-800/80 overflow-hidden">
            {filtered.map((app) => {
              const badgeCls = STATUS_BADGE[app.status] || STATUS_BADGE.Applied;
              return (
                <div
                  key={app.id}
                  className="p-5 hover:bg-neutral-900/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white text-sm">
                        {app.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeCls}`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-neutral-400 flex-wrap">
                      <span className="flex items-center gap-1 font-medium text-neutral-300">
                        <Building2 className="w-3.5 h-3.5 text-neutral-500" />
                        {app.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                        {app.location || "Location not stated"}
                      </span>
                      <span className="flex items-center gap-1 text-neutral-500">
                        <Calendar className="w-3.5 h-3.5" />
                        Applied: {app.appliedDate || "Recently"}
                      </span>
                    </div>

                    {app.notes && (
                      <p className="text-xs text-neutral-400 bg-[#161616] p-2.5 rounded-lg border border-neutral-800 max-w-xl">
                        {app.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <select
                      value={app.status}
                      onChange={(e) => updateStatus(app.id, e.target.value)}
                      className="text-xs px-2.5 py-1.5 border border-neutral-800 rounded-lg bg-[#161616] text-neutral-200 focus:outline-none focus:border-neutral-600 font-medium cursor-pointer"
                    >
                      <option value="Saved">Saved</option>
                      <option value="Applied">Applied</option>
                      <option value="Interview">Interview</option>
                      <option value="Offer">Offer</option>
                      <option value="Rejected">Rejected</option>
                    </select>

                    {app.url && (
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors"
                        title="Open job URL"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      onClick={() => deleteApplication(app.id)}
                      className="p-2 text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Application Modal */}
      {isNewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setIsNewModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#0F0F0F] border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800">
              <h3 className="text-sm font-semibold text-white">
                Record New Application
              </h3>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Job Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Full Stack Engineer"
                  value={newApp.title}
                  onChange={(e) => setNewApp({ ...newApp, title: e.target.value })}
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Company *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Razorpay, Google"
                  value={newApp.company}
                  onChange={(e) =>
                    setNewApp({ ...newApp, company: e.target.value })
                  }
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={newApp.location}
                    onChange={(e) =>
                      setNewApp({ ...newApp, location: e.target.value })
                    }
                    className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newApp.status}
                    onChange={(e) =>
                      setNewApp({ ...newApp, status: e.target.value })
                    }
                    className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Interview">Interview</option>
                    <option value="Saved">Saved</option>
                    <option value="Offer">Offer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Job Application Link
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={newApp.url}
                  onChange={(e) => setNewApp({ ...newApp, url: e.target.value })}
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Private Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Recruiter contact, interview dates..."
                  value={newApp.notes}
                  onChange={(e) => setNewApp({ ...newApp, notes: e.target.value })}
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-neutral-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold cursor-pointer"
                >
                  Save Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
