import React, { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import StatCard from "./StatCard";

export default function LawyerCommandCenter({
  user,
  cases = [],
  clients = [],
  orders = [],
  notifications = [],
  lang = "en",
  t,
  onNavigate,
  onUpdateCase,
  onMarkNotificationRead
}) {
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [receivedDocs, setReceivedDocs] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [rescheduleData, setRescheduleData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [showNewApptModal, setShowNewApptModal] = useState(false);
  const [newAppt, setNewAppt] = useState({
    client_id: "",
    category: "",
    preferred_date: "",
    preferred_time: "10:00",
    type: "Virtual",
    description: ""
  });

  const handleCreateNewAppointment = async (e) => {
    e.preventDefault();
    try {
      const client = clients.find(c => c.id === newAppt.client_id);
      const payload = {
        ...newAppt,
        lawyer_id: user.id,
        client_email: client?.email || "",
        status: "CONFIRMED", // When lawyer creates it, usually it's pre-confirmed or a proposal
        rescheduled_by: 'LAWYER'
      };

      await api.createAppointment(payload);

      // Notify client
      if (client?.email) {
        await api.sendNotification(
          client.email,
          `Advocate ${user.full_name} has scheduled a new ${newAppt.type} appointment: ${newAppt.category} on ${newAppt.preferred_date} at ${newAppt.preferred_time}.`,
          "APPOINTMENT_CREATED_BY_LAWYER"
        );
      }

      setShowNewApptModal(false);
      setNewAppt({
        client_id: "",
        category: "",
        preferred_date: "",
        preferred_time: "10:00",
        type: "Virtual",
        description: ""
      });
    } catch (error) {
      console.error("Failed to create appointment:", error);
    }
  };

  const unreadNotifications = useMemo(() =>
    (Array.isArray(notifications) ? notifications : []).filter(n => !n.read)
  , [notifications]);

  // Filter cases assigned to this lawyer
  const myActiveMatters = useMemo(() => {
    return (Array.isArray(cases) ? cases : []).filter(c => c.lawyer_id === user?.id && c.status === "OPEN");
  }, [cases, user?.id]);

  // Filter unassigned incoming requests
  const incomingRequests = useMemo(() => {
    return (Array.isArray(cases) ? cases : []).filter(c => !c.lawyer_id && c.status === "OPEN");
  }, [cases]);

  useEffect(() => {
    if (!user?.id) return;
    // Load calendar events for my cases
    api.listCalendarEvents().then(events => {
      const myEvents = (Array.isArray(events) ? events : []).filter(e =>
        myActiveMatters.some(c => c.id === e.case_id)
      );
      setCalendarEvents(myEvents);
    }).catch(err => console.error("Failed to load calendar events:", err));

    // Load received documents
    api.listDocumentsForLawyer(user.id).then(setReceivedDocs).catch(err => console.error("Failed to load docs:", err));

    // Load appointments
    const unsubAppts = api.subscribeAppointments({ lawyer_id: user.id }, (data) => {
      setAppointments(data);
    });

    return () => {
      unsubAppts();
    };
  }, [user?.id, myActiveMatters]);

  const highPriority = myActiveMatters.filter(c => c.priority === "HIGH");

  // Calculate actual revenue from orders
  const revenueStats = useMemo(() => {
    const myOrders = (Array.isArray(orders) ? orders : []).filter(o => o.lawyer_id === user?.id);
    if (myOrders.length === 0) return { total: "TZS 0", pending: "TZS 0", collected: "TZS 0" };

    const total = myOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const collected = myOrders
      .filter(o => o.status === "PAID" || o.status === "COMPLETED")
      .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const pending = total - collected;

    const format = (val) => val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : `${(val / 1000).toFixed(0)}K`;

    return {
      total: `TZS ${format(total)}`,
      pending: `TZS ${format(pending)}`,
      collected: `TZS ${format(collected)}`
    };
  }, [orders, user?.id]);

  const handleApproveAppointment = async (appt) => {
    try {
      await api.confirmAppointment(appt.id);

      // Send notification to client
      await api.sendNotification(
        appt.client_email,
        `Your appointment for ${appt.category} on ${appt.preferred_date} at ${appt.preferred_time} has been confirmed.`,
        "APPOINTMENT_CONFIRMED",
        { appointmentId: appt.id }
      );
    } catch (error) {
      console.error("Failed to approve appointment:", error);
    }
  };

  const handleDeclineAppointment = async (appt) => {
    try {
      await api.cancelAppointment(appt.id, "Declined by Lawyer");
      await api.sendNotification(
        appt.client_email,
        `Your appointment request for ${appt.category} has been declined.`,
        "APPOINTMENT_DECLINED",
        { appointmentId: appt.id }
      );
    } catch (error) {
      console.error("Failed to decline appointment:", error);
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    try {
      await api.rescheduleAppointment(
        rescheduleData.id,
        rescheduleData.newDate,
        rescheduleData.newTime,
        rescheduleData.reason,
        "LAWYER"
      );
      await api.sendNotification(
        rescheduleData.client_email,
        `Your advocate has suggested rescheduling the appointment for ${rescheduleData.category} to ${rescheduleData.newDate} at ${rescheduleData.newTime}. Please confirm if this works for you.`,
        "APPOINTMENT_RESCHEDULED",
        { appointmentId: rescheduleData.id }
      );
      setRescheduleData(null);
    } catch (error) {
      console.error("Failed to reschedule:", error);
    }
  };

  const handleCompleteAppointment = async (e) => {
    e.preventDefault();
    try {
      await api.completeAppointment(summaryData.id, summaryData.summary);
      await api.sendNotification(
        summaryData.client_email,
        `Your consultation for ${summaryData.category} has been marked as complete. You can view the summary in your dashboard.`,
        "APPOINTMENT_COMPLETED",
        { appointmentId: summaryData.id }
      );
      setSummaryData(null);
    } catch (error) {
      console.error("Failed to complete appointment:", error);
    }
  };

  return (
    <div className="space-y-6 animate-rise">
      {/* Reschedule Modal */}
      {rescheduleData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121212] p-6 ring-1 ring-white/10 animate-rise">
            <h3 className="text-xl font-bold text-white mb-4">Reschedule Appointment</h3>
            <form onSubmit={handleReschedule} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">New Date</label>
                <input
                  type="date"
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={rescheduleData.newDate || ""}
                  onChange={e => setRescheduleData({...rescheduleData, newDate: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">New Time</label>
                <input
                  type="time"
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={rescheduleData.newTime || ""}
                  onChange={e => setRescheduleData({...rescheduleData, newTime: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Reason</label>
                <textarea
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  rows={3}
                  value={rescheduleData.reason || ""}
                  onChange={e => setRescheduleData({...rescheduleData, reason: e.target.value})}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleData(null)}
                  className="flex-1 rounded-xl border border-white/10 py-3 text-xs font-bold text-white hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-mint py-3 text-xs font-bold text-ink hover:bg-mint/90"
                >
                  Confirm Change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Summary Modal */}
      {summaryData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121212] p-6 ring-1 ring-white/10 animate-rise">
            <h3 className="text-xl font-bold text-white mb-4">Complete Consultation</h3>
            <form onSubmit={handleCompleteAppointment} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Summary Notes</label>
                <textarea
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  rows={5}
                  required
                  placeholder="Enter the consultation outcome and next steps..."
                  value={summaryData.summary || ""}
                  onChange={e => setSummaryData({...summaryData, summary: e.target.value})}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSummaryData(null)}
                  className="flex-1 rounded-xl border border-white/10 py-3 text-xs font-bold text-white hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-mint py-3 text-xs font-bold text-ink hover:bg-mint/90"
                >
                  Mark Complete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* New Appointment Modal */}
      {showNewApptModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121212] p-6 ring-1 ring-white/10 animate-rise">
            <h3 className="text-xl font-bold text-white mb-4">Schedule Appointment</h3>
            <form onSubmit={handleCreateNewAppointment} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Select Client</label>
                <select
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={newAppt.client_id}
                  onChange={e => setNewAppt({...newAppt, client_id: e.target.value})}
                >
                  <option value="">Choose a client...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Category/Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Case Review, Document Signing"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={newAppt.category}
                  onChange={e => setNewAppt({...newAppt, category: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-white/40">Date</label>
                  <input
                    type="date"
                    required
                    className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                    value={newAppt.preferred_date}
                    onChange={e => setNewAppt({...newAppt, preferred_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-white/40">Time</label>
                  <input
                    type="time"
                    required
                    className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                    value={newAppt.preferred_time}
                    onChange={e => setNewAppt({...newAppt, preferred_time: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Meeting Type</label>
                <select
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={newAppt.type}
                  onChange={e => setNewAppt({...newAppt, type: e.target.value})}
                >
                  <option value="Virtual">Virtual Meeting</option>
                  <option value="In-Person">In-Person Meeting</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewApptModal(false)}
                  className="flex-1 rounded-xl border border-white/10 py-3 text-xs font-bold text-white hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-mint py-3 text-xs font-bold text-ink hover:bg-mint/90"
                >
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 0. NOTIFICATION BAR & QUICK ACTIONS */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
        <div className="flex items-center gap-4">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative rounded-xl p-2.5 transition ${showNotifications ? 'bg-mint text-ink' : 'bg-white/5 text-white hover:bg-white/10'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
              {unreadNotifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-ink">
                  {unreadNotifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute left-0 mt-3 w-80 z-50 rounded-2xl bg-[#121212] p-4 shadow-2xl ring-1 ring-white/10 animate-rise">
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                  <h3 className="text-sm font-bold text-white">{t?.lawyerPortal?.notifications}</h3>
                  {unreadNotifications.length > 0 && (
                    <button className="text-[10px] font-bold uppercase text-mint hover:underline">{t?.lawyerPortal?.markAllRead}</button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2 custom-scrollbar">
                  {notifications.length > 0 ? (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => {
                          if (n.caseId) {
                            onNavigate("Cases", { caseId: n.caseId, activeTab: n.activeTab || "details" });
                          } else if (n.type === "DOCUMENT") {
                            onNavigate("Documents", { docJumpId: n.docId });
                          }
                          if (!n.read && onMarkNotificationRead) onMarkNotificationRead(n.id);
                        }}
                        className={`group relative rounded-xl p-3 cursor-pointer transition ${n.read ? 'opacity-50 hover:bg-white/5' : 'bg-white/5 ring-1 ring-mint/20 hover:bg-white/10'}`}
                      >
                        <p className="text-xs font-semibold text-white leading-snug">{n.message}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-[9px] text-white/30 uppercase font-black">
                            {n.createdAt?.seconds ? new Date(n.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : t?.common?.justNow}
                          </span>
                          {!n.read && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onMarkNotificationRead) onMarkNotificationRead(n.id);
                              }}
                              className="text-[9px] font-bold text-mint opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              {t?.lawyerPortal?.done}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-8 text-center text-xs text-white/20 italic">{t?.lawyerPortal?.noNotifications}</p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">{t?.lawyerPortal?.welcome}, {user?.full_name || t?.common?.lawyer}</h2>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-black">{t?.lawyerPortal?.securityClearance}: {t?.lawyerPortal?.level} 02</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
           {incomingRequests.length > 0 && (
             <button
               onClick={() => onNavigate("Cases", { status: "OPEN" })}
               className="relative rounded-xl bg-ocean/20 border border-ocean/30 px-4 py-2 text-xs font-bold text-ocean hover:bg-ocean/30 transition"
             >
               {incomingRequests.length} {t?.lawyerPortal?.newRequests || "New Requests"}
               <span className="absolute -right-1 -top-1 flex h-3 w-3">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ocean opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-3 w-3 bg-ocean"></span>
               </span>
             </button>
           )}
           <button
             onClick={() => setShowNewApptModal(true)}
             className="rounded-xl bg-mint px-4 py-2 text-xs font-bold text-ink hover:bg-mint/90 transition shadow-lg shadow-mint/10"
           >
             + New Appointment
           </button>
           <button
             onClick={() => onNavigate("Inbox")}
             className="rounded-xl border border-mint/20 bg-mint/5 px-4 py-2 text-xs font-bold text-mint hover:bg-mint/10 transition"
           >
             {t?.lawyerPortal?.quickInbox}
           </button>
           <button
             onClick={() => onNavigate("Calendar")}
             className="rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
           >
             {t?.lawyerPortal?.schedule}
           </button>
        </div>
      </div>

      {/* 1. TOP STATS (Quick Analytics) */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          t={t}
          title="Appointments"
          value={appointments.filter(a => a.status === 'PENDING').length}
          hint={`${appointments.filter(a => a.status === 'CONFIRMED').length} Confirmed`}
          accent="from-amber-500 to-orange-500"
          onClick={() => {
            const el = document.getElementById('appointments-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          progress={appointments.length > 0 ? (appointments.filter(a => a.status === 'CONFIRMED').length / appointments.length) * 100 : 0}
        />
        <StatCard
          t={t}
          title={t?.lawyerPortal?.activeMatters}
          value={myActiveMatters.length}
          hint={t?.lawyerPortal?.highPriority?.replace('{n}', highPriority.length)}
          accent="from-mint to-ocean"
          onClick={() => onNavigate("Cases")}
          progress={myActiveMatters.length > 0 ? 80 : 0}
        />
        <StatCard
          t={t}
          title={t?.lawyerPortal?.upcomingHearings}
          value={calendarEvents.filter(e => new Date(e.start) > new Date()).length}
          hint={calendarEvents.length > 0 ? `${t?.lawyerPortal?.next}: ${new Date(calendarEvents[0].start).toLocaleDateString()}` : t?.lawyerPortal?.noUpcoming}
          accent="from-ocean to-purple-500"
          onClick={() => onNavigate("Calendar")}
          progress={calendarEvents.length > 0 ? 40 : 0}
        />
        <StatCard
          t={t}
          title={t?.lawyerPortal?.revenueMonth}
          value={revenueStats.total}
          hint={t?.lawyerPortal?.collected?.replace('{v}', revenueStats.collected)}
          accent="from-purple-500 to-pink-500"
          onClick={() => onNavigate("Payments")}
          progress={revenueStats.total === "TZS 0" ? 0 : 65}
        />
        <StatCard
          t={t}
          title={t?.lawyerPortal?.clientSatisfaction}
          value="4.9/5"
          hint={t?.lawyerPortal?.clientReviews || "Excellent Performance"}
          accent="from-mint/40 to-ocean/60"
          onClick={() => onNavigate("Clients")}
          progress={98}
        />
      </div>

      {/* 3. APPOINTMENTS MANAGEMENT */}
      {appointments.length > 0 && (
        <div id="appointments-section" className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 scroll-mt-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Pending Appointments</h3>
              <p className="text-xs text-white/40">Review and confirm client meeting requests</p>
            </div>
            <button
              onClick={() => onNavigate("Calendar")}
              className="text-xs font-bold text-mint hover:underline"
            >
              View Full Schedule
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {appointments.map(appt => (
              <div key={appt.id} className={`flex flex-col gap-3 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 ${appt.status === 'COMPLETED' || appt.status === 'CANCELLED' ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    appt.type === 'Virtual' ? 'bg-purple-500/20 text-purple-400' : 'bg-ocean/20 text-ocean'
                  }`}>
                    {appt.type}
                  </span>
                  <span className={`text-[10px] font-black uppercase ${
                    appt.status === 'CONFIRMED' ? 'text-mint' :
                    appt.status === 'DECLINED' || appt.status === 'CANCELLED' ? 'text-red-400' :
                    appt.status === 'RESCHEDULED' ? 'text-amber-400' :
                    appt.status === 'COMPLETED' ? 'text-ocean' :
                    'text-white/40'
                  }`}>
                    {appt.status}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-white">{appt.category}</p>
                  <p className="text-xs text-white/60">
                    {appt.preferred_date} @ {appt.preferred_time}
                  </p>
                  {appt.reschedule_reason && (
                    <p className="mt-1 text-[10px] text-amber-400/80 italic">Reason: {appt.reschedule_reason}</p>
                  )}
                  {appt.rescheduled_by === 'CLIENT' && appt.status === 'RESCHEDULED' && (
                    <div className="mt-2 rounded-lg bg-amber-500/10 p-2 border border-amber-500/20">
                       <p className="text-[9px] font-bold text-amber-400 uppercase">Reschedule Requested by Client</p>
                    </div>
                  )}
                </div>

                {appt.status === "PENDING" || (appt.status === "RESCHEDULED" && appt.rescheduled_by === 'CLIENT') ? (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => handleApproveAppointment(appt)}
                      className="flex-1 rounded-lg bg-mint px-3 py-2 text-xs font-bold text-ink hover:bg-mint/90 transition"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setRescheduleData({
                        ...appt,
                        newDate: appt.preferred_date,
                        newTime: appt.preferred_time
                      })}
                      className="flex-1 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => handleDeclineAppointment(appt)}
                      className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-500/20 transition"
                    >
                      Decline
                    </button>
                  </div>
                ) : appt.status === "CONFIRMED" ? (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => setSummaryData({ ...appt, summary: "" })}
                      className="flex-1 rounded-lg bg-ocean px-3 py-2 text-xs font-bold text-white hover:bg-ocean/90 transition"
                    >
                      Complete Session
                    </button>
                    <button
                      onClick={() => setRescheduleData({
                        ...appt,
                        newDate: appt.preferred_date,
                        newTime: appt.preferred_time
                      })}
                      className="flex-1 rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
                    >
                      Reschedule
                    </button>
                  </div>
                ) : appt.status === "RESCHEDULED" && appt.rescheduled_by === 'LAWYER' ? (
                   <div className="mt-2 rounded-lg bg-white/5 p-3 text-center border border-white/10">
                      <p className="text-[10px] text-white/40 font-bold uppercase italic">Awaiting Client Confirmation</p>
                   </div>
                ) : (
                  <div className="mt-2 flex items-center justify-between">
                    {appt.status === 'COMPLETED' ? (
                       <span className="text-[10px] text-ocean font-bold uppercase tracking-widest">Consultation Complete</span>
                    ) : (
                      <button
                        onClick={() => api.sendReminder(appt.id)}
                        className="text-[10px] font-bold text-mint hover:underline uppercase tracking-widest"
                      >
                        Send Reminder
                      </button>
                    )}
                    <span className="text-[10px] text-white/20">{new Date(appt.createdAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          {appointments.length === 0 && (
             <p className="text-center text-xs text-white/20 italic py-4">No appointments found</p>
          )}
        </div>
      )}

      {/* 4. NEW: RECEIVED DOCUMENTS FOR REVIEW */}
      {receivedDocs.length > 0 && (
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">{t?.lawyerPortal?.directDocuments}</h3>
                <p className="text-xs text-white/40">{t?.lawyerPortal?.filesSentToYou}</p>
              </div>
              <button
                onClick={() => onNavigate("Documents")}
                className="text-xs font-bold text-mint hover:underline"
              >
                {t?.lawyerPortal?.manageVault}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {receivedDocs.map(doc => (
                <div key={doc.id} className="flex items-center gap-4 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/10">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-mint/10 flex items-center justify-center text-mint">
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white truncate">{doc.original_filename}</p>
                    <p className="text-[10px] text-white/40">
                      {t?.common?.from}: {clients.find(c => c.id === doc.sender_id)?.full_name || t?.common?.unknownClient}
                    </p>
                  </div>
                  <button
                    onClick={() => onNavigate("Documents", { docJumpId: doc.id })}
                    className="rounded-lg bg-white/5 p-2 text-white/60 hover:bg-white/10 hover:text-white"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}
