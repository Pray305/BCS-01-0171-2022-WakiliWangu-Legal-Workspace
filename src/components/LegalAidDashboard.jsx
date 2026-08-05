import React from "react";

export default function LegalAidDashboard({ lang, user, t }) {
  const [showApply, setShowApply] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [requests, setRequests] = React.useState([]);
  const [form, setForm] = React.useState({ income: "Below 300,000", reason: "" });

  const fetchRequests = React.useCallback(async () => {
    try {
      const { api } = await import("../lib/api");
      const myClient = await api.getClientByEmail(user.email);
      if (myClient) {
        const data = await api.listLegalAidRequests(myClient.id);
        setRequests(data);
      }
    } catch (err) {
      console.error("Failed to fetch aid requests:", err);
    }
  }, [user.email]);

  React.useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { api } = await import("../lib/api");
      const myClient = await api.getClientByEmail(user.email);
      if (!myClient) throw new Error("Complete profile first");

      await api.createLegalAidRequest({
        client_id: myClient.id,
        client_email: user.email,
        client_name: myClient.full_name,
        income: form.income,
        reason: form.reason
      });
      setSuccess(true);
      fetchRequests();
      setForm({ income: "Below 300,000", reason: "" });
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">{t.legalAid.title}</h2>
          <p className="text-white/40">{t.legalAid.subtitle}</p>
        </div>
        <button
          onClick={() => setShowApply(true)}
          className="rounded-xl bg-mint px-6 py-3 text-sm font-bold text-ink hover:scale-105 transition shadow-lg shadow-mint/20"
        >
          {t.legalAid.apply}
        </button>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
          <p className="text-xs font-bold uppercase tracking-widest text-mint mb-2">{t.legalAid.eligibility}</p>
          <p className="text-sm text-white/70">{t.legalAid.eligibilityDesc}</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
          <p className="text-xs font-bold uppercase tracking-widest text-ocean mb-2">{t.legalAid.partners}</p>
          <p className="text-sm text-white/70">{t.legalAid.partnersDesc}</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
          <p className="text-xs font-bold uppercase tracking-widest text-purple-400 mb-2">{t.legalAid.speed}</p>
          <p className="text-sm text-white/70">{t.legalAid.speedDesc}</p>
        </div>
      </div>

      <section className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
        <h3 className="mb-4 text-lg font-bold text-white">{t.legalAid.myRequests}</h3>
        {requests.length > 0 ? (
          <div className="space-y-4">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl bg-white/5 p-4 ring-1 ring-white/5">
                <div>
                  <p className="text-sm font-medium text-white">{r.reason.substring(0, 60)}...</p>
                  <p className="text-[10px] text-white/30 uppercase mt-1">{t.common.date}: {r.createdAt?.seconds ? new Date(r.createdAt.seconds * 1000).toLocaleDateString() : t.common.pending}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                  r.status === 'APPROVED' ? 'bg-mint/20 text-mint' :
                  r.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' : 'bg-white/10 text-white/40'
                }`}>
                  {r.status === 'APPROVED' ? t.common.approved : (r.status === 'REJECTED' ? t.common.rejected : t.common.pending)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 h-16 w-16 rounded-full bg-white/5 flex items-center justify-center text-white/20">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            <p className="text-white/40">{t.legalAid.noRequests}</p>
          </div>
        )}
      </section>

      {showApply && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-surface border border-white/10 shadow-2xl animate-rise">
            <div className="p-8">
              {success ? (
                <div className="py-10 text-center animate-rise">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-mint/20 text-mint">
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <h4 className="text-xl font-bold text-white">{t.legalAid.submittedTitle}</h4>
                  <p className="mt-2 text-sm text-white/60">{t.legalAid.submittedDesc}</p>
                  <button onClick={() => { setShowApply(false); setSuccess(false); }} className="mt-6 rounded-xl bg-white/10 px-6 py-2 text-sm font-bold text-white hover:bg-white/20">{t.common.close}</button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <h3 className="text-2xl font-bold text-white">{t.legalAid.applicationTitle}</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-white/30 mb-2">{t.legalAid.incomeLabel}</label>
                      <select
                        value={form.income}
                        onChange={(e) => setForm({ ...form, income: e.target.value })}
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:ring-1 focus:ring-mint"
                      >
                        <option value="Below 300,000">{t.legalAid.incomeBelow}</option>
                        <option value="300,000 - 600,000">{t.legalAid.incomeMid}</option>
                        <option value="Above 600,000">{t.legalAid.incomeAbove}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-white/30 mb-2">{t.legalAid.reasonLabel}</label>
                      <textarea
                        required
                        value={form.reason}
                        onChange={(e) => setForm({ ...form, reason: e.target.value })}
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:ring-1 focus:ring-mint"
                        rows={4}
                        placeholder={t.legalAid.reasonPlaceholder}
                      />
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button type="button" onClick={() => setShowApply(false)} className="flex-1 rounded-xl bg-white/5 py-4 font-bold text-white">{t.common.cancel}</button>
                    <button type="submit" disabled={loading} className="flex-[2] rounded-xl bg-mint py-4 font-bold text-ink disabled:opacity-50">
                      {loading ? t.legalAid.submitting : t.legalAid.apply}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
