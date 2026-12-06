import { useState, useEffect } from "react";
import {
  Compass,
  FileText,
  Sparkles,
  Bookmark,
  SlidersHorizontal,
  Plug,
  ArrowUpRight,
  Building2,
  MapPin,
  Copy,
  Check,
} from "lucide-react";
import { apiFetch } from "../../api";

export default function OverviewPage({ onNavigate, onSelectJob }) {
  const [profile, setProfile] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [loadingRecommended, setLoadingRecommended] = useState(true);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("jobhunter_saved_jobs") || "[]");
      setSavedJobs(saved);
      const apps = JSON.parse(localStorage.getItem("jobhunter_applications") || "[]");
      setApplications(apps);
    } catch {
      // ignore
    }

    apiFetch("/cv/latest")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.cv) {
          setProfile(data.cv);
        }
      })
      .catch(() => {});

    apiFetch("/jobs/search?country=IN&max_results=5")
      .then((res) => (res.ok ? res.json() : { offers: [] }))
      .then((data) => {
        setRecommendedJobs(data.offers || []);
        setLoadingRecommended(false);
      })
      .catch(() => {
        setLoadingRecommended(false);
      });
  }, []);

  const handleCopySummary = () => {
    const text = `JobHunter Workspace — ${profile?.name || "Candidate"} | Target: ${
      profile?.target_role || "Not set"
    } | Saved Jobs: ${savedJobs.length} | Applications: ${applications.length}`;
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const cards = [
    {
      icon: Compass,
      title: "Getting started · Find live jobs",
      description:
        "Search real-time listings across India and worldwide from Adzuna, Remotive, Himalayas, Jobicy, and Arbeitnow.",
      tab: "find_jobs",
    },
    {
      icon: FileText,
      title: profile ? `Resume AI · ${profile.tech_skills?.length || 0} skills indexed` : "Resume AI · Upload your CV",
      description: profile?.target_role
        ? `Active profile for ${profile.name || "Candidate"} targeting ${profile.target_role}. Click to inspect or re-analyze.`
        : "Upload your PDF resume to extract technical skills, target roles, and unlock semantic job scoring.",
      tab: "resume_analyzer",
    },
    {
      icon: Sparkles,
      title: "AI Career Advisor",
      description:
        "Chat with your local Ollama & LangGraph agent for interview preparation, skill gap analysis, and outreach.",
      tab: "assistant",
    },
    {
      icon: Bookmark,
      title: `Saved & Applications (${savedJobs.length} saved · ${applications.length} tracked)`,
      description:
        "Organize bookmarked opportunities and manage your application pipeline from Applied to Offer.",
      tab: "applications",
    },
    {
      icon: SlidersHorizontal,
      title: "Job Preferences",
      description:
        "Configure your default country (India), preferred tech hubs, target job titles, and remote/hybrid filters.",
      tab: "preferences",
    },
    {
      icon: Plug,
      title: "Connected Providers & APIs",
      description:
        "Inspect live provider health for Adzuna India, Remotive, Himalayas, Jobicy, Arbeitnow, and France Travail.",
      tab: "settings",
    },
  ];

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-12 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Overview
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              {profile?.name
                ? `Welcome back, ${profile.name} — from live job discovery to AI-guided applications.`
                : "How JobHunter works — from live job discovery to AI-guided applications."}
            </p>
          </div>
          <button
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900/70 hover:bg-neutral-800 text-xs text-neutral-300 transition-colors shrink-0 cursor-pointer"
          >
            {copiedSummary ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-neutral-400" />
            )}
            {copiedSummary ? "Copied" : "Copy status"}
          </button>
        </div>

        {/* Warm Amber Banner with Monochrome Mascot */}
        <div
          onClick={() => onNavigate("find_jobs")}
          className="w-full h-52 sm:h-60 rounded-xl bg-[#875B00] flex items-center justify-center cursor-pointer hover:bg-[#916200] transition-colors overflow-hidden"
          title="Click to explore live jobs"
        >
          <svg
            viewBox="0 0 180 150"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-40 h-36"
            aria-hidden="true"
          >
            {/* Cute Koala / Agent Mascot holding a smiling notepad */}
            {/* Left & Right Ears */}
            <circle cx="52" cy="48" r="20" fill="#FFFFFF" stroke="#111111" strokeWidth="4" />
            <circle cx="52" cy="48" r="9" fill="#111111" />
            <circle cx="122" cy="46" r="20" fill="#FFFFFF" stroke="#111111" strokeWidth="4" />
            <circle cx="122" cy="46" r="9" fill="#111111" />
            {/* Body / Polka-dot shirt */}
            <path
              d="M52 94C52 80 68 72 86 72C104 72 118 82 118 96V128H52V94Z"
              fill="#111111"
              stroke="#111111"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="66" cy="96" r="2.5" fill="#FFFFFF" />
            <circle cx="76" cy="108" r="2.5" fill="#FFFFFF" />
            <circle cx="64" cy="116" r="2.5" fill="#FFFFFF" />
            <circle cx="78" cy="122" r="2.5" fill="#FFFFFF" />
            {/* Head */}
            <ellipse cx="87" cy="54" rx="28" ry="24" fill="#FFFFFF" stroke="#111111" strokeWidth="4" />
            {/* Closed happy eyes + big koala nose */}
            <path d="M70 50C72 53 76 53 78 50" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M97 49C99 52 103 52 105 49" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="88" cy="57" rx="5.5" ry="7.5" fill="#111111" />
            {/* Spiral Notepad */}
            <rect
              x="76"
              y="74"
              width="48"
              height="56"
              rx="6"
              transform="rotate(-5 76 74)"
              fill="#FFFFFF"
              stroke="#111111"
              strokeWidth="4"
            />
            {/* Tiny smiling face on notepad */}
            <circle cx="96" cy="98" r="2.2" fill="#111111" />
            <circle cx="110" cy="97" r="2.2" fill="#111111" />
            <path d="M100 104C102 106 105 106 107 104" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
            {/* Paw holding notepad */}
            <ellipse cx="75" cy="103" rx="9" ry="6" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />
            <ellipse cx="124" cy="96" rx="7" ry="6" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />
          </svg>
        </div>

        {/* 2-Column Editorial Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                onClick={() => onNavigate(card.tab)}
                className="group text-left bg-[#0F0F0F] hover:bg-[#151515] border border-neutral-800 hover:border-neutral-700 rounded-xl p-5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-600 group-hover:text-neutral-300 transition-colors" />
                </div>
                <h2 className="text-sm font-semibold text-white">{card.title}</h2>
                <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
                  {card.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Recommended Positions */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Latest Live Positions (India &amp; Global Remote)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Real-time feed from your active providers
              </p>
            </div>
            <button
              onClick={() => onNavigate("find_jobs")}
              className="text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              View all →
            </button>
          </div>

          <div className="border border-neutral-800 rounded-xl divide-y divide-neutral-800/80 bg-[#0F0F0F] overflow-hidden">
            {loadingRecommended ? (
              <div className="p-6 text-center text-xs text-neutral-500">
                Loading live positions...
              </div>
            ) : recommendedJobs.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-500">
                No live positions loaded right now. Open Find Jobs to search.
              </div>
            ) : (
              recommendedJobs.map((job) => {
                const title = job.title || job.intitule || "Untitled Role";
                const company = job.company || job.entreprise?.nom || "Employer";
                const location =
                  job.lieuTravail?.libelle || job.city || job.country || "Remote";
                return (
                  <div
                    key={job.id}
                    onClick={() => {
                      if (onSelectJob) onSelectJob(job);
                      onNavigate("find_jobs");
                    }}
                    className="p-4 hover:bg-neutral-900 transition-colors cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-neutral-100 truncate">
                        {title}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-neutral-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-neutral-500" />
                          {company}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-neutral-500" />
                          {location}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-neutral-400 border border-neutral-800 px-2.5 py-1 rounded-md shrink-0">
                      Inspect
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
