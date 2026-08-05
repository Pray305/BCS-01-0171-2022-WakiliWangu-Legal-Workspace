import React, { useMemo } from "react";
import StatCard from "./StatCard";
import { api } from "../lib/api";
import { getT } from "../lib/translations";

export default function OverviewDashboard({
  user,
  health,
  clients = [],
  services = [],
  logs = [],
  cases = [],
  adminUsers = [],
  lawyerUsers = [],
  quickStats,
  lang = "en",
  t: propsT
}) {
  const t = propsT || getT(lang);
  const [emergencies, setEmergencies] = React.useState([]);

  const isAdmin = user?.role === "ADMIN";

  React.useEffect(() => {
    if (isAdmin || user?.role === "LAWYER") {
      api.listEmergencyRequests().then(setEmergencies);
    }
  }, [isAdmin, user?.role]);

  const handleResolveEmergency = async (id) => {
    await api.updateEmergencyRequest(id, "RESOLVED");
    api.listEmergencyRequests().then(setEmergencies);
  };

  const topAction = useMemo(() => {
    const data = Array.isArray(logs) ? logs : [];
    if (data.length === 0) return t.common.noActivity;
    return data[0]?.action || t.common.noActivity;
  }, [logs, t]);

  const adminShortcuts = [
    { name: t.tabs.admin, desc: t.overview.shortcuts.userPermissions },
    { name: t.tabs.services, desc: t.overview.shortcuts.catalogPricing },
    { name: t.tabs.clients, desc: t.overview.shortcuts.globalDirectory },
    { name: t.admin.auditLogs, desc: t.overview.shortcuts.systemSecurity }
  ];

  const staffShortcuts = [
    { name: t.tabs.cases, desc: t.overview.shortcuts.activeMatters },
    { name: t.tabs.clients, desc: t.overview.shortcuts.myProfiles },
    { name: t.tabs.documents, desc: t.overview.shortcuts.fileManager }
  ];

  const clientCount = isAdmin ? (quickStats?.clients || 0) : (Array.isArray(clients) ? clients.length : 0);
  const staffOrCaseCount = isAdmin ? ((quickStats?.admins || 0) + (quickStats?.lawyers || 0)) : (Array.isArray(cases) ? cases.length : 0);
  const shortcuts = isAdmin ? adminShortcuts : staffShortcuts;

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          t={t}
          title={t.sidebar.systemOnline}
          value={t.overview.healthy}
          hint={new Date().toLocaleDateString()}
          accent="from-mint to-ocean"
        />
        <StatCard
          t={t}
          title={isAdmin ? t.overview.stats.totalClients : t.overview.activeDirectory}
          value={clientCount}
          hint={t.overview.globalRecords}
          accent="from-ocean/50 to-mint/50"
        />
        <StatCard
          t={t}
          title={isAdmin ? t.overview.staffAdmins : t.overview.stats.activeCases}
          value={staffOrCaseCount}
          hint={isAdmin ? `${quickStats?.admins || 0} ${t.common.admin}, ${quickStats?.lawyers || 0} ${t.common.lawyer}` : t.overview.casesInSystem}
          accent="from-mint/40 to-ocean/60"
        />
        <StatCard
          t={t}
          title={isAdmin ? t.overview.securityLog : t.overview.draftNotes}
          value={isAdmin ? String(topAction).split(' ')[0] : "0"}
          hint={t.overview.noPendingItems}
          accent="from-white/10 to-white/5"
        />
      </div>


      <div className="grid gap-6 lg:grid-cols-2">
        {/* Emergency Alert Section for Staff */}
        {(isAdmin || user?.role === "LAWYER") && emergencies.filter(e => e.status === "PENDING").length > 0 && (
          <section className="lg:col-span-2 rounded-2xl bg-red-500/10 p-6 ring-1 ring-red-500/20 border-l-4 border-l-red-500 animate-pulse-subtle">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-red-500 text-white shadow-lg">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-red-500">{t?.overview?.activeEmergencyRequests}</h2>
                  <p className="text-xs text-red-400/60 font-medium uppercase tracking-widest">{t?.overview?.immediateResponseRequired}</p>
                </div>
              </div>
              <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {emergencies.filter(e => e.status === "PENDING").length} {t?.overview?.new}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {emergencies.filter(e => e.status === "PENDING").map(e => (
                <div key={e.id} className="rounded-xl bg-ink/40 p-4 ring-1 ring-white/10 transition hover:bg-ink/60">
                  <div className="flex justify-between">
                    <p className="font-bold text-white">{e.client_name || t.overview.anonymous}</p>
                    <p className="text-[10px] text-white/40">{e.createdAt?.seconds ? new Date(e.createdAt.seconds * 1000).toLocaleTimeString() : t.common.justNow}</p>
                  </div>
                  <p className="mt-2 text-sm text-red-400 font-medium italic">"{e.nature}"</p>
                  <div className="mt-4 flex items-center justify-between">
                    <a href={`tel:${e.phone}`} className="flex items-center gap-2 rounded-lg bg-mint/10 px-3 py-1.5 text-xs font-bold text-mint hover:bg-mint hover:text-ink transition">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                      {e.phone}
                    </a>
                    <button
                      onClick={() => handleResolveEmergency(e.id)}
                      className="text-[10px] font-bold text-white/30 uppercase hover:text-white"
                    >
                      {t?.overview?.markResolved}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur-sm">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-lg font-semibold text-white">{isAdmin ? t?.overview?.systemActivityLog : t?.overview?.recentActivity}</h2>
            <span className="text-[10px] text-mint uppercase tracking-widest">{isAdmin ? t?.overview?.liveAudit : t?.overview?.workflow}</span>
          </div>
          <div className="space-y-3 max-h-[400px] overflow-auto pr-2 custom-scrollbar">
            {isAdmin ? (
              (Array.isArray(logs) ? logs : []).map((log, i) => (
                <div key={i} className="flex flex-col gap-1 rounded-xl bg-white/5 p-3 ring-1 ring-white/5 transition hover:bg-white/10">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-white/90">{log.action.replace(/_/g, ' ')}</p>
                    <div className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_rgba(0,245,212,0.4)]"></div>
                  </div>
                  {log.details && (
                    <p className="text-[10px] text-white/50 italic truncate">
                      {typeof log.details === 'string'
                        ? log.details
                        : (log.details.title || log.details.client_name || log.details.caseId || log.details.name || "System Event")}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[10px] text-mint font-medium uppercase tracking-wider">{log.userEmail || 'System'}</p>
                    <p className="text-[10px] text-white/30 uppercase">
                      {log.timestamp?.seconds
                        ? new Date(log.timestamp.seconds * 1000).toLocaleString()
                        : (typeof log.timestamp === 'string' ? log.timestamp : t?.common?.justNow)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              (Array.isArray(cases) ? cases.slice(0, 5) : []).map((c, i) => (
                <div key={i} className="flex items-center justify-between gap-4 rounded-xl bg-white/5 p-3 ring-1 ring-white/5 transition hover:bg-white/10">
                  <div>
                    <p className="text-sm font-medium text-white/80">{c.title || t?.overview?.untitledCase}</p>
                    <p className="text-[10px] text-mint uppercase mt-0.5">{t?.cases?.[c.status?.toLowerCase()] || c.status || 'OPEN'}</p>
                  </div>
                  <button className="text-[10px] font-bold text-white/20 hover:text-mint uppercase">{t?.common?.view}</button>
                </div>
              ))
            )}
            {(isAdmin ? (logs?.length === 0) : (cases?.length === 0)) && <p className="text-center py-10 text-white/20">{t?.common?.noData}.</p>}
          </div>
        </section>

        <section className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur-sm">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-lg font-semibold text-white">{isAdmin ? t?.overview?.adminShortcuts : t?.overview?.quickShortcuts}</h2>
            <span className="text-[10px] text-ocean uppercase tracking-widest">{isAdmin ? t?.overview?.management : t?.overview?.operations}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {shortcuts.map(item => (
              <div key={item.name} className="group cursor-pointer rounded-xl border border-white/5 bg-white/5 p-4 transition hover:border-mint/30 hover:bg-mint/5">
                <p className="text-sm font-bold text-white/60 group-hover:text-mint">{item.name}</p>
                <p className="text-[10px] text-white/20 uppercase mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
