import { useState, useEffect } from "react";
import { Save, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { PenguinOnLaptop } from "../ui/HilosDoodles";
import { apiFetch } from "../../api";

export default function PreferencesPage() {
  const [countries, setCountries] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const [formData, setFormData] = useState({
    preferred_country: "IN",
    preferred_cities: [],
    preferred_job_titles: ["Full Stack Developer", "Software Engineer"],
    workplace_preference: "ANY",
    employment_type: "ANY",
    experience_level: "ANY",
    preferred_salary: "",
  });

  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    loadCountries();
    loadPreferences();
  }, []);

  useEffect(() => {
    if (formData.preferred_country) {
      loadCities(formData.preferred_country);
    }
  }, [formData.preferred_country]);

  const loadCountries = async () => {
    try {
      const res = await apiFetch("/jobs/locations/countries");
      if (res.ok) {
        const data = await res.json();
        setCountries(data.countries || []);
      }
    } catch {
      // ignore
    }
  };

  const loadCities = async (code) => {
    try {
      const res = await apiFetch(`/jobs/locations/cities?country=${code}`);
      if (res.ok) {
        const data = await res.json();
        setCities(data.cities || []);
      }
    } catch {
      // ignore
    }
  };

  const loadPreferences = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/jobs/preferences");
      if (res.ok) {
        const data = await res.json();
        const prefs = data.preferences || {};
        setFormData({
          preferred_country: prefs.preferred_country || "IN",
          preferred_cities: prefs.preferred_cities || [],
          preferred_job_titles: prefs.preferred_job_titles || [
            "Software Engineer",
          ],
          workplace_preference: prefs.workplace_preference || "ANY",
          employment_type: prefs.employment_type || "ANY",
          experience_level: prefs.experience_level || "ANY",
          preferred_salary: prefs.preferred_salary || "",
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await apiFetch("/jobs/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Failed to save preferences.");

      setStatusMessage({
        type: "success",
        text: "Preferences saved successfully.",
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err.message || "Error saving.",
      });
    } finally {
      setSaving(false);
    }
  };

  const addJobTitle = () => {
    if (
      newTitle.trim() &&
      !formData.preferred_job_titles.includes(newTitle.trim())
    ) {
      setFormData({
        ...formData,
        preferred_job_titles: [
          ...formData.preferred_job_titles,
          newTitle.trim(),
        ],
      });
      setNewTitle("");
    }
  };

  const removeJobTitle = (title) => {
    setFormData({
      ...formData,
      preferred_job_titles: formData.preferred_job_titles.filter(
        (t) => t !== title
      ),
    });
  };

  const selectedCity = formData.preferred_cities[0] || "";

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
              PREFERENCES
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Job Search Preferences
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Customize your default international country, target job titles, and workplace model.
            </p>
          </div>
          <div className="hidden sm:flex bg-[#F9D5EA] rounded-2xl p-2 shrink-0">
            <PenguinOnLaptop />
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-4 rounded-xl flex items-center gap-3 text-xs ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center text-xs text-neutral-400">
            Loading preferences...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-6"
          >
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-white border-b border-neutral-800 pb-2">
                Primary Location &amp; Country
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                    Country
                  </label>
                  <select
                    value={formData.preferred_country}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_country: e.target.value,
                        preferred_cities: [],
                      })
                    }
                    className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-neutral-100 focus:outline-none focus:border-neutral-600"
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                    City / Tech Hub
                  </label>
                  <select
                    value={selectedCity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_cities: e.target.value ? [e.target.value] : [],
                      })
                    }
                    className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-neutral-100 focus:outline-none focus:border-neutral-600"
                  >
                    <option value="">All cities in country</option>
                    {cities.map((city) => (
                      <option key={city.name} value={city.name}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-white border-b border-neutral-800 pb-2">
                Target Job Titles
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. AI Engineer, React Developer"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addJobTitle();
                    }
                  }}
                  className="flex-1 text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                />
                <button
                  type="button"
                  onClick={addJobTitle}
                  className="px-4 py-2 rounded-lg border border-neutral-800 bg-[#161616] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors cursor-pointer"
                >
                  Add Title
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {formData.preferred_job_titles.map((title) => (
                  <span
                    key={title}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#161616] border border-neutral-800 text-neutral-200 text-xs font-medium rounded-lg"
                  >
                    {title}
                    <button
                      type="button"
                      onClick={() => removeJobTitle(title)}
                      className="text-neutral-500 hover:text-white font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Workplace Mode
                </label>
                <select
                  value={formData.workplace_preference}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      workplace_preference: e.target.value,
                    })
                  }
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-neutral-100 focus:outline-none focus:border-neutral-600"
                >
                  <option value="ANY">Any Workplace Mode</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="on-site">On-site</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Employment Type
                </label>
                <select
                  value={formData.employment_type}
                  onChange={(e) =>
                    setFormData({ ...formData, employment_type: e.target.value })
                  }
                  className="w-full text-xs px-3 py-2 bg-[#161616] border border-neutral-800 rounded-lg text-neutral-100 focus:outline-none focus:border-neutral-600"
                >
                  <option value="ANY">Any Employment Type</option>
                  <option value="CDI">Full-Time / Permanent</option>
                  <option value="CDD">Contract / Fixed-Term</option>
                  <option value="STAGE">Internship</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {saving ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
