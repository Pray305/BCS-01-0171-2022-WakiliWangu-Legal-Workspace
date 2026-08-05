import React, { useState, useMemo, useEffect } from "react";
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

const PaginationBar = ({ page, totalPages, onPage, t }) => {
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-white/40">
      <span>Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        <button
          className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          {t.common.back}
        </button>
        <button
          className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-30"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          {t.common.next}
        </button>
      </div>
    </div>
  );
};

export default function DocumentsDashboard({
  user,
  documents,
  busy,
  onListDocuments,
  onUpdateStatus,
  onStamp,
  onUploadDocument,
  documentDownloadUrl,
  clientProfile,
  lawyers = [],
  lang = "en",
  t,
  hasMore = false,
  onLoadMore = () => {},
  onRouteDocument,
  onAddDocumentMessage,
  onUpdateLawyerStatus
}) {
  const [clientId, setClientId] = useState(clientProfile?.id || "");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("inbox"); // 'inbox' or 'board'
  const [activeChatDoc, setActiveChatDoc] = useState(null);
  const [chatMessage, setChatMessage] = useState("");

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [requiresStamp, setRequiresStamp] = useState(false);
  const [recipientId, setRecipientId] = useState("");
  const [dragOverCol, setDragOverCol] = useState(null);

  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const isLawyer = user?.role === "LAWYER";
  const isAdmin = user?.role === "ADMIN";
  const isClient = user?.role === "CLIENT";

  const [availability, setAvailability] = useState(user?.availability_status || "Available");

  const handleStatusChange = async (newStatus) => {
    setAvailability(newStatus);
    if (onUpdateLawyerStatus) {
      await onUpdateLawyerStatus(user.id, newStatus);
    }
  };

  const handleSendMessage = async (docId) => {
    if (!chatMessage.trim()) return;
    if (onAddDocumentMessage) {
      await onAddDocumentMessage(docId, chatMessage);
      setChatMessage("");
    }
  };

  const handleRouteDocument = async (docId, lawyerId) => {
    if (onRouteDocument) {
      await onRouteDocument(docId, lawyerId);
      alert(t.notices.docRoutedSuccess);
    }
  };

  const handleDragStart = (e, docId) => {
    e.dataTransfer.setData("docId", docId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    setDragOverCol(colId);
  };

  const handleDrop = async (e, newStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    const docId = e.dataTransfer.getData("docId");
    if (docId && onUpdateStatus) {
      const doc = documents.find(d => d.id === docId);
      if (doc) {
        const isSameBucket = (newStatus === 'PENDING' && (doc.status === 'PENDING' || doc.status === 'SUBMITTED')) || doc.status === newStatus;
        if (!isSameBucket) {
          await onUpdateStatus(docId, newStatus);
        }
      }
    }
  };

  const handleUploadComplete = async (files) => {
    if (!files || files.length === 0) return;

    const targetId = isClient ? (clientProfile?.id || user?.uid) : clientId;
    if (!targetId) {
      alert(t.errors.selectClientFirst);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      for (const file of files) {
        await onUploadDocument(targetId, file, requiresStamp, null, (p) => {
          setUploadProgress(p);
        }, recipientId || null);
      }
      // Reset after success
      setRequiresStamp(false);
      setRecipientId("");
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  useEffect(() => {
    if (clientProfile?.id) {
      const targetId = clientProfile.id;
      setClientId(targetId);
      // Always fetch to ensure we have the latest records,
      // avoiding stale data issues when switching back to the vault
      onListDocuments(targetId);
    } else if (isStaff) {
      onListDocuments();
    }
  }, [clientProfile?.id, isStaff]);

  // Only auto-switch to RETURNED once to avoid overriding user filter choices
  const [hasAutoFiltered, setHasAutoFiltered] = useState(false);
  useEffect(() => {
    if (isClient && documents.some(d => d.status === 'RETURNED') && !hasAutoFiltered) {
      setStatusFilter("RETURNED");
      setHasAutoFiltered(true);
    }
  }, [documents.length, isClient, hasAutoFiltered]);

  const filtered = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    let data = Array.isArray(documents) ? documents : [];

    // Filter by status if selected
    if (statusFilter !== "ALL") {
      data = data.filter(d => d.status === statusFilter);
    }

    const base = q ? data.filter((d) => `${d.id} ${d.original_filename || ""}`.toLowerCase().includes(q)) : data;
    const sorted = [...base];
    if (sortBy === "name_asc") sorted.sort((a, b) => (a.original_filename || "").localeCompare(b.original_filename || ""));
    if (sortBy === "name_desc") sorted.sort((a, b) => (b.original_filename || "").localeCompare(a.original_filename || ""));
    if (sortBy === "oldest") sorted.sort((a, b) => (a.id || 0) - (b.id || 0));
    if (sortBy === "newest") sorted.sort((a, b) => (b.id || 0) - (a.id || 0));
    return sorted;
  }, [documents, query, sortBy, isClient]);

  return (
    <div className="space-y-6 animate-rise">
      <div className={isStaff ? "grid gap-6 lg:grid-cols-[380px_1fr]" : "space-y-6"}>
        {/* Sidebar: Target ID (Staff Only) */}
        {isStaff && (
          <div className="space-y-6">
            <Surface title={t.documents.vaultAccess}>
              <form
                className="space-y-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onListDocuments(clientId);
                }}
              >
                <div>
                  <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">{t.documents.targetId}</label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder="Enter ID"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      required
                    />
                    <button className="rounded-xl bg-white/10 px-4 py-2 text-white hover:bg-white/20 transition">
                      {t.documents.load}
                    </button>
                  </div>
                </div>
              </form>
            </Surface>

            {!isAdmin && (
              <Surface title={t.documents.uploadFile}>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="require-stamp-sidebar"
                      checked={requiresStamp}
                      onChange={(e) => setRequiresStamp(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-white/5 text-mint focus:ring-mint"
                    />
                    <label htmlFor="require-stamp-sidebar" className="text-xs text-white/60">
                      {t.documents.requireStamp}
                    </label>
                  </div>

                  <div className="uploader-sidebar-wrapper">
                    <Uploader
                      onUploadComplete={handleUploadComplete}
                      ctxName="dashboard-sidebar"
                    />
                    {isUploading && (
                      <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-mint transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </Surface>
            )}
          </div>
        )}

        {/* Main: Document List */}
        <div className="space-y-6">
          {isStaff && (
            <div className="flex items-center justify-between rounded-2xl bg-white/5 p-2 ring-1 ring-white/10">
              <div className="flex gap-1">
                <button
                  onClick={() => setViewMode("inbox")}
                  className={`rounded-xl px-6 py-2 text-xs font-bold uppercase tracking-widest transition ${viewMode === 'inbox' ? 'bg-mint text-ink' : 'text-white/40 hover:bg-white/5'}`}
                >
                  {t.documents.inbox}
                </button>
                <button
                  onClick={() => setViewMode("board")}
                  className={`rounded-xl px-6 py-2 text-xs font-bold uppercase tracking-widest transition ${viewMode === 'board' ? 'bg-mint text-ink' : 'text-white/40 hover:bg-white/5'}`}
                >
                  {t.documents.board}
                </button>
              </div>

              <div className="flex items-center gap-3 pr-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">{t.documents.availability}:</span>
                <select
                  value={availability}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className={`rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-widest outline-none focus:ring-1 focus:ring-mint ${
                    availability === 'Available' ? 'text-emerald-400' :
                    availability === 'Busy' ? 'text-amber-400' :
                    availability === 'In Court' ? 'text-purple-400' : 'text-white/40'
                  }`}
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="In Court">In Court</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
            </div>
          )}

          {viewMode === "inbox" ? (
            <Surface
              title={isClient && statusFilter === 'RETURNED' ? t.documents.actionRequired : t.documents.title}
              aside={
                <div className="flex flex-wrap items-center justify-end gap-4">
                  {isClient && (
                    <div className="flex flex-wrap items-center gap-4">
                      {/* Recipient Selection */}
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                          Send to:
                        </label>
                        <select
                          value={recipientId}
                          onChange={(e) => setRecipientId(e.target.value)}
                          className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white outline-none focus:ring-1 focus:ring-mint"
                        >
                          <option value="">General Vault</option>
                          {lawyers.map(l => (
                            <option key={l.id} value={l.id}>
                              Adv. {l.full_name || l.email}
                            </option>
                          ))}
                        </select>
                      </div>

                       <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="require-stamp-main"
                          checked={requiresStamp}
                          onChange={(e) => setRequiresStamp(e.target.checked)}
                          className="h-4 w-4 rounded border-white/10 bg-white/5 text-mint focus:ring-mint"
                        />
                        <label htmlFor="require-stamp-main" className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                          {t.documents.stampRequired}
                        </label>
                      </div>
                      <Uploader
                        onUploadComplete={handleUploadComplete}
                        ctxName="dashboard-main"
                      />
                      {isUploading && (
                        <div className="flex items-center gap-2 text-[10px] text-mint font-bold uppercase">
                          <span>{uploadProgress}%</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => onListDocuments(clientId)}
                      className="group flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-white/40 transition hover:bg-white/10 hover:text-white"
                      title="Refresh documents"
                      disabled={busy}
                    >
                      <svg className={`h-4 w-4 ${busy ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                <span className="text-xs text-white/40">{filtered.length} {t.documents.objects}</span>
              </div>
            </div>
          }
        >
          {isStaff && (
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-emerald-500/10 p-4 ring-1 ring-emerald-500/20 transition hover:bg-emerald-500/15">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Signed (Stamped)</p>
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <p className="mt-1 text-3xl font-serif text-white">{documents.filter(d => d.status === 'STAMPED').length}</p>
                <p className="text-[10px] text-white/30 mt-1 uppercase">Official digital seals applied</p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-4 ring-1 ring-amber-500/20 transition hover:bg-amber-500/15">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">Unsigned (Pending)</p>
                  <div className="h-2 w-2 rounded-full bg-amber-500" />
                </div>
                <p className="mt-1 text-3xl font-serif text-white">{documents.filter(d => d.requires_stamp && d.status !== 'STAMPED').length}</p>
                <p className="text-[10px] text-white/30 mt-1 uppercase">Awaiting lawyer signature</p>
              </div>
            </div>
          )}

          <div className="mb-6 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <input
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pl-10 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder={t.documents.filter}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <svg className="absolute left-3 top-3 h-4 w-4 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <select
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint min-w-[140px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="VERIFIED">Verified</option>
              <option value="STAMPED">Stamped</option>
              <option value="APPROVED">Approved</option>
              <option value="RETURNED">Returned</option>
            </select>
            <select
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint min-w-[140px]"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name_asc">Name A-Z</option>
              <option value="name_desc">Name Z-A</option>
            </select>
          </div>

          <div className="grid gap-3 overflow-auto">
            {filtered.map((d) => (
              <div
                key={d.id}
                className="group flex flex-col gap-4 rounded-xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/10 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className={`relative flex h-12 w-12 items-center justify-center rounded-lg overflow-hidden ${d.status === 'STAMPED' ? 'bg-transparent' : 'bg-mint/10 text-mint'}`}>
                    {d.status === 'STAMPED' ? (
                      <img
                        src="/stamp.png"
                        alt="WakiliWangu Official Stamp"
                        className="h-full w-full object-contain rotate-[-15deg] drop-shadow-md"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "https://cdn-icons-png.flaticon.com/512/9356/9356230.png"; // Fallback if image not found
                        }}
                      />
                    ) : (
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedDoc(d);
                          if (!d.is_read && d.sender_id !== user.id) {
                            onUpdateStatus(d.id, d.status, { is_read: true });
                          }
                        }}
                        className="truncate font-medium text-white group-hover:text-mint transition text-left"
                      >
                        {d.original_filename}
                        {!d.is_read && d.sender_id !== user.id && (
                          <span className="ml-2 inline-block h-2 w-2 rounded-full bg-mint animate-pulse" />
                        )}
                      </button>
                      {d.requires_stamp && d.status !== 'STAMPED' && (
                        <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-amber-500 ring-1 ring-amber-500/20">{t.documents.stampRequired}</span>
                      )}
                      {d.status && (
                        <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                          d.status === 'STAMPED' ? 'bg-purple-500 text-white' :
                          d.status === 'VERIFIED' ? 'bg-ocean text-white' :
                          d.status === 'RETURNED' ? 'bg-red-500 text-white' :
                          'bg-white/10 text-white/40'
                        }`}>
                          {d.status}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-white/30 uppercase tracking-widest mt-0.5 truncate">
                      {isStaff && !clientId ? `Client: ${d.client_id} • ` : ''}ID: {d.id} • {d.stamp_serial ? `Stamp Serial: ${d.stamp_serial}` : 'Secure Vault Object'}
                    </p>
                    {d.status === 'RETURNED' && d.return_reason && (
                      <div className="mt-2 rounded-lg bg-red-500/10 p-2 border border-red-500/20">
                        <p className="text-[10px] font-bold text-red-400 uppercase tracking-tight">{t.documents.correction}:</p>
                        <p className="text-xs text-red-300/80 italic">{d.return_reason}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* LAWYER/STAFF CONTROLS - STRONGLY RESTRICTED */}
                  {isLawyer && d.status !== 'STAMPED' && d.status !== 'APPROVED' && d.status !== 'RETURNED' && (
                    <>
                      {/* Send Back / Reject */}
                      <button
                        onClick={() => {
                          const reason = prompt(t.cases.reasonPrompt);
                          if (reason) onUpdateStatus(d.id, 'RETURNED', { return_reason: reason });
                        }}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-red-500 transition hover:bg-red-500/20"
                        title="Return document to client for corrections"
                      >
                        {t.documents.sendBack}
                      </button>

                      {/* Admin/Lawyer can verify payment */}
                      {d.status !== 'VERIFIED' && (
                        <button
                          onClick={() => onUpdateStatus(d.id, 'VERIFIED')}
                          className="rounded-lg border border-ocean/30 bg-ocean/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-ocean transition hover:bg-ocean/20"
                          title="Verify document and payment"
                        >
                          {t.documents.verifyPayment}
                        </button>
                      )}

                      {/* ONLY LAWYER can Apply Stamp or Release Approved Doc */}
                      {isStaff && d.status === 'VERIFIED' && (
                        <div className="flex gap-2">
                          <select
                            onChange={(e) => handleRouteDocument(d.id, e.target.value)}
                            className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-white/60 outline-none focus:ring-1 focus:ring-mint"
                            defaultValue=""
                          >
                            <option value="" disabled>{t.documents.routing}</option>
                            {lawyers.filter(l => l.id !== user.id).map(l => (
                              <option key={l.id} value={l.id}>{l.full_name}</option>
                            ))}
                          </select>

                          {d.requires_stamp ? (
                            <button
                              onClick={() => {
                                if (window.confirm(t.documents.confirmStamp)) {
                                  onStamp(d.id);
                                }
                              }}
                              className="rounded-lg bg-purple-500 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white shadow-[0_0_15px_rgba(168,85,247,0.4)] transition hover:scale-105 active:scale-95"
                            >
                              {t.documents.applyStamp}
                            </button>
                          ) : (
                            <button
                              onClick={() => onUpdateStatus(d.id, 'APPROVED')}
                              className="rounded-lg bg-mint px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-ink transition hover:scale-105 active:scale-95"
                            >
                              {t.documents.release}
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* Download Action - Available for Everyone if status allows */}
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-white/20 transition hover:bg-mint/20 hover:text-mint"
                    title={t.common.download}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-20 text-center">
                <p className="text-white/20">{t.common.noData}</p>
              </div>
            )}
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center border-t border-white/5 pt-6">
              <button
                onClick={onLoadMore}
                disabled={busy}
                className="rounded-xl border border-white/10 bg-white/5 px-8 py-3 text-sm font-bold text-white transition hover:bg-white/10 hover:border-mint/50 disabled:opacity-50"
              >
                {busy ? t.common.loading : t.common.loadMore || "Load More"}
              </button>
            </div>
          )}

          {/* Document Preview Modal with Stamp Overlay */}
          {activeChatDoc && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/90 p-4 backdrop-blur-md animate-fade-in">
              <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-ink/90 ring-1 ring-white/10 shadow-2xl animate-rise">
                <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                   <div>
                    <h3 className="text-sm font-bold text-white">{t.documents.chat}: {activeChatDoc.original_filename}</h3>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">{activeChatDoc.tracking_no}</p>
                   </div>
                   <button onClick={() => setActiveChatDoc(null)} className="text-white/40 hover:text-white">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                   </button>
                </div>
                <div className="h-96 overflow-y-auto p-6 space-y-4">
                  {(activeChatDoc.internal_chat || []).map((msg) => (
                    <div key={msg.id} className={`flex flex-col ${msg.sender_id === user.id ? 'items-end' : 'items-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs ${msg.sender_id === user.id ? 'bg-mint text-ink' : 'bg-white/10 text-white'}`}>
                        {msg.text}
                      </div>
                      <span className="mt-1 text-[8px] text-white/20 uppercase tracking-tighter">
                        {msg.sender_name} • {new Date(msg.at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                  {(activeChatDoc.internal_chat || []).length === 0 && (
                    <div className="flex h-full items-center justify-center text-white/20 text-[10px] uppercase font-bold">
                      No internal messages yet
                    </div>
                  )}
                </div>
                <div className="border-t border-white/10 p-4">
                  <div className="flex gap-2">
                    <input
                      className="flex-1 rounded-xl bg-white/5 px-4 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-mint"
                      placeholder="Type internal note..."
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(activeChatDoc.id)}
                    />
                    <button
                      onClick={() => handleSendMessage(activeChatDoc.id)}
                      className="rounded-xl bg-mint px-4 py-2 text-ink"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedDoc && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-md animate-fade-in">
              <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl animate-rise">
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                  <div>
                    <h3 className="text-lg font-bold text-ink">{selectedDoc.original_filename}</h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      {selectedDoc.status === 'STAMPED' ? t.documents.downloadStamped : t.documents.pdfView}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedDoc(null)}
                    className="rounded-full bg-slate-200 p-2 text-slate-500 hover:bg-slate-300 transition"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>

                {/* Document Body with Stamp */}
                <div className="relative aspect-[1/1.4] w-full overflow-y-auto bg-slate-100 p-8 sm:p-12">
                  {/* Mock Document Content */}
                  <div className="relative mx-auto min-h-full max-w-2xl bg-white p-10 shadow-sm ring-1 ring-slate-200">
                    {/* STAMP OVERLAY - NOW RELATIVE TO PAPER */}
                    {selectedDoc.status === 'STAMPED' && (
                      <div className="absolute right-8 top-8 z-10 w-32 sm:w-40 animate-bounce-subtle pointer-events-none">
                        <div className="relative">
                          <img
                            src="/stamp.png"
                            alt="WakiliWangu Official Stamp"
                            className="w-full rotate-[-15deg] drop-shadow-lg opacity-90"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = "https://cdn-icons-png.flaticon.com/512/9356/9356230.png";
                            }}
                          />
                          <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
                            <div className="rounded-full bg-blue-50/90 px-2 py-0.5 text-[7px] font-bold text-blue-800 shadow-sm ring-1 ring-blue-200/50 whitespace-nowrap">
                              SERIAL: {selectedDoc.stamp_serial}
                            </div>
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + '/verify/' + selectedDoc.stamp_serial)}`}
                              alt="Verification QR"
                              className="h-12 w-12 rounded bg-white p-1 shadow-sm ring-1 ring-slate-200"
                            />
                            <p className="text-[6px] font-bold text-slate-400 uppercase tracking-tighter">Public Verification</p>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="space-y-6 opacity-20">
                      <div className="h-8 w-1/3 bg-slate-200" />
                      <div className="space-y-2">
                        <div className="h-4 w-full bg-slate-100" />
                        <div className="h-4 w-full bg-slate-100" />
                        <div className="h-4 w-3/4 bg-slate-100" />
                      </div>
                      <div className="h-40 w-full rounded bg-slate-50" />
                      <div className="space-y-2">
                        <div className="h-4 w-full bg-slate-100" />
                        <div className="h-4 w-5/6 bg-slate-100" />
                      </div>
                    </div>

                    {/* Information Overlay */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center">
                      <svg className="mb-4 h-16 w-16 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-sm font-medium text-slate-400">{t.documents.pdfView}</p>
                      <a
                        href={selectedDoc.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`mt-6 rounded-xl px-8 py-4 text-sm font-bold shadow-xl transition hover:scale-105 active:scale-95 flex items-center gap-2 ${
                          selectedDoc.status === 'STAMPED'
                          ? 'bg-purple-600 text-white'
                          : 'bg-ink text-white'
                        }`}
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        {selectedDoc.status === 'STAMPED' ? t.documents.downloadStamped : t.documents.downloadOriginal}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Surface>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {[
              { id: 'PENDING', label: 'New Arrivals', color: 'blue' },
              { id: 'VERIFIED', label: 'In Review', color: 'amber' },
              { id: 'STAMPED', label: 'Stamped', color: 'purple' },
              { id: 'RETURNED', label: 'Returned', color: 'red' }
            ].map(col => (
              <div key={col.id} className="flex flex-col gap-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] text-${col.color}-400`}>
                    {col.label}
                  </h3>
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/40">
                    {documents.filter(d => d.status === col.id || (col.id === 'PENDING' && d.status === 'SUBMITTED')).length}
                  </span>
                </div>

                <div
                  onDragOver={(e) => handleDragOver(e, col.id)}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={(e) => handleDrop(e, col.id)}
                  className={`flex min-h-[500px] flex-col gap-3 rounded-2xl p-3 ring-1 transition-all duration-200 ${
                    dragOverCol === col.id ? 'bg-mint/10 ring-mint/50 scale-[1.01]' : 'bg-white/5 ring-white/10'
                  }`}
                >
                  {documents
                    .filter(d => d.status === col.id || (col.id === 'PENDING' && d.status === 'SUBMITTED'))
                    .map(d => (
                      <div
                        key={d.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, d.id)}
                        className="group relative rounded-xl bg-ink/40 p-4 ring-1 ring-white/10 transition hover:ring-mint/30 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white group-hover:text-mint">{d.original_filename}</p>
                            <p className="mt-1 text-[9px] text-white/30 uppercase tracking-widest">{d.tracking_no || d.id}</p>
                          </div>
                          <button
                            onClick={() => setSelectedDoc(d)}
                            className="rounded-lg bg-white/5 p-1.5 text-white/40 hover:bg-white/10 hover:text-white"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                           <div className="flex -space-x-2">
                             <div className="h-5 w-5 rounded-full bg-mint/20 ring-2 ring-ink flex items-center justify-center">
                                <span className="text-[8px] font-bold text-mint">
                                  {d.sender_id?.substring(0, 1).toUpperCase()}
                                </span>
                             </div>
                           </div>
                           <div className="flex gap-1">
                              <button
                                onClick={() => setActiveChatDoc(d)}
                                className="rounded-lg bg-white/5 p-1.5 text-white/20 hover:text-ocean"
                                title={t.documents.chat}
                              >
                                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                              </button>
                           </div>
                        </div>
                      </div>
                    ))}

                  {documents.filter(d => d.status === col.id || (col.id === 'PENDING' && d.status === 'SUBMITTED')).length === 0 && (
                    <div className="flex flex-1 items-center justify-center p-8 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/10">Empty Stage</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
  );
}
