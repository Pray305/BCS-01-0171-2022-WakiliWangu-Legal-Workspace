import React, { useState } from "react";
import { translations } from "../lib/translations";
import Uploader from "./Uploader";
import { api } from "../lib/api";

export default function ConsultationPage({ user, lawyer, lang, onCreateCase, onBack, onNavigate }) {
  const t = translations[lang] || translations.en;
  const [form, setForm] = useState({
    subject: "",
    description: "",
    preferred_date: "",
    preferred_time: "10:00",
    type: "Virtual",
    specialization: lawyer?.specialization || "",
    files: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const removeFile = (index) => {
    setForm(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // 1. Create the Case (which triggers the 10,000 TZS fee)
      const payload = {
        title: `CONSULTATION: ${form.subject}`,
        description: `Preferred Date: ${form.preferred_date}\n\n${form.description}`,
        initialMessage: `I would like to schedule a ${form.type} consultation on ${form.preferred_date} at ${form.preferred_time}.\n\nDetails: ${form.description}`,
        lawyer_id: lawyer?.id,
        client_id: user.uid || user.id,
        status: 'OPEN',
        priority: 'MEDIUM',
        category: form.subject,
        specialization: form.specialization
      };

      const caseRes = await onCreateCase(payload, form.files);

      // 2. Create the Appointment record for the lawyer's lifecycle management
      // Wrap in try-catch to ensure navigation happens even if appointment creation fails (permission issue)
      try {
        await api.createAppointment({
          client_id: user.uid || user.id,
          client_email: user.email,
          lawyer_id: lawyer?.id,
          case_id: caseRes?.id || null,
          category: form.subject,
          description: form.description,
          preferred_date: form.preferred_date,
          preferred_time: form.preferred_time,
          type: form.type,
          specialization: form.specialization,
          status: "PENDING"
        });
      } catch (apptErr) {
        console.warn("Failed to create appointment record, proceeding with navigation.", apptErr);
      }

      // 3. Navigate directly to Appointments dashboard to show the pending request
      if (onNavigate) {
        onNavigate("Appointments");
      } else {
        setSuccess(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-rise">
        <div className="h-20 w-20 rounded-full bg-mint/20 flex items-center justify-center text-mint mb-6">
          <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-3xl font-serif text-white mb-4">{t.consultation.successTitle}</h2>
        <p className="text-white/60 max-w-md mx-auto mb-8">
          {t.consultation.successDesc.replace('{name}', lawyer?.full_name || 'Advocate')}
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button onClick={onBack} className="bg-white/10 px-8 py-3 rounded-xl font-bold text-white hover:bg-white/20 transition">
            {t.consultation.return || "Back to Advocates"}
          </button>
          <button onClick={() => onNavigate("Appointments")} className="bg-mint px-8 py-3 rounded-xl font-bold text-ink hover:brightness-110 transition">
            {t.consultation.viewAppointments || "View My Appointments"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto animate-rise">
      <div className="mb-10">
        <h2 className="text-4xl font-serif text-white mb-2">{t.consultation.title}</h2>
        <p className="text-white/40">{t.consultation.subtitle.replace('{name}', lawyer?.full_name || 'your advocate')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-white/60">Area of Law</label>
            <select
              className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint appearance-none"
              style={{ backgroundColor: '#1a1a1a' }}
              value={form.specialization}
              onChange={e => setForm({...form, specialization: e.target.value})}
            >
              <option className="bg-[#1a1a1a] text-white" value="">General Practice</option>
              {Object.entries(t?.profile?.specialties || {}).map(([key, label]) => (
                <option className="bg-[#1a1a1a] text-white" key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-white/60">{t.consultation.subject}</label>
            <input
              required
              className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint"
              placeholder={t.consultation.subjectPlaceholder}
              value={form.subject}
              onChange={e => setForm({...form, subject: e.target.value})}
            />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-white/60">{t.consultation.date}</label>
            <input
              required
              type="date"
              className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint"
              value={form.preferred_date}
              onChange={e => setForm({...form, preferred_date: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-white/60">Preferred Time</label>
            <input
              required
              type="time"
              className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint"
              value={form.preferred_time}
              onChange={e => setForm({...form, preferred_time: e.target.value})}
            />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-1">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-white/60">Meeting Type</label>
            <select
              className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint appearance-none"
              style={{ backgroundColor: '#1a1a1a' }}
              value={form.type}
              onChange={e => setForm({...form, type: e.target.value})}
            >
              <option className="bg-[#1a1a1a] text-white" value="Virtual">Virtual Meeting (Zoom/Meet)</option>
              <option className="bg-[#1a1a1a] text-white" value="Google Meet">Google Meet</option>
              <option className="bg-[#1a1a1a] text-white" value="WhatsApp">WhatsApp Video/Call</option>
              <option className="bg-[#1a1a1a] text-white" value="In-Person">In-Person Meeting (Chambers)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-widest text-white/60">{t.consultation.details}</label>
          <textarea
            required
            rows={6}
            className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-white outline-none focus:ring-1 focus:ring-mint"
            placeholder={t.consultation.detailsPlaceholder}
            value={form.description}
            onChange={e => setForm({...form, description: e.target.value})}
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-widest text-white/60">{t.consultation.docs}</label>

          {form.files.length > 0 && (
            <div className="grid gap-2 mb-3">
              {form.files.map((file, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl bg-mint/5 p-3 border border-mint/10 animate-rise">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-mint/20 rounded-lg text-mint">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <span className="text-sm text-white/80 truncate font-medium">
                      {file.name || file.originalFilename}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="p-1 text-red-400 hover:bg-red-400/10 rounded-lg transition"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          <Uploader
            onUploadComplete={(files) => setForm(prev => ({...prev, files: [...prev.files, ...files]}))}
            ctxName="consultation-docs"
          />
        </div>

        <div className="pt-4 flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="px-8 py-4 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5"
          >
            {t.common.cancel}
          </button>
          <button
            disabled={isSubmitting}
            className="flex-1 bg-mint py-4 rounded-xl font-bold text-ink hover:brightness-110 disabled:opacity-50"
          >
            {isSubmitting ? t.consultation.submitting : t.consultation.send}
          </button>
        </div>
      </form>
    </div>
  );
}
