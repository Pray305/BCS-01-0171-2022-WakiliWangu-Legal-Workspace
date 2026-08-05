import React, { useState, useEffect } from "react";
import { api } from "../lib/api";
import { getT } from "../lib/translations";

const Surface = ({ title, children, aside }) => (
  <section
    className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm"
    aria-labelledby={`surface-title-${title.replace(/\s+/g, '-').toLowerCase()}`}
  >
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2
        id={`surface-title-${title.replace(/\s+/g, '-').toLowerCase()}`}
        className="text-xl font-semibold text-white"
      >
        {title}
      </h2>
      {aside}
    </div>
    {children}
  </section>
);

export default function CalendarDashboard({ user, cases = [], clients = [], lang = "en" }) {
  const t = getT(lang);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const isAdmin = user?.role === "ADMIN";
  const isLawyer = user?.role === "LAWYER";
  const isStaff = isAdmin || isLawyer;
  const isClient = user?.role === "CLIENT";

  const [form, setForm] = useState({
    title: "",
    description: "",
    start: "",
    type: "DEADLINE", // DEADLINE, COURT_HEARING, MEETING
    case_id: "",
    client_id: ""
  });

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (!isAdmin) {
        params.userId = user.id;
      }
      const data = await api.listCalendarEvents(params);
      setEvents(data);
    } catch (e) {
      console.error("Failed to load events", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [user]); // Removed clients from dependency if not strictly needed for the query itself

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.type === "COURT_HEARING" && !form.case_id) {
      alert(t.cases.calendar.validation.linkedCaseRequired);
      return;
    }
    setLoading(true);
    try {
      const eventData = {
        ...form,
        participants: [user.id, ...(form.client_id ? [form.client_id] : [])]
      };
      await api.createCalendarEvent(eventData);
      setForm({ title: "", description: "", start: "", type: "DEADLINE", case_id: "", client_id: "" });
      setShowForm(false);
      await loadEvents();
    } catch (e) {
      console.error("Failed to create event", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t.cases.calendar.deleteConfirm)) return;
    try {
      await api.deleteCalendarEvent(id);
      await loadEvents();
    } catch (e) {
      console.error("Failed to delete event", e);
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "COURT_HEARING": return "bg-red-500/20 text-red-400 border-red-500/20";
      case "MEETING": return "bg-ocean/20 text-ocean border-ocean/20";
      case "DEADLINE": return "bg-amber-500/20 text-amber-400 border-amber-500/20";
      default: return "bg-white/10 text-white/60 border-white/10";
    }
  };

  const getDotColor = (type) => {
    switch (type) {
      case "COURT_HEARING": return "bg-red-500";
      case "MEETING": return "bg-ocean";
      case "DEADLINE": return "bg-amber-500";
      default: return "bg-white/40";
    }
  };

  // Calendar Logic
  const calendarDays = (() => {
    const days = [];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    // Monday-first adjustment: 0 (Sun) becomes 6, 1 (Mon) becomes 0
    const offset = firstDay === 0 ? 6 : firstDay - 1;

    for (let i = 0; i < offset; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  })();

  const selectedEvents = selectedDate ? events.filter(e => {
    const d = new Date(e.start);
    return d.getDate() === selectedDate && d.getMonth() === currentMonth.getMonth() && d.getFullYear() === currentMonth.getFullYear();
  }) : [];

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.cases.calendar.title}</h1>
          <p className="text-sm text-white/40">{t.cases.calendar.subtitle}</p>
        </div>
        {isLawyer && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink transition hover:scale-[1.02]"
          >
            {showForm ? t.cases.calendar.closeForm : t.cases.calendar.addEvent}
          </button>
        )}
      </div>

      {showForm && isLawyer && (
        <section className="animate-rise rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <h2 className="text-xl font-semibold text-white">{t.cases.calendar.newEvent}</h2>
            <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white transition-colors">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t.cases.calendar.eventTitle}</label>
              <input
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder={t.cases.calendar.eventTitlePlaceholder}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t.cases.calendar.dateTime}</label>
              <input
                type="datetime-local"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t.cases.calendar.type}</label>
              <select
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="DEADLINE">{t.cases.calendar.deadline}</option>
                <option value="COURT_HEARING">{t.cases.calendar.courtHearing}</option>
                <option value="MEETING">{t.cases.calendar.meeting}</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t.cases.calendar.linkedCase}</label>
              <select
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                value={form.case_id}
                onChange={(e) => {
                  const c = cases.find(cs => cs.id === e.target.value);
                  setForm({ ...form, case_id: e.target.value, client_id: c?.client_id || "" });
                }}
              >
                <option value="">{t.cases.calendar.none}</option>
                {cases.map(c => (
                  <option key={c.id} value={c.id}>{c.title} ({c.case_no || c.id})</option>
                ))}
              </select>
            </div>
             <div className="md:col-span-2">
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t.cases.calendar.description}</label>
              <textarea
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                rows={3}
                placeholder={t.cases.calendar.descPlaceholder}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-mint px-8 py-2.5 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
              >
                {loading ? t.cases.calendar.saving : t.cases.calendar.saveEvent}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Calendar Grid View */}
        <div className="lg:col-span-7">
          <Surface
            title={currentMonth.toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-US', { month: 'long', year: 'numeric' })}
            aside={
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                  className="rounded-lg bg-white/5 p-2 hover:bg-white/10 transition"
                >
                  <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                  className="rounded-lg bg-white/5 p-2 hover:bg-white/10 transition"
                >
                  <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-7 gap-px mb-2">
              {(lang === 'sw' ? ['Jtatu', 'Jnne', 'Jtano', 'Alham', 'Ijuma', 'Jmosi', 'Jpili'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map(d => (
                <div key={d} className="py-2 text-center text-[10px] font-black uppercase tracking-widest text-white/20">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-white/5 border border-white/5 rounded-3xl overflow-hidden shadow-inner">
              {calendarDays.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} className="bg-white/[0.02]" />;

                const dateEvents = events.filter(e => {
                  const d = new Date(e.start);
                  return d.getDate() === day && d.getMonth() === currentMonth.getMonth() && d.getFullYear() === currentMonth.getFullYear();
                });

                const isToday = new Date().getDate() === day && new Date().getMonth() === currentMonth.getMonth() && new Date().getFullYear() === currentMonth.getFullYear();
                const isSelected = selectedDate === day;

                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDate(day)}
                    className={`relative flex h-16 flex-col items-center justify-center transition-all duration-200 ${
                      isSelected ? 'bg-white/5' : 'bg-white/[0.01] hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className={`
                      w-9 h-9 flex items-center justify-center rounded-full transition-all duration-300
                      ${isSelected ? 'bg-ocean text-white font-black shadow-[0_0_15px_rgba(0,180,216,0.5)]' :
                        isToday ? 'border border-mint text-mint font-bold' :
                        'text-white/80'}
                    `}>
                      <span className="text-sm">{day}</span>
                    </div>
                    {dateEvents.length > 0 && (
                      <div className={`
                        absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-ocean shadow-[0_0_8px_rgba(0,180,216,0.6)]
                        ${isSelected ? 'bg-white' : ''}
                      `} />
                    )}
                  </button>
                );
              })}
            </div>
          </Surface>
        </div>

        {/* Day Details / Upcoming */}
        <div className="lg:col-span-5 space-y-6">
          {selectedDate ? (
            <Surface
              title={`${t.cases.calendar.type}s: ${selectedDate} ${currentMonth.toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-US', { month: 'short' })}`}
              aside={<button onClick={() => setSelectedDate(null)} className="text-[10px] font-black uppercase text-white/40 hover:text-white">{t.common.clear}</button>}
            >
              <div className="space-y-3">
                {selectedEvents.length > 0 ? (
                  selectedEvents.map(event => (
                    <div key={event.id} className="rounded-xl bg-white/5 p-4 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[8px] font-black uppercase tracking-widest ${getTypeColor(event.type)}`}>
                          {t.cases.calendar[event.type.toLowerCase().replace('_', '')] || event.type}
                        </span>
                        <h4 className="text-sm font-bold text-white">{event.title}</h4>
                      </div>
                      <p className="text-xs text-white/60 mb-3">{event.description}</p>
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-white/30">
                        <span>{new Date(event.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isLawyer && (
                          <button onClick={() => handleDelete(event.id)} className="text-red-500/50 hover:text-red-500">{t.common.delete}</button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-10 text-center text-white/20 italic text-sm">{t.cases.calendar.noEvents}</div>
                )}
              </div>
            </Surface>
          ) : (
            <Surface title={t.cases.calendar.quickAgenda}>
              <div className="space-y-4">
                {events.slice(0, 5).map(event => (
                  <div key={event.id} className="flex items-center gap-3 rounded-xl bg-white/5 p-3 hover:bg-white/10 transition cursor-pointer" onClick={() => {
                    const d = new Date(event.start);
                    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                    setSelectedDate(d.getDate());
                  }}>
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white/5 p-2 min-w-[40px] border border-white/5">
                      <span className="text-[8px] font-black uppercase text-white/20">{new Date(event.start).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-US', { month: 'short' })}</span>
                      <span className="text-xs font-bold text-white">{new Date(event.start).getDate()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{event.title}</p>
                      <p className="text-[10px] text-white/30">{new Date(event.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Surface>
          )}
        </div>
      </div>


      <div className="grid gap-6">
        <Surface title={t.cases.calendar.upcomingEvents}>
          <div className="space-y-4">
            {events.length > 0 ? (
              events.map((event) => (
                <div key={event.id} className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center justify-center rounded-xl bg-white/5 p-3 min-w-[64px] border border-white/10">
                      <span className="text-[10px] font-black uppercase text-white/30 tracking-widest">
                        {new Date(event.start).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-US', { month: 'short' })}
                      </span>
                      <span className="text-xl font-bold text-white">
                        {new Date(event.start).getDate()}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${getTypeColor(event.type)}`}>
                          {t.cases.calendar[event.type.toLowerCase().replace('_', '')] || event.type}
                        </span>
                        <h3 className="font-bold text-white">{event.title}</h3>
                      </div>
                      <p className="mt-1 text-sm text-white/60 line-clamp-1">{event.description || "No description provided."}</p>
                      <div className="mt-2 flex items-center gap-4 text-[10px] text-white/30 font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1">
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {new Date(event.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {event.case_id && (
                          <span className="flex items-center gap-1">
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>
                            Case #{event.case_id.substring(0, 8)}...
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isLawyer && (
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20 transition-all"
                        title={t.common.delete}
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="py-20 text-center">
                <p className="text-white/20 italic">{t.cases.calendar.noUpcoming}</p>
              </div>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}
