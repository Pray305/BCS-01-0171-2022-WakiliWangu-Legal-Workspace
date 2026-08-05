import React, { useState } from "react";
import { api } from "../lib/api";
import { getT } from "../lib/translations";

export default function EmergencyHelp({ user, lang, onBack }) {
  const t = getT(lang);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({ phone: "", location: "", nature: "ARREST" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.createEmergencyRequest({
        ...form,
        client_email: user.email,
        status: "PENDING"
      });
      setSuccess(true);
    } catch (err) {
      console.error(err);
      alert(t.errors.emergencyFailed);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-rise">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-mint/20 text-mint">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">{t.clientPortal.emergencySuccess.split('.')[0]}.</h2>
        <p className="max-w-md text-white/60 mb-8">{t.clientPortal.emergencySuccess}</p>
        <button
          onClick={onBack}
          className="rounded-xl bg-white/10 px-8 py-3 font-bold text-white hover:bg-white/20 transition"
        >
          {t.common.back}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl animate-rise">
      <div className="mb-8 flex items-center gap-4">
        <button onClick={onBack} className="rounded-xl bg-white/5 p-3 hover:bg-white/10 transition">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-white">{t.emergency.title}</h2>
          <p className="text-sm text-white/40">{t.emergency.subtitle}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl bg-white/5 p-8 ring-1 ring-white/10 shadow-xl">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-mint mb-2 ml-1">{t.emergency.natureLabel}</label>
            <select
              required
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:ring-1 focus:ring-mint outline-none"
              value={form.nature}
              onChange={(e) => setForm({ ...form, nature: e.target.value })}
            >
              <option value="ARREST">{t.emergency.types.arrest}</option>
              <option value="VIOLENCE">{t.emergency.types.violence}</option>
              <option value="EVICTION">{t.emergency.types.eviction}</option>
              <option value="OTHER">{t.emergency.types.other}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-mint mb-2 ml-1">{t.emergency.phoneLabel}</label>
            <input
              required
              type="tel"
              placeholder="+255..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:ring-1 focus:ring-mint outline-none"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-mint mb-2 ml-1">{t.emergency.locationLabel}</label>
            <input
              required
              type="text"
              placeholder="e.g. Arusha Central"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:ring-1 focus:ring-mint outline-none"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-red-600 py-4 font-bold text-white shadow-lg shadow-red-900/20 hover:bg-red-500 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? t.emergency.sending : t.emergency.submitBtn}
        </button>

        <p className="text-center text-[10px] text-white/20 uppercase tracking-[0.2em]">
          {t.emergency.disclaimer}
        </p>
      </form>
    </div>
  );
}

