import React, { lazy, Suspense } from "react";
import { translations } from "../lib/translations";

// Lazy load the sub-dashboards for the portal
const LawyersDashboard = lazy(() => import("./LawyersDashboard"));
const SmartIntake = lazy(() => import("./SmartIntake"));
const LegalAidDashboard = lazy(() => import("./LegalAidDashboard"));
const EducationHub = lazy(() => import("./EducationHub"));
const ClientsDashboard = lazy(() => import("./ClientsDashboard"));
const CasesDashboard = lazy(() => import("./CasesDashboard"));
const ConsultationPage = lazy(() => import("./ConsultationPage"));
const ContactAdvocatePage = lazy(() => import("./ContactAdvocatePage"));
const AppointmentsDashboard = lazy(() => import("./AppointmentsDashboard"));

// TLS-style Card Component - Moved outside to prevent remounting on every render
const ServiceCard = ({ icon, title, desc, onClick }) => (
  <button
    onClick={onClick}
    className="group flex flex-col items-center text-center gap-6 rounded-3xl bg-white/[0.03] p-10 transition-all duration-500 hover:scale-[1.03] active:scale-95 ring-1 ring-white/10 hover:ring-mint/40 hover:bg-white/[0.07] backdrop-blur-md"
  >
    <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/20 bg-transparent transition-all duration-500 group-hover:border-mint/30 shadow-[0_0_15px_rgba(255,255,255,0.05)] group-hover:shadow-[0_0_30px_rgba(0,245,212,0.2)]">
      <div className="text-white transition-transform duration-700 group-hover:scale-110">
        {icon}
      </div>
    </div>
    <div className="space-y-4">
      <h3 className="text-2xl font-black text-white tracking-tight group-hover:text-mint transition-colors duration-500">{title}</h3>
      <p className="text-[10px] leading-relaxed text-mint px-2 uppercase tracking-[0.2em] font-black">{desc}</p>
    </div>
  </button>
);

export default function ClientPortal({
  user,
  tab = "Overview",
  clients = [],
  cases = [],
  onNavigate,
  onLogout,
  lang,
  t,
  // Sub-component props
  lawyerUsers = [],
  adminUsers = [],
  busy = false,
  selectedLawyerId = null,
  onClearLawyer = () => {},
  handleCreateCase,
  handleSearchCases,
  caseJumpQuery,
  allDocuments = [],
  handleUploadDocument,
  selectedGlobalCase,
  onClearGlobalCase,
  onDeleteCase
}) {

  // Data Filtering
  const myProfile = React.useMemo(() => (Array.isArray(clients) ? clients : []).find(c => c.email === user.email) || {}, [clients, user.email]);

  const returnedDocs = React.useMemo(() =>
    (Array.isArray(allDocuments) ? allDocuments : []).filter(d =>
      String(d.client_id) === String(myProfile.id) && d.status === "REVISION_REQUESTED"
    ), [allDocuments, myProfile.id]);

  const approvedDocs = React.useMemo(() =>
    (Array.isArray(allDocuments) ? allDocuments : []).filter(d =>
      String(d.client_id) === String(myProfile.id) && d.status === "APPROVED"
    ), [allDocuments, myProfile.id]);

  const activeCases = React.useMemo(() =>
    (Array.isArray(cases) ? cases : []).filter(c =>
      String(c.client_id) === String(myProfile.id) && c.status === "OPEN"
    ), [cases, myProfile.id]);

  // Dynamic Progress Calculation
  const calculateProgress = React.useCallback((c) => {
    if (c.status === "CLOSED") return 100;
    const caseDocs = (Array.isArray(allDocuments) ? allDocuments : []).filter(d =>
      String(d.case_id) === String(c.id)
    );
    if (caseDocs.length === 0) return 20;
    const completedDocs = caseDocs.filter(d => ["STAMPED", "SIGNED", "FINALIZED"].includes(d.status));
    const percentage = Math.round((completedDocs.length / caseDocs.length) * 100);
    return Math.max(20, Math.min(95, percentage));
  }, [allDocuments]);

  const renderContent = () => {
    switch (tab) {
      case "Lawyers":
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading Advocates...</div>}>
            <LawyersDashboard
              user={user}
              lawyers={lawyerUsers}
              busy={busy}
              lang={lang}
              t={t}
              onCreateCase={handleCreateCase}
              onDeleteCase={onDeleteCase}
              clients={clients}
              cases={cases}
              allDocuments={allDocuments}
              onNavigate={onNavigate}
            />
          </Suspense>
        );
      case "Smart Intake":
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading Intake...</div>}>
            <SmartIntake
              lang={lang}
              t={t}
              lawyers={lawyerUsers}
              initialLawyerId={selectedLawyerId}
              onComplete={async (formData, files) => {
                const payload = {
                  ...formData,
                  client_id: myProfile.id,
                  title: `${formData.category.toUpperCase()} - ${formData.urgency} Intake`,
                  status: "OPEN"
                };
                await handleCreateCase(payload, files);
                onNavigate("Cases");
              }}
            />
          </Suspense>
        );
      case "Clients":
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading Profile...</div>}>
            <ClientsDashboard
              user={user}
              clients={clients}
              lawyers={lawyerUsers}
              busy={busy}
              lang={lang}
              t={t}
              onUpdate={async (id, p) => {}} // Handle profile updates if needed
            />
          </Suspense>
        );
      case "Cases":
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading Case...</div>}>
            <CasesDashboard
              user={user}
              clients={clients}
              cases={cases}
              documents={allDocuments}
              lawyers={lawyerUsers}
              busy={busy}
              externalQuery={caseJumpQuery}
              onSearchCases={handleSearchCases}
              onCreateCase={handleCreateCase}
              lang={lang}
              t={t}
              selectedLawyerId={selectedLawyerId}
              onClearLawyer={onClearLawyer}
              initialCase={selectedGlobalCase}
              onViewCase={(c) => {
                const client = (Array.isArray(clients) ? clients : []).find(cl => String(cl.id) === String(c.client_id));
                onClearGlobalCase(); // Clear current selection if any
                setTimeout(() => {
                  onNavigate("Cases", { caseId: c.id });
                }, 0);
              }}
            />
          </Suspense>
        );
      case "Appointments":
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading Appointments...</div>}>
            <AppointmentsDashboard
              user={user}
              lang={lang}
              t={t}
              lawyers={lawyerUsers}
            />
          </Suspense>
        );
      case "Consultation":
        const consultingLawyer = lawyerUsers.find(l => String(l.id) === String(selectedLawyerId));
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Preparing Consultation...</div>}>
            <ConsultationPage
              user={user}
              lawyer={consultingLawyer}
              lang={lang}
              onCreateCase={handleCreateCase}
              onBack={() => onNavigate("Lawyers")}
              onNavigate={onNavigate}
            />
          </Suspense>
        );
      case "Contact":
        const contactingLawyer = lawyerUsers.find(l => String(l.id) === String(selectedLawyerId));
        const lawyerCases = (Array.isArray(cases) ? cases : []).filter(c => String(c.lawyer_id) === String(selectedLawyerId));
        return (
          <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Connecting to Advocate...</div>}>
            <ContactAdvocatePage
              user={user}
              lawyer={contactingLawyer}
              lang={lang}
              onCreateCase={handleCreateCase}
              onBack={() => onNavigate("Lawyers")}
              existingCases={lawyerCases}
            />
          </Suspense>
        );
      default:
        return (
          <div className="space-y-16">
            {/* Welcome Header */}
            <header className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between pt-10">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-mint">{t.clientPortal.workspace}</span>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
                  {t.clientPortal.welcome}, <span className="text-mint">{myProfile.full_name || user.email.split('@')[0]}</span>
                </h2>
                <p className="max-w-xl text-lg text-white font-bold leading-relaxed">
                  {t.clientPortal.desc}
                </p>
              </div>
            </header>

            {/* Critical Alerts for Returned Documents */}
            {returnedDocs.length > 0 && (
              <section className="animate-bounce-in">
                <div className="rounded-3xl bg-red-500/10 border border-red-500/20 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-6 text-center md:text-left">
                    <div className="h-16 w-16 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 shrink-0">
                      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">{t.documents.actionRequired}</h3>
                      <p className="text-sm text-white font-bold mt-1">
                        {returnedDocs.length === 1
                          ? t.notices.oneDocCorrection
                          : t.notices.multiDocCorrection.replace('{n}', returnedDocs.length)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const firstDoc = returnedDocs[0];
                      onNavigate("Cases", { caseId: firstDoc?.case_id });
                    }}
                    className="whitespace-nowrap rounded-2xl bg-white text-ink px-8 py-3 text-xs font-black uppercase tracking-widest hover:bg-mint transition-all"
                  >
                    {t.common.fixNow}
                  </button>
                </div>
              </section>
            )}

            {/* The Major Service Cards */}
            <section className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 animate-rise-delayed">
              <ServiceCard
                title={t.clientPortal.services.advocates.title}
                desc={t.clientPortal.services.advocates.desc}
                onClick={() => onNavigate("Lawyers")}
                icon={
                  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                }
              />

              <ServiceCard
                title={t.clientPortal.services.complaints.title}
                desc={t.clientPortal.services.complaints.desc}
                onClick={() => onNavigate("Smart Intake")}
                icon={
                  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                }
              />

              <ServiceCard
                title={t.clientPortal.services.legalAid.title}
                desc={t.clientPortal.services.legalAid.desc}
                onClick={() => onNavigate("Legal Aid")}
                icon={
                  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                  </svg>
                }
              />

              <ServiceCard
                title={t.clientPortal.services.publications.title}
                desc={t.clientPortal.services.publications.desc}
                onClick={() => onNavigate("Education")}
                icon={
                  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                }
              />
            </section>

            {/* Final Documents Section */}
            {approvedDocs.length > 0 && (
              <section className="space-y-6 animate-rise-delayed">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <h3 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_10px_rgba(0,245,212,0.8)]" />
                    {t.clientPortal.finalDocuments}
                  </h3>
                  <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{approvedDocs.length} {t.documents.objects}</span>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {approvedDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="group relative flex flex-col justify-between rounded-3xl bg-white/[0.03] p-6 ring-1 ring-white/10 transition-all hover:bg-white/[0.07] hover:ring-mint/30"
                    >
                      <div className="flex items-start justify-between">
                        <div className="h-12 w-12 rounded-2xl bg-mint/10 flex items-center justify-center text-mint">
                          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <span className="rounded-full bg-mint px-3 py-1 text-[8px] font-black uppercase tracking-widest text-ink">
                          {t.common.approved}
                        </span>
                      </div>

                      <div className="mt-6 space-y-1">
                        <h4 className="font-bold text-white group-hover:text-mint transition-colors truncate">
                          {doc.name || doc.originalFilename}
                        </h4>
                        <p className="text-[10px] font-medium text-white/40 uppercase tracking-widest">
                          {doc.case_id ? `Matter # ${doc.case_id}` : t.common.dateUnknown}
                        </p>
                      </div>

                      <div className="mt-8">
                        <a
                          href={doc.cdnUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white/5 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          {t.common.download}
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        );
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0A0A0A] overflow-hidden selection:bg-mint/30">
      {/* Horizontal Top Bar */}
      <nav className="relative z-20 flex items-center justify-between px-8 py-6 border-b border-white/5 backdrop-blur-md bg-black/20">
        <div className="flex items-center gap-6">
          <button
            onClick={() => onNavigate("Overview")}
            className="flex items-center gap-3 hover:opacity-80 transition"
          >
            <div className="h-8 w-8 rounded bg-mint flex items-center justify-center text-ink font-bold">W</div>
            <span className="font-serif text-xl font-bold text-white tracking-tight">Wakili Portal</span>
          </button>

          {tab !== "Overview" && (
            <div className="flex items-center gap-3 pl-6 border-l border-white/10">
              <button
                onClick={() => onNavigate("Overview")}
                className="text-[10px] font-black uppercase tracking-widest text-white hover:text-mint transition"
              >
                Dashboard
              </button>
              <span className="text-white/20">/</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-mint">{tab}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
            <button
                onClick={() => onNavigate("Profile")}
                className="text-[10px] font-black uppercase tracking-widest text-white hover:text-mint transition"
            >
                {t.common.profile}
            </button>
            <button
                onClick={onLogout}
                className="rounded-xl border border-white/10 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/5 transition"
            >
                {t.nav.logout}
            </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-12">
        {renderContent()}

        {/* Final Branding Footer */}
        <footer className="pt-24 pb-12 text-center border-t border-white/5">
          <p className="text-[10px] font-black text-white/10 uppercase tracking-[1em]">© 2026 WakiliWangu Legal workspace</p>
        </footer>
      </main>
    </div>
  );
}
