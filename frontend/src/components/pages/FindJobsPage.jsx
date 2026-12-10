import { useState, useEffect } from "react";
import {
  Search,
  MapPin,
  Building2,
  Briefcase,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  ExternalLink,
  Filter,
  Check,
  X,
  Copy,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { API_BASE_URL, apiFetch } from "../../api";

const DEFAULT_COUNTRY = "IN";

export function FindJobsPage({
  initialSelectedJob,
  onClearSelectedJob,
  initialSearchParams,
  onClearInitialSearch,
}) {
  const [keywords, setKeywords] = useState("");
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [city, setCity] = useState("");
  const [workplaceType, setWorkplaceType] = useState("ANY");
  const [contractType, setContractType] = useState(null);
  const [experience, setExperience] = useState(null);
  const [countries, setCountries] = useState([]);
  const [cities, setCities] = useState([]);
  const [offers, setOffers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [savedJobIds, setSavedJobIds] = useState(new Set());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [analyses, setAnalyses] = useState({});
  const [analyzingId, setAnalyzingId] = useState(null);
  const [enrichDetails, setEnrichDetails] = useState({});
  const [coverLetters, setCoverLetters] = useState({});
  const [generatingLetterId, setGeneratingLetterId] = useState(null);
  const [copiedPage, setCopiedPage] = useState(false);
  const [cvProfile, setCvProfile] = useState(null);
  const [indexedRepos, setIndexedRepos] = useState([]);
  const [autoApplyBanner, setAutoApplyBanner] = useState(null);
  const [autoFillingId, setAutoFillingId] = useState(null);
  const [autoFillMessage, setAutoFillMessage] = useState(null);
  const [searchError, setSearchError] = useState(null);

  useEffect(() => {
    apiFetch("/jobs/locations/countries")
      .then((r) => r.json())
      .then((data) => {
        if (data.countries) {
          setCountries(data.countries);
          const defC = data.countries.find((c) => c.code === DEFAULT_COUNTRY);
          if (defC) setCities(defC.cities || []);
        }
      })
      .catch(() => {});

    apiFetch("/github/repos")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.repos) setIndexedRepos(d.repos);
      })
      .catch(() => {});

    apiFetch("/cv/latest")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const cv = d?.cv || null;
        setCvProfile(cv);
        if (initialSearchParams) {
          const kw = initialSearchParams.keywords || "";
          const cty = initialSearchParams.city || "";
          setKeywords(kw);
          setCity(cty);
          executeSearch(kw, DEFAULT_COUNTRY, cty, "ANY", null, null);
          if (onClearInitialSearch) onClearInitialSearch();
        } else {
          // Default to candidate's target role / developer keywords when CV is loaded
          const defaultKw = cv?.target_role?.toLowerCase().includes("full stack")
            ? "Full Stack Developer"
            : cv?.target_role || "Developer";
          setKeywords(defaultKw);
          executeSearch(defaultKw, DEFAULT_COUNTRY, "", "ANY", null, null);
        }
      })
      .catch(() => {
        executeSearch("Developer", DEFAULT_COUNTRY, "", "ANY", null, null);
      });

    try {
      const saved = JSON.parse(localStorage.getItem("jobhunter_saved_jobs") || "[]");
      setSavedJobIds(new Set(saved.map((j) => j.id)));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (initialSelectedJob) {
      handleSelectOffer(initialSelectedJob);
      if (onClearSelectedJob) onClearSelectedJob();
    }
  }, [initialSelectedJob]);

  useEffect(() => {
    if (!country) return;
    const selC = countries.find((c) => c.code === country);
    if (selC) {
      setCities(selC.cities || []);
    } else {
      apiFetch(`/jobs/locations/cities?country=${country}`)
        .then((r) => r.json())
        .then((data) => setCities(data.cities || []))
        .catch(() => setCities([]));
    }
  }, [country, countries]);

  async function executeSearch(kw, ctry, cty, wp, contract, exp) {
    setIsSearching(true);
    setSearchError(null);
    setOffers([]);
    try {
      const res = await apiFetch("/jobs/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keywords: kw || "",
          country: ctry || DEFAULT_COUNTRY,
          city: cty || "",
          workplace_type: wp || "ANY",
          type_contrat: contract,
          experience: exp,
          max_results: 30,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const raw = data.offers || [];
      setOffers(raw);

      if (raw.length > 0) {
        setIsScoring(true);
        apiFetch("/jobs/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ offers: raw }),
        })
          .then((r) => r.json())
          .then((sc) => {
            if (sc.scored_offers) setOffers(sc.scored_offers);
          })
          .catch(() => {})
          .finally(() => setIsScoring(false));
      }
    } catch (e) {
      console.error(e);
      setSearchError("Could not reach job search API (the server may be waking up).");
    } finally {
      setIsSearching(false);
    }
  }

  function handleMatchMyProfile() {
    const roleKw = cvProfile?.target_role?.toLowerCase().includes("full stack")
      ? "Full Stack"
      : cvProfile?.tech_skills?.[0] || "Developer";
    setKeywords(roleKw);
    executeSearch(roleKw, country, city, workplaceType, contractType, experience);
  }

  const bookmarkletBase = API_BASE_URL || (typeof window !== "undefined" ? window.location.origin : "http://localhost:8000");
  const BOOKMARKLET_HREF = `javascript:(function(){fetch('${bookmarkletBase}/cv/latest').then(function(r){return r.json()}).then(function(d){var c=d.cv||{};var pts=(c.name||'').split(' ');var fn=pts[0]||'';var ln=pts.slice(1).join(' ');document.querySelectorAll('input,textarea').forEach(function(el){if(el.type==='hidden'||el.type==='submit'||el.type==='button'||el.value)return;var lbl=el.id&&document.querySelector('label[for=\"'+el.id+'\"]');var m=((el.name||'')+' '+(el.id||'')+' '+(el.placeholder||'')+' '+(el.getAttribute('aria-label')||'')+' '+(lbl?lbl.innerText:'')).toLowerCase();var v=null;if(m.indexOf('first')>-1&&m.indexOf('name')>-1)v=fn;else if(m.indexOf('last')>-1&&m.indexOf('name')>-1)v=ln;else if(m.indexOf('name')>-1)v=c.name;else if(m.indexOf('email')>-1)v=c.email;else if(m.indexOf('phone')>-1||m.indexOf('mobile')>-1||m.indexOf('tel')>-1)v=c.phone;else if(m.indexOf('linkedin')>-1)v=c.linkedin;else if(m.indexOf('github')>-1)v=c.github;else if(m.indexOf('portfolio')>-1||m.indexOf('website')>-1||m.indexOf('url')>-1)v=c.website||c.github;else if(m.indexOf('cover')>-1||m.indexOf('summary')>-1||m.indexOf('note')>-1)v=c.summary;if(v){var s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')||Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value');if(el.tagName==='TEXTAREA')s=Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value');if(s&&s.set)s.set.call(el,v);else el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}});alert('JobHunter filled your profile fields!');}).catch(function(){alert('JobHunter backend is unreachable at ${bookmarkletBase} to autofill.');});})();`;

  function handlePlaywrightAutoFill(offer) {
    if (!offer?.apply_url) return;
    trackApplication(offer);
    window.open(offer.apply_url, "_blank", "noopener,noreferrer");

    const packet = [
      cvProfile?.name ? `Name: ${cvProfile.name}` : "",
      cvProfile?.email ? `Email: ${cvProfile.email}` : "",
      cvProfile?.phone ? `Phone: ${cvProfile.phone}` : "",
      cvProfile?.linkedin ? `LinkedIn: ${cvProfile.linkedin}` : "",
      cvProfile?.github ? `GitHub: ${cvProfile.github}` : "",
      cvProfile?.website ? `Portfolio: ${cvProfile.website}` : "",
      coverLetters[offer.id] ? `\nCover Letter:\n${coverLetters[offer.id]}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (packet) {
      navigator.clipboard.writeText(packet).catch(() => {});
    }

    setAutoFillMessage({
      type: "success",
      text: "Opened official apply page in a new tab & copied your profile details to clipboard. Click your 'JobHunter Autofill' bookmark on the form to fill fields in 1 click!",
    });
  }

  function handleAutoApplyTopMatches() {
    const topJobs = offers.filter((o) => (o.score || 0) >= 0.7).slice(0, 3);
    const targets = topJobs.length > 0 ? topJobs : offers.slice(0, 3);
    if (targets.length === 0) return;

    targets.forEach((job) => {
      trackApplication(job);
    });

    setAutoApplyBanner({
      jobs: targets,
      count: targets.length,
    });
  }

  function trackApplication(offer) {
    try {
      const apps = JSON.parse(localStorage.getItem("jobhunter_applications") || "[]");
      if (!apps.some((a) => a.id === offer.id)) {
        const newApp = {
          id: offer.id,
          title: offer.title || offer.intitule || "Untitled Role",
          company: offer.company || offer.entreprise?.nom || "Employer",
          location: offer.lieuTravail?.libelle || offer.city || offer.country || "Remote",
          status: "Applied",
          appliedDate: new Date().toISOString().split("T")[0],
          url: offer.apply_url || "",
          notes: "",
        };
        localStorage.setItem("jobhunter_applications", JSON.stringify([newApp, ...apps]));
        window.dispatchEvent(new Event("jobhunter_saved_updated"));
        window.dispatchEvent(new Event("storage"));
      }
    } catch {
      // ignore
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    executeSearch(keywords, country, city, workplaceType, contractType, experience);
  }

  function toggleSaveJob(job, e) {
    e?.stopPropagation();
    try {
      const saved = JSON.parse(localStorage.getItem("jobhunter_saved_jobs") || "[]");
      const exists = saved.some((j) => j.id === job.id);
      const updated = exists
        ? saved.filter((j) => j.id !== job.id)
        : [job, ...saved];
      localStorage.setItem("jobhunter_saved_jobs", JSON.stringify(updated));
      setSavedJobIds(new Set(updated.map((j) => j.id)));
      window.dispatchEvent(new Event("jobhunter_saved_updated"));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSelectOffer(offer) {
    setSelectedOffer(offer);
    if (!enrichDetails[offer.id]) {
      try {
        const res = await apiFetch(`/jobs/${offer.id}/enrich`);
        if (res.ok) {
          const data = await res.json();
          setEnrichDetails((prev) => ({ ...prev, [offer.id]: data }));
        }
      } catch (err) {
        console.error(err);
      }
    }
  }

  async function handleAnalyzeMatch(offerId) {
    if (analyses[offerId] || analyzingId === offerId) return;
    setAnalyzingId(offerId);
    try {
      const res = await apiFetch("/jobs/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offer_id: offerId }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalyses((prev) => ({ ...prev, [offerId]: data.analysis }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleGenerateCoverLetter(offer) {
    if (generatingLetterId === offer.id) return;
    setGeneratingLetterId(offer.id);
    try {
      const title = offer.title || offer.intitule;
      const summary = enrichDetails[offer.id]?.summary;
      const res = await apiFetch("/cover/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intitule: title, summary }),
      });
      if (res.ok) {
        const data = await res.json();
        setCoverLetters((prev) => ({ ...prev, [offer.id]: data.cover_letter }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingLetterId(null);
    }
  }

  const handleCopySearch = () => {
    navigator.clipboard.writeText(
      `JobHunter Search — Country: ${country} | City: ${city || "All"} | Query: ${keywords || "Any"} | Results: ${offers.length}`
    );
    setCopiedPage(true);
    setTimeout(() => setCopiedPage(false), 2000);
  };

  return (
    <div className="flex h-full bg-[#0A0A0A] text-neutral-100 overflow-hidden">
      {/* Main Scrollable Column */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Editorial Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
                JOB DISCOVERY
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                JobHunter live job platform
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1.5 max-w-2xl leading-relaxed">
                Search real-time opportunities across Adzuna India, Remotive, Himalayas, Jobicy, and Arbeitnow. Filter by country, tech hub, or remote mode, and score every role against your CV.
              </p>
            </div>
            <button
              onClick={handleCopySearch}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-900/70 hover:bg-neutral-800 text-xs text-neutral-300 transition-colors shrink-0 cursor-pointer"
            >
              {copiedPage ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-neutral-400" />
              )}
              {copiedPage ? "Copied" : "Copy query"}
            </button>
          </div>

          {/* Cobalt Blue Hero Banner with Monochrome Mascot */}
          <div className="w-full h-44 sm:h-52 rounded-xl bg-[#005CE6] flex items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 200 150"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-44 h-36"
              aria-hidden="true"
            >
              {/* Cute Otter in Hat watering a </> code tablet */}
              {/* Hat */}
              <ellipse cx="86" cy="30" rx="28" ry="8" fill="#111111" />
              <path d="M70 30C70 18 102 18 102 30" fill="#111111" />
              {/* Otter Head */}
              <ellipse cx="86" cy="45" rx="20" ry="16" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />
              <circle cx="79" cy="43" r="2" fill="#111111" />
              <circle cx="94" cy="43" r="2" fill="#111111" />
              <ellipse cx="86.5" cy="48" rx="3.2" ry="2.2" fill="#111111" />
              <path d="M68 47H74M68 51H74M98 47H104M98 51H104" stroke="#111111" strokeWidth="2" strokeLinecap="round" />
              {/* Jacket & Body */}
              <path d="M66 60H106L110 98H62L66 60Z" fill="#111111" />
              <path d="M68 98V118H80V108H92V118H104V98" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" strokeLinejoin="round" />
              {/* Tail */}
              <path d="M63 96C50 96 42 108 50 112C58 116 66 106 66 100" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />
              {/* Watering Can */}
              <rect x="86" y="72" width="22" height="18" rx="4" fill="#FFFFFF" stroke="#111111" strokeWidth="3.2" />
              <path d="M108 82L122 72L124 76L108 87" fill="#FFFFFF" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />
              <path d="M86 76C78 72 78 86 86 86" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
              {/* Water drops */}
              <circle cx="127" cy="84" r="2" fill="#111111" />
              <circle cx="132" cy="91" r="2" fill="#111111" />
              <circle cx="124" cy="95" r="2" fill="#111111" />
              {/* </> Tablet */}
              <path d="M108 112L134 102L152 114L126 125L108 112Z" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M126 111L123 114L127 116M135 110L138 113L134 115" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Search & Filter Section */}
          <div className="pt-2 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">Choose a region &amp; filter</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Every result comes directly from live job APIs. Select a role below to inspect requirements or score against your resume.
              </p>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="Job title, skills, or keywords (e.g. Developer, AI)..."
                    className="w-full bg-[#161616] text-xs text-neutral-100 placeholder-neutral-500 border border-neutral-800 focus:border-neutral-600 rounded-lg pl-9 pr-3 py-2 focus:outline-none"
                  />
                </div>

                <select
                  value={country}
                  onChange={(e) => {
                    const newC = e.target.value;
                    setCountry(newC);
                    setCity("");
                    executeSearch(keywords, newC, "", workplaceType, contractType, experience);
                  }}
                  className="bg-[#161616] text-neutral-200 text-xs font-medium border border-neutral-800 rounded-lg px-3 py-2 focus:outline-none focus:border-neutral-600 cursor-pointer"
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} {c.code === "IN" ? "(Default)" : ""}
                    </option>
                  ))}
                </select>

                <select
                  value={city}
                  onChange={(e) => {
                    const newCity = e.target.value;
                    setCity(newCity);
                    executeSearch(keywords, country, newCity, workplaceType, contractType, experience);
                  }}
                  className="bg-[#161616] text-neutral-200 text-xs font-medium border border-neutral-800 rounded-lg px-3 py-2 focus:outline-none focus:border-neutral-600 cursor-pointer max-w-[150px]"
                >
                  <option value="">All Cities</option>
                  {cities.map((ct) => (
                    <option key={ct.name} value={ct.name}>
                      {ct.name}
                    </option>
                  ))}
                </select>

                <div className="flex bg-[#161616] p-0.5 rounded-lg text-xs font-medium border border-neutral-800">
                  {[
                    { id: "ANY", label: "All" },
                    { id: "remote", label: "Remote" },
                    { id: "hybrid", label: "Hybrid" },
                    { id: "on-site", label: "On-site" },
                  ].map((wp) => (
                    <button
                      type="button"
                      key={wp.id}
                      onClick={() => {
                        setWorkplaceType(wp.id);
                        executeSearch(keywords, country, city, wp.id, contractType, experience);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        workplaceType === wp.id
                          ? "bg-neutral-800 text-white font-semibold"
                          : "text-neutral-400 hover:text-neutral-200"
                      }`}
                    >
                      {wp.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg transition-colors cursor-pointer ${
                    contractType || experience
                      ? "border-blue-500/40 bg-blue-500/10 text-blue-400"
                      : "border-neutral-800 bg-[#161616] text-neutral-300 hover:bg-neutral-800"
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filters
                </button>

                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSearching ? "Searching..." : "Search"}
                </button>
              </div>

              {showAdvanced && (
                <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-400">Contract:</span>
                    <select
                      value={contractType || ""}
                      onChange={(e) => {
                        const v = e.target.value || null;
                        setContractType(v);
                        executeSearch(keywords, country, city, workplaceType, v, experience);
                      }}
                      className="bg-[#161616] text-neutral-200 border border-neutral-800 rounded-md px-2.5 py-1 text-xs focus:outline-none"
                    >
                      <option value="">Any Contract</option>
                      <option value="CDI">Permanent / Full-Time</option>
                      <option value="CDD">Fixed-Term / Contract</option>
                      <option value="STAGE">Internship</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-neutral-400">Experience:</span>
                    <select
                      value={experience || ""}
                      onChange={(e) => {
                        const v = e.target.value || null;
                        setExperience(v);
                        executeSearch(keywords, country, city, workplaceType, contractType, v);
                      }}
                      className="bg-[#161616] text-neutral-200 border border-neutral-800 rounded-md px-2.5 py-1 text-xs focus:outline-none"
                    >
                      <option value="">Any Experience</option>
                      <option value="1">Entry-level (≤ 1 yr)</option>
                      <option value="2">Junior (1-3 yrs)</option>
                      <option value="3">Experienced (3+ yrs)</option>
                    </select>
                  </div>

                  {(contractType || experience) && (
                    <button
                      type="button"
                      onClick={() => {
                        setContractType(null);
                        setExperience(null);
                        executeSearch(keywords, country, city, workplaceType, null, null);
                      }}
                      className="text-xs text-red-400 hover:underline font-medium ml-auto cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>

          {searchError && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
              <span>{searchError}</span>
              <button
                type="button"
                onClick={() => executeSearch(keywords, country, city, workplaceType, contractType, experience)}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold transition-colors cursor-pointer"
              >
                Retry Search
              </button>
            </div>
          )}

          {/* Results Count + Profile Match & Auto-Apply */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Showing <span className="font-semibold text-white">{offers.length}</span> live positions
                {isScoring && (
                  <span className="ml-2 text-blue-400 animate-pulse">
                    · Scoring CV &amp; GitHub match...
                  </span>
                )}
              </span>
              {indexedRepos.length > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-300">
                  GitHub: {indexedRepos.length} repos indexed
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {cvProfile && (
                <button
                  type="button"
                  onClick={handleMatchMyProfile}
                  className="px-3 py-1.5 rounded-lg border border-neutral-800 bg-[#0F0F0F] hover:bg-neutral-800 text-neutral-200 font-medium transition-colors cursor-pointer"
                >
                  Match My CV &amp; GitHub
                </button>
              )}
              {offers.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoApplyTopMatches}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Prepare &amp; Apply Top Matches
                </button>
              )}
            </div>
          </div>

          {/* Assisted Auto-Apply Queue Banner */}
          {autoApplyBanner && (
            <div className="bg-[#0F0F0F] border border-emerald-500/40 rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-400">
                    Prepared &amp; Tracked {autoApplyBanner.count} Top Matches in Applications
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    External employer portals require your final Submit click in the opened tab. Use your profile details below to complete each application in seconds:
                  </p>
                </div>
                <button
                  onClick={() => setAutoApplyBanner(null)}
                  className="p-1 text-neutral-500 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cvProfile && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] bg-[#161616] border border-neutral-800 rounded-lg p-2.5 text-neutral-300">
                  <span className="font-semibold text-white">{cvProfile.name}</span>
                  <span>· {cvProfile.email}</span>
                  {cvProfile.phone && <span>· {cvProfile.phone}</span>}
                  {cvProfile.linkedin && (
                    <button
                      onClick={() => navigator.clipboard.writeText(cvProfile.linkedin)}
                      className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                    >
                      Copy LinkedIn
                    </button>
                  )}
                  {cvProfile.github && (
                    <button
                      onClick={() => navigator.clipboard.writeText(cvProfile.github)}
                      className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                    >
                      Copy GitHub
                    </button>
                  )}
                  {cvProfile.website && (
                    <button
                      onClick={() => navigator.clipboard.writeText(cvProfile.website)}
                      className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                    >
                      Copy Portfolio
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-neutral-800/80">
                <div className="flex flex-wrap gap-2">
                  {autoApplyBanner.jobs.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => handlePlaywrightAutoFill(job)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>Apply: {job.title || job.intitule}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ))}
                </div>
                <a
                  href={BOOKMARKLET_HREF}
                  onClick={(e) => e.preventDefault()}
                  draggable
                  title="Drag this button to your browser bookmarks bar, then click it on any job application form!"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-neutral-600 bg-neutral-900 text-neutral-200 text-[11px] font-medium cursor-grab"
                >
                  Drag to Bookmarks: JobHunter Autofill
                </a>
              </div>
              {autoFillMessage && (
                <p
                  className={`text-[11px] ${
                    autoFillMessage.type === "success"
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {autoFillMessage.text}
                </p>
              )}
            </div>
          )}

          {/* Empty State */}
          {offers.length === 0 && !isSearching && (
            <div className="p-10 bg-[#0F0F0F] border border-neutral-800 rounded-xl text-center space-y-3">
              <Briefcase className="w-8 h-8 text-neutral-600 mx-auto" />
              <h3 className="text-sm font-semibold text-white">No positions found</h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                Try adjusting your keywords, country, or workplace preferences.
              </p>
              <button
                onClick={() => {
                  setKeywords("");
                  setCity("");
                  setCountry(DEFAULT_COUNTRY);
                  setWorkplaceType("ANY");
                  apiFetch("/github/repos")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.repos) setIndexedRepos(d.repos);
      })
      .catch(() => {});

    apiFetch("/cv/latest")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const cv = d?.cv || null;
        setCvProfile(cv);
        if (initialSearchParams) {
          const kw = initialSearchParams.keywords || "";
          const cty = initialSearchParams.city || "";
          setKeywords(kw);
          setCity(cty);
          executeSearch(kw, DEFAULT_COUNTRY, cty, "ANY", null, null);
          if (onClearInitialSearch) onClearInitialSearch();
        } else {
          // Default to candidate's target role / developer keywords when CV is loaded
          const defaultKw = cv?.target_role?.toLowerCase().includes("full stack")
            ? "Full Stack Developer"
            : cv?.target_role || "Developer";
          setKeywords(defaultKw);
          executeSearch(defaultKw, DEFAULT_COUNTRY, "", "ANY", null, null);
        }
      })
      .catch(() => {
        executeSearch("Developer", DEFAULT_COUNTRY, "", "ANY", null, null);
      });
                }}
                className="px-4 py-1.5 rounded-lg bg-white text-neutral-950 text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          )}

          {/* Job List */}
          <div className="grid grid-cols-1 gap-3 pb-8">
            {offers.map((offer) => {
              const isSaved = savedJobIds.has(offer.id);
              const isSelected = selectedOffer?.id === offer.id;
              const title = offer.title || offer.intitule;
              const company = offer.company || offer.entreprise?.nom || "Employer";
              const location = offer.lieuTravail?.libelle || offer.city || offer.country;
              const pct = offer.score != null ? Math.round(offer.score * 100) : null;
              const isRemote = offer.workplace_type === "remote" || offer.is_remote;
              const isHybrid = offer.workplace_type === "hybrid";

              return (
                <div
                  key={offer.id}
                  onClick={() => handleSelectOffer(offer)}
                  className={`group p-4 bg-[#0F0F0F] border rounded-xl transition-all cursor-pointer ${
                    isSelected
                      ? "border-blue-500 bg-[#141414]"
                      : "border-neutral-800 hover:border-neutral-700 hover:bg-[#141414]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm text-white group-hover:text-blue-400 transition-colors">
                          {title}
                        </h3>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {offer.source || "Live"}
                        </span>
                        {isRemote && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                            Remote
                          </span>
                        )}
                        {isHybrid && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            Hybrid
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-1.5 text-xs text-neutral-400 flex-wrap">
                        <span className="font-medium text-neutral-300 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-neutral-500" />
                          {company}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                          {location}
                        </span>
                        {offer.employment_type && <span>· {offer.employment_type}</span>}
                        {offer.salary && offer.salary !== "Competitive" && (
                          <span className="text-emerald-400 font-medium">· {offer.salary}</span>
                        )}
                      </div>

                      {offer.github_matches && offer.github_matches.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className="text-[10px] text-neutral-500">GitHub match:</span>
                          {offer.github_matches.slice(0, 3).map((repo) => (
                            <span
                              key={repo}
                              className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-300 font-mono"
                            >
                              {repo}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {pct != null && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-neutral-900 text-neutral-200 border border-neutral-800">
                          {pct}% Match
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => toggleSaveJob(offer, e)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isSaved
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                            : "border-neutral-800 text-neutral-500 hover:text-neutral-200 hover:bg-neutral-800"
                        }`}
                        title={isSaved ? "Remove from saved" : "Save position"}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Job Detail Sliding Drawer */}
      {selectedOffer && (
        <div className="w-[440px] lg:w-[480px] border-l border-neutral-800 bg-[#0F0F0F] h-full flex flex-col shrink-0">
          <div className="p-5 border-b border-neutral-800 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-white leading-tight">
                {selectedOffer.title || selectedOffer.intitule}
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                {selectedOffer.company || selectedOffer.entreprise?.nom} ·{" "}
                {selectedOffer.lieuTravail?.libelle || selectedOffer.city || selectedOffer.country}
              </p>
              {selectedOffer.salary && (
                <p className="text-xs font-medium text-emerald-400 mt-1">
                  {selectedOffer.salary}
                </p>
              )}
            </div>
            <button
              onClick={() => setSelectedOffer(null)}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-white hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 border-b border-neutral-800 bg-[#141414] space-y-2">
            <div className="flex items-center gap-2">
              {selectedOffer.apply_url && (
                <>
                  <button
                    type="button"
                    onClick={() => handlePlaywrightAutoFill(selectedOffer)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Apply &amp; Copy Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={(e) => toggleSaveJob(selectedOffer, e)}
                className="px-3.5 py-2 rounded-lg border border-neutral-700 hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
              >
                {savedJobIds.has(selectedOffer.id) ? "Saved" : "Save"}
              </button>
            </div>
            {autoFillMessage && (
              <p
                className={`text-[11px] leading-snug ${
                  autoFillMessage.type === "success"
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {autoFillMessage.text}
              </p>
            )}

            {selectedOffer.score_breakdown && (
              <div className="pt-2 border-t border-neutral-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400 font-medium">Match Explanation</span>
                  <span className="text-neutral-500 font-mono text-[10px]">
                    Sem {Math.round((selectedOffer.score_breakdown.semantic || 0) * 100)}% · BM25 {Math.round((selectedOffer.score_breakdown.lexical_bm25 || 0) * 100)}% · Skills {Math.round((selectedOffer.score_breakdown.skill_overlap || 0) * 100)}%
                  </span>
                </div>
                {(selectedOffer.matched_skills?.length > 0 || selectedOffer.missing_skills?.length > 0) && (
                  <div className="flex flex-wrap gap-1">
                    {(selectedOffer.matched_skills || []).slice(0, 4).map((s) => (
                      <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        + {s}
                      </span>
                    ))}
                    {(selectedOffer.missing_skills || []).slice(0, 3).map((s) => (
                      <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        Missing: {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs leading-relaxed">
            {/* AI Career Toolkit */}
            <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#141414] space-y-2.5">
              <div className="font-semibold text-neutral-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                AI Career Toolkit
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAnalyzeMatch(selectedOffer.id)}
                  disabled={analyzingId === selectedOffer.id}
                  className="flex-1 px-3 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {analyzingId === selectedOffer.id ? "Analyzing..." : "Analyze Match with CV"}
                </button>
                <button
                  onClick={() => handleGenerateCoverLetter(selectedOffer)}
                  disabled={generatingLetterId === selectedOffer.id}
                  className="flex-1 px-3 py-2 rounded-lg border border-neutral-700 hover:bg-neutral-800 text-neutral-200 font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  {generatingLetterId === selectedOffer.id
                    ? "Generating..."
                    : "Draft Cover Letter"}
                </button>
              </div>

              {analyses[selectedOffer.id] && (
                <div className="mt-3 p-3 bg-[#0A0A0A] rounded-lg border border-neutral-800 text-xs text-neutral-300 prose prose-invert prose-xs">
                  <ReactMarkdown>{analyses[selectedOffer.id]}</ReactMarkdown>
                </div>
              )}

              {coverLetters[selectedOffer.id] && (
                <div className="mt-3 p-3 bg-[#0A0A0A] rounded-lg border border-neutral-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-white">Tailored Cover Letter</span>
                    <button
                      onClick={() => navigator.clipboard.writeText(coverLetters[selectedOffer.id])}
                      className="text-[11px] text-blue-400 font-medium hover:underline cursor-pointer"
                    >
                      Copy text
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap text-[11px] text-neutral-300 leading-relaxed max-h-60 overflow-y-auto">
                    {coverLetters[selectedOffer.id]}
                  </p>
                </div>
              )}
            </div>

            {/* Skills Breakdown */}
            {(() => {
              const detail = enrichDetails[selectedOffer.id];
              const matched = detail?.matched_skills || [];
              const missing = detail?.missing_skills || [];
              const allSkills = selectedOffer.skills || [];

              return (
                <div className="space-y-2">
                  <h4 className="font-semibold text-white">Required Stack &amp; Skills</h4>
                  {matched.length > 0 || missing.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {matched.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px]"
                        >
                          <Check className="w-3 h-3 mr-1" /> {s}
                        </span>
                      ))}
                      {missing.map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px]"
                        >
                          <X className="w-3 h-3 mr-1" /> {s}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {allSkills.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 border border-neutral-700 text-[11px]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {enrichDetails[selectedOffer.id]?.summary && (
              <div className="space-y-1.5">
                <h4 className="font-semibold text-white">Key Highlights</h4>
                <ul className="space-y-1 list-disc pl-4 text-neutral-300">
                  {enrichDetails[selectedOffer.id].summary.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="font-semibold text-white">Job Description</h4>
              <div className="whitespace-pre-wrap text-neutral-400 leading-relaxed">
                {selectedOffer.description}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FindJobsPage;
