import { useState, useEffect } from "react";
import { ChevronDown, PlayCircle, CheckCircle2, ArrowRight, ExternalLink } from "lucide-react";
import CrowdPortraits, { CharacterAvatar } from "../ui/CrowdPortraits";
import { apiFetch } from "../../api";
import {
  BirdWithPencil,
  CatWithPlant,
  PenguinOnLaptop,
  StackedCrocs,
  DuckOnScooter,
  WalkingMonitor,
  BirdWithKey,
  RunningFloppy,
  CatInMug,
} from "../ui/HilosDoodles";

const SERIF_STYLE = {
  fontFamily: "'Fraunces', ui-serif, Georgia, Cambria, serif",
  fontVariationSettings: '"SOFT" 40, "WONK" 0',
};

export default function LandingPage({ onEnterApp, onSelectJob }) {
  const [liveJobs, setLiveJobs] = useState([]);
  const [activeProviders, setActiveProviders] = useState(5);
  const [openFaq, setOpenFaq] = useState("01");
  const [quickQuery, setQuickQuery] = useState("");

  useEffect(() => {
    apiFetch("/jobs/providers/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.providers) {
          const working = d.providers.filter((p) => p.status === "WORKING").length;
          if (working > 0) setActiveProviders(working);
        }
      })
      .catch(() => {});

    apiFetch("/jobs/search?country=IN&max_results=3")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.offers) setLiveJobs(d.offers.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const scrollToStory = () => {
    document.getElementById("story")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen w-full bg-[#F1F2EE] text-[#141510] font-sans selection:bg-[#141510] selection:text-[#F1F2EE]">
      {/* 1. HERO SECTION */}
      <main className="relative isolate flex min-h-svh flex-col items-center justify-between overflow-hidden bg-[#F1F2EE] px-4 py-4 text-[#141510] sm:px-6">
        <CrowdPortraits />

        {/* Top Floating Pill Navbar */}
        <header className="relative z-40 flex justify-center w-full">
          <nav className="inline-flex items-center gap-1 sm:gap-2 bg-white border-[1.5px] border-[#141510] rounded-full pl-5 pr-1.5 py-1 shadow-[0_8px_30px_rgba(28,29,24,0.1)]">
            <button
              onClick={() => onEnterApp("overview")}
              className="text-sm font-bold tracking-tight text-[#141510] mr-2 sm:mr-4 hover:opacity-75 transition-opacity cursor-pointer"
            >
              jobhunter
            </button>

            <div className="hidden md:flex items-center gap-0.5 text-[13px] font-medium text-[#4A4C44]">
              <button
                onClick={() => onEnterApp("overview")}
                className="px-3 py-1 rounded-full hover:bg-[#141510]/5 hover:text-[#141510] transition-colors cursor-pointer"
              >
                Overview
              </button>
              <button
                onClick={() => onEnterApp("find_jobs")}
                className="px-3 py-1 rounded-full hover:bg-[#141510]/5 hover:text-[#141510] transition-colors cursor-pointer"
              >
                Find Jobs
              </button>
              <button
                onClick={() => onEnterApp("resume_analyzer")}
                className="px-3 py-1 rounded-full hover:bg-[#141510]/5 hover:text-[#141510] transition-colors cursor-pointer"
              >
                Resume AI
              </button>
              <button
                onClick={() => onEnterApp("assistant")}
                className="px-3 py-1 rounded-full hover:bg-[#141510]/5 hover:text-[#141510] transition-colors cursor-pointer"
              >
                Advisor
              </button>
              <button
                onClick={() => onEnterApp("settings")}
                className="px-3 py-1 rounded-full hover:bg-[#141510]/5 hover:text-[#141510] transition-colors cursor-pointer"
              >
                Providers
              </button>
            </div>

            <button
              onClick={() => onEnterApp("overview")}
              className="ml-1 bg-[#141510] hover:bg-black text-[#F1F2EE] text-[13px] font-medium px-4 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              Open workspace
            </button>
          </nav>
        </header>

        {/* Center Hero Card */}
        <div className="relative z-40 w-full max-w-[560px] bg-white border-[1.5px] border-[#141510] rounded-[24px] px-8 sm:px-12 py-10 sm:py-11 text-center shadow-[0_24px_70px_rgba(20,21,16,0.16)] my-4 cursor-default">
          {/* Full-Body Skateboarding Fox Mascot */}
          <div className="mx-auto mb-5 w-16 h-16 flex items-center justify-center">
            <svg
              viewBox="0 0 72 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-15 h-15 text-[#141510]"
              aria-hidden="true"
            >
              <path d="M24 44C15 44 12 38 16 33C19 30 24 33 26 37" fill="#FFFFFF" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M27 32C30 28 40 28 43 32L49 40L44 43L40 39V48H28V39L22 41L20 36L27 32Z" fill="#141510" />
              <path d="M26 19L23 9L32 15C35 14 39 14 42 15L49 10L47 19C50 22 50 27 46 30C42 33 32 33 27 29C24 27 24 22 26 19Z" fill="#FFFFFF" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="34" cy="22" r="1.8" fill="currentColor" />
              <circle cx="42" cy="22" r="1.8" fill="currentColor" />
              <circle cx="45" cy="25.5" r="2" fill="currentColor" />
              <path d="M31 48L28 56M38 48L42 56" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M18 57H52" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="25" cy="61" r="2.8" fill="currentColor" />
              <circle cx="45" cy="61" r="2.8" fill="currentColor" />
            </svg>
          </div>

          <h1
            className="text-[34px] sm:text-[42px] leading-[1.08] tracking-[-0.025em] font-normal text-[#141510]"
            style={SERIF_STYLE}
          >
            Your job hunt and agents,
            <br />
            in the same room.
          </h1>

          <p className="mt-4 text-[14px] sm:text-[14.5px] text-[#57594F] max-w-[430px] mx-auto leading-[1.6]">
            JobHunter is a career workspace where agents work with you. Search live jobs in India and worldwide, score your CV, and track applications.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onEnterApp("resume_analyzer")}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border-[1.5px] border-[#141510] bg-white hover:bg-[#F1F2EE] text-[#141510] text-[13.5px] font-medium transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 text-[#141510]" />
              Analyze your resume
            </button>

            <button
              onClick={() => onEnterApp("find_jobs")}
              className="inline-flex items-center justify-center px-7 py-2.5 rounded-full border-[1.5px] border-[#141510] bg-[#141510] hover:bg-black text-[#F1F2EE] text-[13.5px] font-medium transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              Explore live jobs
            </button>
          </div>

          <p className="mt-7 text-[12px] text-[#6A6C62] flex items-center justify-center gap-1.5 flex-wrap">
            <span>Runs locally on your machine · {activeProviders} live feeds active.</span>
            <button
              onClick={() => onEnterApp("settings")}
              className="underline underline-offset-2 text-[#141510] hover:opacity-75 font-medium cursor-pointer"
            >
              Check providers.
            </button>
          </p>
        </div>

        {/* Bottom Learn More Pill */}
        <div className="relative z-40 flex justify-center pb-2">
          <button
            type="button"
            onClick={scrollToStory}
            className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#F1F2EE] px-5 py-2 text-sm font-semibold text-[#141510] shadow-[0_8px_30px_rgba(28,29,24,0.16)] hover:bg-white transition-colors cursor-pointer"
          >
            Learn more
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </main>

      {/* 2. STORY SECTION ON SEAMLESS #F1F2EE */}
      <div id="story" className="relative w-full bg-[#F1F2EE] text-[#141510] overflow-x-hidden">
        {/* Meet JobHunter (with inline Bird+Pencil, Cat+Plant, and Penguin on Laptop) */}
        <section className="relative mx-auto max-w-[1100px] px-6 pt-20 pb-16 sm:pt-24 sm:pb-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-sm sm:text-base font-semibold tracking-[0.18em] text-[#6A6C62]">
                meet jobhunter
              </p>
              <h2
                className="mt-4 text-[clamp(2.3rem,5vw,4rem)] leading-[1.04] font-normal tracking-[-0.02em] text-[#141510]"
                style={SERIF_STYLE}
              >
                Search in the <BirdWithPencil />
                <br />
                room. Land from
                <br />
                a <CatWithPlant /> thread.
              </h2>
              <p className="mt-6 max-w-md text-[14.5px] leading-relaxed text-[#6A6C62]">
                You ask in plain words. Agents pull live listings from Adzuna India, Remotive, Himalayas, Jobicy, and Arbeitnow, score them against your CV, and tailor every application.
              </p>

              {/* 4-Chapter Storytelling Flow */}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-xl">
                {[
                  { step: "01", label: "Upload CV", tab: "resume_analyzer" },
                  { step: "02", label: "Scout Live", tab: "find_jobs" },
                  { step: "03", label: "AI Match", tab: "assistant" },
                  { step: "04", label: "Apply & Track", tab: "applications" },
                ].map((ch) => (
                  <button
                    key={ch.step}
                    type="button"
                    onClick={() => onEnterApp(ch.tab)}
                    className="group text-left px-3 py-2.5 rounded-xl bg-white border border-[#141510]/15 hover:border-[#141510] transition-colors cursor-pointer"
                  >
                    <div className="font-mono text-[10px] text-[#6A6C62]">
                      {ch.step}
                    </div>
                    <div className="text-xs font-semibold text-[#141510] mt-0.5 flex items-center justify-between">
                      <span>{ch.label}</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="shrink-0 flex justify-end">
              <PenguinOnLaptop />
            </div>
          </div>
        </section>

        {/* How it works: One room, the whole loop */}
        <section className="mx-auto max-w-[1100px] px-6 py-14 sm:py-20 border-t border-[#141510]/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6A6C62]">
                How it works
              </p>
              <h3
                className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.05] font-normal tracking-[-0.01em] text-[#141510]"
                style={SERIF_STYLE}
              >
                One room,
                <br />
                the whole loop.
              </h3>
              <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-[#6A6C62]">
                You upload your resume or enter a target role. An agent searches live regional feeds, computes semantic CV fit, and drafts your cover letter. No tab-switching, no stale scrapes.
              </p>

              {/* Quick Live Search Launcher */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onEnterApp("find_jobs", { searchQuery: quickQuery });
                }}
                className="mt-6 max-w-sm space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="Try 'Python', 'React', 'AI'..."
                    className="flex-1 bg-white border-[1.5px] border-[#141510]/25 focus:border-[#141510] rounded-full px-4 py-2 text-xs text-[#141510] placeholder-[#6A6C62] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-[#141510] hover:bg-black text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
                  >
                    Search →
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#6A6C62]">Jump to hub:</span>
                  {["Bengaluru", "Mumbai", "Hyderabad", "Delhi"].map((hub) => (
                    <button
                      key={hub}
                      type="button"
                      onClick={() => onEnterApp("find_jobs", { searchCity: hub })}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-[#141510]/15 hover:border-[#141510] text-[#141510] font-medium transition-colors cursor-pointer"
                    >
                      {hub}
                    </button>
                  ))}
                </div>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border-[1.5px] border-[#141510] rounded-2xl overflow-hidden shadow-[0_12px_40px_rgba(20,21,16,0.06)]">
              <div className="px-5 py-3 border-b border-[#141510]/10 flex items-center justify-between text-xs text-[#6A6C62] bg-[#FAFBF8]">
                <span className="font-mono font-semibold text-[#141510]">
                  # india-tech-search
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  {activeProviders} live providers
                </span>
              </div>
              <div className="p-6 space-y-5 text-xs sm:text-sm">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#F1F2EE] border border-[#141510]/20 overflow-hidden shrink-0">
                    <CharacterAvatar id="cat" className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#141510]">You</span>
                      <span className="text-[11px] text-[#6A6C62]">Just now</span>
                    </div>
                    <p className="text-[#4A4C44] mt-1">
                      Show me live developer &amp; tech roles in India right now.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#F1F2EE] border border-[#141510]/20 overflow-hidden shrink-0">
                    <CharacterAvatar id="fox" className="w-8 h-8" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#141510]">Atlas</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1F2EE] text-[#6A6C62] border border-[#141510]/15 font-medium">
                        Agent
                      </span>
                      <span className="text-[11px] text-[#6A6C62]">Live feed</span>
                    </div>
                    <p className="text-[#4A4C44]">
                      Pulled live listings across Adzuna India and global remote feeds. Click any role to inspect &amp; score against your CV:
                    </p>

                    <div className="space-y-2">
                      {(liveJobs.length > 0
                        ? liveJobs
                        : [
                            {
                              id: "preview-1",
                              title: "Full Stack Developer",
                              company: "Live Indian Tech Hub",
                              city: "Bengaluru",
                              source: "adzuna",
                            },
                          ]
                      ).map((job) => (
                        <div
                          key={job.id}
                          onClick={() =>
                            liveJobs.length > 0 && onSelectJob
                              ? onSelectJob(job)
                              : onEnterApp("find_jobs")
                          }
                          className="bg-[#F1F2EE] hover:bg-[#E7E9E2] border border-[#141510]/15 rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#141510] text-xs sm:text-sm truncate">
                              {job.title || job.intitule}
                            </div>
                            <div className="text-[11px] text-[#6A6C62] truncate mt-0.5">
                              {job.company || job.entreprise?.nom} ·{" "}
                              {job.lieuTravail?.libelle || job.city || "India"}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-[#141510] border border-[#141510]/20 shrink-0">
                            {job.source || "Live"} <ExternalLink className="w-3 h-3" />
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-[#141510]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>All links open official employer applications.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Parallel Specialists */}
        <section className="mx-auto max-w-[1100px] px-6 py-14 sm:py-20 border-t border-[#141510]/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6A6C62]">
                Parallel specialists
              </p>
              <h3
                className="mt-3 text-[clamp(1.9rem,4vw,3rem)] leading-[1.05] font-normal tracking-[-0.01em] text-[#141510]"
                style={SERIF_STYLE}
              >
                Scouts search.
                <br />
                Advisors tailor.
              </h3>
              <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-[#6A6C62]">
                One query runs multiple live job boards and local RAG analysis in parallel, each reporting back matched skills and cover letters.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border-[1.5px] border-[#141510] rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CharacterAvatar id="owl" className="w-7 h-7" />
                    <span className="font-mono text-xs font-bold text-[#141510]">@scout</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F2EE] text-[#141510] border border-[#141510]/20">
                    live feeds
                  </span>
                </div>
                <p className="text-xs text-[#6A6C62] leading-relaxed">
                  Pulling real-time listings across Adzuna India, Remotive, Himalayas, Jobicy, and Arbeitnow.
                </p>
              </div>
              <div className="bg-white border-[1.5px] border-[#141510] rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CharacterAvatar id="robot" className="w-7 h-7" />
                    <span className="font-mono text-xs font-bold text-[#141510]">@advisor</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F2EE] text-[#141510] border border-[#141510]/20">
                    local LLM
                  </span>
                </div>
                <p className="text-xs text-[#6A6C62] leading-relaxed">
                  Computing ChromaDB vector similarity against your resume and drafting outreach via Ollama.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pastel Bento Grid: As familiar as a job board... */}
        <section className="mx-auto max-w-[1100px] px-6 py-16 sm:py-20 border-t border-[#141510]/10">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6A6C62]">
            Why JobHunter
          </p>
          <h2
            className="mt-3 text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.06] font-normal text-[#141510] mb-10"
            style={SERIF_STYLE}
          >
            As familiar as a job board…
            <br />
            but powered by agents.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 auto-rows-fr">
            {/* Tall Left: Muted Sky */}
            <div
              onClick={() => onEnterApp("overview")}
              className="md:row-span-2 rounded-2xl bg-[#CBE0F5] border border-[#141510]/10 p-6 flex flex-col justify-between cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <div className="py-4">
                <StackedCrocs />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  Agents as members
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  Scouts and career advisors with real roles, live feeds, and memory.
                </p>
              </div>
            </div>

            {/* Wide Top-Right: Muted Butter */}
            <div
              onClick={() => onEnterApp("assistant")}
              className="md:col-span-2 rounded-2xl bg-[#F4E49C] border border-[#141510]/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-6 cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <DuckOnScooter />
              <div className="sm:max-w-xs">
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  Bring your own local LLM
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  Ollama (llama3.2, qwen2.5) and LangGraph running directly on your machine.
                </p>
              </div>
            </div>

            {/* Middle Center: Muted Rose */}
            <div
              onClick={() => onEnterApp("find_jobs")}
              className="rounded-2xl bg-[#F5DCE9] border border-[#141510]/10 p-6 flex flex-col justify-between gap-4 cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <WalkingMonitor />
              <div>
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  Live jobs &amp; CV scores
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  Adzuna India, Remotive, Himalayas, Jobicy, and Arbeitnow scored in real time.
                </p>
              </div>
            </div>

            {/* Tall Right: Muted Peach */}
            <div
              onClick={() => onEnterApp("applications")}
              className="md:row-span-2 rounded-2xl bg-[#F6C6B6] border border-[#141510]/10 p-6 flex flex-col justify-between cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <div className="py-8">
                <BirdWithKey />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  You approve every apply
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  Agents propose cover letters and skill gaps; you review and submit directly.
                </p>
              </div>
            </div>

            {/* Bottom Left: Muted Butter */}
            <div
              onClick={() => onEnterApp("resume_analyzer")}
              className="rounded-2xl bg-[#F4E49C] border border-[#141510]/10 p-6 flex flex-col justify-between gap-4 cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <RunningFloppy />
              <div>
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  Queryable CV memory
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  ChromaDB vector index learns your resume and GitHub repositories.
                </p>
              </div>
            </div>

            {/* Bottom Center: Muted Sky */}
            <div
              onClick={() => onEnterApp("settings")}
              className="rounded-2xl bg-[#CBE0F5] border border-[#141510]/10 p-6 flex flex-col justify-between gap-4 cursor-pointer hover:brightness-[0.98] transition-all"
            >
              <CatInMug />
              <div>
                <h3 className="text-lg font-semibold text-[#141510]" style={SERIF_STYLE}>
                  Model- &amp; provider-neutral
                </h3>
                <p className="text-xs text-[#141510]/75 mt-1 leading-relaxed">
                  No lock-in. Switch LLMs or job boards anytime you want.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Providers Strip */}
        <section className="mx-auto max-w-[1100px] px-6 py-12 border-t border-[#141510]/10 text-center space-y-5">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6A6C62]">
            Powered by live providers &amp; local AI
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[
              "Adzuna India",
              "Remotive",
              "Himalayas",
              "Jobicy",
              "Arbeitnow",
              "France Travail",
              "Ollama",
              "LangGraph",
              "ChromaDB",
            ].map((item) => (
              <span
                key={item}
                className="px-4 py-1.5 rounded-full bg-white border border-[#141510]/15 text-xs font-semibold text-[#141510]"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* Fair Questions FAQ */}
        <section className="mx-auto max-w-[1100px] px-6 py-16 sm:py-20 border-t border-[#141510]/10">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#6A6C62]">
            Questions
          </p>
          <h2
            className="mt-3 text-[clamp(1.9rem,4vw,3rem)] font-normal text-[#141510]"
            style={SERIF_STYLE}
          >
            Fair questions.
          </h2>

          <div className="mt-8 divide-y divide-[#141510]/10 border-t border-b border-[#141510]/10">
            {[
              {
                num: "01",
                q: "Are the job listings real?",
                a: "Yes. JobHunter queries live APIs from Adzuna India, Remotive, Himalayas, Jobicy, Arbeitnow, and France Travail with direct official apply links.",
              },
              {
                num: "02",
                q: "Do the AI agents run on my machine?",
                a: "Yes. Resume parsing, semantic vector scoring (ChromaDB), and career advising run locally via Ollama and LangGraph.",
              },
              {
                num: "03",
                q: "Does it support Indian cities and remote roles?",
                a: "Yes. Adzuna India powers city-level searches across Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune, and Chennai, alongside global remote feeds.",
              },
              {
                num: "04",
                q: "What does it cost?",
                a: "Nothing. JobHunter runs locally with free developer tiers and keyless public job APIs.",
              },
            ].map((faq) => {
              const isOpen = openFaq === faq.num;
              return (
                <button
                  key={faq.num}
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : faq.num)}
                  className="w-full text-left py-6 grid grid-cols-1 md:grid-cols-12 gap-3 items-start hover:bg-[#141510]/[0.02] transition-colors cursor-pointer px-2 rounded-lg"
                >
                  <span className="md:col-span-1 font-mono text-xs text-[#6A6C62]">
                    {faq.num}
                  </span>
                  <h3 className="md:col-span-4 text-sm font-semibold text-[#141510] flex items-center justify-between pr-4">
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6A6C62] md:hidden transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </h3>
                  <p
                    className={`md:col-span-7 text-xs sm:text-sm text-[#6A6C62] leading-relaxed ${
                      isOpen ? "block" : "hidden md:block"
                    }`}
                  >
                    {faq.a}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA & Footer */}
        <section className="mx-auto max-w-[1100px] px-6 py-20 border-t border-[#141510]/10 text-center space-y-5">
          <div className="flex justify-center">
            <CharacterAvatar id="raccoon" className="w-16 h-16" />
          </div>
          <h2
            className="text-4xl sm:text-5xl font-normal text-[#141510]"
            style={SERIF_STYLE}
          >
            Put an agent in the room.
          </h2>
          <p className="text-sm text-[#6A6C62]">
            JobHunter is free. Bring your own resume.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => onEnterApp("find_jobs")}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#141510] hover:bg-black text-[#F1F2EE] text-sm font-medium transition-colors cursor-pointer"
            >
              Open workspace <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <footer className="mx-auto max-w-[1100px] px-6 pt-10 pb-8 border-t border-[#141510]/10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <div className="font-bold text-[#141510] text-sm">jobhunter</div>
              <p className="text-[#6A6C62] leading-relaxed">
                Search live. Match your CV. Track everything in one room.
              </p>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-[#141510]">Workspace</div>
              <ul className="space-y-1.5 text-[#6A6C62]">
                <li>
                  <button onClick={() => onEnterApp("overview")} className="hover:text-[#141510] cursor-pointer">
                    Overview
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterApp("find_jobs")} className="hover:text-[#141510] cursor-pointer">
                    Find Jobs
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterApp("saved_jobs")} className="hover:text-[#141510] cursor-pointer">
                    Saved Jobs
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterApp("applications")} className="hover:text-[#141510] cursor-pointer">
                    Applications
                  </button>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-[#141510]">AI Tools</div>
              <ul className="space-y-1.5 text-[#6A6C62]">
                <li>
                  <button onClick={() => onEnterApp("resume_analyzer")} className="hover:text-[#141510] cursor-pointer">
                    Resume Analyzer
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterApp("assistant")} className="hover:text-[#141510] cursor-pointer">
                    AI Career Advisor
                  </button>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-[#141510]">System</div>
              <ul className="space-y-1.5 text-[#6A6C62]">
                <li>
                  <button onClick={() => onEnterApp("preferences")} className="hover:text-[#141510] cursor-pointer">
                    Job Preferences
                  </button>
                </li>
                <li>
                  <button onClick={() => onEnterApp("settings")} className="hover:text-[#141510] cursor-pointer">
                    Providers &amp; APIs
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 overflow-hidden text-center">
            <div
              className="text-[64px] sm:text-[120px] font-bold tracking-[-0.04em] leading-none text-[#141510]/[0.06] select-none"
              aria-hidden="true"
            >
              jobhunter
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
