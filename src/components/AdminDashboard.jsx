import React, { useState } from "react";
import { getSpecializationLabel } from "../lib/utils";
import ServicesDashboard from "./ServicesDashboard";

const Surface = ({ title, children, aside }) => (
  <section className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export default function AdminDashboard({
  user,
  resetRequests,
  legalAidRequests = [],
  clientUsers,
  lawyerUsers,
  lawyerApplications = [],
  adminUsers = [],
  quickStats,
  logs = [],
  cases = [],
  services = [],
  busy,
  onRefresh,
  onApproveReset,
  onVerifyLawyer,
  onUpdateLegalAidStatus,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onCreateService,
  onUpdateService,
  onDeleteService,
  lang = "en",
  t
}) {
  const [activeSubTab, setActiveSubTab] = useState("users"); // 'users', 'resets', 'audit', 'finance', 'workload', 'verifications', 'legalaid'
  const [newUser, setNewUser] = useState({ email: "", password: "", role: "CLIENT", full_name: "" });
  const [passwords, setPasswords] = useState({});
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showResetPasswords, setShowResetPasswords] = useState({});
  const [verificationNotes, setVerificationNotes] = useState({});
  const [legalAidNotes, setLegalAidNotes] = useState({});

  const workloadData = React.useMemo(() => {
    const safeCases = Array.isArray(cases) ? cases : [];
    const stats = (Array.isArray(lawyerUsers) ? lawyerUsers : []).map(lawyer => {
      const activeCases = safeCases.filter(c => c.lawyer_id === lawyer.id && c.status !== "CLOSED");
      return {
        id: lawyer.id,
        email: lawyer.email,
        count: activeCases.length,
        cases: activeCases
      };
    });
    return stats.sort((a, b) => b.count - a.count);
  }, [lawyerUsers, cases]);

  return (
    <div className="space-y-6 animate-rise">
      {/* 🧠 ADMIN COMMAND CENTER HEADER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-white">{t?.admin?.systemControlBrain}</h1>
          <p className="text-sm text-mint uppercase tracking-widest">{t?.admin?.enterpriseMgmt}</p>
        </div>
        <div className="flex gap-2">
           <button onClick={onRefresh} className="rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-white ring-1 ring-white/10 hover:bg-white/10 transition">
             {t?.admin?.refresh}
           </button>
        </div>
      </div>

      {/* 📊 BUSINESS INTELLIGENCE METRICS */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-mint/20 to-transparent p-5 ring-1 ring-mint/20">
          <p className="text-xs uppercase tracking-widest text-mint/60">{t?.admin?.stats?.clients}</p>
          <p className="mt-2 text-3xl font-serif text-white">{Array.isArray(clientUsers) ? clientUsers.length : 0}</p>
          <p className="mt-1 text-[10px] text-mint/40">+12% from last month</p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-ocean/20 to-transparent p-5 ring-1 ring-ocean/20">
          <p className="text-xs uppercase tracking-widest text-ocean/60">{t?.admin?.stats?.revenue}</p>
          <p className="mt-2 text-2xl font-serif text-white">TZS {(quickStats?.revenue || 0).toLocaleString()}</p>
          <p className="mt-1 text-[10px] text-ocean/40">{t?.admin?.stats?.totalCollections}</p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-purple-500/20 to-transparent p-5 ring-1 ring-purple-500/20">
          <p className="text-xs uppercase tracking-widest text-purple-500/60">{t?.admin?.stats?.staff}</p>
          <p className="mt-2 text-3xl font-serif text-white">{(adminUsers?.length || 0) + (lawyerUsers?.length || 0)}</p>
          <p className="mt-1 text-[10px] text-purple-500/40">{t?.admin?.stats?.activeStaff}</p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 to-transparent p-5 ring-1 ring-amber-500/20">
          <p className="text-xs uppercase tracking-widest text-amber-500/60">{t?.admin?.stats?.health}</p>
          <p className="mt-2 text-3xl font-serif text-white">99.9%</p>
          <p className="mt-1 text-[10px] text-amber-500/40">{t?.admin?.stats?.uptime?.replace('{time}', '24d 14h')}</p>
        </div>
      </div>

      {/* 🧭 NAVIGATION HUB */}
      <div className="flex flex-wrap gap-2 border-b border-white/5 pb-4">
        {[
          { id: 'users', label: t?.admin?.userMgmt, icon: '👥' },
          { id: 'services', label: t?.admin?.serviceCatalog, icon: '🛠️' },
          { id: 'verifications', label: t?.admin?.verifications, icon: '🛡️', badge: lawyerApplications.length },
          { id: 'legalaid', label: t?.admin?.legalAid, icon: '⚖️', badge: legalAidRequests.filter(r => r.status === 'PENDING').length },
          { id: 'resets', label: t?.admin?.pwResets, icon: '🔑' },
          { id: 'workload', label: t?.admin?.workload, icon: '⚖️' },
          { id: 'finance', label: t?.admin?.financialControl, icon: '💰' },
          { id: 'audit', label: t?.admin?.auditLogs, icon: '📜' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeSubTab === tab.id ? "bg-mint text-ink" : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
            {tab.badge > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-ink">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeSubTab === "services" && (
        <ServicesDashboard
          user={user}
          services={services}
          busy={busy}
          onCreate={onCreateService}
          onUpdate={onUpdateService}
          onDelete={onDeleteService}
          lang={lang}
          t={t}
        />
      )}

      {activeSubTab === "verifications" && (
        <Surface title={t?.verification?.panelTitle} aside={<span className="text-xs text-amber-500">{t?.admin?.activeApplications?.replace('{n}', lawyerApplications.length)}</span>}>
          <div className="space-y-4">
            {lawyerApplications.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-white/20 italic">{t?.verification?.noApps}</p>
              </div>
            ) : (
              lawyerApplications.map((app) => (
                <div key={app.id} className="rounded-xl border border-white/10 bg-white/5 p-6 transition hover:bg-white/10">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-ocean grid place-items-center font-bold text-ink text-xl">
                          {app.full_name?.[0]?.toUpperCase() || app.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-lg font-bold text-white">{app.full_name || t?.common?.unknownName}</p>
                          <p className="text-sm text-white/40">{app.email}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 rounded-lg bg-black/20 p-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.verification?.barNumber}</p>
                          <p className="font-mono text-mint">{app.bar_number || "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.verification?.specialization}</p>
                          <p className="text-sm text-white">{getSpecializationLabel(app.specialization, lang)}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {app.verification_doc && (
                          <a
                            href={app.verification_doc}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center gap-2 rounded-xl border border-ocean/30 bg-ocean/10 py-2.5 text-[10px] font-bold text-ocean hover:bg-ocean/20 transition"
                          >
                            {t?.verification?.viewLicense} 📄
                          </a>
                        )}
                        {app.stamp_url && (
                          <a
                            href={app.stamp_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 py-2.5 text-[10px] font-bold text-purple-400 hover:bg-purple-500/20 transition"
                          >
                            {t?.verification?.viewStamp} 💠
                          </a>
                        )}
                        {app.signature_url && (
                          <a
                            href={app.signature_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center gap-2 rounded-xl border border-mint/30 bg-mint/10 py-2.5 text-[10px] font-bold text-mint hover:bg-mint/20 transition"
                          >
                            {t?.verification?.viewSignature} 🖋️
                          </a>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">{t?.verification?.bio}</p>
                        <p className="text-xs text-white/60 line-clamp-3">{app.bio || t?.common?.noBio}</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 border-t border-white/5 pt-6 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                      <div className="space-y-2">
                        <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.verification?.notes}</p>
                        <textarea
                          className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-sm text-white outline-none focus:ring-1 focus:ring-mint min-h-[80px]"
                          placeholder={t?.verification?.notesPlaceholder}
                          value={verificationNotes[app.id] || ""}
                          onChange={(e) => setVerificationNotes({ ...verificationNotes, [app.id]: e.target.value })}
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onVerifyLawyer(app.id, "REJECTED", verificationNotes[app.id])}
                          disabled={busy}
                          className="flex-1 rounded-xl bg-red-500/10 py-3 text-xs font-bold uppercase tracking-widest text-red-500 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition"
                        >
                          {t?.verification?.reject}
                        </button>
                        <button
                          onClick={() => onVerifyLawyer(app.id, "VERIFIED", verificationNotes[app.id])}
                          disabled={busy}
                          className="flex-1 rounded-xl bg-mint py-3 text-xs font-bold uppercase tracking-widest text-ink hover:scale-105 active:scale-95 transition shadow-lg shadow-mint/10"
                        >
                          {t?.verification?.approve}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Surface>
      )}

      {activeSubTab === "legalaid" && (
        <Surface title={t?.admin?.legalAidReview} aside={<span className="text-xs text-mint">{t?.admin?.activeApplications?.replace('{n}', legalAidRequests.filter(r => r.status === 'PENDING').length)}</span>}>
          <div className="space-y-4">
            {legalAidRequests.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-white/20 italic">{t?.admin?.noLegalAid}</p>
              </div>
            ) : (
              legalAidRequests.map((req) => (
                <div key={req.id} className={`rounded-xl border p-6 transition ${
                  req.status === 'PENDING' ? 'bg-white/5 border-white/10 hover:bg-white/10' :
                  req.status === 'APPROVED' ? 'bg-mint/5 border-mint/20' : 'bg-red-500/5 border-red-500/20'
                }`}>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                           <div className={`h-10 w-10 rounded-full grid place-items-center font-bold text-ink ${
                             req.status === 'PENDING' ? 'bg-amber-500' :
                             req.status === 'APPROVED' ? 'bg-mint' : 'bg-red-500'
                           }`}>
                             {req.client_email?.[0].toUpperCase()}
                           </div>
                           <div>
                             <p className="font-bold text-white">{req.client_email}</p>
                             <p className="text-[10px] text-white/40 uppercase tracking-widest">
                               {req.createdAt?.seconds ? new Date(req.createdAt.seconds * 1000).toLocaleDateString() : t?.common?.dateUnknown}
                             </p>
                           </div>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          req.status === 'PENDING' ? 'bg-amber-500/20 text-amber-500' :
                          req.status === 'APPROVED' ? 'bg-mint/20 text-mint' : 'bg-red-500/20 text-red-500'
                        }`}>
                          {req.status === 'APPROVED' ? t?.common?.approved : (req.status === 'REJECTED' ? t?.common?.rejected : t?.common?.pending)}
                        </span>
                      </div>

                      <div className="rounded-lg bg-black/30 p-4 space-y-2">
                         <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.admin?.legalIssue}</p>
                         <p className="text-sm text-white/80 leading-relaxed">{req.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-lg bg-white/5 p-3">
                           <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.common?.category}</p>
                           <p className="text-xs font-bold text-white">{req.category || 'General'}</p>
                        </div>
                        <div className="rounded-lg bg-white/5 p-3">
                           <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.admin?.requestedOn}</p>
                           <p className="text-xs font-bold text-white">
                             {req.createdAt?.seconds ? new Date(req.createdAt.seconds * 1000).toLocaleTimeString() : 'N/A'}
                           </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between gap-4 border-t border-white/5 pt-6 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                      <div className="space-y-2">
                        <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.admin?.reviewNotes}</p>
                        <textarea
                          className="w-full rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-white outline-none focus:ring-1 focus:ring-mint min-h-[120px]"
                          placeholder={t?.admin?.reviewNotesPlaceholder}
                          value={legalAidNotes[req.id] || req.admin_notes || ""}
                          onChange={(e) => setLegalAidNotes({ ...legalAidNotes, [req.id]: e.target.value })}
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onUpdateLegalAidStatus(req.id, "REJECTED", legalAidNotes[req.id])}
                          disabled={busy || req.status !== 'PENDING'}
                          className="flex-1 rounded-xl bg-red-500/10 py-3 text-xs font-bold uppercase tracking-widest text-red-500 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition disabled:opacity-30"
                        >
                          {t?.admin?.rejectRequest}
                        </button>
                        <button
                          onClick={() => onUpdateLegalAidStatus(req.id, "APPROVED", legalAidNotes[req.id])}
                          disabled={busy || req.status !== 'PENDING'}
                          className="flex-1 rounded-xl bg-mint py-3 text-xs font-bold uppercase tracking-widest text-ink hover:scale-105 active:scale-95 transition shadow-lg shadow-mint/10 disabled:opacity-30"
                        >
                          {t?.admin?.approveAid}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Surface>
      )}

      {activeSubTab === "users" && (
        <div className="grid gap-6">
          <Surface title={t?.admin?.createAccount} aside={<span className="text-xs text-mint">{t?.admin?.createLawyerOrAdmin}</span>}>
            <form
              className="grid gap-4 md:grid-cols-[1fr_1.5fr_1.2fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                onCreateUser(newUser);
                setNewUser({ email: "", password: "", role: "CLIENT", full_name: "" });
              }}
            >
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint placeholder:text-white/20"
                type="text"
                placeholder={t?.common?.name}
                value={newUser.full_name}
                onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                required
              />
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint placeholder:text-white/20"
                type="email"
                placeholder={t?.common?.email}
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                required
              />
              <div className="relative">
                <input
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pr-12 text-white outline-none focus:ring-1 focus:ring-mint placeholder:text-white/20"
                  type={showNewPassword ? "text" : "password"}
                  placeholder={t?.common?.password}
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-mint hover:text-white"
                >
                  {showNewPassword ? "🙈" : "👁️"}
                </button>
              </div>
              <select
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                <option value="CLIENT">{t?.common?.client}</option>
                <option value="LAWYER">{t?.common?.lawyer}</option>
                <option value="ADMIN">{t?.common?.admin}</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink transition hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              >
                {t?.admin?.addUser}
              </button>
            </form>
          </Surface>

          <Surface title={t?.admin?.activeDirectory} aside={<span className="text-xs text-white/40">{t?.admin?.totalAccounts?.replace('{n}', (adminUsers?.length || 0) + (lawyerUsers?.length || 0) + (lawyerApplications?.length || 0) + (clientUsers?.length || 0))}</span>}>
            <div className="max-h-[600px] overflow-auto pr-2 space-y-3">
              {[...(adminUsers || []), ...(lawyerUsers || []), ...(lawyerApplications || []), ...(clientUsers || [])].map((u) => (
                <div key={u.id} className="group flex flex-col gap-4 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/20 md:flex-row md:items-center">
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`h-10 w-10 rounded-full grid place-items-center font-bold text-ink ${
                      u.role === "ADMIN" ? "bg-purple-400" : u.role === "LAWYER" ? "bg-ocean" : "bg-mint"
                    }`}>
                      {(u.full_name?.[0] || u.email?.[0]).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{u.full_name || u.email}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          u.role === "ADMIN" ? "bg-purple-500/20 text-purple-400" :
                          u.role === "LAWYER" ? "bg-ocean/20 text-ocean" : "bg-mint/20 text-mint"
                        }`}>
                          {u.role === 'ADMIN' ? t?.common?.admin : (u.role === 'LAWYER' ? t?.common?.lawyer : t?.common?.client)} {u.verification_status === 'PENDING' ? `(${t?.common?.pending?.toUpperCase()})` : ''}
                        </span>
                        <span className="text-[10px] text-white/20">{u.email}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-white outline-none focus:ring-1 focus:ring-mint"
                      value={u.role}
                      onChange={(e) => onUpdateUser(u.id, { ...u, role: e.target.value })}
                      disabled={u.id === user?.id}
                    >
                      <option value="CLIENT">{t?.common?.client}</option>
                      <option value="LAWYER">{t?.common?.lawyer}</option>
                      <option value="ADMIN">{t?.common?.admin}</option>
                    </select>
                    <button
                      onClick={() => onDeleteUser(u.id)}
                      disabled={u.id === user?.id}
                      className="rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-500 ring-1 ring-red-500/20 hover:bg-red-500 hover:text-white transition disabled:opacity-30"
                    >
                      {t?.common?.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      )}

      {activeSubTab === "resets" && (
        <Surface title={t?.admin?.pwResetsTitle} aside={<span className="text-xs text-amber-500">{t?.verification?.pendingApps}</span>}>
          <div className="space-y-4">
            {(!resetRequests || resetRequests.length === 0) ? (
              <div className="py-20 text-center">
                <p className="text-white/20 italic">{t?.admin?.noResets}</p>
              </div>
            ) : (
              resetRequests.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/10 bg-white/5 p-5 hover:bg-white/10 transition">
                  <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
                        <p className="font-bold text-white text-lg">{r.target_email}</p>
                      </div>
                      <p className="text-xs text-white/40 mt-1 uppercase tracking-widest">{t?.admin?.resetReason?.replace('{reason}', r.reason || t?.admin?.clientInitiated)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative">
                        <input
                          className="rounded-xl border border-white/10 bg-ink px-4 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-mint w-48"
                          type={showResetPasswords[r.id] ? "text" : "password"}
                          placeholder={t?.admin?.newSecurityKey}
                          value={passwords[r.id] || ""}
                          onChange={(e) => setPasswords({ ...passwords, [r.id]: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPasswords({ ...showResetPasswords, [r.id]: !showResetPasswords[r.id] })}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-mint"
                        >
                          {showResetPasswords[r.id] ? "🙈" : "👁️"}
                        </button>
                      </div>
                      <button
                        onClick={() => onApproveReset(r.id, passwords[r.id])}
                        disabled={!passwords[r.id] || busy}
                        className="rounded-xl bg-mint px-6 py-2 text-sm font-bold text-ink hover:scale-105 active:scale-95 disabled:opacity-50 transition shadow-lg shadow-mint/10"
                      >
                        {t?.admin?.approveAndSend}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Surface>
      )}

      {activeSubTab === "workload" && (
        <Surface title={t?.admin?.workloadBalancer} aside={<span className="text-xs text-mint">{t?.admin?.activeMattersPerStaff}</span>}>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {workloadData.map((staff) => (
              <div key={staff.id} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-ocean grid place-items-center font-bold text-ink">
                      {staff.email[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white truncate max-w-[120px]">{staff.email.split('@')[0]}</p>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest">{t?.lawyers?.approvedLawyer}</p>
                    </div>
                  </div>
                  <div className={`rounded-lg px-2 py-1 text-xs font-bold ${
                    staff.count > 5 ? 'bg-red-500/20 text-red-400' :
                    staff.count > 3 ? 'bg-amber-500/20 text-amber-400' :
                    'bg-mint/20 text-mint'
                  }`}>
                    {staff.count} {t?.tabs?.cases}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] uppercase tracking-tighter text-white/40 mb-1">
                    <span>{t?.admin?.utilization}</span>
                    <span>{Math.min(100, (staff.count / 8) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ${
                        staff.count > 5 ? 'bg-red-500' :
                        staff.count > 3 ? 'bg-amber-500' :
                        'bg-mint'
                      }`}
                      style={{ width: `${Math.min(100, (staff.count / 8) * 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/5">
                  <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em] mb-3">{t?.admin?.recentAssignments}</p>
                  <div className="space-y-2">
                    {staff.cases.slice(0, 3).map(c => (
                      <div key={c.id} className="flex items-center justify-between text-[11px]">
                        <span className="text-white/60 truncate max-w-[140px]">{c.title}</span>
                        <span className="text-mint/40 font-mono">{c.status}</span>
                      </div>
                    ))}
                    {staff.cases.length === 0 && <p className="text-[11px] text-white/10 italic">{t?.cases?.noMatters}</p>}
                    {staff.cases.length > 3 && (
                      <p className="text-[10px] text-ocean font-bold text-center mt-2 cursor-pointer hover:text-white">
                        {t?.admin?.moreMatters?.replace('{n}', staff.cases.length - 3)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      )}

      {activeSubTab === "finance" && (
        <div className="grid gap-6 md:grid-cols-2">
           <Surface title={t?.admin?.revenueBreakdown}>
              <div className="space-y-6">
                 {[
                    { label: t?.admin?.proFees, value: (quickStats?.revenue * 0.7 || 0), color: "bg-mint", percent: 70 },
                    { label: t?.admin?.govFilings, value: (quickStats?.revenue * 0.2 || 0), color: "bg-ocean", percent: 20 },
                    { label: t?.admin?.vat, value: (quickStats?.revenue * 0.1 || 0), color: "bg-white/20", percent: 10 },
                 ].map((item) => (
                   <div key={item.label} className="space-y-2">
                     <div className="flex justify-between text-sm">
                       <span className="text-white/60">{item.label}</span>
                       <span className="font-bold text-white">TZS {item.value.toLocaleString()}</span>
                     </div>
                     <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                       <div className={`h-full ${item.color} transition-all duration-1000`} style={{ width: `${item.percent}%` }}></div>
                     </div>
                   </div>
                 ))}

                 <div className="mt-6 rounded-2xl bg-mint/5 p-4 ring-1 ring-mint/20">
                    <div className="flex justify-between items-center">
                       <div>
                          <p className="text-[10px] uppercase tracking-widest text-mint/60">{t?.admin?.netRevenue}</p>
                          <p className="text-2xl font-serif text-mint">TZS {(quickStats?.revenue || 0).toLocaleString()}</p>
                       </div>
                       <div className="text-right">
                          <p className="text-[10px] uppercase tracking-widest text-white/40">{t?.admin?.fiscalYear}</p>
                          <p className="text-sm font-bold text-white">2026/27</p>
                       </div>
                    </div>
                 </div>
              </div>
           </Surface>

           <Surface title={t?.admin?.revenueTrends}>
              <div className="flex h-48 items-end justify-between gap-2 px-2">
                 {[
                   { m: 'Oct', v: 45 }, { m: 'Nov', v: 62 }, { m: 'Dec', v: 85 },
                   { m: 'Jan', v: 55 }, { m: 'Feb', v: 92 }, { m: 'Mar', v: 100 }
                 ].map((d, i) => (
                   <div key={i} className="group relative flex flex-1 flex-col items-center gap-2">
                      <div className="absolute -top-8 hidden rounded bg-mint px-2 py-1 text-[10px] font-bold text-ink group-hover:block">
                         {d.v}%
                      </div>
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-mint/20 to-mint transition-all duration-700 hover:brightness-125"
                        style={{ height: `${d.v}%` }}
                      ></div>
                      <span className="text-[10px] font-medium text-white/40 uppercase tracking-tighter">{d.m}</span>
                   </div>
                 ))}
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
                 <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-mint"></span>
                    <span className="text-[10px] text-white/60 uppercase">{t?.admin?.growth}</span>
                 </div>
                 <button className="text-[10px] font-bold text-mint hover:underline uppercase">{t?.admin?.exportLedger}</button>
              </div>
           </Surface>

           <Surface title={t?.admin?.paymentGateways}>
              <div className="space-y-3">
                 {[
                   { name: 'M-Pesa', status: t?.common?.active, volume: '65%' },
                   { name: 'Tigo-Pesa', status: t?.common?.active, volume: '20%' },
                   { name: 'Bank Transfer', status: t?.common?.active, volume: '10%' },
                   { name: 'Direct Cash', status: t?.common?.active, volume: '5%' }
                 ].map(gw => (
                   <div key={gw.name} className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/5 hover:border-mint/20 transition group">
                      <div className="flex items-center gap-3">
                         <div className="h-2 w-2 rounded-full bg-mint group-hover:animate-ping"></div>
                         <div>
                            <span className="text-sm font-medium text-white">{gw.name}</span>
                            <p className="text-[9px] text-white/40">{t?.admin?.traffic?.replace('{v}', gw.volume)}</p>
                         </div>
                      </div>
                      <span className="text-[10px] text-mint uppercase font-bold px-2 py-0.5 bg-mint/10 rounded-full">
                         {gw.status}
                      </span>
                   </div>
                 ))}
                 <button className="w-full mt-4 py-3 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest text-white/40 hover:bg-white/5 transition">
                    {t?.admin?.configureGateways}
                 </button>
              </div>
           </Surface>

           <Surface title={t?.admin?.recentTransactions}>
              <div className="space-y-3">
                 {[1, 2, 3, 4].map(i => (
                   <div key={i} className="flex items-center justify-between border-b border-white/5 pb-3 last:border-0">
                      <div>
                         <p className="text-sm font-medium text-white">INV-2026-00{i}</p>
                         <p className="text-[10px] text-white/40">{t?.admin?.matterTitle?.replace('{title}', 'Land Registration')}</p>
                      </div>
                      <div className="text-right">
                         <p className="text-sm font-bold text-mint">+ TZS 450,000</p>
                         <p className="text-[10px] text-white/40">{t?.common?.hoursAgo?.replace('{n}', '2')}</p>
                      </div>
                   </div>
                 ))}
                 <button className="w-full mt-2 text-center text-[10px] font-bold text-ocean uppercase tracking-widest hover:text-white transition">
                    {t?.admin?.viewAuditTrail}
                 </button>
              </div>
           </Surface>
        </div>
      )}

      {activeSubTab === "audit" && (
        <Surface title={t?.admin?.auditLogs} aside={<span className="text-[10px] text-mint uppercase">{t?.admin?.realTimeStream}</span>}>
           <div className="space-y-2 max-h-[500px] overflow-auto pr-2">
              {logs.length === 0 ? (
                <div className="py-20 text-center">
                   <p className="text-white/20 italic">{t?.admin?.auditLogs} {t?.common?.noData}</p>
                </div>
              ) : (
                logs.map((log, i) => (
                  <div key={log.id || i} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition group">
                     <div>
                        <div className="flex items-center gap-2">
                           <span className="text-xs font-bold text-mint uppercase tracking-tighter">[{log.userEmail || 'SYSTEM'}]</span>
                           <p className="text-sm text-white/80">{log.action}</p>
                        </div>
                        <p className="text-[10px] text-white/20 mt-1 uppercase tracking-tighter">
                          {log.timestamp?.seconds
                            ? new Date(log.timestamp.seconds * 1000).toLocaleString()
                            : (typeof log.timestamp === 'string' ? log.timestamp : t?.cases?.justNow)}
                          {log.details?.ip && ` • IP: ${log.details.ip}`}
                        </p>
                     </div>
                     <div className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_5px_rgba(0,245,212,0.5)] group-hover:scale-150 transition"></div>
                  </div>
                ))
              )}
           </div>
        </Surface>
      )}
    </div>
  );
}
