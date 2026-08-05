import React, { useState, useEffect } from "react";
import Uploader from "./Uploader";
import { getSpecializationLabel } from "../lib/utils";

const BackgroundSlider = () => {
  const [currentImage, setCurrentImage] = useState(0);
  const images = [
    "/background/malelawyer.jpg",
    "/background/femalelawyer.jpg",
    "/background/court.jpg"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {images.map((img, idx) => (
        <div
          key={img}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            idx === currentImage ? "opacity-10" : "opacity-0"
          }`}
          style={{
            backgroundImage: `url(${img})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-ink via-transparent to-ink" />
    </div>
  );
};

const Surface = ({ title, children, aside }) => (
  <section className="rounded-[2.5rem] bg-[#0c0c0c] p-8 shadow-2xl ring-1 ring-white/10">
    <div className="mb-8 flex items-center justify-between gap-3 border-b border-white/10 pb-6">
      <h2 className="text-2xl font-serif font-bold text-white tracking-tight">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export default function LawyersDashboard({ lawyers = [], user, busy, lang = "en", t, onCreateUser, onUpdateUser, onDeleteUser, onCreateCase, clients, onNavigate, cases = [], allDocuments = [], selectedLawyerId, onClearLawyer, onDeleteCase }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newUser, setNewUser] = useState({ email: "", password: "", role: "LAWYER", full_name: "" });
  const [selectedLawyer, setSelectedLawyer] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmCaseDeletion, setConfirmCaseDeletion] = useState(null);
  const [editingLawyer, setEditingLawyer] = useState(null);

  const isAdmin = user?.role === "ADMIN";
  const isClient = user?.role === "CLIENT";

  const [showCaseDetails, setShowCaseDetails] = useState(false);

  const filteredLawyers = React.useMemo(() => {
    let list = Array.isArray(lawyers) ? lawyers : [];
    console.log("LawyersDashboard: incoming lawyers prop length:", list.length);

    const filtered = list.filter(l => {
      const search = searchTerm.toLowerCase();
      return (
        (l.email?.toLowerCase().includes(search)) ||
        (l.full_name?.toLowerCase().includes(search)) ||
        (l.specialization?.toLowerCase().includes(search)) ||
        (l.location?.toLowerCase().includes(search))
      );
    });

    console.log("LawyersDashboard: filteredLawyers length:", filtered.length, "searchTerm:", searchTerm);
    return filtered;
  }, [lawyers, searchTerm]);

  const clientCases = React.useMemo(() => (selectedLawyer && Array.isArray(cases)) ? cases.filter(c =>
    c.lawyer_id === selectedLawyer.id &&
    (c.client_id === user?.id || c.client_id === user?.uid || c.client_email === user?.email || c.email === user?.email)
  ) : [], [selectedLawyer, cases, user]);

  const hasActiveCase = isClient && clientCases.length > 0;

  // Sync selectedLawyerId prop with local state
  React.useEffect(() => {
    if (selectedLawyerId && Array.isArray(lawyers)) {
      const found = lawyers.find(l => l.id === selectedLawyerId);
      if (found) {
        console.log("Selected Lawyer Data:", found);
        setSelectedLawyer(found);
      }
    } else if (!selectedLawyerId) {
      // Clear selection if parent cleared it
      setSelectedLawyer(null);
      setShowCaseDetails(false);
    }
  }, [selectedLawyerId, lawyers]);

  // Auto-switch to My Case if there are rejected documents (CLIENT ONLY)
  React.useEffect(() => {
    if (selectedLawyer && isClient && !isAdmin) {
      const safeCases = Array.isArray(cases) ? cases : [];
      const casesWithAlerts = safeCases.filter(c =>
        c.lawyer_id === selectedLawyer.id &&
        (c.client_id === user?.uid || c.client_id === user?.id || c.client_email === user?.email) &&
        (allDocuments || []).some(doc => doc.case_id === c.id && doc.status === 'REJECTED')
      );
      if (casesWithAlerts.length > 0) {
        setShowCaseDetails(true);
      }
    }
  }, [selectedLawyer, cases, allDocuments, isClient, isAdmin, user?.uid, user?.id, user?.email]);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    onCreateUser(newUser);
    setNewUser({ email: "", password: "", role: "LAWYER", full_name: "" });
    setShowCreateForm(false);
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    await onUpdateUser(editingLawyer.id, editingLawyer);
    setEditingLawyer(null);
  };

  return (
    <div className="space-y-6 relative">
      <BackgroundSlider />
      {!selectedLawyer && (
        <>
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </span>
          <input
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
            placeholder={t?.lawyers?.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="rounded-xl bg-mint px-4 py-2 text-xs font-bold text-ink hover:scale-105 transition"
            >
              {showCreateForm ? t?.lawyers?.closeForm : t?.lawyers?.addMember}
            </button>
          )}
          <div className="rounded-xl bg-white/5 px-4 py-2 ring-1 ring-white/10">
            <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.lawyers?.teamSize}</p>
            <p className="text-lg font-bold text-mint">{Array.isArray(lawyers) ? lawyers.length : 0}</p>
          </div>
        </div>
      </header>

      {showCreateForm && isAdmin && (
        <div>
          <Surface title={t?.verification?.submitAdvocate}>
            <form onSubmit={handleCreateSubmit} className="grid gap-4 md:grid-cols-5">
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder={t?.verification?.fullName}
                type="text"
                value={newUser.full_name}
                onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                required
              />
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder={t?.common?.email}
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                required
              />
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder={t?.common?.password}
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                required
              />
              <select
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                value={newUser.role}
                onChange={(e) => setNewUser({...newUser, role: e.target.value})}
              >
                <option value="LAWYER">{t?.lawyers?.approvedLawyer}</option>
                <option value="ADMIN">{t?.lawyers?.systemAdmin}</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-50"
              >
                {busy ? t?.common?.loading : t?.common?.create}
              </button>
            </form>
          </Surface>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredLawyers.map((lawyer) => {
          const lawyerCases = isClient ? (Array.isArray(cases) ? cases.filter(c =>
            c.lawyer_id === lawyer.id &&
            (c.client_id === user?.id || c.client_id === user?.uid || c.client_email === user?.email || c.email === user?.email)
          ) : []) : [];
          const hasCase = isClient && lawyerCases.length > 0;

          return (
            <div key={lawyer.id} className="group relative overflow-hidden rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 transition hover:bg-white/10">
              <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-mint/5 blur-2xl transition group-hover:bg-mint/10" />

              <div
                className="relative flex items-center gap-4 cursor-pointer group/header"
                onClick={() => setSelectedLawyer(lawyer)}
              >
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-mint to-ocean text-xl font-bold text-ink shadow-lg transition-transform group-hover/header:scale-110">
                  {(lawyer.full_name?.[0] || lawyer.email?.[0] || "L").toUpperCase()}
                </div>
                <div>
                  <h3 className="font-serif text-lg text-white font-bold group-hover/header:text-mint transition-colors">{lawyer.full_name || (lawyer.role === 'ADMIN' ? t?.lawyers?.systemAdmin : t?.lawyers?.approvedLawyer)}</h3>
                  <p className="text-[10px] text-mint font-black uppercase tracking-widest">{lawyer.email}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/5 pt-5">
                <div className="rounded-xl bg-[#121212] p-3 ring-1 ring-white/5">
                  <p className="text-[9px] uppercase tracking-widest text-mint font-black">{t?.common?.role}</p>
                  <p className="mt-1 text-xs font-black text-white uppercase">{lawyer.role === 'ADMIN' ? t?.lawyers?.systemAdmin : t?.lawyers?.approvedLawyer}</p>
                </div>
                <div className="rounded-xl bg-[#121212] p-3 ring-1 ring-white/5">
                  <p className="text-[9px] uppercase tracking-widest text-mint font-black">{t?.common?.status}</p>
                  <p className={`mt-1 flex items-center gap-1.5 text-xs font-black uppercase ${
                    lawyer.verification_status === 'VERIFIED' ? 'text-white' : 'text-amber-500'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      lawyer.verification_status === 'VERIFIED' ? 'bg-mint' : 'bg-amber-500'
                    }`} />
                    {lawyer.verification_status === 'VERIFIED' ? t?.lawyers.active : t?.lawyers.pendingVerification}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-[10px] font-black text-mint uppercase tracking-widest">{t?.lawyers.expertise}: <span className="text-white font-bold">{getSpecializationLabel(lawyer.specialization, t)}</span></p>
                <p className="text-[10px] font-black text-mint uppercase tracking-widest">{t?.lawyers.memberSince}: <span className="text-white font-bold">{lawyer.createdAt ? new Date(lawyer.createdAt.seconds * 1000).toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-US') : t?.lawyers.notAvailable}</span></p>
              </div>

              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => {
                    setSelectedLawyer(lawyer);
                    setShowCaseDetails(hasCase);
                    // Don't navigate directly anymore, allow user to choose in the profile modal
                  }}
                  className="flex-1 rounded-xl bg-mint py-3 text-xs font-black uppercase tracking-widest text-ink transition hover:scale-[1.02] active:scale-95 shadow-xl shadow-mint/20 flex items-center justify-center gap-2"
                >
                  {hasCase && (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  )}
                  {user?.role === "CLIENT"
                    ? t?.lawyers?.startChat
                    : t?.lawyers?.viewProfile}
                </button>
                {isAdmin && lawyer.id !== user.uid && (
                  <button
                    onClick={() => setConfirmDelete(lawyer)}
                    className="rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2.5 text-red-500 transition hover:bg-red-500 hover:text-white"
                    title={t?.lawyers?.removeMember}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredLawyers.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <p className="text-white/20">{t?.lawyers?.noResults}</p>
          </div>
        )}
      </div>
      </>
      )}

      {/* Edit Profile Modal */}
      <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm transition-all duration-300 ${editingLawyer ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}>
        <div className={`w-full max-w-2xl transition-transform duration-300 ${editingLawyer ? 'scale-100' : 'scale-95'}`}>
          <Surface
            title={t?.lawyers?.editProfile}
            aside={
              <button
                onClick={() => setEditingLawyer(null)}
                className="rounded-lg p-2 text-white/40 hover:bg-white/5 hover:text-white transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            }
          >
            <form onSubmit={handleUpdateSubmit} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.verification?.fullName}</label>
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    value={editingLawyer?.full_name || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, full_name: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.common?.email}</label>
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    type="email"
                    value={editingLawyer?.email || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, email: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.verification?.barNumber}</label>
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    value={editingLawyer?.bar_number || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, bar_number: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.lawyers.expertise}</label>
                  <select
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint appearance-none"
                    value={editingLawyer?.specialization || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, specialization: e.target.value})}
                  >
                    <option value="">{t?.lawyers.generalPractice}</option>
                    {Object.entries(t?.profile?.specialties || {}).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t.profile.exp}</label>
                  <input
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    value={editingLawyer?.years_experience || editingLawyer?.experience || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, years_experience: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.common?.role}</label>
                  <select
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    value={editingLawyer?.role || "LAWYER"}
                    onChange={(e) => setEditingLawyer({...editingLawyer, role: e.target.value})}
                  >
                    <option value="LAWYER">{t?.lawyers?.approvedLawyer}</option>
                    <option value="ADMIN">{t?.lawyers?.systemAdmin}</option>
                  </select>
                </div>
              </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t?.lawyers?.languages}</label>
                  <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                    {["English", "Swahili", "French", "Arabic", "Portuguese"].map(langName => {
                      const isSelected = (editingLawyer?.languages || []).includes(langName);
                      return (
                        <button
                          key={langName}
                          type="button"
                          onClick={() => {
                            const current = editingLawyer?.languages || [];
                            const next = isSelected
                              ? current.filter(l => l !== langName)
                              : [...current, langName];
                            setEditingLawyer({...editingLawyer, languages: next});
                          }}
                          className={`rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all ${
                            isSelected
                              ? 'bg-mint text-ink'
                              : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white ring-1 ring-white/10'
                          }`}
                        >
                          {langName === 'English' ? (lang === 'sw' ? 'Kiingereza' : 'English') :
                           langName === 'Swahili' ? (lang === 'sw' ? 'Kiswahili' : 'Swahili') :
                           langName === 'French' ? (lang === 'sw' ? 'Kifaransa' : 'French') :
                           langName === 'Arabic' ? (lang === 'sw' ? 'Kiarabu' : 'Arabic') :
                           langName === 'Portuguese' ? (lang === 'sw' ? 'Kireno' : 'Portuguese') : langName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-1">{t.profile.bio}</label>
                  <textarea
                    rows={4}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:ring-1 focus:ring-mint"
                    value={editingLawyer?.bio || ""}
                    onChange={(e) => setEditingLawyer({...editingLawyer, bio: e.target.value})}
                  />
                </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingLawyer(null)}
                  className="rounded-xl px-6 py-2.5 text-sm font-bold text-white/60 hover:text-white transition"
                >
                  {t?.common?.cancel}
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink hover:brightness-110 transition disabled:opacity-50"
                >
                  {busy ? t?.common?.loading : t?.common?.save}
                </button>
              </div>
            </form>
          </Surface>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <div className={`fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/90 backdrop-blur-md transition-all duration-300 ${confirmDelete ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}>
        <div className={`w-full max-w-md rounded-3xl bg-white/5 p-8 shadow-2xl ring-1 ring-white/10 transition-transform duration-300 ${confirmDelete ? 'scale-100' : 'scale-95'}`}>
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/20 text-red-500 mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          </div>
          <h3 className="text-center text-xl font-bold text-white">{t?.lawyers?.removeMember}?</h3>
          <p className="mt-2 text-center text-sm text-white/40">
            {confirmDelete && t?.lawyers?.removeConfirm.replace('{name}', confirmDelete.full_name || confirmDelete.email)}
          </p>
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 rounded-xl bg-white/5 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              {t?.common?.cancel}
            </button>
            <button
              onClick={async () => {
                await onDeleteUser(confirmDelete.id);
                setConfirmDelete(null);
              }}
              disabled={busy}
              className="flex-1 rounded-xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-600 transition disabled:opacity-50"
            >
              {busy ? t?.common?.loading : t?.common?.delete}
            </button>
          </div>
        </div>
      </div>

      {/* Case Delete Confirmation Modal */}
      <div className={`fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/90 backdrop-blur-md transition-all duration-300 ${confirmCaseDeletion ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}>
        <div className={`w-full max-w-md rounded-3xl bg-white/5 p-8 shadow-2xl ring-1 ring-white/10 transition-transform duration-300 ${confirmCaseDeletion ? 'scale-100' : 'scale-95'}`}>
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/20 text-red-500 mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          </div>
          <h3 className="text-center text-xl font-bold text-white">{lang === 'sw' ? 'Futa Shauri' : 'Delete Case'}?</h3>
          <p className="mt-2 text-center text-sm text-white/40">
            {confirmCaseDeletion && (lang === 'sw'
              ? `Je, una uhakika unataka kufuta shauri hili "${confirmCaseDeletion.title}"? Kitendo hiki hakiwezi kubatilishwa.`
              : `Are you sure you want to delete this case "${confirmCaseDeletion.title}"? This action cannot be undone.`)}
          </p>
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => setConfirmCaseDeletion(null)}
              className="flex-1 rounded-xl bg-white/5 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              {t?.common?.cancel}
            </button>
            <button
              onClick={async () => {
                await onDeleteCase(confirmCaseDeletion.id);
                setConfirmCaseDeletion(null);
              }}
              disabled={busy}
              className="flex-1 rounded-xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-600 transition disabled:opacity-50"
            >
              {busy ? t?.common?.loading : (lang === 'sw' ? 'Futa' : 'Delete')}
            </button>
          </div>
        </div>
      </div>

      {/* Profile Page View */}
      {selectedLawyer && (
        <div className="pb-20">
          <button
            onClick={() => {
              setSelectedLawyer(null);
              setShowCaseDetails(false);
              if (onClearLawyer) onClearLawyer();
            }}
            className="mb-10 flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-white/60 hover:bg-white/10 hover:text-white transition group ring-1 ring-white/10"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            {lang === 'sw' ? 'Rudi Kwenye Orodha' : 'Back to Advocates'}
          </button>

          <div className="space-y-12">
            <header className="flex items-center justify-between border-b border-white/5 pb-8">
              <div>
                <h2 className="text-4xl font-serif font-bold text-white tracking-tight">
                  {showCaseDetails ? t?.lawyers?.myCase : t?.common?.profile}
                </h2>
              </div>
              <button
                onClick={() => {
                  setSelectedLawyer(null);
                  setShowCaseDetails(false);
                  if (onClearLawyer) onClearLawyer();
                }}
                className="rounded-2xl bg-white/5 p-4 text-white/40 hover:bg-white/10 hover:text-white transition-all ring-1 ring-white/10"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </header>

            <div className="space-y-8">
                {/* Header Section */}
                <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                  <div className="relative">
                    <div className="grid h-28 w-28 place-items-center rounded-3xl bg-gradient-to-br from-mint to-ocean text-4xl font-bold text-ink shadow-xl">
                      {(selectedLawyer.full_name?.[0] || selectedLawyer.email?.[0] || "L").toUpperCase()}
                    </div>
                    <div className="absolute -bottom-2 -right-2 rounded-full bg-mint p-1.5 text-ink ring-4 ring-ink">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 justify-center sm:justify-start">
                      <h3 className="font-serif text-3xl text-white font-black">{selectedLawyer.full_name || (selectedLawyer.role === 'ADMIN' ? t?.lawyers?.systemAdmin : t?.lawyers?.approvedLawyer)}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                      <span className="rounded-full bg-mint text-ink px-3 py-1 text-[10px] font-black uppercase tracking-wider">
                        {t?.lawyers?.verified}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-white font-bold uppercase">
                        <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
                        {t?.lawyers?.online}
                      </span>
                    </div>
                    <p className="text-sm text-mint font-black uppercase tracking-widest">{selectedLawyer.email}</p>
                  </div>
                </div>

                {showCaseDetails && isClient ? (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <div className="rounded-[2rem] bg-mint/5 p-8 ring-1 ring-mint/20 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4">
                        <button onClick={() => setShowCaseDetails(false)} className="text-mint/40 hover:text-mint transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                      </div>
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-mint mb-8 flex items-center gap-3">
                        <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
                        {t?.lawyers.myCase}
                      </h4>

                      <div className="space-y-6">
                        {clientCases.length > 0 ? (
                          clientCases.map(c => {
                            const returnedDocs = (allDocuments || []).filter(doc => doc.case_id === c.id && doc.status === 'REJECTED');
                            const stages = Object.keys(t?.cases?.workflow || {});
                            const currentIndex = stages.indexOf(c.status?.toLowerCase());
                            const progress = currentIndex === -1 ? 0 : Math.round((currentIndex / (stages.length - 1)) * 100);

                            return (
                              <div key={c.id} className="group relative rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 transition hover:bg-white/10">
                                <div className="flex flex-col gap-6">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <h5 className="text-lg font-serif text-white group-hover:text-mint transition-colors">{c.title}</h5>
                                      <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest">#{c.id.slice(0, 8)}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold ring-1 ${
                                        c.status === 'OPEN' ? 'bg-mint/10 text-mint ring-mint/20' :
                                        c.status === 'URGENT' ? 'bg-red-500/10 text-red-400 ring-red-500/20' :
                                        'bg-white/5 text-white/60 ring-white/10'
                                      }`}>
                                        {c.status}
                                      </span>
                                      <button
                                        onClick={() => setConfirmCaseDeletion(c)}
                                        className="rounded-lg p-1.5 text-white/20 hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                        title={lang === 'sw' ? 'Futa Shauri' : 'Delete Case'}
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                                      </button>
                                    </div>
                                  </div>

                                  <div className="space-y-3">
                                    <div className="flex justify-between items-end">
                                      <p className="text-[9px] uppercase tracking-widest text-white/40 font-bold">{t?.cases?.caseProgression}</p>
                                      <p className="text-sm font-bold text-mint">{progress}%</p>
                                    </div>
                                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden ring-1 ring-white/10">
                                      <div
                                        className="h-full bg-gradient-to-r from-ocean to-mint transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(45,212,191,0.3)]"
                                        style={{ width: `${progress}%` }}
                                      />
                                    </div>
                                  </div>

                                  {returnedDocs.length > 0 && (
                                    <div className="rounded-2xl bg-red-500/5 p-4 ring-1 ring-red-500/20">
                                      <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2 text-red-400 text-[10px] font-bold uppercase tracking-wider">
                                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                          {t.documents.actionRequired}
                                        </div>
                                        <button
                                          onClick={() => {
                                            setSelectedLawyer(null);
                                            onNavigate("Documents", { caseId: c.id });
                                          }}
                                          className="text-[10px] font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-1 group/btn"
                                        >
                                          {t?.common?.fixNow}
                                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover/btn:translate-x-0.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                                        </button>
                                      </div>
                                      <div className="space-y-2">
                                        {returnedDocs.map(doc => (
                                          <div key={doc.id} className="flex items-center justify-between text-xs bg-white/5 rounded-lg px-3 py-2 border border-white/5">
                                            <span className="text-white/80">{doc.name}</span>
                                            <span className="text-red-400 text-[10px] font-bold italic">{t.clientPortal.needCorrection}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="rounded-3xl border-2 border-dashed border-white/5 bg-white/[0.02] p-12 text-center">
                            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-white/20">
                              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                              </svg>
                            </div>
                            <h5 className="text-lg font-bold text-white mb-2">
                              {t?.cases.noActiveCases}
                            </h5>
                            <p className="text-sm text-white/30 max-w-xs mx-auto mb-6">
                              {t?.lawyers.noCaseWithAdvocate}
                            </p>
                            <button
                              onClick={() => {
                                onNavigate("Contact", { lawyerId: selectedLawyer.id });
                                setSelectedLawyer(null);
                              }}
                              className="rounded-xl bg-mint px-6 py-2 text-xs font-bold text-ink hover:scale-105 transition"
                            >
                              {t?.common.startNow}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Key Metrics */}
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl bg-[#121212] p-4 ring-1 ring-white/10">
                        <p className="text-[10px] uppercase tracking-widest text-mint font-black">{t?.lawyers.expertise}</p>
                        <p className="mt-1 text-sm font-black text-white uppercase">{getSpecializationLabel(selectedLawyer.specialization, t)}</p>
                      </div>
                      <div className="rounded-2xl bg-[#121212] p-4 ring-1 ring-white/10">
                        <p className="text-[10px] uppercase tracking-widest text-mint font-black">{t.profile.exp}</p>
                        <p className="mt-1 text-sm font-black text-white uppercase">
                          {(selectedLawyer.years_experience || selectedLawyer.experience) ? t.lawyers.yearsExp.replace('{n}', selectedLawyer.years_experience || selectedLawyer.experience) : t.lawyers.notAvailable}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#121212] p-4 ring-1 ring-white/10">
                        <p className="text-[10px] uppercase tracking-widest text-mint font-black">{t?.lawyers?.location}</p>
                        <p className="mt-1 text-sm font-black text-white uppercase">{selectedLawyer.location || 'Dar es Salaam, TZ'}</p>
                      </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-4">
                        <div className="rounded-2xl bg-[#121212] p-5 ring-1 ring-white/10">
                          <h4 className="text-[10px] uppercase tracking-[0.2em] text-mint font-black mb-3">{t.profile.bio}</h4>
                          <p className="text-sm leading-relaxed text-white font-bold italic">
                            "{selectedLawyer.bio || 'Professional legal counsel dedicated to providing excellence in justice and client representation.'}"
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#121212] p-5 ring-1 ring-white/10">
                          <h4 className="text-[10px] uppercase tracking-[0.2em] text-mint font-black mb-3">{t?.lawyers?.languages}</h4>
                          <div className="flex flex-wrap gap-2">
                            {Array.isArray(selectedLawyer.languages) && selectedLawyer.languages.length > 0 ? (
                              selectedLawyer.languages.map(lang => (
                                <span key={lang} className="rounded-lg bg-white/10 px-3 py-1 text-[10px] font-black uppercase text-white tracking-widest ring-1 ring-white/10">{lang}</span>
                              ))
                            ) : (
                              <span className="text-[10px] text-white/30 italic uppercase tracking-widest font-bold">
                                {t?.lawyers?.notAvailable || 'Not Specified'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="rounded-2xl bg-[#121212] p-5 ring-1 ring-white/10">
                          <h4 className="text-[10px] uppercase tracking-[0.2em] text-mint font-black mb-3">Verification Details</h4>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                              <span className="text-mint">{t?.verification?.barNumber}</span>
                              <span className="font-mono text-white">{selectedLawyer.bar_number || 'TLS/2023/0482'}</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                              <span className="text-mint">{t.lawyers.memberSince}</span>
                              <span className="text-white">{selectedLawyer.createdAt ? new Date(selectedLawyer.createdAt.seconds * 1000).toLocaleDateString() : 'Jan 2026'}</span>
                            </div>
                          </div>
                        </div>

                        {/* 📂 Professional Assets (Admin Only) - Moved outside Verification Details */}
                        {isAdmin && (
                          <div className="rounded-2xl bg-[#121212] p-5 ring-1 ring-white/10 border border-ocean/20">
                            <p className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mb-4">Verification Documents & Assets</p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              {/* License Certificate */}
                              <div className="group relative overflow-hidden rounded-2xl bg-ocean/5 ring-1 ring-ocean/20 transition-all hover:bg-ocean/10">
                                <div className="p-3">
                                  <p className="text-[9px] font-black text-ocean uppercase tracking-[0.2em] mb-2">{t?.verification?.viewLicense || 'Certificate'}</p>
                                  {(selectedLawyer.verification_doc || selectedLawyer.license_url) ? (
                                    <a href={selectedLawyer.verification_doc || selectedLawyer.license_url} target="_blank" rel="noreferrer" className="block relative aspect-[4/3] rounded-xl overflow-hidden bg-black/40 ring-1 ring-white/10 group-hover:ring-ocean/40 transition-all">
                                      <img src={selectedLawyer.verification_doc || selectedLawyer.license_url} alt="License" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                                        <span className="text-[8px] font-bold text-white uppercase tracking-widest">View Full</span>
                                      </div>
                                    </a>
                                  ) : (
                                    <div className="aspect-[4/3] rounded-xl border border-dashed border-white/5 flex flex-col items-center justify-center bg-white/[0.02] opacity-40">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/20 mb-1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                                      <span className="text-[7px] text-white/40 uppercase font-black tracking-tighter">Missing</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Official Stamp */}
                              <div className="group relative overflow-hidden rounded-2xl bg-purple-500/5 ring-1 ring-purple-500/20 transition-all hover:bg-purple-500/10">
                                <div className="p-3">
                                  <p className="text-[9px] font-black text-purple-400 uppercase tracking-[0.2em] mb-2">{t?.verification?.viewStamp || 'Digital Stamp'}</p>
                                  {selectedLawyer.stamp_url ? (
                                    <a href={selectedLawyer.stamp_url} target="_blank" rel="noreferrer" className="block relative aspect-[4/3] rounded-xl overflow-hidden bg-white/[0.03] ring-1 ring-white/10 group-hover:ring-purple-400/40 transition-all">
                                      <img src={selectedLawyer.stamp_url} alt="Stamp" className="h-full w-full object-contain p-2 group-hover:scale-110 transition-transform duration-500" />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                                        <span className="text-[8px] font-bold text-white uppercase tracking-widest">View Full</span>
                                      </div>
                                    </a>
                                  ) : (
                                    <div className="aspect-[4/3] rounded-xl border border-dashed border-white/5 flex flex-col items-center justify-center bg-white/[0.02] opacity-40">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/20 mb-1"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="3"></circle></svg>
                                      <span className="text-[7px] text-white/40 uppercase font-black tracking-tighter">Missing</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Digital Signature */}
                              <div className="group relative overflow-hidden rounded-2xl bg-mint/5 ring-1 ring-mint/20 transition-all hover:bg-mint/10">
                                <div className="p-3">
                                  <p className="text-[9px] font-black text-mint uppercase tracking-[0.2em] mb-2">{t?.verification?.viewSignature || 'Signature'}</p>
                                  {selectedLawyer.signature_url ? (
                                    <a href={selectedLawyer.signature_url} target="_blank" rel="noreferrer" className="block relative aspect-[4/3] rounded-xl overflow-hidden bg-white/[0.03] ring-1 ring-white/10 group-hover:ring-mint/40 transition-all">
                                      <img src={selectedLawyer.signature_url} alt="Signature" className="h-full w-full object-contain p-2 group-hover:scale-110 transition-transform duration-500" />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                                        <span className="text-[8px] font-bold text-white uppercase tracking-widest">View Full</span>
                                      </div>
                                    </a>
                                  ) : (
                                    <div className="aspect-[4/3] rounded-xl border border-dashed border-white/5 flex flex-col items-center justify-center bg-white/[0.02] opacity-40">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/20 mb-1"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                                      <span className="text-[7px] text-white/40 uppercase font-black tracking-tighter">Missing</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="rounded-2xl bg-[#121212] p-5 ring-1 ring-white/10 border border-mint/10">
                          <h4 className="text-[10px] uppercase tracking-[0.2em] text-mint font-bold mb-3">Ratings & Reviews</h4>
                          <div className="flex items-center gap-2">
                            <div className="flex text-mint">
                              {[1, 2, 3, 4, 5].map(i => (
                                <svg key={i} className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                              ))}
                            </div>
                            <span className="text-sm font-bold text-white">5.0</span>
                            <span className="text-[10px] text-white/30">(12 reviews)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-3 pt-6 border-t border-white/10 sm:flex-row sm:items-center sm:justify-end">
                  <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
                    <button
                      onClick={() => {
                        setSelectedLawyer(null);
                        setShowCaseDetails(false);
                        if (onClearLawyer) onClearLawyer();
                      }}
                      className="rounded-xl px-6 py-3 text-sm font-bold text-white/60 hover:text-white transition bg-white/5 flex-1 sm:flex-none"
                    >
                      {t?.common?.close}
                    </button>

                    {isAdmin ? (
                      <button
                        onClick={() => {
                          setEditingLawyer(selectedLawyer);
                          setSelectedLawyer(null);
                        }}
                        className="rounded-xl border border-white/10 bg-white/5 px-6 py-4 text-sm font-bold text-white hover:bg-white/10 transition flex-1 sm:flex-none"
                      >
                        {t?.lawyers?.editProfile}
                      </button>
                    ) : isClient ? (
                      <div className="flex flex-wrap gap-4 items-center w-full sm:w-auto">
                        {/* My Legal Matter Toggle Button */}
                        <button
                          onClick={() => setShowCaseDetails(!showCaseDetails)}
                          className={`flex items-center justify-center gap-3 rounded-xl px-8 py-4 text-sm font-bold transition flex-1 sm:flex-none border-2 ${
                            showCaseDetails
                              ? 'bg-mint text-ink border-mint shadow-lg shadow-mint/40 scale-105'
                              : 'bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-white/20'
                          }`}>
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="uppercase tracking-widest">{t?.lawyers.myCase}</span>
                        </button>

                        {/* Consultation Button */}
                        <button
                          onClick={() => {
                            onNavigate("Consultation", { lawyerId: selectedLawyer.id });
                            setSelectedLawyer(null);
                          }}
                          className="flex items-center justify-center gap-3 rounded-xl bg-white/5 border-2 border-white/10 px-8 py-4 text-sm font-bold text-white hover:bg-white/10 hover:scale-[1.02] active:scale-95 transition flex-1 sm:flex-none shadow-xl"
                        >
                          <svg className="h-5 w-5 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="uppercase tracking-widest">{t?.lawyers?.consultation}</span>
                        </button>

                        {/* Contact Button */}
                        <button
                          onClick={() => {
                            onNavigate("Contact", { lawyerId: selectedLawyer.id });
                            setSelectedLawyer(null);
                          }}
                          className="flex items-center justify-center gap-3 rounded-xl bg-mint px-12 py-4 text-xs font-black uppercase tracking-widest text-ink hover:scale-[1.02] active:scale-95 shadow-2xl shadow-mint/40 transition flex-1 sm:flex-none border-2 border-mint"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          <span className="uppercase tracking-widest">{t?.lawyers?.contact}</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
}
