import { useState, useEffect } from "react";
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  User,
  Briefcase,
  Layers,
  Languages,
  Award,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Globe,
} from "lucide-react";
import { RunningFloppy } from "../ui/HilosDoodles";
import { apiFetch } from "../../api";

export default function ResumeAnalyzerPage({ onNavigate }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/cv/latest");
      if (res.ok) {
        const data = await res.json();
        if (data && data.cv) {
          setProfile(data.cv);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      setUploadStatus({
        type: "error",
        message: "Only PDF resumes are supported.",
      });
      return;
    }

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await apiFetch("/cv/import", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error(`Upload failed with status ${res.status}`);
      }

      const data = await res.json();
      setUploadStatus({
        type: "success",
        message: "CV analyzed and profile extracted successfully.",
      });
      if (data && data.cv) {
        setProfile(data.cv);
      } else {
        await fetchProfile();
      }
      window.dispatchEvent(new Event("jobhunter_cv_updated"));
    } catch (err) {
      setUploadStatus({
        type: "error",
        message: err.message || "Failed to analyze resume.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="min-h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 mb-1.5">
              RESUME AI
            </div>
            <h1 className="text-2xl font-semibold text-white tracking-tight">
              Resume Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1">
              Upload your CV in PDF format to extract technical competencies, target roles, and power semantic job scoring.
            </p>
          </div>
          {profile && (
            <button
              onClick={fetchProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 bg-[#0F0F0F] hover:bg-neutral-800 text-xs text-neutral-300 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          )}
        </div>

        {/* Upload Dropzone */}
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragActive
              ? "border-blue-500 bg-blue-500/10"
              : "border-neutral-800 bg-[#0F0F0F] hover:border-neutral-700"
          }`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
        >
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-20 h-18 rounded-2xl bg-[#F6E289] flex items-center justify-center mx-auto p-1">
              {uploading ? (
                <RefreshCw className="w-6 h-6 animate-spin text-[#141510]" />
              ) : (
                <RunningFloppy />
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {uploading
                  ? "Analyzing resume with AI..."
                  : "Drop your resume here, or browse"}
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Supports standard single or multi-page PDF files up to 10MB.
              </p>
            </div>
            <div className="pt-2">
              <label className="inline-block">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />
                <span className="cursor-pointer inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg text-neutral-950 bg-white hover:bg-neutral-200 transition-colors">
                  Select PDF File
                </span>
              </label>
            </div>
          </div>
        </div>

        {uploadStatus && (
          <div
            className={`p-4 rounded-xl flex items-center gap-3 text-xs ${
              uploadStatus.type === "success"
                ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
            }`}
          >
            {uploadStatus.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{uploadStatus.message}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center text-xs text-neutral-400">
            Loading profile extraction...
          </div>
        ) : profile ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-5">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  <User className="w-3.5 h-3.5" /> Candidate Identity
                </div>
                <h2 className="text-lg font-semibold text-white">
                  {profile.name || "Unnamed Profile"}
                </h2>
                {profile.email && (
                  <p className="text-xs text-neutral-400 mt-1">{profile.email}</p>
                )}
                {profile.phone && (
                  <p className="text-xs text-neutral-400">{profile.phone}</p>
                )}
                {profile.city && (
                  <p className="text-xs text-neutral-400">{profile.city}</p>
                )}

                {/* LinkedIn, GitHub & Portfolio Links */}
                {(profile.linkedin || profile.github || profile.website) && (
                  <div className="flex flex-wrap gap-2 pt-3">
                    {profile.linkedin && (
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-neutral-800 hover:border-neutral-600 text-[11px] font-medium text-neutral-200 transition-colors"
                      >
                        LinkedIn <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {profile.github && (
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-neutral-800 hover:border-neutral-600 text-[11px] font-medium text-neutral-200 transition-colors"
                      >
                        GitHub <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {profile.website && (
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#161616] border border-neutral-800 hover:border-neutral-600 text-[11px] font-medium text-neutral-200 transition-colors"
                      >
                        <Globe className="w-3 h-3" /> Portfolio <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-800">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                  <Briefcase className="w-3.5 h-3.5" /> Target Position
                </div>
                <p className="text-sm font-medium text-white">
                  {profile.target_role || "Not explicitly specified"}
                </p>
                {profile.summary && (
                  <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                    {profile.summary}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-800">
                <button
                  onClick={() => onNavigate("find_jobs")}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Match with Live Jobs
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-6 space-y-6 lg:col-span-2">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    <Layers className="w-3.5 h-3.5" /> Technical Skills (
                    {profile.tech_skills?.length || 0})
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    AI Extracted
                  </span>
                </div>

                {profile.tech_skills && profile.tech_skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.tech_skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-[#161616] border border-neutral-800 rounded-lg text-xs font-medium text-neutral-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 italic">
                    No technical skills detected in CV text.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-800">
                <div>
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                    <Sparkles className="w-3.5 h-3.5" /> Soft Skills
                  </div>
                  {profile.soft_skills && profile.soft_skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.soft_skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-neutral-900 border border-neutral-800 rounded-md text-xs text-neutral-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-500 italic">None detected.</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                    <Languages className="w-3.5 h-3.5" /> Languages
                  </div>
                  {profile.spoken_languages && profile.spoken_languages.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.spoken_languages.map((lang, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-xs text-emerald-400"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-500 italic">None detected.</p>
                  )}
                </div>
              </div>

              {profile.education && profile.education.length > 0 && (
                <div className="pt-4 border-t border-neutral-800">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-3">
                    <Award className="w-3.5 h-3.5" /> Education
                  </div>
                  <div className="space-y-2">
                    {profile.education.map((edu, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-[#161616] border border-neutral-800 text-xs"
                      >
                        <div className="font-semibold text-white">
                          {edu.degree}
                          {edu.field_of_study ? ` in ${edu.field_of_study}` : ""}
                        </div>
                        <div className="text-neutral-400 mt-0.5">
                          {edu.institution}
                          {edu.start_date ? ` • ${edu.start_date}` : ""}
                          {edu.end_date ? ` – ${edu.end_date}` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#0F0F0F] border border-neutral-800 rounded-xl p-12 text-center space-y-2">
            <FileText className="w-8 h-8 text-neutral-600 mx-auto" />
            <h3 className="text-sm font-semibold text-white">
              No Resume Uploaded Yet
            </h3>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              Upload your resume above to extract technical skills and unlock automated job scoring.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
