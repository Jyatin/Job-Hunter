import { useState, useEffect } from "react";
import {
  Bookmark,
  Trash2,
  Building2,
  MapPin,
  Clock,
  Search,
  Send,
  Eye,
} from "lucide-react";
import { BirdWithKey } from "../ui/HilosDoodles";

export default function SavedJobsPage({ onSelectJob, onNavigate }) {
  const [savedJobs, setSavedJobs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadSavedJobs();
  }, []);

  const loadSavedJobs = () => {
    try {
      const items = JSON.parse(localStorage.getItem("jobhunter_saved_jobs") || "[]");
      setSavedJobs(items);
    } catch {
      setSavedJobs([]);
    }
  };

  const removeJob = (id) => {
    const updated = savedJobs.filter((j) => j.id !== id);
    setSavedJobs(updated);
    localStorage.setItem("jobhunter_saved_jobs", JSON.stringify(updated));
    window.dispatchEvent(new Event("jobhunter_saved_updated"));
    window.dispatchEvent(new Event("storage"));
  };

  const handleApply = (job) => {
    const title = job.title || job.intitule || "Untitled Role";
    const company = job.company || job.entreprise?.nom || "Employer";
    const location =
      job.lieuTravail?.libelle || job.city || job.country || "Remote";
    const url =
      job.apply_url ||
      job.url ||
      job.contact?.urlPostulation ||
      job.origineOffre?.urlOrigine ||
      "";

    try {
      const apps = JSON.parse(localStorage.getItem("jobhunter_applications") || "[]");
      if (!apps.some((a) => a.id === job.id)) {
        const newApp = {
          id: job.id,
          title,
          company,
          location,
          status: "Applied",
          appliedDate: new Date().toISOString().split("T")[0],
          url,
          notes: "",
        };
        const updatedApps = [newApp, ...apps];
        localStorage.setItem("jobhunter_applications", JSON.stringify(updatedApps));
        window.dispatchEvent(new Event("jobhunter_saved_updated"));
        window.dispatchEvent(new Event("storage"));
      }
    } catch {
      // ignore
    }

    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const filteredJobs = savedJobs.filter((job) => {
    const title = (job.title || job.intitule || "").toLowerCase();
    const company = (job.company || job.entreprise?.nom || "").toLowerCase();
    const q = searchQuery.toLowerCase();
    return !searchQuery || title.includes(q) || company.includes(q);
  });

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
              BOOKMARKS
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Saved Jobs
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Review and organize roles you have bookmarked for follow-up or application.
            </p>
          </div>
          <button
            onClick={() => onNavigate("find_jobs")}
            className="px-4 py-2 rounded-lg border border-neutral-800 bg-[#0F0F0F] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors cursor-pointer shrink-0"
          >
            Discover More Jobs
          </button>
        </div>

        {savedJobs.length > 0 && (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter saved jobs by title or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
              />
            </div>
            <div className="text-xs text-neutral-500 shrink-0 font-medium px-1">
              {filteredJobs.length} of {savedJobs.length} saved
            </div>
          </div>
        )}

        {savedJobs.length === 0 ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center space-y-4">
            <div className="w-36 h-28 rounded-2xl bg-[#FAB6A0] mx-auto flex items-center justify-center p-2">
              <BirdWithKey />
            </div>
            <h3 className="text-sm font-semibold text-white">No saved jobs yet</h3>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              Click the bookmark icon on any job card in Find Jobs to save it here for later review.
            </p>
            <button
              onClick={() => onNavigate("find_jobs")}
              className="px-4 py-2 rounded-lg bg-white text-neutral-950 text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Search Jobs
            </button>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center text-xs text-neutral-400">
            No saved jobs match your search filter.
          </div>
        ) : (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl divide-y divide-neutral-800/80 overflow-hidden">
            {filteredJobs.map((job) => {
              const title = job.title || job.intitule || "Untitled Role";
              const company = job.company || job.entreprise?.nom || "Employer";
              const location =
                job.lieuTravail?.libelle || job.city || job.country || "Remote";
              return (
                <div
                  key={job.id}
                  className="p-5 hover:bg-neutral-900/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white text-sm">
                        {title}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {job.source || "Live"}
                      </span>
                      {job.workplace_type && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                          {job.workplace_type}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-neutral-400 flex-wrap">
                      <span className="flex items-center gap-1 font-medium text-neutral-300">
                        <Building2 className="w-3.5 h-3.5 text-neutral-500" />
                        {company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                        {location}
                      </span>
                      {job.posted_date && (
                        <span className="flex items-center gap-1 text-neutral-500">
                          <Clock className="w-3.5 h-3.5" />
                          {job.posted_date}
                        </span>
                      )}
                    </div>

                    {job.description && (
                      <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                        {job.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        if (onSelectJob) onSelectJob(job);
                        onNavigate("find_jobs");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                    <button
                      onClick={() => handleApply(job)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Apply &amp; Track
                    </button>
                    <button
                      onClick={() => removeJob(job.id)}
                      title="Remove from saved"
                      className="p-2 text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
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
    </div>
  );
}
