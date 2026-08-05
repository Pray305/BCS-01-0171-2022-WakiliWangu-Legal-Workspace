import React, { useState, useEffect } from "react";
import { api } from "../lib/api";
import { generateArchiveSummaryPDF } from "../lib/pdf-gen";
import Uploader from "./Uploader";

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

export default function CasesDashboard({
  user,
  clients = [],
  cases = [],
  lawyers = [],
  documents = [],
  busy,
  onSearchCases,
  onCreateCase,
  onUpdateCase,
  onDeleteCase,
  onUploadDocument,
  onUpdateStatus,
  onStamp,
  onViewCase,
  lang = "en",
  t,
  externalQuery = "",
  initialCase = null,
  selectedLawyerId = null,
  onClearLawyer = () => {},
  hasMoreCases = false,
  onLoadMore = () => {}
}) {
  const [query, setQuery] = useState(externalQuery);
  const [status, setStatus] = useState("");
  const [clientId, setClientId] = useState("");
  const isClient = user?.role?.toUpperCase() === "CLIENT";
  const isAdmin = user?.role?.toUpperCase() === "ADMIN";
  const isLawyer = user?.role?.toUpperCase() === "LAWYER";
  const isStaff = isAdmin || isLawyer;
  const myProfile = isClient ? (clients.find(c => c.email === user.email) || {}) : null;

  const [form, setForm] = useState({
    client_id: isClient ? (myProfile?.id || "") : "",
    lawyer_id: selectedLawyerId || "",
    title: "",
    description: "",
    status: "OPEN",
    priority: "MEDIUM",
    deadline: "",
    client_name: "",
    client_phone: "",
    client_email: "",
    client_gender: "",
    client_age: "",
    client_region: "",
    client_occupation: "",
    id_type: ""
  });

  const [idFront, setIdFront] = useState(null);
  const [idBack, setIdBack] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [hiddenCaseIds, setHiddenCaseIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`hidden_cases_${user?.id || user?.uid}`);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(`hidden_cases_${user?.id || user?.uid}`, JSON.stringify(hiddenCaseIds));
  }, [hiddenCaseIds, user]);

  // Update form client_id if myProfile loads later
  useEffect(() => {
    if (isClient && myProfile?.id && !form.client_id) {
      setForm(prev => ({
        ...prev,
        client_id: myProfile.id,
        client_name: myProfile.full_name || "",
        client_phone: myProfile.phone || "",
        client_email: myProfile.email || "",
        client_gender: myProfile.gender || "",
        client_age: myProfile.age || "",
        client_region: myProfile.region || "",
        client_occupation: myProfile.occupation || "",
        id_type: myProfile.id_type || ""
      }));
    }
  }, [myProfile?.id, isClient]);

  // Sync lawyer_id if selectedLawyerId changes (e.g. from navigation)
  useEffect(() => {
    if (selectedLawyerId) {
      setForm(prev => ({ ...prev, lawyer_id: selectedLawyerId }));
    }
  }, [selectedLawyerId]);

  const handleUploadComplete = async (files) => {
    if (!files || files.length === 0) return;
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const safeCases = React.useMemo(() => Array.isArray(cases) ? cases.filter(Boolean) : [], [cases]);

  const displayCases = React.useMemo(() => {
    let result = isClient ? safeCases.filter(c => String(c.client_id) === String(myProfile?.id)) : safeCases;

    // Filter out locally hidden cases (soft delete/hide)
    result = result.filter(c => !hiddenCaseIds.includes(c.id));

    // If user is a LAWYER and not an ADMIN, show cases assigned to them OR unassigned cases (New Requests)
    if (user?.role === "LAWYER" && user?.role !== "ADMIN") {
      result = result.filter(c => c.lawyer_id === user.id || !c.lawyer_id);
    }
    return result;
  }, [safeCases, isClient, myProfile?.id, user?.role, user?.id, hiddenCaseIds]);

  useEffect(() => {
    if (externalQuery) setQuery(externalQuery);
  }, [externalQuery]);

  const [localLoading, setLocalLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleExportArchive = async (e) => {
    e.preventDefault();
    if (!window.confirm(t.cases.confirmArchiveExport)) return;
    const closedCases = safeCases.filter(c => c.status === "CLOSED").map(c => {
      const client = clients.find(cl => String(cl.id) === String(c.client_id));
      return {
        ...c,
        client_name: client?.full_name || "N/A"
      };
    });

    if (closedCases.length === 0) {
      return;
    }

    setLocalLoading(true);
    try {
      const blob = await generateArchiveSummaryPDF(closedCases, lang);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Archive_Summary_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes in seconds
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);

  useEffect(() => {
    if (!submitted || paymentSuccess) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted, paymentSuccess]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleCreateCase = async (e) => {
    e.preventDefault();
    setLocalLoading(true);
    setUploadProgress(0);
    try {
      const allFiles = [...attachments];
      if (idFront) allFiles.push({ ...idFront, is_id_front: true, originalFilename: "ID_Front_" + idFront.originalFilename });
      if (idBack) allFiles.push({ ...idBack, is_id_back: true, originalFilename: "ID_Back_" + idBack.originalFilename });

      const res = await onCreateCase(
        {
          ...form,
          client_id: form.client_id,
          id_front_url: idFront?.cdnUrl,
          id_back_url: idBack?.cdnUrl
        },
        allFiles,
        (p) => setUploadProgress(p)
      );

      setPendingOrder({
        order_id: res.order_id,
        client_id: form.client_id,
        client_name: form.client_name || myProfile?.full_name,
        client_email: form.client_email || user?.email
      });

      setForm({
        ...form,
        title: "",
        description: "",
        deadline: "",
        priority: "MEDIUM",
        client_name: myProfile?.full_name || "",
        client_phone: myProfile?.phone || "",
        client_email: myProfile?.email || "",
        client_gender: myProfile?.gender || "",
        client_age: myProfile?.age || "",
        client_region: myProfile?.region || "",
        client_occupation: myProfile?.occupation || "",
        id_type: myProfile?.id_type || ""
      });
      setAttachments([]);
      setIdFront(null);
      setIdBack(null);
      setSubmitted(true);
      setSelectedProvider(null);
      setPaymentSuccess(false);
      setTimeLeft(600); // Reset timer to 10 mins
    } catch (err) {
      console.error("Submission failed:", err);
    } finally {
      setLocalLoading(false);
      setUploadProgress(0);
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedProvider || timeLeft === 0) return;
    setLocalLoading(true);
    try {
      const res = await api.initiateMobilePayment({
        provider: selectedProvider,
        email: user?.email,
        amount: 10000,
        order_id: pendingOrder?.order_id,
        client_id: pendingOrder?.client_id,
        client_name: pendingOrder?.client_name,
        client_email: pendingOrder?.client_email
      });
      if (res.success) {
        setPaymentSuccess(true);
      }
    } catch (err) {
      console.error("Payment failed:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleViewDetails = (c) => {
    if (onViewCase) {
      onViewCase(c);
    }
  };

  const handleEditInit = (c) => {
    if (onViewCase) {
      // Pass a flag if we want to start in edit mode, though MatterWorkspace handles its own state
      onViewCase({ ...c, _initialEditing: true });
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Header (Staff Only) */}
      {!isClient && (
        <Surface title={t.cases.searchTitle}>
          <form
            className="grid gap-4 md:grid-cols-[1fr_auto_auto_auto]"
            onSubmit={(e) => { e.preventDefault(); onSearchCases(query, status, clientId); }}
          >
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
              placeholder={t.cases.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <input
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint md:w-32"
              placeholder={t.cases.clientId}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
            <select
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">{t.cases.allStatus}</option>
              <option value="OPEN">{t.common.active}</option>
              <option value="CLOSED">{t.cases.closed}</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
            >
              {busy ? t.common.loading : t.common.search}
            </button>
          </form>
        </Surface>
      )}

      <div className="grid gap-6 grid-cols-1">
        {/* Create Form / Request Case - Restricted to Clients and Lawyers */}
        {!isAdmin && (
          <Surface
            title={paymentSuccess ? (t?.common?.success || "Success") : (submitted ? (t?.common?.payment || "Payment") : (isClient ? t.cases.startNew : t.cases.openNew))}
            aside={
              (submitted || paymentSuccess) ? (
                <span className="text-[10px] text-mint uppercase tracking-widest font-black">
                  Service Support: +255 683 328 919
                </span>
              ) : (
                <span className="text-[10px] text-mint uppercase tracking-widest">{isClient ? t.cases.submitRequest : t.cases.legalMatter}</span>
              )
            }
          >
          {paymentSuccess ? (
            <div className="flex flex-col items-center justify-center py-12 text-center animate-rise">
              <div className="mb-6 rounded-full bg-mint/20 p-6 text-mint">
                <svg className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-2xl font-black text-white uppercase tracking-widest mb-2">
                {t?.cases?.paymentReceived || "Payment Received"}
              </h3>
              <p className="text-white/60 text-sm max-w-[200px] mx-auto">
                {t?.cases?.paymentSuccessMsg || "Your matter is now being processed by our legal team."}
              </p>
              <button
                onClick={() => { setSubmitted(false); setPaymentSuccess(false); }}
                className="mt-12 rounded-xl border border-mint/30 px-8 py-2 text-[10px] font-black uppercase tracking-widest text-mint hover:bg-mint hover:text-ink transition"
              >
                {t?.cases?.backToDashboard || "Back to Dashboard"}
              </button>
            </div>
          ) : submitted ? (
            <div className="flex flex-col items-center justify-center py-6 text-center animate-rise">
              {timeLeft === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-6 rounded-full bg-red-500/20 p-6 text-red-400">
                    <svg className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-widest mb-2">
                    {t?.cases?.sessionExpired || "Session Expired"}
                  </h3>
                  <p className="text-white/60 text-sm max-w-[200px] mx-auto">
                    {t?.cases?.sessionExpiredMsg || "The payment window has closed. Please try again."}
                  </p>
                  <button
                    onClick={() => { setSubmitted(false); setTimeLeft(600); }}
                    className="mt-12 rounded-xl border border-red-400/30 px-8 py-2 text-[10px] font-black uppercase tracking-widest text-red-400 hover:bg-red-400 hover:text-white transition"
                  >
                    {t?.common?.back || "Back"}
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[10px] font-black uppercase tracking-widest text-mint mb-8">
                    {t?.cases?.paymentTimer || "Time remains for payment"}
                  </p>

                  <div className="mb-8 rounded-xl border-4 border-mint px-12 py-4">
                    <span className="text-6xl font-bold tracking-tighter text-mint">
                      {formatTime(timeLeft)}
                    </span>
                  </div>

                  <div className="mb-6 w-full max-w-md border-b border-white/10 pb-4 text-left">
                    <p className="text-sm font-bold text-white">
                      {t?.cases?.totalAmount || "Total Amount"}: <span className="text-mint">10,000.00 {t?.common?.currency || "TZS"}</span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-mint">
                      {t?.cases?.choosePayment || "Choose payment method"}
                    </p>
                  </div>

                  <div className="w-full max-w-md space-y-8">
                    <div>
                      <p className="mb-4 text-left text-xs font-black uppercase tracking-widest text-white/40">
                        {t?.cases?.mobileMoney || "Mobile Money"}
                      </p>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[
                          { name: 'TIGO PESA', logo: '/logo/tigo-pesa.png' },
                          { name: 'AIRTEL MONEY', logo: '/logo/airtel-money.png' },
                          { name: 'M-PESA', logo: '/logo/m-pesa.png' },
                          { name: 'HALOPESA', logo: '/logo/halopesa.png' }
                        ].map((provider) => (
                          <button
                            key={provider.name}
                            onClick={() => setSelectedProvider(provider.name)}
                            className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl p-4 transition-all hover:scale-105 active:scale-95 shadow-xl ${
                              selectedProvider === provider.name ? 'bg-mint ring-4 ring-mint/30' : 'bg-white'
                            }`}
                          >
                            <div className="flex h-full w-full items-center justify-center overflow-hidden">
                              <img
                                src={provider.logo}
                                alt={provider.name}
                                className="max-h-12 w-full object-contain transition-all"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'block';
                                }}
                              />
                              <span className="hidden text-[10px] font-black text-ink">{provider.name}</span>
                            </div>
                            <span className={`mt-2 text-[8px] font-black ${selectedProvider === provider.name ? 'text-ink' : 'text-ink/60 group-hover:text-ink'}`}>{provider.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-4 text-left text-xs font-black uppercase tracking-widest text-white/40">
                        {t?.cases?.banks || "Banks"}
                      </p>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[
                          { name: 'CRDB BANK', logo: '/logo/crdb.png' },
                          { name: 'EQUITY BANK', logo: '/logo/equity.png' },
                          { name: 'NMB BANK', logo: '/logo/nmb.png' },
                          { name: 'NBC BANK', logo: '/logo/nbc.png' }
                        ].map((bank) => (
                          <button
                            key={bank.name}
                            onClick={() => setSelectedProvider(bank.name)}
                            className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl p-4 transition-all hover:scale-105 active:scale-95 shadow-xl ${
                              selectedProvider === bank.name ? 'bg-mint ring-4 ring-mint/30' : 'bg-white'
                            }`}
                          >
                            <div className="flex h-full w-full items-center justify-center overflow-hidden">
                              <img
                                src={bank.logo}
                                alt={bank.name}
                                className="max-h-12 w-full object-contain transition-all"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'block';
                                }}
                              />
                              <span className="hidden text-[10px] font-black text-ink">{bank.name}</span>
                            </div>
                            <span className={`mt-2 text-[8px] font-black ${selectedProvider === bank.name ? 'text-ink' : 'text-ink/60 group-hover:text-ink'}`}>{bank.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-12 flex flex-col items-center gap-6 w-full max-w-md">
                    {selectedProvider && (
                      <button
                        onClick={handleConfirmPayment}
                        disabled={localLoading}
                        className="w-full rounded-2xl bg-mint py-4 text-sm font-black uppercase tracking-[0.2em] text-ink transition hover:scale-[1.02] active:scale-95 shadow-[0_20px_40px_rgba(0,245,212,0.2)] disabled:opacity-50"
                      >
                        {localLoading ? (t?.common?.processing || "Processing...") : (t?.cases?.confirmPayment || "Confirm Payment")}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : isClient && !myProfile?.id ? (
            <div className="rounded-xl bg-amber-500/10 p-4 border border-amber-500/20">
              <p className="text-sm text-amber-500 font-medium text-center">
                {t?.cases?.completeProfile || "Please complete your Profile Info first to start a matter."}
              </p>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={handleCreateCase}
            >
              {!isClient && (
                <div>
                  <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.cases?.client || "Client"}</label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                    value={form.client_id}
                    onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                    required
                  >
                    <option value="">{t?.cases?.selectClient || "Select a client"}</option>
                    {Array.isArray(clients) && clients.map((c) => (
                      <option key={c.id} value={c.id}>#{c.id} {c.full_name}</option>
                    ))}
                  </select>
                </div>
              )}

              {isAdmin && (
                <div>
                  <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.cases?.assignLawyer || "Assign Advocate"}</label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                    value={form.lawyer_id}
                    onChange={(e) => setForm({ ...form, lawyer_id: e.target.value })}
                  >
                    <option value="">{t?.cases?.noLawyer || "No Advocate Assigned"}</option>
                    {Array.isArray(lawyers) && lawyers.map((l) => (
                      <option key={l.id} value={l.id}>{l.email} ({l.role})</option>
                    ))}
                  </select>
                </div>
              )}

              {isClient && form.lawyer_id && (
                <div className="rounded-xl bg-mint/5 p-4 border border-mint/10 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-mint">{t?.cases?.assignedCounsel || "Assigned Legal Counsel"}</p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {lawyers.find(l => l.id === form.lawyer_id)?.full_name || lawyers.find(l => l.id === form.lawyer_id)?.email || "Selected Advocate"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setForm(prev => ({ ...prev, lawyer_id: "" }));
                      onClearLawyer();
                    }}
                    className="text-[10px] font-bold text-white/40 hover:text-red-400 transition"
                  >
                    {t?.common?.clear || "Clear"}
                  </button>
                </div>
              )}

              {isClient && (
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.name || "Client Name"}</label>
                    <input
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.fullNamePlaceholder || "Full Name"}
                      value={form.client_name}
                      onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                      required={isClient}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.phone || "Client Phone No"}</label>
                    <input
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.phonePlaceholder || "Phone Number"}
                      value={form.client_phone}
                      onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
                      required={isClient}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.email || "Client Email address"}</label>
                    <input
                      type="email"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.emailPlaceholder || "Email Address"}
                      value={form.client_email}
                      onChange={(e) => setForm({ ...form, client_email: e.target.value })}
                      required={isClient}
                    />
                  </div>
                </div>
              )}

              {isClient && (
                <div className="grid gap-4 md:grid-cols-4">
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.gender || "Gender"}</label>
                    <select
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      value={form.client_gender}
                      onChange={(e) => setForm({ ...form, client_gender: e.target.value })}
                      required={isClient}
                    >
                      <option className="text-black" value="">{t?.common?.selectGender || "Select Gender"}</option>
                      <option className="text-black" value="MALE">{t?.common?.male || "Male"}</option>
                      <option className="text-black" value="FEMALE">{t?.common?.female || "Female"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.age || "Age"}</label>
                    <input
                      type="number"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.age || "Age"}
                      value={form.client_age}
                      onChange={(e) => setForm({ ...form, client_age: e.target.value })}
                      required={isClient}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.idType || "ID Type"}</label>
                    <select
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      value={form.id_type}
                      onChange={(e) => setForm({ ...form, id_type: e.target.value })}
                      required={isClient}
                    >
                      <option className="text-black" value="">{t?.common?.selectIdType || "Select ID Type"}</option>
                      <option className="text-black" value="NID">{t?.common?.nationalId || "National ID (NIDA)"}</option>
                      <option className="text-black" value="PASSPORT">{t?.common?.passport || "Passport"}</option>
                      <option className="text-black" value="VOTER_ID">{t?.common?.voterId || "Voter ID"}</option>
                      <option className="text-black" value="NIL">{t?.common?.birthCert || "NIL / Birth Certificate"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.occupation || "Occupation"}</label>
                    <input
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.occupationPlaceholder || "e.g. Teacher"}
                      value={form.client_occupation}
                      onChange={(e) => setForm({ ...form, client_occupation: e.target.value })}
                      required={isClient}
                    />
                  </div>
                </div>
              )}

              {isClient && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.region || "Region / City"}</label>
                    <input
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder={t?.common?.regionPlaceholder || "e.g. Dar es Salaam"}
                      value={form.client_region}
                      onChange={(e) => setForm({ ...form, client_region: e.target.value })}
                      required={isClient}
                    />
                  </div>
                  {/* Space for layout balance or additional field if needed */}
                  <div className="hidden md:block"></div>
                </div>
              )}

              {isClient && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">{t?.common?.idFront || "Identity Card (Front View)"}</label>
                    <Uploader
                      onUploadComplete={(files) => setIdFront(files[0])}
                      ctxName="id-front"
                    />
                    {idFront && (
                      <div className="text-[10px] text-mint flex items-center gap-1">
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        {t?.common?.frontUploaded || "Front side uploaded"}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">{t?.common?.idBack || "Identity Card (Back View)"}</label>
                    <Uploader
                      onUploadComplete={(files) => setIdBack(files[0])}
                      ctxName="id-back"
                    />
                    {idBack && (
                      <div className="text-[10px] text-mint flex items-center gap-1">
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        {t?.common?.backUploaded || "Back side uploaded"}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                  {isClient ? (t?.cases?.issueQuestion || "What is your legal issue about?") : (t?.cases?.caseTitle || "Matter Title")}
                </label>
                <input
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                  placeholder={t?.cases?.issuePlaceholder || "e.g. Land Dispute, Contract Review"}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                  {isClient ? (t?.cases?.detailsQuestion || "Tell us more details") : (t?.cases?.details || "Matter Details")}
                </label>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                  placeholder={isClient ? (t?.cases?.detailsPlaceholder || "Explain your situation here...") : (t?.common?.details || "Details")}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={isClient ? 4 : 2}
                />
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-white/40 uppercase tracking-wider block">
                  {t?.cases?.uploadDocs || "Upload Documents (Plot, Contracts, etc.)"}
                </label>
                <Uploader
                  onUploadComplete={handleUploadComplete}
                  ctxName="case-creation"
                />

                {attachments.length > 0 && (
                  <div className="space-y-2 mt-3">
                    {attachments.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg bg-white/5 p-2 px-3 border border-white/5">
                        <div className="flex items-center gap-2 truncate">
                          <svg className="h-4 w-4 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span className="text-xs text-white/70 truncate">{file.name || file.originalFilename}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {!isClient && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.status || "Status"}</label>
                    <select
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    >
                      <option value="LOW">{t?.cases?.low || "Low"}</option>
                      <option value="MEDIUM">{t?.cases?.medium || "Medium"}</option>
                      <option value="HIGH">{t?.cases?.urgent || "Urgent"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">{t?.common?.date || "Date"}</label>
                    <input
                      type="date"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      value={form.deadline}
                      onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    />
                  </div>
                </div>
              )}
              <button
                type="submit"
                className="relative w-full overflow-hidden rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
                disabled={busy || localLoading || !form.client_id}
              >
                {localLoading && (
                  <div
                    className="absolute inset-0 bg-white/20 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                )}
                <span className="relative z-10">
                  {localLoading
                    ? `${uploadProgress >= 100 ? (t?.cases?.completed || "Completed") : (uploadProgress < 5 ? (t?.cases?.securing || "Securing...") : (t?.cases?.uploading || "Uploading..."))} ${uploadProgress}%`
                    : isClient ? (t?.cases?.submitRequestBtn || "Submit Matter Request") : (t?.cases?.initCaseBtn || "Initialize Matter")}
                </span>
              </button>
            </form>
          )}
        </Surface>
        )}

        {/* Case List */}
        <Surface
          title={isClient ? (t?.cases?.activeMatters || "Your Active Matters") : (t?.cases?.matterList || "Matter List")}
          aside={
            <div className="flex items-center gap-3">
              {isStaff && safeCases.some(c => c.status === "CLOSED") && (
                <button
                  onClick={handleExportArchive}
                  disabled={localLoading}
                  className="text-[10px] font-black uppercase tracking-widest text-mint hover:text-mint/80 transition disabled:opacity-50"
                >
                  {t?.cases?.exportArchive || "Export Archive Summary"}
                </button>
              )}
              <span className="text-xs text-white/40">{displayCases.length} {t?.cases?.total || "Total"}</span>
            </div>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {displayCases.map((c) => (
              <div key={c.id} className="group rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${c.status === 'OPEN' ? 'text-mint' : 'text-white/30'}`}>
                        {c.status === 'OPEN' ? t.common.active : (c.status === 'CLOSED' ? t.cases.closed : c.status)}
                      </span>
                      {c.priority && (
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                          c.priority === 'HIGH' ? 'bg-red-500/20 text-red-400' :
                          c.priority === 'MEDIUM' ? 'bg-orange-500/20 text-orange-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {c.priority === 'HIGH' ? (t?.cases?.urgent || "Urgent") : c.priority === 'MEDIUM' ? (t?.cases?.medium || "Medium") : (t?.cases?.low || "Low")}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-semibold text-white line-clamp-1">{c.title}</h3>
                    <p className="text-xs text-white/40 mt-1">{t?.cases?.serial || "Ref"}: {c.case_no || `MAT-${c.id}`}</p>

                    {isClient && (
                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                          <span className="text-white/30">{t?.cases?.matterProgress || "Matter Progress"}</span>
                          <span className="text-mint">
                            {(() => {
                              const stages = [
                                { id: 'INTAKE', label: t?.cases?.stages?.intake || 'Intake' },
                                { id: 'EVIDENCE', label: t?.cases?.stages?.evidence || 'Evidence' },
                                { id: 'DRAFTING', label: t?.cases?.stages?.drafting || 'Drafting' },
                                { id: 'FILED', label: t?.cases?.stages?.filed || 'Filed' },
                                { id: 'HEARING', label: t?.cases?.stages?.hearing || 'Hearing' },
                                { id: 'JUDGMENT', label: t?.cases?.stages?.judgment || 'Judgment' }
                              ];
                              const getStageIndex = (status) => {
                                const s = status?.toUpperCase();
                                if (['PENDING', 'SUBMITTED', 'ACCEPTED', 'OPEN', 'INTAKE', 'NEW'].includes(s)) return 0;
                                if (s === 'EVIDENCE' || s === 'INVESTIGATION') return 1;
                                if (s === 'DRAFTING') return 2;
                                if (s === 'FILED' || s === 'COURTFILING') return 3;
                                if (s === 'HEARING') return 4;
                                if (['JUDGMENT', 'APPEAL', 'CLOSED'].includes(s)) return 5;
                                return 0;
                              };
                              const currentStageIndex = getStageIndex(c.status);
                              return `${Math.round(((currentStageIndex + 1) / stages.length) * 100)}%`;
                            })()}
                          </span>
                        </div>
                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-mint shadow-[0_0_10px_rgba(0,245,212,0.4)] transition-all duration-1000"
                            style={{
                              width: (() => {
                                const getStageIndex = (status) => {
                                  const s = status?.toUpperCase();
                                  if (['PENDING', 'SUBMITTED', 'ACCEPTED', 'OPEN', 'INTAKE', 'NEW'].includes(s)) return 0;
                                  if (s === 'EVIDENCE' || s === 'INVESTIGATION') return 1;
                                  if (s === 'DRAFTING') return 2;
                                  if (s === 'FILED' || s === 'COURTFILING') return 3;
                                  if (s === 'HEARING') return 4;
                                  if (['JUDGMENT', 'APPEAL', 'CLOSED'].includes(s)) return 5;
                                  return 0;
                                };
                                const currentStageIndex = getStageIndex(c.status);
                                return `${((currentStageIndex + 1) / 6) * 100}%`;
                              })()
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {c.deadline && (
                      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-white/60">
                        <svg className="h-3 w-3 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <span>{t?.cases?.due || "Due"}: {new Date(c.deadline).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                  {isLawyer && (
                    <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        onClick={() => onUpdateCase(c.id, { status: c.status === "CLOSED" ? "OPEN" : "CLOSED" })}
                        className="rounded-lg bg-white/5 p-2 text-white/60 hover:text-mint"
                        title={t?.common?.toggleStatus || "Toggle Status"}
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(t?.common?.confirmDelete || "Are you sure?")) {
                            setHiddenCaseIds(prev => [...prev, c.id]);
                          }
                        }}
                        className="rounded-lg bg-white/5 p-2 text-red-400 hover:bg-red-500/10"
                        title={t?.common?.delete || "Delete"}
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-6 w-6 shrink-0 rounded-full bg-ocean/20 flex items-center justify-center text-[10px] text-ocean font-bold overflow-hidden">
                      {isClient ? (t?.cases?.you || "YOU") : (String(c.client_id).length > 3 ? String(c.client_id).substring(0, 2).toUpperCase() : c.client_id)}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[11px] text-white/40 leading-tight">{isClient ? (t?.cases?.linkedToYou || "Linked to you") : (t?.cases?.clientRecord || "Client Record")}</span>
                      {c.lawyer_id ? (
                        <span className="text-[9px] text-mint/60 font-bold uppercase tracking-tighter mt-1 truncate">
                          {t?.cases?.assigned || "Assigned"}: {lawyers.find(l => l.id === c.lawyer_id)?.email || "Lawyer"}
                        </span>
                      ) : (
                        isLawyer && (
                          <button
                            onClick={() => onUpdateCase(c.id, { lawyer_id: user.id })}
                            className="text-[9px] text-mint font-black uppercase tracking-widest hover:underline mt-1"
                          >
                            {t?.cases?.claimCase || "Claim Matter"}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {(isLawyer || isClient) && (
                      <button
                        onClick={() => handleEditInit(c)}
                        className="text-[11px] font-bold text-white/40 hover:text-mint transition"
                      >
                        {t?.common?.edit || "Edit"}
                      </button>
                    )}
                    <button
                      onClick={() => handleViewDetails(c)}
                      className="text-[11px] font-bold text-mint hover:underline"
                    >
                      {t?.common?.view || "View"} {t?.common?.details || "Details"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {displayCases.length === 0 && (
              <div className="col-span-full py-20 text-center">
                <p className="text-white/20">{t?.cases?.noMatters || "No legal matters found."}</p>
              </div>
            )}
          </div>

          {hasMoreCases && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={onLoadMore}
                disabled={busy}
                className="rounded-xl border border-white/10 bg-white/5 px-8 py-3 text-sm font-bold text-white transition hover:bg-white/10 hover:border-mint/50 disabled:opacity-50"
              >
                {busy ? t.common.loading : t.common.loadMore || "Load More"}
              </button>
            </div>
          )}
        </Surface>
      </div>
    </div>
  );
}
