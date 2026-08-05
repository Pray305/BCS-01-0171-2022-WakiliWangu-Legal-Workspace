import React, { useState, useEffect } from "react";
import { generateInvoicePDF } from "../lib/pdf-gen";
import { translations } from "../lib/translations";
import Uploader from "./Uploader";

const Surface = ({ title, children, aside }) => (
  <section className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export function OrdersDashboard({ services, orderResult, allOrders = [], busy, onCreateOrder, onGetOrder, clients = [], lang, user, onLoadMoreOrders, hasMoreOrders, t }) {
  const isAdmin = user?.role === "ADMIN";
  const [clientId, setClientId] = useState("");
  const [serviceId, setServiceId] = useState("");

  const getClientName = (cid) => {
    const c = clients.find(cl => String(cl.id) === String(cid));
    return c ? c.full_name : `${t.common.client} #${cid}`;
  };

  const getServiceName = (sid) => {
    const s = services.find(sv => String(sv.id) === String(sid));
    return s ? s.name : `${t.tabs.services} #${sid}`;
  };

  return (
    <div className="space-y-6 animate-rise">
      <div className={`grid gap-6 ${isAdmin ? "lg:grid-cols-1" : "lg:grid-cols-2"}`}>
        {!isAdmin && (
          <Surface title={t.tabs.orders + " " + t.common.create} aside={<span className="text-[10px] text-mint uppercase tracking-widest">{t.tabs.payments}</span>}>
            <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await onCreateOrder({ client_id: clientId, service_id: serviceId, currency: t.common.currency }); }}>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{t.common.all} {t.tabs.clients}</label>
                <select className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
                  <option value="">{t.common.search} {t.tabs.clients}</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name} (ID: {c.id})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{t.common.all} {t.tabs.services}</label>
                <select className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint" value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
                  <option value="">{t.services.catalog}</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name} (ID: {s.id})</option>)}
                </select>
              </div>
              <button className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50" disabled={busy}>{t.common.submit}</button>
            </form>
          </Surface>
        )}

        <Surface title={t.tabs.orders + " " + (t.financial.ledger || 'Ledger')} aside={<span className="text-xs text-white/40">{allOrders.length} {t.services.objects || 'Records'}</span>}>
          <div className="space-y-3 max-h-[600px] overflow-auto pr-2 custom-scrollbar">
            {allOrders.map((o) => (
              <div key={o.id} className="group rounded-xl bg-white/5 p-4 ring-1 ring-white/5 transition hover:bg-white/10">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-semibold text-white">{getClientName(o.client_id)}</p>
                    <p className="text-[11px] text-white/40 mt-1">{getServiceName(o.service_id)}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                    o.status === "PAID" ? "bg-mint/20 text-mint" : "bg-amber-500/20 text-amber-500"
                  }`}>
                    {o.status === "PAID" ? t.common.paid : t.common.pending}
                  </span>
                </div>
                <div className="mt-3 flex justify-between items-center text-[10px] text-white/20">
                  <span>{t.common.reference}: #{o.id}</span>
                  <span className="text-white/40">{o.currency || t.common.currency}</span>
                </div>
              </div>
            ))}
            {allOrders.length === 0 && <p className="text-center py-10 text-white/20 italic">{t.common.noData}</p>}

            {hasMoreOrders && (
              <button
                onClick={onLoadMoreOrders}
                disabled={busy}
                className="w-full py-4 mt-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-mint uppercase tracking-widest hover:bg-white/10 transition disabled:opacity-50"
              >
                {busy ? t.common.loading : t.common.loadMore}
              </button>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}


export function PaymentsDashboard({ paymentRows = [], busy, onCreatePayment, onListPayments, onMarkPaid, lang, user, allOrders = [], clients = [], services = [], t }) {
  const getOrderDetails = (payment) => {
    const order = allOrders.find(o => String(o.id) === String(payment.order_id));
    const clientId = payment.client_id || order?.client_id;

    // 1. Resolve Service Name
    let serviceName = "Direct Payment";
    if (order && order.service_id) {
       const s = services.find(sv => String(sv.id) === String(order.service_id));
       serviceName = s ? s.name : `${t?.tabs?.services || 'Service'} #${order.service_id}`;
    } else if (!payment.order_id) {
       serviceName = "N/A";
    }

    // 2. Resolve Client Name (Strategy: Object > Metadata > Email > ID Fallback)
    const client = clients.find(c =>
      (clientId && String(c.id) === String(clientId)) ||
      (c.email && payment.client_email && String(c.email).toLowerCase() === String(payment.client_email).toLowerCase())
    );

    if (client) return { clientName: client.full_name, serviceName };

    const metadataName = payment.client_name || payment.customer_name;
    if (metadataName) return { clientName: metadataName, serviceName };

    if (payment.client_email) return { clientName: payment.client_email, serviceName };

    if (clientId || payment.order_id) {
       return {
         clientName: `${t?.common?.client || "Client"} #${clientId || payment.order_id}`,
         serviceName
       };
    }

    return {
      clientName: t?.common?.unknown + " " + t?.common?.client || "Unknown Client",
      serviceName
    };
  };

  const getProviderLogo = (provider) => {
    const p = String(provider).toUpperCase();
    if (p.includes('TIGO')) return "/logo/tigo-pesa.png";
    if (p.includes('AIRTEL')) return "/logo/airtel-money.png";
    if (p.includes('MPESA') || p.includes('VODA')) return encodeURI("/logo/m-pesa.png");
    if (p.includes('HALO')) return encodeURI("/logo/halopesa.png");
    if (p.includes('NBC')) return "/logo/nbc.png";
    if (p.includes('NMB')) return "/logo/nmb.png";
    if (p.includes('CRDB')) return "/logo/crdb.png";
    if (p.includes('EQUITY')) return "/logo/equity.png";
    return null;
  };

  return (
    <div className="space-y-6 animate-rise">
      <Surface
        title={t?.financial?.clientPayments || "Client Payments History"}
        aside={<span className="text-xs text-white/40">{paymentRows.length} {t?.common?.records || "Records"}</span>}
      >
        <div className="overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0 custom-scrollbar">
          <table className="w-full text-left border-separate border-spacing-y-2 min-w-[800px]">
            <thead>
              <tr className="text-[10px] font-black uppercase tracking-widest text-white/20">
                <th className="px-4 py-2">{t?.common?.client || "Client"}</th>
                <th className="px-4 py-2">{t?.financial?.paymentProvider || "Provider"}</th>
                <th className="px-4 py-2">{t?.tabs?.orders || "Order"} ID</th>
                <th className="px-4 py-2">{t?.services?.price || "Amount"}</th>
                <th className="px-4 py-2">{t?.common?.status || "Status"}</th>
                <th className="px-4 py-2 text-right">{t?.common?.actions || "Actions"}</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {paymentRows.map((p) => {
                const details = getOrderDetails(p);
                const logo = getProviderLogo(p.provider);
                return (
                  <tr key={p.id} className="group bg-white/5 transition hover:bg-white/10">
                    <td className="rounded-l-xl px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-mint/10 flex items-center justify-center text-[10px] text-mint font-bold overflow-hidden border border-white/5">
                          {details.clientName !== "Unknown Client" && !String(details.clientName).includes('@') ? (
                             <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${details.clientName}`} alt="" />
                          ) : (
                             <span className="opacity-40">{String(details.clientName).substring(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-white">{details.clientName}</p>
                          <p className="text-[10px] text-white/30 font-medium uppercase tracking-wider">{details.serviceName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        {logo ? (
                          <img src={logo} alt={p.provider} className="h-5 w-auto object-contain brightness-110" />
                        ) : (
                          <div className="h-5 w-5 rounded bg-white/5 flex items-center justify-center">
                            <svg className="h-3 w-3 text-white/20" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
                          </div>
                        )}
                        <span className="text-xs font-semibold text-white/60 uppercase tracking-tight">{p.provider}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-white/30">
                      #{p.order_id}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-black text-white">
                        {Number(p.amount).toLocaleString()} {p.currency || t?.common?.currency || "TZS"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-widest ${
                        p.status === 'PAID' ? 'bg-mint text-ink' : 'bg-amber-500/20 text-amber-500'
                      }`}>
                        {p.status === 'PAID' ? (t?.common?.paid || "PAID") : (t?.common?.pending || "PENDING")}
                      </span>
                    </td>
                    <td className="rounded-r-xl px-4 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        {p.receipt_id && (
                          <a
                            href={`https://ucarecdn.com/${p.receipt_id}/-/preview/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-white/5 p-2 text-mint hover:bg-mint hover:text-ink transition"
                            title={t?.financial?.viewReceipt || "View Receipt"}
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </a>
                        )}
                        {p.status !== 'PAID' && (
                          <button
                            onClick={() => onMarkPaid(p.id)}
                            className="rounded-lg bg-mint/10 p-2 text-mint hover:bg-mint hover:text-ink transition"
                            title={t?.common?.markPaid || "Mark as Paid"}
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {paymentRows.length === 0 && (
            <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-2xl">
              <div className="mx-auto h-12 w-12 text-white/10 mb-4">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <p className="text-white/20 italic font-medium">{t?.common?.noData || "No payment transactions found."}</p>
            </div>
          )}
        </div>
      </Surface>
    </div>
  );
}


export function InvoicesDashboard({ invoice, onGetInvoice, orderId, setOrderId, user, allOrders = [], onCreatePayment, busy, clients = [], cases = [], documents = [], lang, t }) {
  const isClient = user?.role === "CLIENT";
  const [showPayment, setShowPayment] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [phone, setPhone] = useState("");
  const [receiptDocId, setReceiptDocId] = useState("");

  // Time Tracker State
  const [timerActive, setTimerActive] = useState(false);
  const [elapsed, setElapsed] = useState(6300); // 1:45:00 baseline

  useEffect(() => {
    let interval = null;
    if (timerActive) {
      interval = setInterval(() => {
        setElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive]);

  const formatTime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const unpaidOrders = (Array.isArray(allOrders) ? allOrders : []).filter(o => o.status !== 'PAID');
  const paidOrders = (Array.isArray(allOrders) ? allOrders : []).filter(o => o.status === 'PAID');

  // Chart Logic
  const getChartBars = (orders) => {
    if (orders.length === 0) return [20, 40, 30, 55, 45, 70];
    const last6 = orders.slice(-6);
    const max = Math.max(...last6.map(o => Number(o.amount) || 0), 1);
    const bars = last6.map(o => ((Number(o.amount) || 0) / max) * 80 + 20);
    while (bars.length < 6) bars.unshift(15);
    return bars;
  };

  const pendingBars = getChartBars(unpaidOrders);
  const paidBars = getChartBars(paidOrders);

  // Metrics for Lawyer
  const totalPending = unpaidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const totalPaid = paidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // Client Details
  const myClient = isClient ? (clients.find(c => c.email === user.email) || {}) : null;
  const myCases = isClient ? (cases.filter(c => String(c.client_id) === String(myClient?.id))) : [];
  const myBalance = unpaidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const myLastPayment = paidOrders.length > 0 ? paidOrders[0].amount : 0;
  const myDocs = isClient ? (documents.filter(d => String(d.client_id) === String(myClient?.id)).slice(0, 3)) : [];

  const handlePay = async () => {
    if (!invoice || !selectedProvider) return;

    const payload = {
      order_id: invoice.order_id,
      amount: invoice.balance,
      provider: selectedProvider,
      currency: invoice.currency,
      status: "PENDING_VERIFICATION",
      client_id: invoice.client_id,
      client_name: myClient?.full_name || invoice.client_name,
      client_email: myClient?.email || user?.email
    };

    if (selectedProvider === "BANK_TRANSFER") {
      if (!receiptDocId) return;
      payload.receipt_id = receiptDocId;
    } else {
      if (!phone) return;
      payload.phone = phone;
    }

    await onCreatePayment(payload);
    setShowPayment(false);
    setSelectedProvider(null);
    setPhone("");
    setReceiptDocId("");
  };

  if (isClient) {
    return (
      <div className="space-y-8 animate-rise pb-20">
        {/* Header Profile */}
        <div className="flex items-center gap-4 rounded-3xl bg-[#004D40] p-6 shadow-lg border border-white/10">
          <div className="h-16 w-16 overflow-hidden rounded-xl border-2 border-mint bg-white/10">
            <img
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
              alt="Profile"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{myClient?.full_name || user.email}</h2>
            <p className="text-sm font-medium text-mint/80 uppercase tracking-widest">{t.common.client}</p>
          </div>
          <div className="ml-auto opacity-20 hidden sm:block">
            <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
            </svg>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Active Cases Section */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{t.cases.active} {t.tabs.cases}</h3>
                </div>
                <button className="text-slate-400">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" /></svg>
                </button>
              </div>

              <div className="space-y-4">
                {myCases.length > 0 ? myCases.slice(0, 2).map(c => (
                  <div key={c.id} className="space-y-2">
                    <div className="flex justify-between items-center text-sm font-bold text-slate-700">
                      <span className="truncate">{c.title}</span>
                      <span className="text-emerald-600">65%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-emerald-500 w-[65%]" />
                    </div>
                  </div>
                )) : (
                  <p className="text-center py-4 text-xs text-slate-400 italic">{t.financial.noActiveCases}</p>
                )}
              </div>
            </div>

            {/* Attorney Contact */}
            <div className="rounded-3xl bg-[#FFE5E5] p-6 shadow-sm border border-rose-100">
              <div className="mb-4 flex items-center gap-2">
                <svg className="h-5 w-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                <h3 className="text-sm font-bold text-rose-900 uppercase tracking-wider">{t.tabs.lawyers}</h3>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="h-20 w-20 rounded-full border-4 border-white overflow-hidden bg-white/50 shadow-md">
                   <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=LawyerJohn" alt="Attorney" className="h-full w-full object-cover" />
                </div>
                <p className="mt-3 font-bold text-rose-900 text-lg">Lawyer Mwema</p>
                <button className="mt-4 w-full rounded-xl bg-[#004D40] py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-900 transition">
                  {t.cases.messages}
                </button>
              </div>
            </div>
          </div>

          {/* Payment Portal */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-[#FFF0E0] p-8 shadow-sm border border-orange-100 relative overflow-hidden">
              <div className="absolute right-[-20px] top-[-20px] opacity-10 rotate-12">
                <svg className="h-40 w-40 text-orange-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                </svg>
              </div>

              <div className="relative z-10">
                <div className="mb-6 flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-orange-200">
                    <svg className="h-6 w-6 text-orange-700" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                  </div>
                  <h3 className="text-lg font-bold text-orange-900 uppercase tracking-wider">{t.clientPortal.billing}</h3>
                </div>

                <div className="space-y-1">
                   <p className="text-sm font-bold text-orange-800 opacity-60">{t.common.status}:</p>
                   <p className="text-4xl font-black text-orange-950">{t.common.currency} {myBalance.toLocaleString()}</p>
                </div>

                <div className="mt-10 space-y-4">
                  {!showPayment ? (
                    <button
                      onClick={() => setShowPayment(true)}
                      disabled={busy}
                      className="w-full rounded-2xl bg-[#004D40] px-6 py-5 text-lg font-bold text-white shadow-xl hover:bg-emerald-900 transition active:scale-95 disabled:opacity-50"
                    >
                      {t.common.submit} {t.tabs.payments}
                    </button>
                  ) : !selectedProvider ? (
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: 'M-PESA', label: t.financial.viaMpesa, color: 'bg-[#AF1E2D]' },
                        { id: 'AIRTEL_MONEY', label: t.financial.viaAirtel, color: 'bg-[#FF0000]' },
                        { id: 'TIGO_PESA', label: t.financial.viaTigo, color: 'bg-[#003366]' },
                        { id: 'HALOPESA', label: t.financial.viaHalotel, color: 'bg-[#FF8C00]' },
                        { id: 'BANK_TRANSFER', label: t.financial.bankTransfer, color: 'bg-slate-700', span: true }
                      ].map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedProvider(p.id)}
                          className={`rounded-xl ${p.color} p-4 text-xs font-bold text-white shadow-md transition hover:scale-[1.02] active:scale-95 ${p.span ? 'col-span-2' : ''}`}
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        onClick={() => setShowPayment(false)}
                        className="col-span-2 mt-2 py-2 text-xs font-bold text-orange-900/60 uppercase hover:text-orange-900 transition"
                      >
                        {t.common.cancel}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-2xl bg-white/40 p-6 backdrop-blur-sm border border-white/40">
                      <div className="flex items-center justify-between mb-2">
                         <span className="text-[10px] font-black text-orange-900/40 uppercase tracking-widest">{selectedProvider.replace('_', ' ')}</span>
                         <button onClick={() => setSelectedProvider(null)} className="text-[10px] font-bold text-orange-900 hover:underline">{t.common.back}</button>
                      </div>

                      {selectedProvider === 'BANK_TRANSFER' ? (
                        <div className="space-y-3">
                           <p className="text-xs text-orange-900/60 font-medium leading-relaxed">
                              {t.financial.uploadReceipt}
                           </p>
                           <div className="overflow-hidden rounded-xl border-2 border-dashed border-orange-200 bg-white/50 p-4">
                              <Uploader
                                onUploadComplete={(files) => {
                                  if (files && files[0]) setReceiptDocId(files[0].uuid);
                                }}
                              />
                           </div>
                           {receiptDocId && <p className="text-[10px] text-emerald-600 font-bold">✓ {t.common.success}</p>}
                        </div>
                      ) : (
                        <input
                          type="tel"
                          placeholder={
                            selectedProvider === 'M-PESA' ? t.financial.mpesaNumber :
                            selectedProvider === 'AIRTEL_MONEY' ? t.financial.airtelNumber :
                            selectedProvider === 'TIGO_PESA' ? t.financial.tigoNumber :
                            t.financial.halopesaNumber
                          }
                          className="w-full rounded-xl border-none bg-white/80 px-4 py-4 text-slate-800 outline-none ring-1 ring-orange-200 focus:ring-2 focus:ring-emerald-500"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                        />
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={handlePay}
                          disabled={busy || (selectedProvider === 'BANK_TRANSFER' ? !receiptDocId : !phone)}
                          className="flex-1 rounded-xl bg-emerald-600 px-4 py-4 text-sm font-bold text-white shadow-md disabled:opacity-50"
                        >
                          {t.common.confirm}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setSelectedProvider(null); setPhone(""); setReceiptDocId(""); }}
                          disabled={busy}
                          className="rounded-xl bg-slate-400/20 px-4 py-4 text-sm font-bold text-slate-700 disabled:opacity-50"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-6 border-t border-orange-200/50 mt-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-800/60 uppercase">{t.financial.lastPayment}:</span>
                    <span className="text-sm font-bold text-orange-900">{t.common.currency} {myLastPayment.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Notifications & Documents */}
          <div className="lg:col-span-3 space-y-6">
             <div className="rounded-3xl bg-[#E0F2F1] p-6 shadow-sm border border-emerald-100 flex flex-col items-center justify-center text-center">
                <div className="relative">
                   <svg className="h-16 w-16 text-emerald-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                   </svg>
                   <span className="absolute top-0 right-0 h-6 w-6 rounded-full bg-rose-500 border-4 border-[#E0F2F1] text-[10px] font-bold text-white flex items-center justify-center">1</span>
                </div>
                <p className="mt-4 text-lg font-black text-emerald-900">1 {t.financial.newUpdate}</p>
             </div>

             <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">{t.cases.documents}</h3>
                <div className="space-y-4">
                   {myDocs.length > 0 ? myDocs.map((doc, i) => (
                      <div key={doc.id} className="flex items-center gap-3">
                         <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${i % 2 === 0 ? 'bg-rose-50 text-rose-500' : 'bg-blue-50 text-blue-500'}`}>
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                         </div>
                         <div className="overflow-hidden">
                            <p className="text-xs font-bold text-slate-700 truncate" title={doc.original_filename}>{doc.original_filename}</p>
                            <p className="text-[10px] text-slate-400">{t.financial.oneFile}</p>
                         </div>
                      </div>
                   )) : (
                     <p className="text-[10px] text-slate-400 italic">{t.financial.noRecentDocs}</p>
                   )}
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  // LAWYER PORTAL BILLING
  return (
    <div className="space-y-8 animate-rise pb-20">
      {/* Header Profile */}
      <div className="flex items-center gap-4 rounded-3xl bg-[#1A237E] p-6 shadow-lg border border-white/10">
        <div className="h-16 w-16 overflow-hidden rounded-xl border-2 border-ocean bg-white/10">
          <img
            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
            alt="Profile"
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">{user.role === 'ADMIN' ? t.common.admin : `${t.common.lawyer} ${user.email.split('@')[0]}`}</h2>
          <p className="text-sm font-medium text-ocean uppercase tracking-widest">{user.role === 'ADMIN' ? t.common.admin : t.common.lawyer}</p>
        </div>
        <div className="ml-auto opacity-20 hidden sm:block">
           <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
           </svg>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Tasks & Tracker (Hide Timer/Tasks for Admin) */}
        <div className="lg:col-span-4 space-y-6">
           {user?.role !== "ADMIN" && (
             <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                     <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{t.tabs.calendar}</h3>
                  </div>
                  <button className="text-slate-400">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" /></svg>
                  </button>
                </div>
                <div className="text-center py-2">
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{cases[0]?.title || t.financial.activeLegalMatter}</p>
                   <p className="text-4xl font-black text-slate-900 mt-1">{formatTime(elapsed)}</p>
                   <button
                      onClick={() => setTimerActive(!timerActive)}
                      className={`mt-4 w-full rounded-xl py-3 text-sm font-bold text-white shadow-md transition ${timerActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-900 hover:bg-indigo-950'}`}
                   >
                      {timerActive ? t.financial.stopTimer : t.financial.startTimer}
                   </button>

                   <div className="mt-6 flex flex-col items-center">
                      <p className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">{t.financial.billableHours}</p>
                      <div className="relative h-20 w-20">
                         <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                            <circle className="stroke-slate-100" strokeWidth="6" fill="transparent" r="16" cx="18" cy="18" />
                            <circle className="stroke-orange-500" strokeWidth="6" strokeDasharray={`${Math.min(100, (elapsed/28800)*100)}, 100`} strokeLinecap="round" fill="transparent" r="16" cx="18" cy="18" />
                         </svg>
                         <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-[10px] font-black text-slate-800">{Math.round(Math.min(100, (elapsed/28800)*100))}%</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>
           )}

           <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{t.tabs.clients}</h3>
                <span className="text-[10px] text-slate-400 font-bold">{t.common.status}</span>
              </div>
              <div className="space-y-3">
                 {clients.slice(0, 5).map(c => {
                    const hasUnpaid = unpaidOrders.some(o => String(o.client_id) === String(c.id));
                    return (
                       <div key={c.id} className="flex items-center justify-between text-xs border-b border-slate-50 pb-2">
                          <div className="flex items-center gap-2">
                             <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-bold">
                                {c.full_name?.[0]}
                             </div>
                             <span className="font-bold text-slate-700 truncate w-24">{c.full_name}</span>
                          </div>
                          <span className={`rounded-lg px-2 py-0.5 text-[8px] font-black uppercase tracking-widest ${hasUnpaid ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
                             {hasUnpaid ? t.cases.urgent : t.cases.active}
                          </span>
                       </div>
                    );
                 })}
              </div>
           </div>
        </div>

        {/* Middle/Main Column: Billing Summary */}
        <div className="lg:col-span-8 space-y-6">
           <div className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5">
              <div className="mb-8 flex items-center justify-between">
                 <div className="flex items-center gap-2">
                    <svg className="h-6 w-6 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-wider">{t.overview.title}</h3>
                 </div>
                 <div className="flex gap-2">
                    <div className="h-2 w-2 rounded-full bg-slate-200" />
                    <div className="h-2 w-2 rounded-full bg-slate-200" />
                    <div className="h-2 w-2 rounded-full bg-slate-200" />
                 </div>
              </div>

              <div className="grid gap-8 sm:grid-cols-3">
                 <div className="space-y-4">
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.overview.stats.pendingOrders}</p>
                       <p className="text-xl font-black text-slate-900 mt-1">{t.common.currency} {totalPending.toLocaleString()}</p>
                    </div>
                    <div className="h-24 w-full bg-slate-50 rounded-xl flex items-end gap-1 p-2">
                       {pendingBars.map((h, i) => (
                          <div key={i} className="flex-1 bg-indigo-500 rounded-t-sm" style={{ height: `${h}%` }} />
                       ))}
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.overview.stats.revenue}</p>
                       <p className="text-xl font-black text-slate-900 mt-1">{t.common.currency} {totalPaid.toLocaleString()}</p>
                    </div>
                    <div className="h-24 w-full bg-slate-50 rounded-xl flex items-end gap-1 p-2">
                       {paidBars.map((h, i) => (
                          <div key={i} className="flex-1 bg-emerald-500 rounded-t-sm" style={{ height: `${h}%` }} />
                       ))}
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.cases.urgent}</p>
                       <p className="text-xl font-black text-slate-900 mt-1">{t.common.currency} {totalPending.toLocaleString()}</p>
                    </div>
                    <div className="h-24 w-full flex items-center justify-center">
                       <div className="relative h-20 w-20">
                          <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                             <circle className="stroke-slate-100" strokeWidth="4" fill="transparent" r="16" cx="18" cy="18" />
                             <circle className="stroke-rose-500" strokeWidth="6" strokeDasharray="40, 100" strokeLinecap="round" fill="transparent" r="16" cx="18" cy="18" />
                          </svg>
                       </div>
                    </div>
                 </div>
              </div>

              <div className="mt-10 pt-8 border-t border-slate-100 grid grid-cols-3 gap-4 text-center">
                 <div>
                    <p className="text-xs font-bold text-slate-900">{t.common.currency} {totalPending.toLocaleString()}</p>
                    <p className="text-[9px] text-slate-400 uppercase font-bold mt-1">{t.financial.totalPending}</p>
                 </div>
                 <div>
                    <p className="text-xs font-bold text-slate-900">{t.common.currency} {totalPaid.toLocaleString()}</p>
                    <p className="text-[9px] text-slate-400 uppercase font-bold mt-1">{t.financial.totalPaid}</p>
                 </div>
                 <div>
                    <p className="text-xs font-bold text-slate-900">{t.common.currency} {(totalPending + totalPaid).toLocaleString()}</p>
                    <p className="text-[9px] text-slate-400 uppercase font-bold mt-1">{t.financial.netPortfolio}</p>
                 </div>
              </div>
           </div>

           <div className="grid gap-6 md:grid-cols-2">
              {user?.role !== "ADMIN" && (
                <div className="rounded-3xl bg-slate-100/50 p-6 border border-slate-200">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">{t.tabs.invoices} {t.common.create}</h3>
                  <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await onGetInvoice(orderId); }}>
                      <input
                        className="w-full rounded-2xl border-none bg-white px-5 py-4 text-sm text-slate-900 shadow-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500"
                        placeholder={t.tabs.orders + " ID"}
                        value={orderId}
                        onChange={(e) => setOrderId(e.target.value)}
                        required
                      />
                <button
                  className="w-full rounded-2xl bg-[#1A237E] py-4 text-sm font-bold text-white shadow-xl hover:bg-indigo-900 transition disabled:opacity-50"
                  disabled={busy}
                  onClick={async (e) => {
                    e.preventDefault();
                    if (!invoice) return;
                    const blob = await generateInvoicePDF(invoice, lang);
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `Invoice-${invoice.order_id}.pdf`;
                    link.click();
                  }}
                >
                  {t.common.view} / PDF
                </button>
                  </form>
                </div>
              )}

              <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 ${user?.role === "ADMIN" ? "col-span-2" : ""}`}>
                 <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">{t.overview.recentActivity}</h3>
                 <div className="space-y-4 max-h-[200px] overflow-auto pr-2">
                    {allOrders.slice(0, 10).map(o => (
                       <div key={o.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                          <div className="overflow-hidden">
                             <p className="text-xs font-bold text-slate-800 truncate">{t.tabs.orders} #{o.id}</p>
                             <p className="text-[9px] text-slate-400 uppercase font-black">{o.status}</p>
                          </div>
                          <p className="text-xs font-black text-slate-800 whitespace-nowrap">{t.common.currency} {Number(o.amount).toLocaleString()}</p>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

