import React, { useState, useEffect, useMemo } from "react";
import { translations } from "../lib/translations";

const Surface = ({ title, children, aside }) => (
  <section className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export default function ProfileDashboard({ user, busy, onUpdateProfile, lang }) {
  const t = useMemo(() => translations[lang] || translations.en, [lang]);
  const pt = t.profile;

  const [username, setUsername] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  // Lawyer specific fields
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [barNumber, setBarNumber] = useState(user?.bar_number || "");
  const [specialization, setSpecialization] = useState(user?.specialization || "");
  const [experience, setExperience] = useState(user?.experience || "");
  const [bio, setBio] = useState(user?.bio || "");

  useEffect(() => {
    setUsername(user?.email || "");
    setFullName(user?.full_name || "");
    setBarNumber(user?.bar_number || "");
    setSpecialization(user?.specialization || "");
    setExperience(user?.experience || "");
    setBio(user?.bio || "");
  }, [user]);

  const isLawyer = user?.role === "LAWYER";

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Surface title={pt.accountIdentity} aside={<span className="text-[10px] text-mint uppercase tracking-widest">{pt.identity}</span>}>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateProfile({ username });
              }}
            >
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.usernameEmail}</label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                  type="email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <button
                className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
                disabled={busy}
              >
                {busy ? t.common.loading : pt.updateIdentity}
              </button>
            </form>
          </Surface>

          <Surface title={pt.securityAccess} aside={<span className="text-[10px] text-red-400 uppercase tracking-widest">{pt.privacy}</span>}>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateProfile({ current_password: currentPassword, new_password: newPassword });
                setCurrentPassword("");
                setNewPassword("");
              }}
            >
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.currentPassword}</label>
                <div className="relative mt-1.5">
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pr-12 text-white outline-none focus:ring-1 focus:ring-mint"
                    type={showPasswords ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-mint hover:text-white transition-colors"
                  >
                    {showPasswords ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.newPassword}</label>
                <div className="relative mt-1.5">
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pr-12 text-white outline-none focus:ring-1 focus:ring-mint"
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <p className="mt-2 text-[10px] text-white/30 leading-relaxed italic">
                  {pt.passwordRequirement}
                </p>
              </div>
              <button
                className="w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-50"
                disabled={busy}
              >
                {busy ? t.verification.processing : pt.secureUpdate}
              </button>
            </form>
          </Surface>
        </div>

        {isLawyer && (
          <Surface title={pt.professionalDetails} aside={<span className="text-[10px] text-ocean uppercase tracking-widest">{pt.lawyerInfo}</span>}>
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateProfile({
                  full_name: fullName,
                  bar_number: barNumber,
                  specialization,
                  experience,
                  bio
                });
              }}
            >
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.fullName}</label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-ocean"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={pt.fullNamePlaceholder}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.barNumber}</label>
                  <input
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-ocean"
                    type="text"
                    value={barNumber}
                    onChange={(e) => setBarNumber(e.target.value)}
                    placeholder={pt.barNumberPlaceholder}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.specialization}</label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-ocean appearance-none"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                  >
                    <option value="">{pt.selectSpecialty}</option>
                    {Object.entries(pt.specialties).map(([key, label]) => (
                      <option key={key} value={translations.en.profile.specialties[key]}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.exp}</label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-ocean"
                  type="text"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder={pt.expPlaceholder}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{pt.bio}</label>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-ocean min-h-[120px]"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={pt.bioPlaceholder}
                />
              </div>
              <button
                className="w-full rounded-xl bg-ocean px-4 py-3 text-sm font-bold text-white transition hover:scale-[1.02] disabled:opacity-50"
                disabled={busy}
              >
                {busy ? t.common.update : pt.saveProfessional}
              </button>
            </form>
          </Surface>
        )}
      </div>
    </div>
  );
}

