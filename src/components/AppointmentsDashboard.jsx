import React, { useEffect, useState, useMemo } from "react";
import { api } from "../lib/api";

export default function AppointmentsDashboard({ user, lang, t, lawyers = [] }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rescheduleData, setRescheduleData] = useState(null);
  const [hiddenAppointmentIds, setHiddenAppointmentIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`hidden_appts_${user?.id || user?.uid}`);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(`hidden_appts_${user?.id || user?.uid}`, JSON.stringify(hiddenAppointmentIds));
  }, [hiddenAppointmentIds, user]);

  useEffect(() => {
    if (!user?.id && !user?.uid) return;
    const clientId = user.id || user.uid;

    const unsub = api.subscribeAppointments({ client_id: clientId }, (data) => {
      setAppointments(data);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  const handleRequestReschedule = async (e) => {
    e.preventDefault();
    try {
      await api.rescheduleAppointment(
        rescheduleData.id,
        rescheduleData.newDate,
        rescheduleData.newTime,
        rescheduleData.reason,
        "CLIENT"
      );

      // Notify the lawyer about the reschedule request
      const appt = appointments.find(a => a.id === rescheduleData.id);
      if (appt?.lawyer_id) {
        const lawyer = lawyers.find(l => l.id === appt.lawyer_id);
        if (lawyer?.email) {
          await api.sendNotification(
            lawyer.email,
            `Client ${user.full_name || user.email} has requested to reschedule their appointment for ${appt.category} to ${rescheduleData.newDate} at ${rescheduleData.newTime}.`,
            "APPOINTMENT_RESCHEDULE_REQUESTED",
            { appointmentId: appt.id }
          );
        }
      }

      setRescheduleData(null);
    } catch (error) {
      console.error("Failed to request reschedule:", error);
    }
  };

  const handleConfirmReschedule = async (apptId) => {
    try {
      await api.confirmAppointment(apptId);
      const appt = appointments.find(a => a.id === apptId);
      if (appt?.lawyer_id) {
        const lawyer = lawyers.find(l => l.id === appt.lawyer_id);
        if (lawyer?.email) {
          await api.sendNotification(
            lawyer.email,
            `Client ${user.full_name || user.email} has accepted the rescheduled time for ${appt.category}.`,
            "APPOINTMENT_RESCHEDULE_ACCEPTED",
            { appointmentId: apptId }
          );
        }
      }
    } catch (error) {
      console.error("Failed to confirm reschedule:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "CONFIRMED": return "text-mint bg-mint/10";
      case "DECLINED": return "text-red-400 bg-red-400/10";
      case "CANCELLED": return "text-red-400 bg-red-400/10";
      case "RESCHEDULED": return "text-amber-400 bg-amber-400/10";
      case "PENDING": return "text-white/40 bg-white/5";
      case "COMPLETED": return "text-ocean bg-ocean/10";
      default: return "text-white/20 bg-white/5";
    }
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(a => !hiddenAppointmentIds.includes(a.id));
  }, [appointments, hiddenAppointmentIds]);

  if (loading) {
    return <div className="py-20 text-center text-white/20 animate-pulse">Loading Appointments...</div>;
  }

  return (
    <div className="space-y-8 animate-rise">
      {/* Reschedule Modal */}
      {rescheduleData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121212] p-6 ring-1 ring-white/10 animate-rise">
            <h3 className="text-xl font-bold text-white mb-4">Request Reschedule</h3>
            <form onSubmit={handleRequestReschedule} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Suggested New Date</label>
                <input
                  type="date"
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={rescheduleData.newDate || ""}
                  onChange={e => setRescheduleData({...rescheduleData, newDate: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Suggested New Time</label>
                <input
                  type="time"
                  required
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  value={rescheduleData.newTime || ""}
                  onChange={e => setRescheduleData({...rescheduleData, newTime: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-white/40">Reason for Change</label>
                <textarea
                  className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white outline-none focus:ring-1 focus:ring-mint"
                  rows={3}
                  placeholder="Explain why you need to move the slot..."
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
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <header className="space-y-2">
        <h2 className="text-3xl font-black text-white tracking-tight">
          {t.consultation.history || "My Appointments"}
        </h2>
        <p className="text-white/40">Track your consultation requests and scheduled sessions.</p>
      </header>

      {filteredAppointments.length === 0 ? (
        <div className="rounded-3xl bg-white/5 border border-dashed border-white/10 p-20 text-center">
          <div className="h-20 w-20 rounded-full bg-white/5 flex items-center justify-center text-white/20 mx-auto mb-6">
            <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-white/40 font-bold">No appointments scheduled yet.</p>
          <p className="text-white/20 text-sm mt-2">Book a consultation with an advocate to see it here.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredAppointments.map((appt) => {
            const lawyer = lawyers.find(l => String(l.id) === String(appt.lawyer_id));
            return (
              <div
                key={appt.id}
                className="group relative flex flex-col justify-between rounded-3xl bg-white/[0.03] p-6 ring-1 ring-white/10 transition-all hover:bg-white/[0.07] hover:ring-mint/30"
              >
                  <div className="flex items-start justify-between mb-6">
                    <div className={`rounded-full px-3 py-1 text-[8px] font-black uppercase tracking-widest ${getStatusColor(appt.status)}`}>
                      {t.consultation.status[appt.status.toLowerCase()] || appt.status}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (window.confirm(t?.common?.confirmDelete || "Are you sure?")) {
                            setHiddenAppointmentIds(prev => [...prev, appt.id]);
                          }
                        }}
                        className="text-white/20 hover:text-red-400 transition"
                        title={t?.common?.delete || "Delete"}
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                      <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">
                        {appt.type}
                      </div>
                    </div>
                  </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold text-white group-hover:text-mint transition-colors truncate text-lg">
                      {appt.category}
                    </h4>
                    <p className="text-xs text-white/40 flex items-center gap-2 mt-1">
                      <svg className="h-3 w-3 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      {lawyer?.full_name || "Advocate"}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 border-y border-white/5 py-4">
                    <div className="space-y-1">
                      <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em]">Date</p>
                      <p className="text-xs font-bold text-white">{appt.preferred_date}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em]">Time</p>
                      <p className="text-xs font-bold text-white">{appt.preferred_time}</p>
                    </div>
                  </div>

                  {appt.description && (
                    <p className="text-xs text-white/60 line-clamp-2 italic">
                      "{appt.description}"
                    </p>
                  )}

                  {appt.reschedule_reason && (
                    <div className="rounded-xl bg-amber-500/5 border border-amber-500/10 p-3 mt-2">
                       <p className="text-[9px] font-black text-amber-400 uppercase tracking-widest">
                         {appt.rescheduled_by === 'LAWYER' ? 'Lawyer Suggestion' : 'Reschedule Reason'}
                       </p>
                       <p className="text-[10px] text-amber-200/60 mt-1 italic">{appt.reschedule_reason}</p>
                    </div>
                  )}

                  {appt.summary_notes && (
                    <div className="rounded-xl bg-ocean/5 border border-ocean/10 p-3 mt-2">
                       <p className="text-[9px] font-black text-ocean uppercase tracking-widest">Consultation Summary</p>
                       <p className="text-[10px] text-ocean/60 mt-1 italic line-clamp-3">{appt.summary_notes}</p>
                    </div>
                  )}
                </div>

                <div className="mt-8 flex flex-col gap-3">
                  {appt.status === "RESCHEDULED" && appt.rescheduled_by === 'LAWYER' && (
                    <button
                      onClick={() => handleConfirmReschedule(appt.id)}
                      className="w-full rounded-2xl bg-mint py-3 text-[10px] font-black uppercase tracking-widest text-ink hover:bg-mint/90 transition-all shadow-lg shadow-mint/20"
                    >
                      Accept New Time
                    </button>
                  )}

                  <div className="flex gap-3">
                    {appt.status !== "DECLINED" && appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                      <button
                        onClick={() => setRescheduleData({
                          id: appt.id,
                          newDate: appt.preferred_date,
                          newTime: appt.preferred_time,
                          reason: "",
                          category: appt.category,
                          lawyer_id: appt.lawyer_id
                        })}
                        className="flex-1 rounded-2xl bg-white/5 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all"
                      >
                        {t.consultation.reschedule || "Reschedule"}
                      </button>
                    )}

                    {appt.status === "CONFIRMED" && (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-mint/10 text-mint">
                         <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                         </svg>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
