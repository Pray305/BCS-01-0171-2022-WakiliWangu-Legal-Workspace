import React from "react";
import Uploader from "./Uploader";

const CATEGORIES = [
  { id: "criminal", icon: "⚖️" },
  { id: "civil", icon: "🏛️" },
  { id: "land", icon: "🏘️" },
  { id: "family", icon: "💍" },
  { id: "labor", icon: "💼" },
  { id: "commercial", icon: "🏢" },
  { id: "education", icon: "🎓" },
  { id: "fraud", icon: "🚫" }
];

export default function SmartIntake({ lang, onComplete, lawyers = [], t, initialLawyerId = null }) {
  const sit = t.smartIntake;
  const [step, setStep] = React.useState(1);
  const [form, setForm] = React.useState({ category: "", description: "", urgency: "NORMAL", client_phone: "", notes: "", lawyer_id: initialLawyerId || "" });
  const [files, setFiles] = React.useState([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const next = () => setStep(s => s + 1);
  const back = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onComplete(form, files);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selected]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 py-8 animate-rise">
      <div className="text-center">
        <h2 className="text-4xl font-serif text-white font-black tracking-tight">{sit.title}</h2>
        <p className="mt-3 text-sm text-white font-bold uppercase tracking-widest">{sit.desc}</p>
      </div>

      {/* Progress Dots */}
      <div className="flex justify-center gap-3">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className={`h-1.5 w-12 rounded-full transition-all duration-500 ${step >= i ? "bg-mint shadow-[0_0_10px_rgba(0,245,212,0.5)]" : "bg-white/10"}`} />
        ))}
      </div>

      <div className="rounded-[2.5rem] bg-white/[0.02] p-10 border border-white/5 backdrop-blur-md shadow-2xl relative overflow-hidden">
        {step === 1 && (
          <div className="space-y-8">
            <h3 className="text-xl font-black text-white uppercase tracking-tight">{sit.step1Title}</h3>

            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-mint">{sit.selectLawyer}</label>
              <div className="flex gap-3 overflow-x-auto pb-4 custom-scrollbar">
                <button
                  onClick={() => setForm({ ...form, lawyer_id: "" })}
                  className={`flex shrink-0 flex-col items-center gap-3 rounded-2xl border-2 px-6 py-4 transition-all ${
                    !form.lawyer_id ? "border-mint bg-mint text-ink font-black" : "border-white/5 bg-white/5 text-white font-bold hover:border-white/20"
                  }`}
                >
                  <div className={`h-12 w-12 rounded-full flex items-center justify-center text-2xl ${!form.lawyer_id ? 'bg-ink/10' : 'bg-white/10'}`}>🤖</div>
                  <span className="text-[10px] uppercase tracking-widest">{sit.autoAssign}</span>
                </button>
                {lawyers.map(l => (
                  <button
                    key={l.id}
                    onClick={() => setForm({ ...form, lawyer_id: l.id })}
                    className={`flex shrink-0 flex-col items-center gap-3 rounded-2xl border-2 px-6 py-4 transition-all ${
                      form.lawyer_id === l.id ? "border-mint bg-mint text-ink font-black shadow-[0_10px_25px_rgba(0,245,212,0.2)]" : "border-white/5 bg-white/5 text-white font-bold hover:border-white/20"
                    }`}
                  >
                    <div className="relative">
                      <div className={`h-12 w-12 rounded-full flex items-center justify-center text-xs font-black uppercase ${form.lawyer_id === l.id ? 'bg-ink/10 text-ink' : 'bg-mint/20 text-mint'}`}>
                        {l.full_name?.substring(0, 2)}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 ${form.lawyer_id === l.id ? 'border-mint' : 'border-ink'} ${
                        l.availability_status === 'Available' ? 'bg-emerald-500' :
                        l.availability_status === 'Busy' ? 'bg-amber-500' :
                        l.availability_status === 'In Court' ? 'bg-purple-500' : 'bg-white/20'
                      }`} />
                    </div>
                    <span className="text-[10px] uppercase tracking-widest truncate max-w-[90px]">{l.full_name?.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => { setForm({ ...form, category: cat.id }); next(); }}
                  className={`flex flex-col items-center gap-4 rounded-3xl p-8 border-2 transition-all hover:scale-[1.03] active:scale-95 ${
                    form.category === cat.id ? "bg-mint border-mint text-ink font-black shadow-[0_15px_30px_rgba(0,245,212,0.2)]" : "bg-white/5 border-white/5 text-white font-bold hover:border-white/20"
                  }`}
                >
                  <span className="text-4xl">{cat.icon}</span>
                  <span className="text-xs uppercase tracking-[0.15em]">{sit.categories[cat.id]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8">
            <div>
               <h3 className="text-xl font-black text-white uppercase tracking-tight">{sit.step2Title}</h3>
               <p className="text-xs text-mint font-black uppercase tracking-widest mt-2 italic">{sit.step2Desc}</p>
            </div>
            <textarea
              className="w-full rounded-[2rem] border-2 border-white/5 bg-white/5 p-8 text-white font-bold focus:border-mint/50 outline-none min-h-[200px] transition-all placeholder:text-white/20"
              placeholder={sit.step2Placeholder}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <div className="flex gap-4">
              <button onClick={back} className="flex-1 rounded-2xl bg-white/5 py-5 font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all">{t.common.back}</button>
              <button
                onClick={next}
                disabled={!form.description}
                className="flex-[2] rounded-2xl bg-mint py-5 font-black text-ink uppercase tracking-widest hover:brightness-110 disabled:opacity-20 transition-all shadow-xl"
              >
                {t.common.next}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <h3 className="text-xl font-black text-white uppercase tracking-tight">{sit.step3Title}</h3>
            <div className="space-y-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-mint">{sit.priority}</p>
              <div className="flex gap-3">
                {[
                  { id: "NORMAL", label: t.common.priorityNormal },
                  { id: "HIGH", label: t.common.priorityHigh },
                  { id: "CRITICAL", label: t.common.priorityCritical }
                ].map(u => (
                  <button
                    key={u.id}
                    onClick={() => setForm({ ...form, urgency: u.id })}
                    className={`flex-1 rounded-2xl py-4 text-[10px] font-black uppercase tracking-widest transition-all ${
                      form.urgency === u.id ? "bg-ocean text-white shadow-[0_10px_20px_rgba(0,210,255,0.3)] border-2 border-ocean" : "bg-white/5 border-2 border-white/5 text-white/40"
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-mint">{sit.phoneLabel}</label>
                <input
                  type="tel"
                  className="w-full rounded-2xl border-2 border-white/5 bg-white/5 px-6 py-4 text-white font-black text-lg focus:border-mint/50 outline-none transition-all placeholder:text-white/10"
                  placeholder={sit.phonePlaceholder}
                  value={form.client_phone}
                  onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-mint">{sit.notesLabel}</label>
                <input
                  type="text"
                  className="w-full rounded-2xl border-2 border-white/5 bg-white/5 px-6 py-4 text-white font-bold focus:border-mint/50 outline-none transition-all placeholder:text-white/10"
                  placeholder={sit.notesPlaceholder}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-mint/5 p-6 border-2 border-mint/20 shadow-inner">
              <p className="text-[10px] font-black uppercase tracking-widest text-mint/60">{sit.selectedCategory}: <span className="text-sm text-mint ml-2">{sit.categories[form.category]}</span></p>
            </div>
            <div className="flex gap-4">
              <button onClick={back} className="flex-1 rounded-2xl bg-white/5 py-5 font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all">{t.common.back}</button>
              <button
                onClick={next}
                disabled={!form.client_phone}
                className="flex-[2] rounded-2xl bg-mint py-5 font-black text-ink uppercase tracking-widest hover:brightness-110 disabled:opacity-20 transition-all shadow-xl"
              >
                {t.common.next}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-8">
            <div>
               <h3 className="text-xl font-black text-white uppercase tracking-tight">{sit.step4Title}</h3>
               <p className="text-xs text-mint font-black uppercase tracking-widest mt-2 italic">{sit.step4Desc}</p>
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] border-2 border-dashed border-white/10 bg-white/5 p-10 text-center hover:border-mint/50 transition-all group">
                <Uploader
                  onUploadComplete={(newFiles) => {
                    setFiles(prev => [...prev, ...newFiles]);
                  }}
                />
                <p className="mt-4 text-[10px] font-black text-white/20 uppercase tracking-[0.2em] group-hover:text-mint/40 transition-colors">Supported: PDF, Images, Video, Audio</p>
              </div>

              {files.length > 0 && (
                <div className="grid grid-cols-1 gap-3">
                  {files.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-2xl bg-white/[0.03] p-4 border border-white/5 hover:border-mint/30 transition-all group">
                      <div className="flex items-center gap-4">
                        <span className="text-2xl grayscale group-hover:grayscale-0 transition-all">📄</span>
                        <div>
                          <p className="text-xs font-black text-white truncate max-w-[240px] tracking-tight">{file.name || file.originalFilename}</p>
                          <p className="text-[9px] font-black text-mint uppercase tracking-widest mt-1">
                            {file.size ? (file.size / 1024 / 1024).toFixed(2) + " MB" : "VERIFIED"}
                          </p>
                        </div>
                      </div>
                      <button onClick={() => removeFile(idx)} className="h-10 w-10 rounded-xl flex items-center justify-center text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button disabled={isSubmitting} onClick={back} className="flex-1 rounded-2xl bg-white/5 py-5 font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all disabled:opacity-20">{t.common.back}</button>
              <button
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="flex-[2] rounded-2xl bg-mint py-5 font-black text-ink uppercase tracking-[0.2em] hover:scale-[1.02] active:scale-95 transition-all shadow-[0_15px_30px_rgba(0,245,212,0.3)] disabled:opacity-50"
              >
                {isSubmitting ? (
                   <div className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                      {t.common.submitting || "PROCESSING..."}
                   </div>
                ) : sit.submitMatching}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
