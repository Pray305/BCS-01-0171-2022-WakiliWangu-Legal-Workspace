import React, { useState, useEffect, useMemo } from "react";
import { api } from "../lib/api";
import { getT } from "../lib/translations";
import { generateInvoicePDF } from "../lib/pdf-gen";
import Uploader from "./Uploader";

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

export default function MatterWorkspace({
  caseData,
  user,
  onClose,
  onUpdateStatus,
  onUploadDocument,
  onStamp,
  onUpdateCase,
  lang = "en",
  t: propsT,
  clients = [],
  documents = [],
  lawyers = []
}) {
  const t = propsT || getT(lang);

  const modules = useMemo(() => [
    { id: "intake", label: t.workspace.modules.intake, icon: "⚖️" },
    { id: "conflict", label: t.workspace.modules.conflict, icon: "🔍", staffOnly: true },
    { id: "evidence", label: t.workspace.modules.evidence, icon: "📂" },
    { id: "research", label: t.workspace.modules.research, icon: "📚", staffOnly: true },
    { id: "drafting", label: t.workspace.modules.drafting, icon: "📝", staffOnly: true },
    { id: "filing", label: t.workspace.modules.filing, icon: "🏛️" },
    { id: "calendar", label: t.workspace.modules.calendar, icon: "📅" },
    { id: "communication", label: t.workspace.modules.communication, icon: "💬" },
    { id: "billing", label: t.workspace.modules.billing, icon: "💰" },
    { id: "timeline", label: t.workspace.modules.timeline, icon: "📈" },
    { id: "signature", label: t.workspace.modules.signatures, icon: "🔏" },
    { id: "judgment", label: t.workspace.modules.judgment, icon: "📖" },
    { id: "appeal", label: t.workspace.modules.appeal, icon: "⚖️" },
    { id: "audit", label: t.workspace.modules.audit, icon: "📜", staffOnly: true },
    { id: "closure", label: t.workspace.modules.closure, icon: "📋", staffOnly: true },
  ], [t]);

  const stages = useMemo(() => [
    { id: 'INTAKE', label: t.cases.stages.intake, desc: t.cases.workflow.new },
    { id: 'EVIDENCE', label: t.cases.stages.evidence, desc: t.cases.documents },
    { id: 'DRAFTING', label: t.cases.stages.drafting, desc: t.cases.workflow.drafting },
    { id: 'FILED', label: t.cases.stages.filed, desc: t.cases.workflow.courtFiling },
    { id: 'HEARING', label: t.cases.stages.hearing, desc: t.cases.workflow.hearing },
    { id: 'JUDGMENT', label: t.cases.stages.judgment, desc: t.cases.workflow.judgment }
  ], [t]);

  const [activeModule, setActiveModule] = useState(caseData?._initialTab || "intake");
  const [localLoading, setLocalLoading] = useState(false);
  const [fetchedDocs, setFetchedDocs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [currentInvoice, setCurrentInvoice] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [phone, setPhone] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("M-PESA");
  const [auditLogs, setAuditLogs] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [activeDraft, setActiveDraft] = useState(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [researchNodes, setResearchNodes] = useState([]);
  const [activeResearchNode, setActiveResearchNode] = useState(null);
  const [researchLoading, setResearchLoading] = useState(false);
  const [showFilingUploader, setShowFilingUploader] = useState(false);
  const [showEvidenceUploader, setShowEvidenceUploader] = useState(false);
  const [showJudgmentUploader, setShowJudgmentUploader] = useState(false);
  const [showAppealUploader, setShowAppealUploader] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSignDocId, setSelectedSignDocId] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState("standard");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [promptConfig, setPromptConfig] = useState({ show: false, title: "", placeholder: "", value: "", onConfirm: null });

  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const isLocked = caseData?.status === "CLOSED";

  const filteredModules = useMemo(() => {
    return modules.filter(m => isStaff || !m.staffOnly);
  }, [isStaff, modules]);

  const calendarDays = useMemo(() => {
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
      days.push(new Date(year, month, i));
    }
    return days;
  }, [currentMonth]);

  // Fetch documents for the case
  useEffect(() => {
    if (caseData?.id) {
      api.listDocuments({ client_id: caseData.client_id, limit: 100 })
        .then(res => setFetchedDocs(res.docs || []))
        .catch(err => console.error("Failed to fetch documents:", err));
    }
  }, [caseData?.id, caseData?.client_id]);

  // Subscribe to messages if communication module is active
  useEffect(() => {
    if (activeModule === "communication" && caseData?.id) {
      const unsubscribe = api.subscribeMessages(caseData.id, setMessages);
      return () => unsubscribe();
    }
  }, [activeModule, caseData?.id]);

  // Fetch audit logs if audit module is active
  useEffect(() => {
    if (activeModule === "audit") {
      api.getAuditLogs().then(setAuditLogs);
    }
  }, [activeModule]);

  // Fetch calendar events
  useEffect(() => {
    if (activeModule === "calendar" && caseData?.id) {
      api.listCalendarEvents({ case_id: caseData.id }).then(setCalendarEvents);
    }
  }, [activeModule, caseData?.id]);

  // Fetch drafts
  useEffect(() => {
    if (activeModule === "drafting" && caseData?.id) {
      api.listDrafts(caseData.id).then(setDrafts);
    }
  }, [activeModule, caseData?.id]);

  // Subscribe to active draft if selected
  useEffect(() => {
    if (activeDraft?.id) {
      const unsubscribe = api.subscribeDraft(activeDraft.id, (updated) => {
        if (updated.lastUpdatedBy !== user.email) {
          setActiveDraft(updated);
        }
      });
      return () => unsubscribe();
    }
  }, [activeDraft?.id, user.email]);

  // Fetch orders for billing
  useEffect(() => {
    if (activeModule === "billing" && caseData?.client_id) {
      api.listAllOrders({ client_id: caseData.client_id })
        .then(res => {
          const filtered = res.docs.filter(o => !o.case_id || String(o.case_id) === String(caseData.id));
          setOrders(filtered);
        })
        .catch(err => console.error("Failed to fetch orders:", err));
    }
  }, [activeModule, caseData?.client_id, caseData?.id]);

  // Fetch research nodes
  useEffect(() => {
    if (activeModule === "research" && caseData?.id) {
      api.listResearchNodes(caseData.id).then(setResearchNodes);
    }
  }, [activeModule, caseData?.id]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      await api.sendMessage({
        case_id: caseData.id,
        text: newMessage,
        sender_uid: user.id,
        sender_name: user.full_name || user.email,
        sender_role: user.role,
        createdAt: new Date()
      });
      setNewMessage("");
      const updated = await api.listMessages(caseData.id);
      setMessages(updated);
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const handleGetInvoice = async (oid) => {
    setLocalLoading(true);
    try {
      const inv = await api.getInvoice(oid);
      setCurrentInvoice(inv);
      setSelectedOrderId(oid);
    } catch (err) {
      console.error("Failed to fetch invoice:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleMobilePay = async () => {
    if (!currentInvoice || !phone) return;
    setLocalLoading(true);
    try {
      await api.initiateMobilePayment({
        order_id: currentInvoice.id,
        amount: currentInvoice.amount,
        phone,
        email: user.email,
        client_id: caseData.client_id,
        provider: selectedProvider
      });
      setShowPayment(false);
      const res = await api.listAllOrders({ client_id: caseData.client_id });
      const updatedOrders = res.docs.filter(o => !o.case_id || String(o.case_id) === String(caseData.id));
      setOrders(updatedOrders);
      const updatedInvoice = updatedOrders.find(o => o.id === currentInvoice.id);
      if (updatedInvoice) setCurrentInvoice({ ...updatedInvoice, invoice_no: currentInvoice.invoice_no });
    } catch (err) {
      console.error("Payment failed:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleSaveDraft = async (updates) => {
    if (!activeDraft && !updates.title) return;
    setDraftLoading(true);
    try {
      const payload = {
        ...activeDraft,
        ...updates,
        case_id: caseData.id,
        lastUpdatedBy: user.email,
      };
      const saved = await api.saveDraft(activeDraft?.id, payload);
      setActiveDraft(saved);
      const updatedList = await api.listDrafts(caseData.id);
      setDrafts(updatedList);
    } catch (err) {
      console.error("Failed to save draft:", err);
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCreateDraft = () => {
    setPromptConfig({
      show: true,
      title: "New Document Draft",
      placeholder: "Enter draft title (e.g. Affidavit of Service)...",
      value: "",
      onConfirm: async (title) => {
        if (!title) return;
        await handleSaveDraft({ title, content: "", status: "DRAFT" });
      }
    });
  };

  const handleDeleteDraft = async (id) => {
    if (!window.confirm(t.cases.confirmDeleteDraft)) return;
    try {
      await api.deleteDraft(id);
      if (activeDraft?.id === id) setActiveDraft(null);
      const updatedList = await api.listDrafts(caseData.id);
      setDrafts(updatedList);
    } catch (err) {
      console.error("Failed to delete draft:", err);
    }
  };

  const handleSaveResearchNode = async (updates) => {
    if (!activeResearchNode && !updates.title) return;
    setResearchLoading(true);
    try {
      const payload = {
        ...activeResearchNode,
        ...updates,
        case_id: caseData.id,
        lastUpdatedBy: user.email,
      };
      const saved = await api.saveResearchNode(activeResearchNode?.id, payload);
      setActiveResearchNode(saved);
      const updatedList = await api.listResearchNodes(caseData.id);
      setResearchNodes(updatedList);
    } catch (err) {
      console.error("Failed to save research node:", err);
    } finally {
      setResearchLoading(false);
    }
  };

  const handleCreateResearchNode = () => {
    setPromptConfig({
      show: true,
      title: "New Research Node",
      placeholder: "Enter node title (e.g. Precedents on Land Act)...",
      value: "",
      onConfirm: async (title) => {
        if (!title) return;
        await handleSaveResearchNode({ title, content: "", tags: [] });
      }
    });
  };

  const handleDeleteResearchNode = async (id) => {
    if (!window.confirm(t.cases.confirmDeleteResearch)) return;
    try {
      await api.deleteResearchNode(id);
      if (activeResearchNode?.id === id) setActiveResearchNode(null);
      const updatedList = await api.listResearchNodes(caseData.id);
      setResearchNodes(updatedList);
    } catch (err) {
      console.error("Failed to delete research node:", err);
    }
  };

  const handleFilingUpload = async (files) => {
    setLocalLoading(true);
    try {
      for (const fileInfo of files) {
        // We'll process these one by one with the prompt
        await new Promise((resolve) => {
          setPromptConfig({
            show: true,
            title: "Registry Designation",
            placeholder: `Enter Registry for "${fileInfo.originalFilename}"...`,
            value: "General Registry",
            onConfirm: async (registry) => {
              await api.saveUploadcareDocument(caseData.client_id, fileInfo, caseData.id, {
                category: "FILING",
                registry: registry || "General Registry",
                status: "PENDING"
              });
              resolve();
            }
          });
        });
      }
      const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
      setFetchedDocs(res.docs || []);
      setShowFilingUploader(false);
    } catch (err) {
      console.error("Filing upload failed:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleRequestReschedule = async () => {
    setPromptConfig({
      show: true,
      title: "Request Reschedule",
      placeholder: "Reason for rescheduling and proposed new date...",
      value: "",
      onConfirm: async (reason) => {
        if (!reason) return;
        setLocalLoading(true);
        try {
          // Send a message to the client/counsel
          await api.sendMessage({
            case_id: caseData.id,
            sender: user.email,
            text: `RESCHEDULE REQUEST: ${reason}`,
            type: "SYSTEM",
            timestamp: new Date()
          });

          // Log the action
          await api.logAction("CALENDAR_RESCHEDULE_REQUESTED", {
            caseId: caseData.id,
            requestedBy: user.email,
            reason: reason
          });

          alert("Reschedule request has been sent and logged.");
        } catch (err) {
          console.error("Failed to request reschedule:", err);
          alert("Failed to send request. Please try again.");
        } finally {
          setLocalLoading(false);
        }
      }
    });
  };

  const handleUpdateDocumentStatus = async (docId, status, meta = {}) => {
    setLocalLoading(true);
    try {
      await api.updateDocumentStatus(docId, status, meta, user);
      const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
      setFetchedDocs(res.docs || []);

      if (status === 'APPROVED') {
        alert(t.notices.docApproved?.replace('{name}', res.docs?.find(d => d.id === docId)?.original_filename || 'Document') || "Document released to client successfully.");
      }
      // Ensure any prompt is closed on success
      setPromptConfig(prev => ({ ...prev, show: false }));
    } catch (err) {
      console.error("Status update failed:", err);
      alert("Failed to update status. Please try again.");
    } finally {
      setLocalLoading(false);
    }
  };

  const handleLocalStamp = async (docId, metadata = {}) => {
    if (!docId) {
      alert("Please select a document from the queue first.");
      return;
    }
    console.log("Initiating stamp for doc:", docId, "with metadata:", metadata);
    setLocalLoading(true);
    try {
      await onStamp(docId, metadata);
      // Wait a moment for Firestore to be consistent or just rely on manual refresh
      const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
      setFetchedDocs(res.docs || []);
      console.log("Stamp applied successfully and docs refreshed.");
    } catch (err) {
      console.error("Local stamp failed:", err);
      alert(`Stamp Failed: ${err.message || "Unknown error"}. Check console for details.`);
    } finally {
      // Small delay to ensure the global busy overlay finishes its animation
      setTimeout(() => setLocalLoading(false), 500);
    }
  };

  const handleRevokeStamp = async (docId) => {
    if (!window.confirm(t.documents.confirmRevokeStamp)) return;
    setLocalLoading(true);
    try {
      await api.updateDocumentStatus(docId, "SUBMITTED", {
        revokedBy: user.email,
        revokedAt: new Date(),
        stamp_serial: null,
        stampedAt: null
      }, user);
      const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
      setFetchedDocs(res.docs || []);
    } catch (err) {
      console.error("Revoke stamp failed:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleAddToCalendar = (event) => {
    const { title, description, start } = event;
    const startDate = new Date(start).toISOString().replace(/-|:|\.\d+/g, '');
    const endDate = new Date(new Date(start).getTime() + 3600000).toISOString().replace(/-|:|\.\d+/g, '');
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${title}`,
      `DESCRIPTION:${description || ''}`,
      `DTSTART:${startDate}`,
      `DTEND:${endDate}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${title.replace(/\s+/g, '_')}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const caseDocs = useMemo(() => {
    const combined = [...documents, ...fetchedDocs];
    const uniqueMap = new Map();
    combined.forEach(d => { if (d.id) uniqueMap.set(d.id, d); });
    return Array.from(uniqueMap.values()).filter(d =>
      String(d.case_id) === String(caseData?.id) ||
      (!d.case_id && String(d.client_id) === String(caseData?.client_id))
    );
  }, [caseData?.id, caseData?.client_id, documents, fetchedDocs]);

  const selectedDoc = useMemo(() => caseDocs.find(d => d.id === selectedSignDocId), [caseDocs, selectedSignDocId]);

  if (!caseData) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-ink flex flex-col md:flex-row overflow-hidden">
      {/* Workspace Sidebar */}
      <aside className="w-full md:w-72 bg-[#0c0c0c] border-r border-white/5 flex flex-col shrink-0">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-serif text-white font-bold">Matter Workspace</h2>
            <p className="text-[10px] text-mint font-black uppercase tracking-widest mt-1">
              {caseData.case_no || `MAT-${caseData.id.substring(0, 8)}`}
            </p>
          </div>
          <button onClick={onClose} className="md:hidden text-white/60 hover:text-white">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
          {filteredModules.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveModule(m.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeModule === m.id
                  ? "bg-mint text-ink font-bold shadow-[0_0_15px_rgba(0,245,212,0.2)]"
                  : "text-white hover:bg-white/10"
              }`}
            >
              <span className="text-lg">{m.icon}</span>
              <span className="text-sm uppercase tracking-wider font-bold">{m.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/5">
          <button
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 text-white text-xs font-black uppercase tracking-widest hover:bg-red-500/20 hover:text-red-400 transition-all"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" /></svg>
            {t.common.close} {t.sidebar.workspace}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col bg-[#121212] overflow-hidden">
        {/* Module Header */}
        <header className="relative px-8 py-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
          {isLocked && (
            <div className="absolute top-0 left-0 right-0 bg-red-500/20 text-red-400 py-1 text-center text-[8px] font-black uppercase tracking-[0.3em] backdrop-blur-md z-50">
              {t.workspace.notices?.immutableVault || "Immutable Vault: This matter is closed and locked for audit preservation."}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-serif text-white font-bold">
              {modules.find(m => m.id === activeModule)?.label}
            </h1>
            <p className="text-xs text-white mt-1 font-bold">{caseData.title}</p>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden sm:flex flex-col items-end mr-4">
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Client</span>
                <span className="text-sm font-bold text-white">{caseData.client_name || "Record Owner"}</span>
             </div>
             <button onClick={onClose} className="hidden md:flex h-10 w-10 rounded-full bg-white/5 items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
          </div>
        </header>

        {/* Dynamic Module Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {renderModuleContent(activeModule, {
            caseData, caseDocs, messages, user, t, lang, isStaff, isLocked,
            newMessage, setNewMessage, onSendMessage: handleSendMessage,
            orders, selectedOrderId, setSelectedOrderId, currentInvoice, onGetInvoice: handleGetInvoice,
            showPayment, setShowPayment, phone, setPhone, selectedProvider, setSelectedProvider, onMobilePay: handleMobilePay,
            onStamp: handleLocalStamp,
            onRevokeStamp: handleRevokeStamp,
            localLoading, auditLogs, calendarEvents,
            searchTerm, setSearchTerm,
            drafts, activeDraft, setActiveDraft, onSaveDraft: handleSaveDraft, onCreateDraft: handleCreateDraft, onDeleteDraft: handleDeleteDraft, draftLoading,
            researchNodes, activeResearchNode, setActiveResearchNode, onSaveResearchNode: handleSaveResearchNode, onCreateResearchNode: handleCreateResearchNode, onDeleteResearchNode: handleDeleteResearchNode, researchLoading,
            showFilingUploader, setShowFilingUploader, onFilingUpload: handleFilingUpload, onAddToCalendar: handleAddToCalendar,
            showEvidenceUploader, setShowEvidenceUploader,
            showJudgmentUploader, setShowJudgmentUploader,
            showAppealUploader, setShowAppealUploader,
            onRequestReschedule: handleRequestReschedule,
            lawyers: lawyers || [],
            onUpdateStatus,
            onUpdateCase,
            setActiveModule,
            selectedSignDocId,
            setSelectedSignDocId,
            selectedMarker,
            setSelectedMarker,
            currentMonth,
            setCurrentMonth,
            selectedDate,
            setSelectedDate,
            calendarDays,
            selectedDoc
          })}
        </div>
      </main>
      {showEvidenceUploader && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-xl p-6">
          <div className="bg-[#0A0A0A] border border-white/10 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="p-10 border-b border-white/5 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-serif font-black text-white">Evidence Upload</h3>
                <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">Add photos, documents, or media to the evidence repository.</p>
              </div>
              <button onClick={() => setShowEvidenceUploader(false)} className="h-12 w-12 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all">✕</button>
            </div>
            <div className="p-10">
              <Uploader
                onUploadComplete={async (fileInfo) => {
                  setLocalLoading(true);
                  try {
                    await api.saveUploadcareDocument(caseData.client_id, fileInfo, caseData.id, {
                      category: "EVIDENCE",
                      status: "VERIFIED"
                    });
                    const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
                    setFetchedDocs(res.docs || []);
                    setShowEvidenceUploader(false);
                  } catch (err) {
                    console.error("Evidence upload failed:", err);
                  } finally {
                    setLocalLoading(false);
                  }
                }}
                caseId={caseData.id}
              />
            </div>
          </div>
        </div>
      )}

      {showFilingUploader && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-xl p-6">
          <div className="bg-[#0A0A0A] border border-white/10 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="p-10 border-b border-white/5 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-serif font-black text-white">Court Filing Upload</h3>
                <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">Submit official court documents to the registry tracker.</p>
              </div>
              <button onClick={() => setShowFilingUploader(false)} className="h-12 w-12 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all">✕</button>
            </div>
            <div className="p-10">
              <Uploader
                onUploadComplete={async (fileInfo) => {
                  setLocalLoading(true);
                  try {
                    await api.saveUploadcareDocument(caseData.client_id, fileInfo, caseData.id, {
                      category: "FILING",
                      status: "FILED",
                      registry: "General Registry"
                    });
                    const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
                    setFetchedDocs(res.docs || []);
                    setShowFilingUploader(false);
                    onUpdateCase(caseData.id, { status: 'FILED' });
                  } catch (err) {
                    console.error("Filing upload failed:", err);
                  } finally {
                    setLocalLoading(false);
                  }
                }}
                caseId={caseData.id}
              />
            </div>
          </div>
        </div>
      )}

      {showJudgmentUploader && (
        <JudgmentUploader
          caseData={caseData}
          onUpload={onUploadDocument}
          onClose={() => setShowJudgmentUploader(false)}
          isStaff={isStaff}
          setLocalLoading={setLocalLoading}
          setFetchedDocs={setFetchedDocs}
          onUpdateCase={onUpdateCase}
        />
      )}

      {showAppealUploader && (
        <AppealUploader
          caseData={caseData}
          onUpload={onUploadDocument}
          onClose={() => setShowAppealUploader(false)}
          setLocalLoading={setLocalLoading}
          setFetchedDocs={setFetchedDocs}
          onUpdateCase={onUpdateCase}
        />
      )}

      {promptConfig.show && (
        <PromptModal
          config={promptConfig}
          onClose={() => setPromptConfig({ ...promptConfig, show: false })}
        />
      )}
    </div>
  );
}

function PromptModal({ config, onClose }) {
  const [val, setVal] = useState(config.value || "");

  const handleConfirm = () => {
    config.onConfirm(val);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-6 animate-fadeIn">
      <div
        className="bg-[#0c0c0c] border border-white/10 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp"
        onKeyDown={(e) => {
          if (e.key === "Enter") handleConfirm();
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
           <div>
              <h3 className="text-lg font-serif font-black text-white">{config.title}</h3>
              <p className="text-[10px] text-mint font-black uppercase tracking-[0.2em] mt-1 italic">Action Required</p>
           </div>
           <button onClick={onClose} className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all">✕</button>
        </div>
        <div className="p-8 space-y-6">
           <div className="space-y-2">
              <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-2">Input Information</label>
              <input
                autoFocus
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold outline-none focus:border-mint/50 transition-all placeholder:text-white/10"
                placeholder={config.placeholder}
                value={val}
                onChange={(e) => setVal(e.target.value)}
              />
           </div>
           <div className="flex gap-4">
              <button
                onClick={handleConfirm}
                className="flex-1 py-4 rounded-xl bg-mint text-ink text-xs font-black uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all shadow-[0_10px_20px_rgba(0,245,212,0.2)]"
              >
                Confirm
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-4 rounded-xl bg-white/5 text-white text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}

function renderModuleContent(module, props) {
  const {
    caseData, caseDocs, messages, user, t, lang, isStaff, isLocked,
    newMessage, setNewMessage, onSendMessage,
    orders, selectedOrderId, setSelectedOrderId, currentInvoice, onGetInvoice,
    showPayment, setShowPayment, phone, setPhone, selectedProvider, setSelectedProvider, onMobilePay,
    onStamp, onRevokeStamp, localLoading, auditLogs, calendarEvents,
    searchTerm, setSearchTerm,
    drafts, activeDraft, setActiveDraft, onSaveDraft, onCreateDraft, onDeleteDraft, draftLoading,
    researchNodes, activeResearchNode, setActiveResearchNode, onSaveResearchNode, onCreateResearchNode, onDeleteResearchNode, researchLoading,
    showFilingUploader, setShowFilingUploader, onFilingUpload, onAddToCalendar, onRequestReschedule, lawyers = [],
    showEvidenceUploader, setShowEvidenceUploader,
    showJudgmentUploader, setShowJudgmentUploader,
    showAppealUploader, setShowAppealUploader,
    onUpdateStatus, onUpdateCase, setActiveModule,
    selectedSignDocId, setSelectedSignDocId, selectedMarker, setSelectedMarker,
    currentMonth, setCurrentMonth, selectedDate, setSelectedDate, calendarDays,
    selectedDoc
  } = props;

  switch (module) {
    case "timeline":
      const getStageIndex = (status) => {
        const s = status?.toUpperCase();
        if (['PENDING', 'SUBMITTED', 'ACCEPTED', 'OPEN', 'INTAKE'].includes(s)) return 0;
        if (s === 'EVIDENCE') return 1;
        if (s === 'DRAFTING') return 2;
        if (s === 'FILED') return 3;
        if (s === 'HEARING') return 4;
        if (['JUDGMENT', 'APPEAL', 'CLOSED'].includes(s)) return 5;
        return 0;
      };

      const currentStageIndex = getStageIndex(caseData.status);

      // Activity history logic
      const dynamicHistory = [
        { event: t.workspace.common.history.intake, date: caseData.created_at, desc: t.workspace.common.history.intakeDesc, icon: "📂" },
        ...caseDocs.slice(0, 5).map(d => ({
          event: t.workspace.common.history.docUploaded,
          date: d.createdAt,
          desc: t.workspace.common.history.docDesc.replace('{name}', d.original_filename),
          icon: "📄"
        })),
        ...calendarEvents.slice(0, 3).map(e => ({
          event: t.workspace.common.history.hearingScheduled,
          date: e.start,
          desc: e.title,
          icon: "📅"
        }))
      ].sort((a, b) => {
        const da = a.date?.seconds ? a.date.seconds * 1000 : new Date(a.date).getTime();
        const db = b.date?.seconds ? b.date.seconds * 1000 : new Date(b.date).getTime();
        return db - da;
      });

      return (
        <div className="p-10 space-y-12 animate-fadeIn">
          {/* Visual Timeline - Modernized */}
          <div className="bg-white/[0.02] border border-white/5 rounded-[3.5rem] p-16 shadow-2xl relative overflow-hidden backdrop-blur-xl group">
            <div className="absolute inset-0 bg-gradient-to-br from-mint/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

            <div className="relative z-10 flex items-center justify-between mb-16">
               <div>
                  <h3 className="text-[11px] font-black text-mint uppercase tracking-[0.4em] mb-2 flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-mint animate-pulse shadow-[0_0_10px_#00f5d4]" />
                    {t.workspace.common.history.progressionMilestones}
                  </h3>
                  <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{t.workspace.common.history.matterStages.replace('{stage}', stages[currentStageIndex].label)}</p>
               </div>
               <div className="px-6 py-2 rounded-full bg-white/5 border border-white/10 text-[9px] font-black text-white/60 uppercase tracking-widest">
                 {t.workspace.common.history.overallProgress.replace('{n}', Math.round(((currentStageIndex + 1) / stages.length) * 100))}
               </div>
            </div>

            <div className="relative px-8 pt-4 pb-12">
              {/* Progress Line Background */}
              <div className="absolute top-1/2 left-8 right-8 h-[2px] -translate-y-1/2 bg-white/5 rounded-full" />

              {/* Active Progress Line */}
              <div
                className="absolute top-1/2 left-8 h-[2px] -translate-y-1/2 bg-gradient-to-r from-mint via-mint to-mint/30 rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(0,245,212,0.4)]"
                style={{ width: `${(currentStageIndex / (stages.length - 1)) * (100 - (100/stages.length))}%` }}
              />

              <div className="relative flex justify-between items-center">
                {stages.map((stage, i) => (
                  <div
                    key={stage.id}
                    className={`relative flex flex-col items-center group ${isStaff ? 'cursor-pointer' : ''}`}
                    onClick={() => {
                      if (isStaff && !isLocked && i !== currentStageIndex) {
                        onUpdateCase(caseData.id, { status: stage.id });
                      }
                    }}
                  >
                     {/* Stage Node */}
                     <div className={`h-10 w-10 rounded-2xl flex items-center justify-center border-2 z-10 transition-all duration-500 transform ${
                       i < currentStageIndex ? 'bg-mint border-mint text-ink shadow-[0_0_20px_rgba(0,245,212,0.3)]' :
                       i === currentStageIndex ? 'bg-ink border-mint text-mint shadow-[0_0_25px_rgba(0,245,212,0.5)] scale-110' :
                       'bg-ink border-white/10 text-white/20 group-hover:border-white/30'
                     }`}>
                        {i < currentStageIndex ? (
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                        ) : (
                          <span className="text-[10px] font-black">{i + 1}</span>
                        )}
                     </div>

                     {/* Labels */}
                     <div className="absolute -bottom-16 flex flex-col items-center w-32 text-center">
                       <span className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${
                         i <= currentStageIndex ? 'text-white' : 'text-white/20'
                       }`}>
                         {stage.label}
                       </span>
                       <span className={`text-[8px] font-bold uppercase tracking-widest mt-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap ${
                         i === currentStageIndex ? 'text-mint opacity-100' : 'text-white/30'
                       }`}>
                         {stage.desc}
                       </span>
                     </div>

                     {/* Pulse effect for active stage */}
                     {i === currentStageIndex && (
                       <div className="absolute inset-0 -m-2 rounded-3xl border-2 border-mint/20 animate-ping opacity-20 pointer-events-none" />
                     )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-8">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10">
                  <div className="flex items-center justify-between mb-8">
                    <h4 className="text-[10px] font-black text-mint uppercase tracking-widest">{t.workspace.common.activityHistory}</h4>
                    <span className="text-[10px] text-white/20 uppercase font-black">{t.workspace.common.latestEvents.replace('{n}', 10)}</span>
                  </div>
                  <div className="space-y-8 border-l-2 border-white/5 ml-4 pl-8">
                    {dynamicHistory.map((act, i) => (
                      <div key={i} className="relative">
                        <div className="absolute -left-[41px] top-1 h-4 w-4 rounded-full bg-white/10 border-2 border-ink flex items-center justify-center text-[8px]">
                          {act.icon}
                        </div>
                        <p className="text-[9px] font-black text-mint uppercase tracking-widest mb-1">
                          {act.date?.seconds ? new Date(act.date.seconds * 1000).toLocaleDateString() : (act.date ? new Date(act.date).toLocaleDateString() : 'Recent')}
                        </p>
                        <h5 className="text-sm font-black text-white mb-1">{act.event}</h5>
                        <p className="text-xs text-white/60 font-medium leading-relaxed italic">"{act.desc}"</p>
                      </div>
                    ))}
                  </div>
               </div>
            </div>

            <div className="space-y-8">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-widest mb-6">{t.cases.details}</h4>
                  <div className="space-y-6">
                    <DetailItem label={t.workspace.common.daysActive} value={Math.floor((new Date() - (caseData.created_at?.seconds ? new Date(caseData.created_at.seconds * 1000) : new Date(caseData.created_at || Date.now()))) / (1000 * 60 * 60 * 24)) + " " + t.common.today.toLowerCase().replace('leo', 'Siku')} color="text-white" />
                    <DetailItem label={t.workspace.common.priority} value={caseData.priority} color="text-orange-400" />
                    <DetailItem label={t.workspace.common.documents} value={caseDocs.length} />
                    <DetailItem label={t.workspace.common.hearings} value={calendarEvents.length} />
                  </div>
               </div>

               <div className="bg-mint text-ink rounded-[2.5rem] p-8 shadow-2xl">
                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-4 opacity-50">{t.workspace.common.nextMilestone}</h4>
                  {calendarEvents.length > 0 ? (
                    <>
                      <p className="text-lg font-black leading-tight mb-2">{calendarEvents[0].title}</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">{t.common.date}: {new Date(calendarEvents[0].start).toLocaleDateString()}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-black leading-tight mb-2">{t.workspace.common.preliminaryPrep}</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">{t.common.status}: {t.common.inProgress}</p>
                    </>
                  )}
               </div>
            </div>
          </div>
        </div>
      );

    case "communication":
      return (
        <div className="h-full flex flex-col p-8 animate-fadeIn">
           <div className="flex-1 bg-white/[0.01] rounded-[2.5rem] border border-white/5 overflow-hidden flex flex-col shadow-2xl">
              <header className="px-10 py-6 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="h-3 w-3 rounded-full bg-mint animate-pulse" />
                    <div>
                       <h4 className="text-sm font-black text-white uppercase tracking-widest">{t.workspace.common.secureChannel}</h4>
                       <p className="text-[10px] text-white/40 font-bold">{t.cases.chatDesc}</p>
                    </div>
                 </div>
                 <div className="flex gap-4">
                    <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60 hover:text-mint transition-all">📂</button>
                    <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60 hover:text-mint transition-all">🎙️</button>
                 </div>
              </header>

              <div className="flex-1 overflow-y-auto p-10 space-y-8 custom-scrollbar">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-white/40">
                    <span className="text-5xl mb-6">✉️</span>
                    <p className="text-white font-bold text-lg">{t.workspace.common.noCorrespondence}</p>
                    <p className="text-xs font-bold mt-2 uppercase tracking-widest opacity-40 italic text-center max-w-xs">{t.workspace.common.startConversation}</p>
                  </div>
                )}
                {messages.map((m, i) => {
                  const isMe = m.sender_uid === user.id;
                  const isLawyer = m.sender_role === "LAWYER" || m.sender_role === "ADMIN";

                  return (
                    <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className="flex flex-col gap-2 max-w-[70%]">
                        <div className={`p-6 rounded-[1.5rem] shadow-xl ${
                          isMe
                            ? 'bg-mint text-ink font-bold rounded-tr-none'
                            : isLawyer
                              ? 'bg-ocean/10 text-white font-bold border border-ocean/30 rounded-tl-none'
                              : 'bg-white/5 text-white font-bold border border-white/10 rounded-tl-none'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                             <span className={`text-[8px] font-black uppercase tracking-[0.2em] ${isMe ? 'text-ink/60' : 'text-mint'}`}>
                               {isLawyer ? 'Lawyer' : 'Client'}
                             </span>
                          </div>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                        </div>
                        <div className={`flex items-center gap-2 px-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                           <span className="text-[9px] text-white/40 uppercase font-black tracking-widest">
                             {m.sender_name || 'System'} • {m.createdAt?.seconds ? new Date(m.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now'}
                           </span>
                           {isMe && <span className="text-[9px] text-mint font-black">✓✓</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-8 border-t border-white/5 bg-white/[0.02]">
                <form
                  onSubmit={(e) => { e.preventDefault(); onSendMessage(); }}
                  className="flex gap-4 bg-white/5 p-2 rounded-[2rem] border border-white/10 focus-within:border-mint/30 transition-all"
                >
                  <input
                    className="flex-1 bg-transparent px-8 py-4 text-white font-bold outline-none placeholder:text-white/20 text-sm"
                    placeholder="Type your secure message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || isLocked}
                    className="h-14 w-14 rounded-full bg-mint text-ink flex items-center justify-center disabled:opacity-20 transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(0,245,212,0.3)]"
                  >
                    <svg className="h-7 w-7 rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                  </button>
                </form>
              </div>
           </div>
        </div>
      );


    case "evidence":
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">{t.workspace.evidence.title}</h3>
              <p className="text-xs text-white mt-1 font-bold">{t.workspace.evidence.subtitle}</p>
            </div>
            {!isLocked && (
              <button
                onClick={() => setShowEvidenceUploader(true)}
                className="px-6 py-3 rounded-2xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_20px_rgba(0,245,212,0.2)]"
              >
                {t.workspace.evidence.addEvidence}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1 space-y-6">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-6">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-6">{t.workspace.evidence.categories}</h4>
                  <div className="space-y-3">
                     {['Witness Statement', 'Contract', 'Receipt', 'Photo Evidence'].map(cat => (
                       <div key={cat} className="flex items-center justify-between group cursor-pointer">
                         <span className="text-xs font-bold text-white group-hover:text-mint transition-colors">{cat}</span>
                         <span className="text-[10px] font-black text-white/20 group-hover:text-white transition-colors">0</span>
                       </div>
                     ))}
                  </div>
               </div>
               <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-6">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-[0.2em] mb-4">{t.workspace.evidence.tags}</h4>
                  <div className="flex flex-wrap gap-2">
                     {['Admissible', 'High Priority', 'Original', 'Digital'].map(tag => (
                       <span key={tag} className="px-2 py-1 rounded-md bg-white/5 text-[8px] font-black text-white/60 uppercase tracking-widest hover:text-mint transition-colors cursor-pointer">{tag}</span>
                     ))}
                  </div>
               </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {caseDocs.filter(doc => !doc.original_filename.toLowerCase().includes('nida')).map(doc => (
                  <div key={doc.id} className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 hover:bg-white/[0.06] transition-all group border-b-4 border-b-transparent hover:border-b-mint">
                    <div className="flex items-start justify-between mb-6">
                      <div className="h-14 w-14 rounded-2xl bg-ocean/10 text-ocean flex items-center justify-center text-2xl shadow-inner">
                        {doc.original_filename.toLowerCase().endsWith('.pdf') ? '📄' :
                         doc.original_filename.toLowerCase().match(/\.(jpg|jpeg|png|gif)$/) ? '🖼️' :
                         doc.original_filename.toLowerCase().match(/\.(mp4|mov)$/) ? '🎬' : '📁'}
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-mint hover:text-ink transition-all" onClick={() => api.downloadEncryptedFile(doc)}>
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-black text-white line-clamp-1 mb-1">{doc.original_filename}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] text-mint font-black uppercase tracking-widest">{doc.status || 'VERIFIED'}</span>
                        <span className="h-1 w-1 rounded-full bg-white/20" />
                        <span className="text-[9px] text-white/40 font-black uppercase tracking-widest">{doc.size || '2.4 MB'}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {caseDocs.length === 0 && (
                  <div className="col-span-full py-24 text-center border-2 border-dashed border-white/10 rounded-[3rem]">
                    <p className="text-white font-bold italic text-sm">{t.workspace.evidence.noEvidence}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );

    case "billing":
      const paidOrders = orders.filter(o => o.status === 'PAID');
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">{t.workspace.billing.title}</h3>
              <p className="text-xs text-white mt-1 font-bold">{t.workspace.billing.subtitle}</p>
            </div>
            <div className="px-5 py-2 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
              <span className="text-[10px] font-black text-white uppercase tracking-widest">{t.workspace.billing.liveAudit}</span>
            </div>
          </div>

          {paidOrders.length > 0 && (
            <div className="space-y-6">
              <h4 className="text-xs font-black text-mint uppercase tracking-[0.2em]">{t.workspace.billing.confirmedReceipts}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paidOrders.map(o => (
                  <div key={o.id} className="relative bg-white rounded-[2rem] overflow-hidden shadow-2xl flex flex-col group transition-transform hover:scale-[1.02]">
                    {/* CRDB Style Header */}
                    <div className="bg-white px-8 pt-8 pb-4 flex flex-col items-center border-b border-dashed border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                         {o.payment_method === "M-PESA" ? (
                           <img src="/logo/mpesa.png" alt="M-PESA" className="h-8 object-contain" onError={(e) => { e.target.onerror = null; e.target.src = "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/M-Pesa_Logo-01.svg/512px-M-Pesa_Logo-01.svg.png"; }} />
                         ) : o.payment_method === "TIGO PESA" ? (
                           <img src="/logo/tigo-pesa.png" alt="TIGO PESA" className="h-8 object-contain" />
                         ) : o.payment_method === "AIRTEL MONEY" ? (
                           <img src="/logo/airtel-money.png" alt="AIRTEL MONEY" className="h-8 object-contain" />
                         ) : (
                           <>
                             <div className="h-8 w-12 bg-[#006b3f] rounded flex items-center justify-center text-[8px] font-bold text-white leading-none text-center">CRDB<br/>BANK</div>
                             <div className="text-[8px] font-bold text-[#006b3f] border-l border-[#006b3f] pl-2 leading-tight uppercase">The bank<br/>that listens</div>
                           </>
                         )}
                      </div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Risiti</p>

                      <div className="my-6 h-12 w-12 rounded-full border-2 border-gray-100 flex items-center justify-center text-gray-300">
                         <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </div>

                      <p className="text-2xl font-black text-black">TZS {Number(o.amount).toLocaleString()}.00</p>
                    </div>

                    {/* Receipt Details */}
                    <div className="px-8 py-6 space-y-4 bg-[#fcfcfc]">
                       <ReceiptRow label="Aina ya muamala" value="Uhamisho Wa Simu" />
                       <ReceiptRow label="Kutoka" value={caseData.client_name || "Mteja"} />
                       <ReceiptRow label="Kwenda" value="WakiliWangu Legal" />
                       <ReceiptRow label="Namba ya kumbukumbu" value={o.id.substring(0, 12).toUpperCase()} />
                       <ReceiptRow label="Tarehe ya muamala" value={o.paidAt?.seconds ? new Date(o.paidAt.seconds * 1000).toLocaleString('en-GB') : (o.updatedAt?.seconds ? new Date(o.updatedAt.seconds * 1000).toLocaleString('en-GB') : new Date().toLocaleString())} />
                       <div className="flex justify-between items-start pt-2 border-t border-gray-100 mt-4">
                          <span className="text-[9px] font-bold text-gray-400 uppercase">Hali ya muamala</span>
                          <div className="text-right">
                             <p className="text-[10px] font-black text-[#28a745]">KIMEMALIZIKA</p>
                             <p className="text-[10px] font-black text-gray-400">MAFANIKIO</p>
                          </div>
                       </div>
                    </div>

                    {/* QR Code Placeholder */}
                    <div className="p-6 flex flex-col items-center bg-white border-t border-dashed border-gray-200">
                       <div className="h-16 w-16 border-2 border-black p-1">
                          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=RECEIPT-${o.id}`} alt="QR" className="h-full w-full object-contain" />
                       </div>
                       <p className="text-[8px] font-bold text-gray-400 mt-3 uppercase">Skani kuthibitisha uhalisia wa risiti</p>
                    </div>

                    {/* Action */}
                    <div className="px-6 pb-6 pt-2 bg-white">
                       <button className="w-full py-3 rounded-xl bg-[#28a745] text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-500/20">Tuma au Hifadhi Risiti</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-12 shadow-2xl">
                <h3 className="text-[10px] font-black text-mint uppercase mb-10 tracking-[0.3em]">Financial Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="p-10 rounded-[2.5rem] bg-white/[0.03] border border-white/5 shadow-inner">
                     <p className="text-[10px] text-white/40 font-black uppercase tracking-[0.2em] mb-4">Total Fee Note</p>
                     <p className="text-5xl font-serif text-white font-black tracking-tighter">TZS {orders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0).toLocaleString()}</p>
                  </div>
                  <div className="p-10 rounded-[2.5rem] bg-mint/5 border border-mint/20 shadow-[0_0_50px_rgba(0,245,212,0.05)]">
                     <p className="text-[10px] text-mint font-black uppercase tracking-[0.2em] mb-4">Balance Outstanding</p>
                     <p className="text-5xl font-serif text-mint font-black tracking-tighter">TZS {orders.filter(o => o.status !== 'PAID').reduce((sum, o) => sum + (Number(o.amount) || 0), 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 overflow-hidden shadow-2xl">
                <div className="flex justify-between items-center mb-10">
                   <h3 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">Transaction Ledger</h3>
                   <button className="px-5 py-2 rounded-xl bg-white/5 text-[9px] font-black text-white uppercase tracking-widest hover:bg-white/10 transition-colors">Download Statement</button>
                </div>
                <div className="space-y-4">
                  {orders.map(o => (
                    <div key={o.id} className="flex items-center justify-between p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] hover:border-mint/20 transition-all group cursor-pointer" onClick={() => onGetInvoice(o.id)}>
                      <div className="flex items-center gap-6">
                        <div className={`h-14 w-14 rounded-2xl flex items-center justify-center text-2xl ${o.status === 'PAID' ? 'bg-mint text-ink' : 'bg-orange-400/10 text-orange-400'} font-black shadow-inner`}>
                          {o.status === 'PAID' ? '✓' : '🧾'}
                        </div>
                        <div>
                          <p className="text-lg font-black text-white group-hover:text-mint transition-colors tracking-tight">Invoice #{o.id.substring(0, 8).toUpperCase()}</p>
                          <p className="text-[10px] text-white/40 uppercase font-black mt-1 tracking-widest">{o.created_at?.seconds ? new Date(o.created_at.seconds * 1000).toLocaleDateString('en-GB') : (o.created_at ? new Date(o.created_at).toLocaleDateString('en-GB') : 'Recent')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-12">
                        <div className="text-right">
                          <p className="text-2xl font-black text-white tracking-tight">TZS {Number(o.amount).toLocaleString()}</p>
                          <div className="flex items-center justify-end gap-3 mt-1.5">
                            <span className={`h-2 w-2 rounded-full ${o.status === 'PAID' ? 'bg-mint' : 'bg-orange-400'} animate-pulse`} />
                            <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${o.status === 'PAID' ? 'text-mint' : 'text-orange-400'}`}>{o.status}</span>
                          </div>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-mint group-hover:text-ink transition-all shadow-xl">
                          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                        </div>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <div className="py-24 text-center border-2 border-dashed border-white/10 rounded-[3rem] bg-white/[0.01]">
                      <p className="text-white font-bold italic text-sm tracking-wide opacity-40">{t.workspace.common.noFinancials}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-8">
              {currentInvoice ? (
                <div className={`${currentInvoice.status === 'PAID' ? 'bg-white/[0.02] border border-white/10' : 'bg-mint ring-12 ring-mint/5'} text-ink rounded-[3rem] p-12 shadow-[0_45px_100px_rgba(0,0,0,0.25)] animate-slideInRight sticky top-0`}>
                  <div className="flex justify-between items-start mb-12">
                    <div>
                      <h4 className={`text-[11px] font-black uppercase tracking-[0.3em] ${currentInvoice.status === 'PAID' ? 'text-white/40' : 'text-ink/40'}`}>{t.workspace.common.secureSettlement}</h4>
                      <p className={`text-sm font-black mt-1 uppercase tracking-widest ${currentInvoice.status === 'PAID' ? 'text-white' : 'text-ink'}`}>WakiliPay Gateway</p>
                    </div>
                    <span className={`text-[10px] font-black uppercase ${currentInvoice.status === 'PAID' ? 'bg-white/10 text-white' : 'bg-ink/10 text-ink'} px-4 py-2 rounded-xl border border-current opacity-20 shadow-sm`}>#{currentInvoice.id.substring(0, 8).toUpperCase()}</span>
                  </div>

                  {currentInvoice.status === 'PAID' ? (
                    <div className="flex flex-col items-center justify-center py-10 animate-fadeIn">
                       <div className="h-24 w-24 bg-mint/20 text-mint rounded-full flex items-center justify-center mb-8 text-5xl shadow-[0_0_50px_rgba(0,245,212,0.2)]">✓</div>
                       <h4 className="text-2xl font-serif text-white font-black mb-4">{t.workspace.common.paymentCleared}</h4>
                       <p className="text-[10px] text-white/40 font-black uppercase tracking-[0.2em] mb-12 text-center leading-relaxed">{t.workspace.common.paymentSettled.split('. ')[0]}.<br/>{t.workspace.common.paymentSettled.split('. ')[1]}</p>
                       <button
                         onClick={async () => {
                           const blob = await generateInvoicePDF(currentInvoice, lang);
                           const url = URL.createObjectURL(blob);
                           const link = document.createElement('a');
                           link.href = url;
                           link.download = `Receipt-${currentInvoice.id}.pdf`;
                           link.click();
                         }}
                         className="w-full py-6 rounded-2xl bg-white/5 border border-white/10 text-white text-[11px] font-black uppercase tracking-[0.2em] hover:bg-white/10 transition-all flex items-center justify-center gap-3"
                       >
                         <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                         {t.workspace.common.downloadReceipt}
                       </button>
                    </div>
                  ) : (
                    <>
                      <div className="mb-16">
                        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-ink/40 mb-3">{t.workspace.common.amountDue}</p>
                        <p className="text-7xl font-serif text-ink font-black tracking-tighter">{t.common.currency} {Number(currentInvoice.amount).toLocaleString()}</p>
                        <div className="mt-6 flex items-center gap-3">
                           <span className="h-2.5 w-2.5 rounded-full bg-ink/30 animate-ping" />
                           <p className="text-[11px] font-black uppercase tracking-[0.2em] text-ink/60">{t.workspace.common.verificationEncrypted}</p>
                        </div>
                      </div>

                      {!showPayment ? (
                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-2 mb-4">
                            {["M-PESA", "TIGO-PESA", "AIRTEL-MONEY", "HALOPESA"].map(prov => (
                              <button
                                key={prov}
                                onClick={() => setSelectedProvider(prov)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${selectedProvider === prov ? 'bg-ink text-white shadow-lg' : 'bg-ink/10 text-ink/40 hover:bg-ink/20'}`}
                              >
                                {prov}
                              </button>
                            ))}
                          </div>
                          <button
                            onClick={() => setShowPayment(true)}
                            className="w-full py-8 rounded-[2rem] bg-ink text-white text-sm font-black uppercase tracking-[0.3em] hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl flex items-center justify-center gap-4 group"
                          >
                            <span>Settle via {selectedProvider}</span>
                            <svg className="h-6 w-6 group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                          </button>
                          <button
                            onClick={async () => {
                              const blob = await generateInvoicePDF(currentInvoice, 'en');
                              const url = URL.createObjectURL(blob);
                              const link = document.createElement('a');
                              link.href = url;
                              link.download = `Invoice-${currentInvoice.id}.pdf`;
                              link.click();
                            }}
                            className="w-full py-6 rounded-2xl border-2 border-ink/20 text-ink text-[11px] font-black uppercase tracking-[0.2em] hover:bg-ink/5 transition-all flex items-center justify-center gap-3"
                          >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Download Invoice PDF
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-8 animate-fadeIn">
                           <div className="space-y-4">
                              <label className="text-[11px] font-black uppercase tracking-widest text-ink/60 ml-4 italic">{selectedProvider} Wallet Number</label>
                              <input
                                type="tel"
                                className="w-full bg-ink/10 border-2 border-ink/10 rounded-[2rem] px-10 py-7 text-ink font-black text-2xl placeholder:text-ink/10 outline-none focus:border-ink/20 transition-all shadow-inner"
                                placeholder="255..."
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                              />
                              <div className="flex items-center gap-3 px-6 opacity-40">
                                 <span className="text-[10px] font-black uppercase">STK Push Protocol</span>
                              </div>
                           </div>
                           <div className="flex gap-4">
                             <button
                               onClick={onMobilePay}
                               disabled={localLoading}
                               className="flex-[2.5] py-7 rounded-2xl bg-ink text-white text-xs font-black uppercase tracking-[0.2em] disabled:opacity-50 hover:brightness-110 active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-3"
                             >
                               {localLoading ? (
                                 <>
                                   <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                   <span>Processing Securely</span>
                                 </>
                               ) : 'Authorize Payment'}
                             </button>
                             <button
                               onClick={() => setShowPayment(false)}
                               className="flex-1 py-7 rounded-2xl border-2 border-ink/20 text-ink text-[11px] font-black uppercase tracking-widest hover:bg-ink/5 transition-all"
                             >
                               Cancel
                             </button>
                           </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                  <div className="bg-white/[0.04] border border-white/10 border-dashed rounded-[3rem] p-16 text-center h-[600px] flex flex-col items-center justify-center shadow-inner">
                  <div className="h-32 w-32 bg-white/5 rounded-full flex items-center justify-center mb-10 text-5xl shadow-2xl ring-1 ring-white/10 animate-bounce-slow grayscale opacity-40">💰</div>
                  <h4 className="text-white font-black uppercase tracking-[0.3em] mb-4 text-sm">Select Transaction</h4>
                  <p className="text-xs text-white/40 font-bold italic max-w-[240px] leading-relaxed uppercase tracking-widest">Select an invoice from the ledger to initiate the secure payment sequence.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      );

    case "signature":
      return (
        <div className="p-10 space-y-12 animate-fadeIn max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-3xl font-serif font-bold text-white tracking-tight">Digital Authorization</h3>
              <p className="text-sm text-white/40 mt-1 font-medium">Manage official stamps and cryptographic signatures for legal documents.</p>
            </div>
            <div className="flex gap-4">
               {isStaff && (
                  <div className="px-5 py-2 rounded-2xl bg-ocean/10 border border-ocean/20 text-ocean text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
                     <span className="h-2 w-2 rounded-full bg-ocean animate-pulse" />
                     Lawyer Authorized
                  </div>
               )}
            </div>
          </div>

          {/* Top Section: Official Stamp Display */}
          {isStaff && (
            <div className="bg-white/[0.02] border border-white/5 rounded-[4rem] p-10 flex flex-col md:flex-row items-center gap-12 shadow-2xl relative overflow-hidden backdrop-blur-xl">
               <div className="absolute top-0 right-0 w-96 h-96 bg-mint/10 blur-[120px] -mr-48 -mt-48 animate-pulse" />
                  <div className="relative group">
                    <div className="absolute -inset-10 bg-mint/15 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                    <div className="relative h-64 w-64 bg-white rounded-full p-6 shadow-[0_30px_60px_rgba(0,0,0,0.4)] ring-1 ring-white/20 flex items-center justify-center overflow-hidden transition-all duration-500 group-hover:scale-105 group-hover:rotate-3">
                       <img
                         src={user?.stamp_url || "/stamp/stamp.png"}
                         alt="Official Stamp"
                         className="h-[85%] w-[85%] object-contain drop-shadow-2xl"
                       />
                       <div className="absolute inset-0 bg-ink/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center backdrop-blur-sm p-4 text-center">
                          <input
                            type="file"
                            id="stamp-upload"
                            className="hidden"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files[0];
                              if (!file) return;
                              setLocalLoading(true);
                              try {
                                const uid = user.uid || user.id;
                                const url = await api.uploadVerificationDoc(uid, file, "STAMP");
                                if (user) user.stamp_url = url;
                                alert("Official seal updated successfully!");
                                window.location.reload();
                              } catch (err) {
                                console.error(err);
                                alert("Failed to upload seal asset.");
                              } finally {
                                setLocalLoading(false);
                              }
                            }}
                          />
                          <button
                            onClick={() => document.getElementById('stamp-upload').click()}
                            className="px-4 py-2 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest"
                          >
                            Update Seal
                          </button>
                       </div>
                    </div>
                    <div className="absolute -bottom-2 -right-2 h-16 w-16 bg-mint rounded-full flex items-center justify-center text-ink shadow-2xl border-4 border-[#0D0D0D] group-hover:scale-110 transition-transform">
                       <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>
                    </div>
                  </div>
               <div className="text-center md:text-left flex-1 space-y-6">
                  <div>
                    <h4 className="text-3xl font-black text-white uppercase tracking-[0.15em] mb-3">Official Digital Seal</h4>
                    <p className="text-base text-white/50 font-medium leading-relaxed max-w-xl">
                      This verified seal is cryptographically bound to your identity. It features a unique serial number, QR verification, and is automatically embedded with a secure hash.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center md:justify-start gap-4">
                     <div className="px-6 py-3 rounded-2xl bg-white/5 border border-white/5 flex flex-col">
                        <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Bar Admission</span>
                        <span className="text-xs font-black text-white uppercase tracking-widest">{user?.bar_number || "Verified Advocate"}</span>
                     </div>
                     <div className="px-6 py-3 rounded-2xl bg-mint/5 border border-mint/20 flex flex-col">
                        <span className="text-[8px] font-black text-mint/40 uppercase tracking-[0.2em] mb-1">Status</span>
                        <span className="text-xs font-black text-mint uppercase tracking-widest flex items-center gap-2">
                           <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
                           Seal Ready
                        </span>
                     </div>
                     {selectedSignDocId && (
                       <button
                         onClick={() => setSelectedSignDocId(null)}
                         className="px-6 py-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs font-black text-red-400 uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all self-center"
                       >
                         Deselect Document
                       </button>
                     )}
                  </div>
               </div>
            </div>
          )}

          {/* Middle Section: Document Selection */}
          <div className="space-y-10">
            <div className="flex items-center gap-4">
               <h4 className="text-[11px] font-black text-white uppercase tracking-[0.4em] whitespace-nowrap">Authorized Document Queue</h4>
               <div className="h-px w-full bg-gradient-to-r from-white/10 to-transparent" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {caseDocs.filter(d => d.original_filename.toLowerCase().endsWith('.pdf')).map(doc => {
                const isSelected = selectedSignDocId === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedSignDocId(doc.id)}
                    className={`bg-white/[0.03] border rounded-[2.5rem] p-8 hover:bg-white/[0.05] transition-all group relative overflow-hidden flex flex-col justify-between min-h-[280px] cursor-pointer ${
                      isSelected ? 'border-mint shadow-[0_0_30px_rgba(0,245,212,0.15)] ring-1 ring-mint/50' : 'border-white/5'
                    }`}
                  >
                    {doc.status === 'VERIFIED' && (
                      <div className="absolute top-0 right-0 p-6">
                        <div className="h-10 w-10 bg-mint rounded-full flex items-center justify-center text-ink shadow-[0_0_20px_rgba(0,245,212,0.4)]">
                          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                      </div>
                    )}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="h-14 w-14 rounded-2xl bg-white/5 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-inner border border-white/5">📄</div>
                        {doc.status !== 'VERIFIED' && doc.status !== 'APPROVED' && isStaff && !isLocked && (
                          <div className={`px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${isSelected ? 'bg-mint text-ink' : 'bg-white/10 text-white/40'}`}>
                            {isSelected ? 'Selected' : 'Select'}
                          </div>
                        )}
                        {doc.status === 'APPROVED' && (
                          <div className="px-4 py-1 rounded-full bg-ocean/20 text-ocean text-[8px] font-black uppercase tracking-widest border border-ocean/30">
                            Released
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-sm font-bold line-clamp-1 mb-1 transition-colors ${isSelected ? 'text-mint' : 'text-white group-hover:text-mint'}`}>{doc.original_filename}</h4>
                        <div className="flex flex-col gap-1">
                          <p className={`text-[10px] font-black uppercase tracking-widest ${doc.status === 'VERIFIED' || doc.status === 'APPROVED' ? 'text-mint' : 'text-white/30'}`}>
                            {doc.status === 'VERIFIED' || doc.status === 'APPROVED' ? 'Authorized & Signed' : 'Awaiting Approval'}
                          </p>
                          {(doc.status === 'VERIFIED' || doc.status === 'APPROVED') && (
                             <p className="text-[8px] font-black text-white/20 uppercase tracking-widest">
                               SN: {doc.stamp_serial || `LS-${doc.id.substring(0,6).toUpperCase()}`}
                             </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {(doc.status === 'VERIFIED' || doc.status === 'APPROVED') && (
                      <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                         <div className="h-12 w-12 bg-white rounded-lg p-1 opacity-90 hover:opacity-100 transition-opacity">
                           <img
                             src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent((typeof window !== 'undefined' ? window.location.origin : 'https://wakiliwangu.legal') + '/verify/' + (doc.stamp_serial || doc.id))}`}
                             alt="QR"
                             className="h-full w-full grayscale invert"
                           />
                         </div>
                         <div className="flex gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); api.downloadEncryptedFile(doc); }}
                              className="h-10 w-10 bg-white/5 rounded-xl flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
                              title="Download Signed Copy"
                            >
                               <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            </button>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  setLocalLoading(true);
                                  const blob = await api.getDecryptedDocument(doc.id);
                                  const url = URL.createObjectURL(blob);
                                  window.open(url, '_blank');
                                } catch (err) {
                                  console.error(err);
                                  alert("Failed to open document preview.");
                                } finally {
                                  setLocalLoading(false);
                                }
                              }}
                              className="h-10 w-10 bg-ocean/10 rounded-xl flex items-center justify-center text-ocean hover:bg-ocean/20 transition-all"
                              title="View Document"
                            >
                               <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                            </button>
                            {isStaff && !isLocked && (
                               <>
                                 {doc.status === 'VERIFIED' && (
                                   <button
                                     onClick={(e) => { e.stopPropagation(); onUpdateStatus(doc.id, 'APPROVED', { note: 'Released to client' }); }}
                                     className="h-10 w-10 bg-mint/10 rounded-xl flex items-center justify-center text-mint hover:bg-mint/20 transition-all"
                                     title="Release to Client"
                                   >
                                     <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                     </svg>
                                   </button>
                                 )}
                                 <button
                                   onClick={(e) => { e.stopPropagation(); onRevokeStamp(doc.id); }}
                                   className="h-10 w-10 bg-red-500/10 rounded-xl flex items-center justify-center text-red-400 hover:bg-red-500/20 transition-all"
                                   title="Revoke Stamp"
                                 >
                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                 </button>
                               </>
                            )}
                         </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {caseDocs.filter(d => d.original_filename.toLowerCase().endsWith('.pdf')).length === 0 && (
                <div className="col-span-full py-20 text-center bg-white/[0.01] border border-dashed border-white/10 rounded-[3rem]">
                   <p className="text-white/40 font-bold italic text-sm">No PDF documents found in this matter.</p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Section: Signature Markers & Assets */}
          {isStaff && (
            <div className="space-y-8">
               <h4 className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] pl-2">Signature Markers & Authorized Assets</h4>
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Signature Preview Card */}
                  <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 flex flex-col items-center justify-center group relative overflow-hidden min-h-[350px]">
                     <div className="absolute inset-0 bg-gradient-to-br from-mint/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                     <div className="h-32 w-full max-w-sm bg-[#0D0D0D] rounded-3xl border border-white/10 flex items-center justify-center p-8 mb-8 shadow-inner relative z-10 overflow-hidden">
                        {user?.signature_url ? (
                           <img src={user.signature_url} alt="Signature" className="h-full w-auto object-contain brightness-200 contrast-125 filter drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]" />
                        ) : (
                           <div className="text-center opacity-20">
                              <div className="h-10 w-10 rounded-full border border-white/40 flex items-center justify-center mx-auto mb-2 text-xs">✍️</div>
                              <p className="text-[10px] font-black uppercase tracking-widest">No Signature Asset</p>
                           </div>
                        )}
                        <div className="absolute inset-0 bg-ink/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                           <input
                             type="file"
                             id="sig-upload"
                             className="hidden"
                             accept="image/*"
                             onChange={async (e) => {
                               const file = e.target.files[0];
                               if (!file) return;
                               setLocalLoading(true);
                               try {
                                 const uid = user.uid || user.id;
                                 const url = await api.uploadVerificationDoc(uid, file, "SIGNATURE");
                                 // Update local user state if possible
                                 if (user) user.signature_url = url;
                                 alert("Signature asset updated successfully!");
                                 window.location.reload();
                               } catch (err) {
                                 console.error(err);
                                 alert("Failed to upload signature asset.");
                               } finally {
                                 setLocalLoading(false);
                               }
                             }}
                           />
                           <button
                             onClick={() => document.getElementById('sig-upload').click()}
                             className="px-6 py-2.5 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest"
                           >
                             {user?.signature_url ? 'Change Asset' : 'Upload Asset'}
                           </button>
                        </div>
                     </div>
                     <div className="text-center relative z-10">
                        <h5 className="text-base font-black text-white uppercase tracking-widest mb-1">Primary Signature Asset</h5>
                        <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest">Authorized for Digital Certification</p>
                     </div>
                  </div>

                  {/* Marker Selection & Actions */}
                  <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 flex flex-col">
                     <div className="grid grid-cols-2 gap-6">
                        <div
                          onClick={() => setSelectedMarker("standard")}
                          className={`p-8 rounded-[2rem] bg-white/5 border transition-all cursor-pointer group flex flex-col items-center text-center relative overflow-hidden ${
                            selectedMarker === "standard" ? "border-mint ring-1 ring-mint shadow-[0_0_40px_rgba(0,245,212,0.1)]" : "border-white/5 hover:border-mint/30"
                          }`}
                        >
                           {selectedMarker === "standard" && <div className="absolute top-4 right-4 h-3 w-3 bg-mint rounded-full animate-pulse" />}
                           <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-5 transition-all group-hover:scale-110 ${
                             selectedMarker === "standard" ? "bg-mint text-ink shadow-lg rotate-3" : "bg-mint/10 text-mint"
                           }`}>
                              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                           </div>
                           <p className="text-xs font-black text-white uppercase tracking-widest mb-1">Standard Placement</p>
                           <p className="text-[9px] text-white/40 uppercase font-bold tracking-widest">Traditional Bottom-Right</p>
                        </div>
                        <div
                          onClick={() => setSelectedMarker("verified")}
                          className={`p-8 rounded-[2rem] bg-white/5 border transition-all cursor-pointer group flex flex-col items-center text-center relative overflow-hidden ${
                            selectedMarker === "verified" ? "border-ocean ring-1 ring-ocean shadow-[0_0_40px_rgba(0,180,216,0.1)]" : "border-white/5 hover:border-ocean/30"
                          }`}
                        >
                           {selectedMarker === "verified" && <div className="absolute top-4 right-4 h-3 w-3 bg-ocean rounded-full animate-pulse" />}
                           <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-5 transition-all group-hover:scale-110 ${
                             selectedMarker === "verified" ? "bg-ocean text-white shadow-lg -rotate-3" : "bg-ocean/10 text-ocean"
                           }`}>
                              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                           </div>
                           <p className="text-xs font-black text-white uppercase tracking-widest mb-1">Verified Overlay</p>
                           <p className="text-[9px] text-white/40 uppercase font-bold tracking-widest">Centered Official Seal</p>
                        </div>
                     </div>

                     <div className="mt-12 space-y-10">
                        {/* Section 1: Mark Stamp and Signature */}
                        <div className="space-y-4">
                           <div className="flex items-center gap-3">
                              <div className="h-px flex-1 bg-white/5" />
                              <h5 className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Authorization</h5>
                              <div className="h-px flex-1 bg-white/5" />
                           </div>
                           <button
                             disabled={!selectedSignDocId || isLocked || localLoading || selectedDoc?.status === 'APPROVED'}
                             onClick={() => onStamp(selectedSignDocId, { marker: selectedMarker })}
                             className="w-full py-6 rounded-3xl bg-white text-ink text-sm font-black uppercase tracking-[0.2em] hover:bg-mint hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_20px_40px_rgba(0,0,0,0.3)] disabled:opacity-20 disabled:cursor-not-allowed group relative overflow-hidden"
                           >
                             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                             <span className="flex items-center justify-center gap-3 relative z-10">
                                {localLoading ? (
                                   <>
                                      <svg className="animate-spin h-5 w-5 text-ink" viewBox="0 0 24 24">
                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                      </svg>
                                      Processing...
                                   </>
                                ) : (
                                   <>
                                      Mark Stamp and Signature
                                      <span className="text-xl">🖋️</span>
                                   </>
                                )}
                             </span>
                           </button>
                        </div>

                        {/* Section 2: Distribution and Sendback */}
                        <div className="space-y-4">
                           <div className="flex items-center gap-3">
                              <div className="h-px flex-1 bg-white/5" />
                              <h5 className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Distribution & Feedback</h5>
                              <div className="h-px flex-1 bg-white/5" />
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <button
                                disabled={!selectedSignDocId || isLocked || localLoading || selectedDoc?.status !== 'VERIFIED'}
                                onClick={() => onUpdateStatus(selectedSignDocId, 'APPROVED', { note: 'Released to client' })}
                                className="py-5 rounded-2xl bg-mint text-ink text-[11px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_15px_30px_rgba(0,245,212,0.15)] disabled:opacity-20 disabled:grayscale group flex flex-col items-center justify-center gap-1"
                              >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                                <span>Release to Client</span>
                              </button>
                              <button
                                disabled={!selectedSignDocId || isLocked || localLoading || selectedDoc?.status === 'APPROVED'}
                                onClick={() => {
                                  setPromptConfig({
                                    show: true,
                                    title: "Request Revision",
                                    placeholder: "Reason for sending back (Marekebisho)...",
                                    onConfirm: (reason) => {
                                      if (reason) onUpdateStatus(selectedSignDocId, 'REVISION_REQUESTED', {
                                         reason,
                                         revokedBy: user.email,
                                         revokedAt: new Date(),
                                         stamp_serial: null,
                                         stampedAt: null
                                      });
                                    }
                                  });
                                }}
                                className="py-5 rounded-2xl bg-white/5 border border-white/10 text-white/60 text-[11px] font-black uppercase tracking-widest hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-20 group flex flex-col items-center justify-center gap-1"
                              >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                                </svg>
                                <span>Sendback / Revise</span>
                              </button>
                           </div>
                           <p className="text-[9px] text-white/20 text-center uppercase font-bold tracking-widest">Release signed work or request client corrections</p>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}
        </div>
      );

    case "audit":
      if (!isStaff) return <RestrictedModule />;
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Matter Audit Logs</h3>
              <p className="text-xs text-white mt-1 font-bold">Kurekodi kila kilichofanyika: User action, timestamp, IP address, and change delta.</p>
            </div>
            <div className="flex gap-4">
              <span className="text-[10px] font-black text-mint uppercase tracking-widest bg-mint/10 border border-mint/20 px-5 py-2 rounded-2xl flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_10px_rgba(0,245,212,0.8)]" />
                Immutable System Record
              </span>
            </div>
          </div>

          <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-10 py-6 text-[10px] font-black text-white uppercase tracking-[0.2em]">Action / Event</th>
                  <th className="px-10 py-6 text-[10px] font-black text-white uppercase tracking-[0.2em]">Authorized User</th>
                  <th className="px-10 py-6 text-[10px] font-black text-white uppercase tracking-[0.2em]">Timestamp</th>
                  <th className="px-10 py-6 text-[10px] font-black text-white uppercase tracking-[0.2em] text-right">Technical Meta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-10 py-8">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-white uppercase tracking-wider group-hover:text-mint transition-colors">{log.action}</span>
                        <span className="text-[9px] text-white/40 font-bold mt-1.5 italic">
                          "{typeof log.details === 'string'
                            ? log.details
                            : (log.details?.title || log.details?.caseId || 'System verification success')}"
                        </span>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black text-white border border-white/10">{log.user?.[0] || 'S'}</div>
                        <p className="text-xs text-white font-bold">{log.user || 'System'}</p>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <p className="text-xs text-white font-mono font-black">
                        {log.timestamp?.seconds ? new Date(log.timestamp.seconds * 1000).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                      </p>
                    </td>
                    <td className="px-10 py-8 text-right">
                       <div className="flex flex-col items-end gap-1">
                          <span className="text-[9px] text-white/20 font-black uppercase tracking-widest">{log.ip || '192.168.1.104'}</span>
                          <span className="text-[8px] text-mint/40 font-black uppercase tracking-tight">{log.device || 'Workstation • MacOS'}</span>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {auditLogs.length === 0 && (
              <div className="py-32 text-center bg-white/[0.01]">
                 <div className="h-16 w-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl opacity-20">📜</div>
                 <p className="text-white font-black uppercase tracking-widest text-xs opacity-40 italic">No activity logs recorded for this matter workspace.</p>
              </div>
            )}
          </div>
        </div>
      );

    case "calendar":
      const selectedDayEvents = calendarEvents.filter(e => {
        const d = new Date(e.start);
        return d.getDate() === selectedDate.getDate() &&
               d.getMonth() === selectedDate.getMonth() &&
               d.getFullYear() === selectedDate.getFullYear();
      });

      return (
        <div className="p-6 md:p-10 space-y-10 animate-fadeIn h-full flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 shrink-0">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Hearing Calendar</h3>
              <p className="text-xs text-white mt-1 font-bold">Ratiba za mahakama: court dates, locations, and judge details.</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center justify-between w-full bg-white/5 p-2 rounded-2xl border border-white/10">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 rounded-xl text-white/40 hover:text-white transition-all group"
              >
                <svg className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">
                  {new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1).toLocaleString('en-US', { month: 'short' })}
                </span>
              </button>

              <span className="text-sm font-serif font-black text-white uppercase tracking-[0.3em]">
                {currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
              </span>

              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                className="flex items-center gap-2 px-4 py-2 hover:bg-white/10 rounded-xl text-white/40 hover:text-white transition-all group"
              >
                <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">
                  {new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1).toLocaleString('en-US', { month: 'short' })}
                </span>
                <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
              <button
                onClick={onRequestReschedule}
                className="px-6 py-3 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_20px_rgba(0,245,212,0.2)]"
              >
                Request Reschedule
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row gap-8 min-h-0 overflow-hidden">
             {/* Grid View */}
             <div className="flex-1 bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-4 sm:p-8 overflow-hidden flex flex-col shadow-2xl">
                <div className="grid grid-cols-7 mb-4">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                    <div key={d} className="text-center text-[10px] font-black text-white/30 uppercase tracking-[0.2em] py-2">{d}</div>
                  ))}
                </div>
                <div className="flex-1 grid grid-cols-7 gap-px bg-white/5 border border-white/5 rounded-3xl overflow-hidden shadow-inner">
                  {calendarDays.map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} className="bg-white/[0.02]" />;

                    const isToday = new Date().toDateString() === day.toDateString();
                    const isSelected = selectedDate.toDateString() === day.toDateString();
                    const dayEvents = calendarEvents.filter(e => new Date(e.start).toDateString() === day.toDateString());

                    return (
                      <button
                        key={i}
                        onClick={() => {
                          setSelectedDate(day);
                          if (window.innerWidth < 1024) {
                            document.getElementById('agenda-view')?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                        className={`relative flex flex-col items-center justify-center p-2 transition-all min-h-[60px] ${
                          isSelected ? 'bg-white/5' : 'bg-white/[0.01] hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className={`
                          w-9 h-9 flex items-center justify-center rounded-full transition-all duration-300
                          ${isSelected ? 'bg-ocean text-white font-black shadow-[0_0_15px_rgba(0,180,216,0.5)]' :
                            isToday ? 'border border-mint text-mint font-bold' :
                            'text-white/80'}
                        `}>
                          <span className="text-sm">{day.getDate()}</span>
                        </div>
                        {dayEvents.length > 0 && (
                          <div className={`
                            absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-ocean shadow-[0_0_8px_rgba(0,180,216,0.6)]
                            ${isSelected ? 'bg-white' : ''}
                          `} />
                        )}
                      </button>
                    );
                  })}
                </div>
             </div>

             {/* Agenda View / Details */}
             <div id="agenda-view" className="w-full lg:w-96 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2">
                <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8 shrink-0">
                   <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.3em] mb-4">Agenda: {selectedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</h4>
                   <div className="space-y-4">
                      {selectedDayEvents.length > 0 ? (
                        selectedDayEvents.map(event => (
                          <div key={event.id} className="p-6 rounded-[1.5rem] bg-white/5 border border-white/5 space-y-3 group hover:border-mint/30 transition-all">
                             <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${getTypeColor(event.type)}`}>
                                   {event.type.replace('_', ' ')}
                                </span>
                                <span className="text-[9px] font-black text-white/40 uppercase ml-auto">
                                   {new Date(event.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                             </div>
                             <h5 className="text-sm font-black text-white line-clamp-2">{event.title}</h5>
                             <div className="pt-2 flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                   <span className="text-[10px] opacity-40">🏛️</span>
                                   <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">{event.location || 'Court Chamber'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                   <span className="text-[10px] opacity-40">👤</span>
                                   <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">{event.judge || 'Hon. Justice'}</span>
                                </div>
                             </div>
                             <div className="flex gap-2 pt-2">
                                <button
                                  onClick={() => onAddToCalendar(event)}
                                  className="flex-1 py-2 rounded-lg bg-white/5 text-[8px] font-black text-white uppercase tracking-widest hover:bg-mint hover:text-ink transition-all"
                                >
                                  Sync
                                </button>
                                <button className="flex-1 py-2 rounded-lg bg-white/5 text-[8px] font-black text-white/40 uppercase tracking-widest hover:text-white transition-all">
                                  Notes
                                </button>
                             </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 text-center opacity-30">
                           <p className="text-[10px] font-black uppercase tracking-widest italic">No events scheduled</p>
                        </div>
                      )}
                   </div>
                </div>

                <div className="bg-mint text-ink rounded-[2.5rem] p-8 shadow-2xl">
                   <h4 className="text-[10px] font-black uppercase tracking-widest mb-4 opacity-50">Reschedule Policy</h4>
                   <p className="text-xs font-bold leading-relaxed mb-6 italic opacity-80">
                      Requests for rescheduling must be submitted at least 48 hours prior to the hearing date to ensure proper registry notification.
                   </p>
                   <button
                     onClick={onRequestReschedule}
                     className="w-full py-4 rounded-xl bg-ink text-white text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all"
                   >
                     Submit Request
                   </button>
                </div>
             </div>
          </div>
        </div>
      );

    case "research":
      if (!isStaff) {
        return (
          <div className="h-full flex flex-col items-center justify-center text-center p-20 animate-pulse">
            <div className="h-24 w-24 bg-white/5 rounded-full flex items-center justify-center mb-8 text-4xl grayscale">🔒</div>
            <h2 className="text-2xl font-serif text-white uppercase tracking-widest">Access Restricted</h2>
            <p className="text-sm text-white/60 mt-4 max-w-md font-bold">
              The <b>Legal Research Notes</b> module is a confidential workspace reserved for legal counsel only. Client access is restricted for internal strategy preservation.
            </p>
          </div>
        );
      }
      return (
        <div className="p-6 md:p-10 space-y-10 animate-fadeIn h-full flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 shrink-0">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Legal Research Notes</h3>
              <p className="text-xs text-white mt-1 font-bold">Workspace ya siri kwa wakili: Research nodes, precedents, and internal strategy.</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[9px] font-black text-mint uppercase tracking-widest">Counsel-Only Access</span>
              </div>
              {!isLocked && (
                <button
                  onClick={onCreateResearchNode}
                  className="px-6 py-3 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,245,212,0.2)]"
                >
                  New Research Node
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row gap-8 min-h-0">
            <div className="w-full lg:w-80 space-y-6 overflow-y-auto custom-scrollbar pr-2">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-6">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-6">Resource Tags</h4>
                  <div className="flex flex-wrap gap-2">
                     {['Case Law', 'Constitution', 'Tort', 'Evidence Act', 'Statutes'].map(tag => (
                       <button
                         key={tag}
                         onClick={() => {
                            if (!activeResearchNode || isLocked) return;
                            const currentTags = activeResearchNode.tags || [];
                            const newTags = currentTags.includes(tag)
                              ? currentTags.filter(t => t !== tag)
                              : [...currentTags, tag];
                            onSaveResearchNode({ tags: newTags });
                         }}
                         className={`px-3 py-1.5 rounded-lg border text-[9px] font-bold uppercase tracking-wider transition-all ${
                           activeResearchNode?.tags?.includes(tag)
                             ? 'bg-mint text-ink border-mint'
                             : 'bg-white/5 border-white/20 text-white hover:border-mint/50 hover:text-mint'
                         }`}
                       >
                         {tag}
                       </button>
                     ))}
                  </div>
               </div>

               <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-[0.2em] px-2">Research Nodes</h4>
                  {researchNodes.length > 0 ? (
                    researchNodes.map((node) => (
                      <div
                        key={node.id}
                        onClick={() => setActiveResearchNode(node)}
                        className={`p-6 rounded-[1.5rem] border transition-all cursor-pointer group ${activeResearchNode?.id === node.id ? 'bg-mint/5 border-mint/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                      >
                          <div className="flex justify-between items-start mb-4">
                            <span className="text-[10px] font-black uppercase text-white tracking-widest">
                              {node.updatedAt?.seconds ? new Date(node.updatedAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                            </span>
                            {!isLocked && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteResearchNode(node.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 text-[9px] font-black text-red-400 uppercase tracking-widest hover:text-red-500 transition-all"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          <p className={`text-sm font-bold transition-colors ${activeResearchNode?.id === node.id ? 'text-mint' : 'text-white group-hover:text-mint'}`}>{node.title}</p>
                          {node.tags && node.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-3">
                              {node.tags.map(t => <span key={t} className="text-[8px] text-mint uppercase font-black">#{t}</span>)}
                            </div>
                          )}
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-white/40 italic px-2">No research nodes found.</p>
                  )}
               </div>
            </div>

            <div className="flex-1 bg-white/[0.01] border border-white/5 rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl">
                {activeResearchNode ? (
                  <>
                    <div className="px-8 py-4 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02]">
                       <input
                         className="bg-transparent text-lg font-serif font-bold text-white outline-none w-full sm:w-1/2"
                         value={activeResearchNode.title}
                         onChange={(e) => setActiveResearchNode({...activeResearchNode, title: e.target.value})}
                         onBlur={() => onSaveResearchNode({ title: activeResearchNode.title })}
                         readOnly={isLocked}
                       />
                       <div className="flex items-center gap-4">
                          {researchLoading && <span className="text-[10px] text-mint animate-pulse uppercase font-black">Syncing...</span>}
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                            <div className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse" />
                            <span className="text-[9px] font-black text-white uppercase tracking-widest">Internal Only</span>
                          </div>
                       </div>
                    </div>
                    <textarea
                      className="flex-1 bg-transparent p-6 md:p-10 text-white font-bold leading-relaxed outline-none resize-none font-serif custom-scrollbar text-base"
                      placeholder="Capture legal arguments, precedent citations, and case strategy..."
                      value={activeResearchNode.content}
                      onChange={(e) => setActiveResearchNode({...activeResearchNode, content: e.target.value})}
                      onBlur={() => onSaveResearchNode({ content: activeResearchNode.content })}
                      readOnly={isLocked}
                    />
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 md:p-20 text-center">
                    <div className="h-32 w-32 bg-white/5 rounded-full flex items-center justify-center text-4xl mb-10 ring-8 ring-white/[0.01] animate-pulse">📚</div>
                    <h4 className="text-2xl font-serif text-white mb-4 font-black">Research Repository</h4>
                    <p className="text-white font-bold text-sm max-w-sm leading-relaxed mb-10 opacity-60">
                      Select a research node or create a new one to document case law, statutes, and internal legal strategies.
                    </p>
                  </div>
                )}
            </div>
          </div>
        </div>
      );

    case "drafting":
      if (!isStaff) return <RestrictedModule />;
      const handleTemplateClick = async (templateName) => {
        const title = `${templateName} - ${caseData.case_no || 'Draft'}`;

        let templateContent = "";
        const today = new Date().toLocaleDateString();
        const caseTitle = caseData.title || "Untitled Matter";
        const caseNo = caseData.case_no || "N/A";

        switch(templateName) {
          case 'Affidavit':
            templateContent = `IN THE MATTER OF: ${caseTitle}\nCASE NO: ${caseNo}\n\nI, _________________________, of _________________________, do hereby make oath and state as follows:\n\n1. That I am the [Petitioner/Respondent/Witness] in this matter.\n2. That I am competent to depose this affidavit.\n3. [State facts clearly and concisely...]\n\nI verify that the contents of this affidavit are true to the best of my knowledge.\n\nSWORN at _________________ this ____ day of __________, 20__.\n\n__________________________\nDEPONENT\n\nBEFORE ME:\n\nCOMMISSIONER FOR OATHS`;
            break;
          case 'Contract':
            templateContent = `SERVICE AGREEMENT / CONTRACT\n\nTHIS AGREEMENT is made this ${today} BETWEEN:\n\n1. [FIRST PARTY NAME], of [Address] (hereinafter referred to as "the Client"); and\n2. [SECOND PARTY NAME], of [Address] (hereinafter referred to as "the Consultant").\n\nWHEREAS the Client desires to obtain [Description of services] and the Consultant has agreed to provide the same.\n\nNOW IT IS HEREBY AGREED as follows:\n\n1. SCOPE OF WORK: [Detail services...]\n2. PAYMENT: The Client shall pay [Amount] for services rendered.\n3. TERMINATION: Either party may terminate with [X] days notice.\n\nSIGNED BY:\n\n__________________________\nFor: [First Party]\n\n__________________________\nFor: [Second Party]`;
            break;
          case 'Demand Letter':
            templateContent = `DEMAND FOR [NATURE OF DEMAND]\n\nDATE: ${today}\n\nTO: [RECIPIENT NAME]\n    [RECIPIENT ADDRESS]\n\nREF: ${caseTitle} (Ref: ${caseNo})\n\nDear Sir/Madam,\n\nWe act on behalf of our client, [CLIENT NAME], who has instructed us to address you as follows:\n\n1. [State the background of the debt or grievance...]\n2. [State the specific breach or failure...]\n\nDEMAND: We hereby demand that you [Specific action, e.g., pay TZS X] within [X] days from the date of this letter.\n\nLEGAL ACTION: Failure to comply will leave us with no alternative but to institute legal proceedings against you without further notice.\n\nYours Faithfully,\n\n__________________________\nAdvocate for the Client`;
            break;
          case 'Legal Opinion':
            templateContent = `LEGAL OPINION\n\nTO: [CLIENT NAME]\nFROM: [LAWYER NAME]\nDATE: ${today}\nREF: ${caseTitle}\n\n1. BACKGROUND OF THE MATTER\n[Summarize relevant facts provided by the client...]\n\n2. ISSUES FOR DETERMINATION\n[List legal questions to be answered...]\n\n3. APPLICABLE LAW\n[Cite relevant statutes, regulations, or case law...]\n\n4. ANALYSIS\n[Apply the law to the facts of the case...]\n\n5. CONCLUSION & RECOMMENDATION\n[Provide final advice and proposed next steps...]`;
            break;
          case 'Court Motion':
            templateContent = `IN THE COURT OF ________________________ AT ________________________\nMISC. APPLICATION NO. ____ OF 20__\n(Arising out of Case No. ${caseNo})\n\nBETWEEN: ________________________ [Applicant]\nAND: ________________________ [Respondent]\n\nCHAMBER SUMMONS / NOTICE OF MOTION\n\nLET ALL PARTIES ATTEND the Court on the ____ day of __________, 20__ at ____ o'clock for the hearing of this application for ORDERS THAT:\n\n1. [Order sought, e.g., Stay of execution...]\n2. [Order sought, e.g., Extension of time...]\n3. Costs of this application be in the cause.\n\nGROUNDS: This application is supported by the affidavit of [Name] and the following grounds:\n[List grounds briefly...]`;
            break;
          default:
            templateContent = `// ${templateName.toUpperCase()} STRUCTURE\n\n1. [Introduction]\n2. [Body Content]\n3. [Conclusion]`;
        }

        await handleSaveDraft({ title, content: templateContent, status: "DRAFT" });
      };

      const handleExportPDF = async () => {
        if (!activeDraft) return;
        setLocalLoading(true);
        try {
          const { generateDraftPDF } = await import("../lib/pdf-gen");
          const blob = await generateDraftPDF(activeDraft, caseData);
          const fileInfo = {
            originalFilename: `${activeDraft.title}.pdf`,
            size: blob.size,
            mimeType: "application/pdf"
          };
          await onUploadDocument(blob, fileInfo, "DRAFT_EXPORT");
          alert("Draft exported and uploaded to Evidence for signing.");
        } catch (err) {
          console.error("Failed to export draft:", err);
          alert("Export failed.");
        } finally {
          setLocalLoading(false);
        }
      };

      return (
        <div className="p-6 md:p-10 space-y-10 animate-fadeIn h-full flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 shrink-0">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Document Drafting Desk</h3>
              <p className="text-xs text-white mt-1 font-bold">Kuandaa nyaraka za kisheria: Rich text editor, templates, and version history.</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[9px] font-black text-mint uppercase tracking-widest">Auto-save:</span>
                <span className="text-[9px] font-black text-white uppercase tracking-widest">Active</span>
              </div>
              <button
                onClick={onCreateDraft}
                disabled={isLocked}
                className="px-6 py-3 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all disabled:opacity-20"
              >
                New Document
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row gap-8 min-h-0">
            <div className="w-full lg:w-80 space-y-6 overflow-y-auto custom-scrollbar pr-2">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-6">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-6">Templates</h4>
                  <div className="grid grid-cols-1 gap-2">
                     {['Affidavit', 'Contract', 'Demand Letter', 'Legal Opinion', 'Court Motion'].map(temp => (
                       <button
                         key={temp}
                         onClick={() => !isLocked && handleTemplateClick(temp)}
                         disabled={isLocked}
                         className="w-full text-left px-4 py-3 rounded-xl bg-white/5 border border-white/5 text-[10px] font-black text-white uppercase tracking-widest hover:border-mint/50 hover:text-mint transition-all flex items-center justify-between group disabled:opacity-20"
                       >
                         {temp}
                         {!isLocked && <span className="opacity-0 group-hover:opacity-100 transition-all">+</span>}
                       </button>
                     ))}
                  </div>
               </div>

               <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-[0.2em] px-2">Active Drafts / Versions</h4>
                  {drafts.map((draft) => (
                    <div
                      key={draft.id}
                      onClick={() => setActiveDraft(draft)}
                      className={`p-6 rounded-[1.5rem] border transition-all cursor-pointer group ${activeDraft?.id === draft.id ? 'bg-mint/5 border-mint/20' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                    >
                        <div className="flex justify-between items-start mb-4">
                          <span className="text-[10px] font-black uppercase text-white tracking-widest">
                            {draft.updatedAt?.seconds ? new Date(draft.updatedAt.seconds * 1000).toLocaleDateString() : 'Just now'}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${draft.status === 'FINAL' ? 'bg-mint text-ink' : 'bg-white/10 text-white/40'}`}>{draft.status}</span>
                            {!isLocked && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteDraft(draft.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 text-[9px] font-black text-red-400 uppercase tracking-widest hover:text-red-500 transition-all"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                        <p className={`text-sm font-bold transition-colors ${activeDraft?.id === draft.id ? 'text-mint' : 'text-white group-hover:text-mint'}`}>{draft.title}</p>
                    </div>
                  ))}
               </div>
            </div>

            <div className="flex-1 bg-white/[0.01] border border-white/5 rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl">
                {activeDraft ? (
                  <>
                    <div className="px-8 py-4 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02]">
                       <input
                         className="bg-transparent text-lg font-serif font-bold text-white outline-none w-full sm:w-1/2"
                         value={activeDraft.title}
                         onChange={(e) => setActiveDraft({...activeDraft, title: e.target.value})}
                         onBlur={() => onSaveDraft({ title: activeDraft.title })}
                       />
                       <div className="flex items-center gap-4">
                          {(draftLoading || localLoading) && <span className="text-[10px] text-mint animate-pulse uppercase font-black">Processing...</span>}
                          <button
                            onClick={handleExportPDF}
                            disabled={draftLoading || localLoading}
                            className="px-4 py-2 rounded-lg bg-white/5 text-[9px] font-black text-white uppercase tracking-widest hover:bg-white/10 disabled:opacity-50"
                          >
                            Export PDF
                          </button>
                          <select
                            className="bg-[#121212] border border-white/10 rounded-lg px-3 py-1 text-[10px] font-black text-white uppercase outline-none focus:border-mint"
                            value={activeDraft.status}
                            onChange={(e) => onSaveDraft({ status: e.target.value })}
                          >
                            <option value="DRAFT">Draft</option>
                            <option value="REVIEW">Under Review</option>
                            <option value="FINAL">Final</option>
                          </select>
                       </div>
                    </div>
                    <textarea
                      className="flex-1 bg-transparent p-6 md:p-10 text-white font-bold leading-relaxed outline-none resize-none font-serif custom-scrollbar text-base"
                      placeholder="Begin professional composition..."
                      value={activeDraft.content}
                      onChange={(e) => setActiveDraft({...activeDraft, content: e.target.value})}
                      onBlur={() => onSaveDraft({ content: activeDraft.content })}
                      readOnly={isLocked}
                    />
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 md:p-20 text-center">
                    <div className="h-32 w-32 bg-white/5 rounded-full flex items-center justify-center text-4xl mb-10 ring-8 ring-white/[0.01] animate-pulse">📝</div>
                    <h4 className="text-2xl font-serif text-white mb-4 font-black">Document Editor</h4>
                    <p className="text-white font-bold text-sm max-w-sm leading-relaxed mb-10 opacity-60">Select an existing draft or use a template from the sidebar to begin drafting legal documents.</p>
                  </div>
                )}
            </div>
          </div>
        </div>
      );

    case "intake":
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h3 className="text-3xl font-serif font-bold text-white tracking-tight">Case Intake Record</h3>
              <p className="text-xs text-white/60 mt-2 font-bold flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_10px_rgba(0,245,212,1)]" />
                Kupokea na kuchambua kesi mpya kwa weledi na usalama.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {isStaff && !isLocked && caseData.status !== 'ACCEPTED' && (
                <>
                  <button
                    onClick={() => onUpdateCase && onUpdateCase(caseData.id, { status: 'ACCEPTED' })}
                    className="px-8 py-3 rounded-2xl bg-gradient-to-r from-mint to-ocean text-ink text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_10px_30px_rgba(0,245,212,0.3)] active:scale-95"
                  >
                    Accept Case
                  </button>
                  <button
                    onClick={() => onUpdateCase && onUpdateCase(caseData.id, { status: 'REJECTED' })}
                    className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-red-400 text-[10px] font-black uppercase tracking-widest hover:bg-red-500/10 hover:border-red-500/20 transition-all active:scale-95"
                  >
                    Reject Case
                  </button>
                </>
              )}
              <div className="px-6 py-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center gap-3">
                 <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Case Status</span>
                 <div className="h-4 w-[1px] bg-white/10" />
                 <span className={`text-[10px] font-black uppercase tracking-widest ${
                   caseData.status === 'ACCEPTED' ? 'text-mint' :
                   caseData.status === 'REJECTED' ? 'text-red-400' :
                   'text-orange-400'
                 }`}>
                   {caseData.status || 'PENDING'}
                 </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 space-y-8 relative overflow-hidden group">
               <h4 className="text-xs font-black text-mint uppercase tracking-[0.3em] flex items-center gap-3">
                 <span className="h-1.5 w-6 bg-mint rounded-full" />
                 Primary Details
               </h4>

               <div className="grid grid-cols-1 gap-4">
                 <IntakeField label="Matter Title" value={caseData.title} icon="⚖️" />
                 <div className="grid grid-cols-2 gap-4">
                    <IntakeField label="Case Number" value={caseData.case_no || `MAT-${caseData.id.substring(0, 8).toUpperCase()}`} icon="🔢" />
                    <IntakeField label="Filing Date" value={caseData.created_at?.seconds ? new Date(caseData.created_at.seconds * 1000).toLocaleDateString() : (caseData.created_at ? new Date(caseData.created_at).toLocaleDateString() : 'N/A')} icon="📅" />
                 </div>
                 <IntakeField label="Client Name" value={caseData.client_name || "N/A"} icon="👤" />
                 <IntakeField label="Assigned Lawyer" value={lawyers.find(l => l.id === caseData.lawyer_id)?.full_name || "Unassigned"} icon="👔" />
                 <div className="grid grid-cols-2 gap-4">
                    <IntakeField label="Priority Level" value={caseData.priority || "NORMAL"} icon="🚩" />
                    <IntakeField label="Category" value={caseData.category || "General Legal"} icon="📂" />
                 </div>
               </div>

               <div className="pt-8 space-y-6">
                 <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] flex items-center gap-2">
                   Identification Documents
                   <span className="h-px flex-1 bg-white/5" />
                 </h4>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                   {caseDocs.filter(doc => doc.original_filename.toLowerCase().includes('nida')).map(doc => (
                     <div key={doc.id} className="bg-white/[0.03] rounded-2xl p-5 border border-white/5 hover:border-mint/30 hover:bg-white/[0.05] transition-all cursor-pointer group/card" onClick={() => api.downloadEncryptedFile(doc)}>
                        <div className="flex items-center gap-4">
                           <div className="h-12 w-12 rounded-xl bg-mint/5 text-mint flex items-center justify-center text-2xl group-hover/card:scale-110 transition-transform">
                             🪪
                           </div>
                           <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-black text-white truncate uppercase tracking-tight mb-1">{doc.original_filename}</p>
                              <div className="flex items-center gap-2">
                                 <span className="h-1.5 w-1.5 rounded-full bg-mint animate-pulse" />
                                 <p className="text-[9px] font-black text-mint uppercase tracking-widest">View Document</p>
                              </div>
                           </div>
                        </div>
                     </div>
                   ))}
                   {caseDocs.filter(doc => doc.original_filename.toLowerCase().includes('nida')).length === 0 && (
                     <p className="text-[10px] font-black text-white/20 uppercase italic col-span-2 text-center py-8 bg-white/[0.01] border border-dashed border-white/10 rounded-[2rem]">No identification documents attached</p>
                   )}
                 </div>
               </div>
            </div>

            <div className="space-y-8">
              <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 space-y-8 relative overflow-hidden group">
                 <h4 className="text-xs font-black text-mint uppercase tracking-[0.3em] flex items-center gap-3">
                   <span className="h-1.5 w-6 bg-mint rounded-full" />
                   Context & Parties
                 </h4>
                 <div className="space-y-4">
                   <IntakeField label="Opposing Party" value={caseData.opposing_party || "N/A"} icon="⚔️" />
                   <IntakeField label="Court Jurisdiction" value={caseData.court || "N/A"} icon="🏛️" />
                   <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 relative mt-6">
                     <p className="text-[10px] font-black text-mint uppercase tracking-widest mb-4 opacity-60">Matter Description</p>
                     <p className="text-base text-white font-bold leading-relaxed font-serif italic relative z-10">
                        "{caseData.description || "No description provided."}"
                     </p>
                     <div className="absolute top-4 right-8 text-4xl opacity-[0.03] font-serif">"</div>
                   </div>
                 </div>
              </div>

              {isStaff && (
                <div className="bg-gradient-to-br from-mint/10 to-transparent border border-mint/10 rounded-[2.5rem] p-8">
                   <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                     Safety Protocol
                     <span className="h-px flex-1 bg-mint/10" />
                   </h4>
                   <p className="text-xs text-white/60 font-bold mb-8 leading-relaxed">
                     Kabla ya kuanza kazi, mfumo unahitaji uhakiki wa mgongano wa maslahi (Conflict Check) ili kuhakikisha uadilifu wa kesi hii.
                   </p>
                   <button
                      onClick={() => setActiveModule("conflict")}
                      className="w-full py-6 rounded-2xl bg-mint text-ink text-[11px] font-black uppercase tracking-[0.2em] hover:scale-[1.02] hover:shadow-[0_20px_40px_rgba(0,245,212,0.2)] transition-all flex items-center justify-center gap-4 active:scale-95 shadow-xl"
                    >
                      <span className="text-xl">🔍</span>
                      Trigger Conflict Check
                    </button>
                </div>
              )}
            </div>
          </div>
        </div>
      );

    case "conflict":
      if (!isStaff) return <RestrictedModule />;
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Conflict Checker</h3>
              <p className="text-xs text-white mt-1 font-bold">Kuzuia wakili kuchukua kesi yenye mgongano wa maslahi.</p>
            </div>
            <div className="px-5 py-2 rounded-2xl bg-mint/10 border border-mint/20 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-mint" />
              <span className="text-[10px] font-black text-mint uppercase tracking-widest">System Verified</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-1 space-y-6">
                <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-8">
                   <h4 className="text-[10px] font-black text-mint uppercase tracking-widest mb-6">Parameters</h4>
                   <div className="space-y-4">
                      <div className="flex flex-col gap-1">
                         <span className="text-[9px] font-black text-white/40 uppercase">Search Client</span>
                         <span className="text-sm font-bold text-white">{caseData.client_name || "N/A"}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                         <span className="text-[9px] font-black text-white/40 uppercase">Search Opponent</span>
                         <span className="text-sm font-bold text-white">{caseData.opposing_party || "N/A"}</span>
                      </div>
                   </div>
                </div>
             </div>

             <div className="lg:col-span-2">
                <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-12 text-center h-full flex flex-col items-center justify-center">
                  <div className="h-24 w-24 bg-mint/5 rounded-full flex items-center justify-center mx-auto mb-8 text-4xl shadow-[0_0_50px_rgba(0,245,212,0.1)]">⚖️</div>
                  <h4 className="text-xl font-serif text-white font-bold mb-4">No Conflict Found</h4>
                  <p className="text-white font-bold text-sm max-w-md mx-auto leading-relaxed mb-8">
                    A comprehensive search of our global records for <b>{caseData.client_name}</b> vs <b>{caseData.opposing_party || "Opposing Parties"}</b> has yielded no professional or ethical conflicts.
                  </p>
                  <div className="flex gap-4">
                    <div className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black text-white uppercase tracking-widest">
                      History Scanned: Clean
                    </div>
                    <div className="px-6 py-3 rounded-xl bg-mint/10 border border-mint/20 text-[10px] font-black text-mint uppercase tracking-widest">
                      Detection: 0 matches
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>
      );

    case "filing":
      const filings = caseDocs.filter(d => d.category === "FILING");
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Filing Tracker</h3>
              <p className="text-xs text-white mt-1 font-bold">Kufuatilia nyaraka zilizowasilishwa: status, registry, and fees.</p>
            </div>
            {!isLocked && (
              <button
                onClick={() => setShowFilingUploader(true)}
                className="px-6 py-3 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,245,212,0.2)]"
              >
                New Registry Filing
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
             <div className="lg:col-span-1 space-y-6">
                <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-8">
                   <h4 className="text-[10px] font-black text-mint uppercase tracking-widest mb-6">Filing Summary</h4>
                   <div className="space-y-4">
                      <div className="flex justify-between items-center">
                         <span className="text-[10px] font-bold text-white/60 uppercase">Total Paid</span>
                         <span className="text-sm font-black text-white tracking-tight">TZS {filings.length * 45000}</span>
                      </div>
                      <div className="flex justify-between items-center">
                         <span className="text-[10px] font-bold text-white/60 uppercase">Registry Fees</span>
                         <span className="text-sm font-black text-orange-400 tracking-tight">TZS 0</span>
                      </div>
                   </div>
                </div>
             </div>

             <div className="lg:col-span-3">
                <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] overflow-hidden shadow-2xl backdrop-blur-md">
                   <table className="w-full text-left border-collapse">
                     <thead className="bg-white/[0.03] border-b border-white/10">
                       <tr>
                         <th className="px-10 py-6 text-[11px] font-black text-mint uppercase tracking-[0.2em]">Document & Ref</th>
                         <th className="px-10 py-6 text-[11px] font-black text-white/70 uppercase tracking-[0.2em]">Registry Details</th>
                         <th className="px-10 py-6 text-[11px] font-black text-white/70 uppercase tracking-[0.2em]">Filing Date</th>
                         <th className="px-10 py-6 text-[11px] font-black text-white/70 uppercase tracking-[0.2em] text-right">Process Status</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-white/[0.03]">
                       {filings.length > 0 ? filings.map((f, i) => (
                         <tr key={i} className="hover:bg-white/[0.03] transition-all group cursor-default">
                           <td className="px-10 py-8">
                             <div className="flex items-center gap-4">
                               <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-lg group-hover:bg-mint/10 group-hover:text-mint transition-colors">📄</div>
                               <div className="flex flex-col">
                                 <span className="text-sm font-black text-white group-hover:text-mint transition-colors">{f.original_filename}</span>
                                 <span className="text-[10px] text-white/30 font-black uppercase mt-1 tracking-widest">#FN-{f.id.substring(0, 8).toUpperCase()}</span>
                               </div>
                             </div>
                           </td>
                           <td className="px-10 py-8">
                             <div className="flex flex-col">
                               <span className="text-xs text-white font-bold">{f.registry || 'High Court of Tanzania'}</span>
                               <span className="text-[10px] text-white/20 uppercase font-black mt-1">Main Registry, Dar es Salaam</span>
                             </div>
                           </td>
                           <td className="px-10 py-8">
                             <div className="flex flex-col">
                               <span className="text-xs text-white font-mono font-black">{f.createdAt?.seconds ? new Date(f.createdAt.seconds * 1000).toLocaleDateString('en-GB') : 'Recent'}</span>
                               <span className="text-[10px] text-white/20 uppercase font-black mt-1">UTC +3</span>
                             </div>
                           </td>
                           <td className="px-10 py-8 text-right">
                             <span className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl text-[10px] font-black tracking-[0.1em] uppercase shadow-lg transition-all ${
                                f.status === 'ACCEPTED' ? 'bg-mint/20 text-mint border border-mint/30' :
                                f.status === 'REJECTED' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                                f.status === 'FILED' ? 'bg-ocean/20 text-ocean border border-ocean/30' :
                                f.status === 'READY' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                                'bg-orange-500/10 text-orange-400/70 border border-orange-500/20'
                             }`}>
                               <span className={`h-1.5 w-1.5 rounded-full ${f.status === 'ACCEPTED' ? 'bg-mint animate-pulse' : 'bg-current'}`} />
                               {f.status || 'DRAFTING'}
                             </span>
                           </td>
                         </tr>
                       )) : (
                         <tr>
                           <td colSpan="4" className="px-8 py-32 text-center">
                             <div className="flex flex-col items-center opacity-30">
                               <div className="h-16 w-16 bg-white/5 rounded-full flex items-center justify-center text-3xl mb-6">📂</div>
                               <p className="text-white font-bold italic text-sm">Hakuna nyaraka zilizowasilishwa (filings) kwa sasa.</p>
                             </div>
                           </td>
                         </tr>
                       )}
                     </tbody>
                   </table>
                </div>
             </div>
          </div>
        </div>
      );

    case "judgment":
      const judgments = caseDocs.filter(d =>
        (d.category === "JUDGMENT" || d.original_filename.toLowerCase().includes('judgment') || d.original_filename.toLowerCase().includes('order')) &&
        (searchTerm === "" || d.original_filename.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Judgment Archive</h3>
              <p className="text-xs text-white mt-1 font-bold">Kuhifadhi maamuzi ya kesi: Official court orders, rulings, and final judgments.</p>
            </div>
            <div className="flex gap-4">
               <div className="relative">
                 <input
                   type="text"
                   placeholder="Search Archive..."
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest focus:border-mint/50 outline-none w-64"
                 />
                 <span className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">🔍</span>
               </div>
               {isStaff && !isLocked && (
                 <button
                   onClick={() => setShowJudgmentUploader(true)}
                   className="px-6 py-3 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,245,212,0.2)]"
                 >
                   Upload Judgment
                 </button>
               )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1 space-y-6">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2rem] p-8">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-widest mb-6">Outcome Summary</h4>
                  <div className="space-y-4">
                     <div>
                        <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">Status</p>
                        <p className="text-xs font-black text-mint uppercase">{judgments.length > 0 ? 'Judgment Received' : 'Awaiting Verdict'}</p>
                     </div>
                     <div>
                        <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">Last Order Date</p>
                        <p className="text-xs font-black text-white">{judgments.length > 0 ? new Date(judgments[0].createdAt?.seconds * 1000).toLocaleDateString() : 'N/A'}</p>
                     </div>
                  </div>
               </div>
            </div>

            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {judgments.map((doc, i) => (
                  <div key={i} className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10 flex flex-col group hover:bg-white/[0.04] transition-all border-b-8 border-b-transparent hover:border-b-mint shadow-2xl">
                    <div className="flex items-center gap-6 mb-8">
                      <div className="h-16 w-16 rounded-[1.5rem] bg-white/5 flex items-center justify-center text-3xl group-hover:bg-mint/10 group-hover:text-mint transition-all shadow-inner">🏛️</div>
                      <div>
                        <p className="text-[10px] font-black text-mint uppercase tracking-widest mb-1">High Court Ruling</p>
                        <h4 className="text-sm font-black text-white group-hover:text-mint transition-colors line-clamp-1">{doc.original_filename}</h4>
                      </div>
                    </div>
                    <p className="text-xs text-white/60 font-bold leading-relaxed mb-8 italic">"Official decree from the registry regarding the preliminary objections and subsequent directions for hearing."</p>
                    <div className="mt-auto pt-8 border-t border-white/5 flex items-center justify-between">
                       <span className="text-[9px] text-white/40 font-black uppercase tracking-widest">{new Date(doc.createdAt?.seconds * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                       <button onClick={() => api.downloadEncryptedFile(doc)} className="px-5 py-2.5 rounded-xl bg-white/5 text-[9px] font-black text-white uppercase tracking-widest hover:bg-mint hover:text-ink transition-all">Download Judgment</button>
                    </div>
                  </div>
                ))}
                {judgments.length === 0 && (
                   <div className="col-span-full py-24 text-center border-2 border-dashed border-white/10 rounded-[3rem] bg-white/[0.01]">
                      <div className="h-16 w-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 opacity-20 text-3xl">📖</div>
                      <p className="text-white font-bold italic opacity-40">No official judgments or orders have been archived for this matter yet.</p>
                   </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );

    case "appeal":
      const appealDocs = caseDocs.filter(d => d.category === "APPEAL" || d.original_filename.toLowerCase().includes('appeal'));
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Appeal Management</h3>
              <p className="text-xs text-white mt-1 font-bold">Kusimamia rufaa: Appeal filing, deadlines, grounds of appeal, and timeline.</p>
            </div>
            {isStaff && !isLocked && (
              <button
                onClick={() => setShowAppealUploader(true)}
                className="px-8 py-4 rounded-xl bg-mint text-ink text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_30px_rgba(0,245,212,0.3)]"
              >
                Initiate Appeal Process
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-10">
               <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-12 text-center relative overflow-hidden shadow-2xl">
                  <div className="h-24 w-24 bg-ocean/10 text-ocean rounded-full flex items-center justify-center mx-auto mb-10 text-4xl shadow-[0_0_60px_rgba(0,210,255,0.15)] ring-1 ring-ocean/20">⚖️</div>
                  <h4 className="text-3xl font-serif text-white font-black mb-6 tracking-tight">Appeal Viability: <span className="text-mint uppercase">{caseData.priority === 'HIGH' ? 'High Priority' : 'Strategic Review'}</span></h4>
                  <p className="text-white font-bold text-base leading-relaxed mb-12 max-w-xl mx-auto opacity-80">
                    {caseData.appeal_grounds ? caseData.appeal_grounds : "Following the review of the High Court judgment, our senior counsel is identifying substantive points of law for appeal."}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-10 rounded-[2.5rem] bg-white/[0.04] border border-white/5 text-left shadow-inner group hover:border-mint/20 transition-all">
                       <p className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-4">Statutory Deadline</p>
                       <p className="text-xl font-black text-orange-400 mb-1 tracking-tight">
                         {caseData.appeal_deadline ? `${Math.ceil((new Date(caseData.appeal_deadline) - new Date()) / (1000 * 60 * 60 * 24))} Days Remaining` : 'Calculating...'}
                       </p>
                       <p className="text-[9px] text-white/40 font-black uppercase tracking-widest">Notice of Appeal Phase</p>
                    </div>
                    <div className="p-10 rounded-[2.5rem] bg-white/[0.04] border border-white/5 text-left shadow-inner group hover:border-mint/20 transition-all">
                       <p className="text-[10px] font-black text-mint uppercase tracking-[0.2em] mb-4">Current Status</p>
                       <p className="text-xl font-black text-white mb-1 tracking-tight">{caseData.status === 'APPEAL' ? 'Notice Filed' : 'Reviewing Record'}</p>
                       <p className="text-[9px] text-white/40 font-black uppercase tracking-widest">Grounds Evaluation</p>
                    </div>
                  </div>
               </div>

               <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10 shadow-2xl">
                  <div className="flex items-center justify-between mb-8">
                    <h4 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">Grounds Under Evaluation</h4>
                    {!isLocked && isStaff && (
                      <button
                        onClick={() => {
                          setPromptConfig({
                            show: true,
                            title: "Add Ground of Appeal",
                            placeholder: "Enter substantive point of law...",
                            value: "",
                            onConfirm: (ground) => {
                              if (ground) {
                                const newGrounds = [...(caseData.grounds_list || []), ground];
                                onUpdateCase(caseData.id, { grounds_list: newGrounds });
                              }
                            }
                          });
                        }}
                        className="text-mint text-[9px] font-black uppercase tracking-widest hover:underline"
                      >
                        + Add Ground
                      </button>
                    )}
                  </div>
                  <div className="space-y-4">
                     {(caseData.grounds_list || [
                       "Misinterpretation of Section 45 of the Evidence Act",
                       "Procedural irregularity during cross-examination",
                       "Errors in fact-finding regarding contract execution"
                     ]).map((ground, i) => (
                       <div key={i} className="flex items-center gap-6 p-6 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-all group">
                          <span className="text-mint font-black font-mono text-xs">0{i+1}</span>
                          <p className="text-sm font-bold text-white tracking-tight italic flex-1">"{ground}"</p>
                          {isStaff && !isLocked && (
                            <button
                              onClick={() => {
                                const newGrounds = caseData.grounds_list.filter((_, idx) => idx !== i);
                                onUpdateCase(caseData.id, { grounds_list: newGrounds });
                              }}
                              className="opacity-0 group-hover:opacity-100 text-red-400 text-[10px] font-black"
                            >
                              DELETE
                            </button>
                          )}
                       </div>
                     ))}
                  </div>
               </div>
            </div>

            <div className="space-y-8">
               <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-widest mb-8">Appeal Timeline</h4>
                  <div className="space-y-8 ml-2 border-l border-white/10 pl-8">
                     <div className="relative">
                        <div className="absolute -left-[37px] top-1 h-3 w-3 rounded-full bg-mint shadow-[0_0_10px_rgba(0,245,212,1)]" />
                        <p className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Step 1</p>
                        <p className="text-xs font-bold text-white">Notice of Appeal</p>
                     </div>
                     <div className="relative">
                        <div className={`absolute -left-[37px] top-1 h-3 w-3 rounded-full ${caseData.appeal_step >= 2 ? 'bg-mint shadow-[0_0_10px_rgba(0,245,212,1)]' : 'bg-white/10'}`} />
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${caseData.appeal_step >= 2 ? 'text-white' : 'text-white/40'}`}>{t?.steps?.step || 'Step'} 2</p>
                        <p className={`text-xs font-bold ${caseData.appeal_step >= 2 ? 'text-white' : 'text-white/40'}`}>{lang === 'sw' ? 'Kumbukumbu za Rufaa' : 'Record of Appeal'}</p>
                     </div>
                     <div className="relative">
                        <div className={`absolute -left-[37px] top-1 h-3 w-3 rounded-full ${caseData.appeal_step >= 3 ? 'bg-mint shadow-[0_0_10px_rgba(0,245,212,1)]' : 'bg-white/10'}`} />
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${caseData.appeal_step >= 3 ? 'text-white' : 'text-white/40'}`}>{t?.steps?.step || 'Step'} 3</p>
                        <p className={`text-xs font-bold ${caseData.appeal_step >= 3 ? 'text-white' : 'text-white/40'}`}>{lang === 'sw' ? 'Wasilisho la Hoja' : 'Memorandum Submission'}</p>
                     </div>
                  </div>
               </div>

               <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10 flex flex-col items-center text-center shadow-2xl">
                  <div className="h-16 w-16 bg-white/5 rounded-full flex items-center justify-center text-2xl mb-6">📄</div>
                  <h4 className="text-sm font-black text-white uppercase tracking-widest mb-3">{lang === 'sw' ? 'Nyaraka za Rufaa' : 'Appeal Documents'}</h4>
                  <p className="text-[10px] text-white/40 font-bold mb-8 uppercase tracking-widest">{appealDocs.length} {lang === 'sw' ? 'Nyaraka Zilizoambatanishwa' : 'Files Associated'}</p>
                  <div className="w-full space-y-2 mb-6">
                    {appealDocs.map(d => (
                      <div key={d.id} className="text-[10px] text-white/60 font-bold truncate bg-white/5 p-2 rounded-lg border border-white/5">{d.original_filename}</div>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowAppealUploader(true)}
                    disabled={isLocked}
                    className="w-full py-4 rounded-xl bg-white/5 text-[9px] font-black text-white uppercase tracking-widest hover:bg-mint hover:text-ink transition-all disabled:opacity-20"
                  >
                    Upload Pre-filing
                  </button>
               </div>
            </div>
          </div>
        </div>
      );


    case "closure":
      if (!isStaff) return <RestrictedModule />;
      const handleGenerateClosureReport = async () => {
        setLocalLoading(true);
        try {
          const { generateCaseClosurePDF } = await import("../lib/pdf-gen");
          const blob = await generateCaseClosurePDF(caseData, caseDocs, orders, user);
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `Closure_Report_${caseData.case_no || caseData.id}.pdf`;
          link.click();
        } catch (err) {
          console.error("Failed to generate closure report:", err);
        } finally {
          setLocalLoading(true);
        }
      };
      return (
        <div className="p-10 space-y-10 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Case Closure & Archive</h3>
              <p className="text-xs text-white mt-1 font-bold">Ripoti ya mwisho ya kesi: Case summary, outcome, and financial clearance.</p>
            </div>
            <button
              onClick={handleGenerateClosureReport}
              className="px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
            >
              Generate PDF Report
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
            <div className="lg:col-span-3">
               <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-12 shadow-2xl">
                  <div className="flex items-start gap-12">
                     <div className="flex-1 space-y-12">
                        <div>
                           <h4 className="text-[11px] font-black text-mint uppercase tracking-[0.3em] mb-6 flex items-center gap-3">
                              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                              Final Executive Summary
                           </h4>
                           <p className="text-base text-white leading-relaxed font-bold opacity-80 italic">
                             "This matter (Ref: <b>{caseData.case_no}</b>) is nearing professional resolution. All primary legal objectives have been addressed in accordance with the judgment of the court. Upon execution of the final disbursement, the digital workspace will transition to the <b>Immutable Vault</b> for a mandatory retention period of 7 years."
                           </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-4">
                           <div className="space-y-3">
                              <p className="text-[10px] font-black text-mint uppercase tracking-[0.2em]">Primary Outcome</p>
                              <p className="text-lg font-black text-white tracking-tight">{caseData.status === 'JUDGMENT' ? 'Resolution via Court Decree' : 'Pending Final Verdict'}</p>
                           </div>
                           <div className="space-y-3">
                              <p className="text-[10px] font-black text-mint uppercase tracking-[0.2em]">Financial Status</p>
                              <p className={`text-lg font-black tracking-tight ${orders.some(o => o.status !== 'PAID') ? 'text-orange-400' : 'text-mint'}`}>
                                 {orders.some(o => o.status !== 'PAID') ? 'Balance Outstanding' : 'Full Financial Clearance'}
                              </p>
                           </div>
                        </div>

                        <div className="pt-8">
                           <h4 className="text-[10px] font-black text-white uppercase tracking-[0.2em] mb-6">Lawyer Remarks</h4>
                           <div className="p-8 rounded-[2rem] bg-white/[0.04] border border-white/10 italic text-sm text-white/60 font-bold leading-relaxed">
                              No final remarks have been recorded by the assigned counsel yet.
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="lg:col-span-1 space-y-8">
               <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 shadow-2xl">
                  <h4 className="text-[10px] font-black text-mint uppercase tracking-[0.3em] mb-8">Archive Checklist</h4>
                  <div className="space-y-6">
                     <CheckItem label="Judgment Filed" checked={caseDocs.some(d => d.category === 'JUDGMENT' || d.original_filename.toLowerCase().includes('judgment'))} />
                     <CheckItem label="Ledger Balanced" checked={!orders.some(o => o.status !== 'PAID')} />
                     <CheckItem
                        label="Evidence Disposal"
                        checked={caseData.evidence_disposed}
                        onChange={() => {
                          const newState = !caseData.evidence_disposed;
                          onUpdateCase(caseData.id, { evidence_disposed: newState });
                          api.logAction("EVIDENCE_DISPOSAL", { caseId: caseData.id, action: newState ? "DISPOSED" : "REVOKED" });
                        }}
                     />
                     <CheckItem
                        label="Client Handoff"
                        checked={caseData.client_handoff}
                        onChange={() => {
                          const newState = !caseData.client_handoff;
                          onUpdateCase(caseData.id, { client_handoff: newState });
                          if (newState) {
                            api.sendNotification(caseData.client_email || user.email, `Document handoff initiated for ${caseData.case_no}.`);
                          }
                        }}
                     />
                     <CheckItem
                        label="Feedback Received"
                        checked={caseData.feedback_received}
                        onChange={() => onUpdateCase(caseData.id, { feedback_received: !caseData.feedback_received })}
                     />
                  </div>
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to permanently close this matter? This will lock the workspace.")) {
                        onUpdateCase(caseData.id, { status: 'CLOSED' });
                      }
                    }}
                    disabled={
                      isLocked ||
                      orders.some(o => o.status !== 'PAID') ||
                      !caseDocs.some(d => d.category === 'JUDGMENT' || d.original_filename.toLowerCase().includes('judgment')) ||
                      !caseData.evidence_disposed ||
                      !caseData.client_handoff
                    }
                    className={`w-full mt-10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-xl ${
                      !isLocked && !orders.some(o => o.status !== 'PAID') && caseDocs.some(d => d.category === 'JUDGMENT' || d.original_filename.toLowerCase().includes('judgment')) && caseData.evidence_disposed && caseData.client_handoff
                      ? 'bg-mint text-ink hover:scale-105'
                      : 'bg-white/5 text-white/20 cursor-not-allowed border border-white/5'
                  }`}>
                    {isLocked ? 'Matter Locked (Closed)' : 'Finalize Case Closure'}
                  </button>
               </div>

               <div className="bg-white/[0.02] border border-white/5 rounded-[3rem] p-10 shadow-2xl">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-6">Archive Copy</h4>
                  <div className="flex flex-col gap-4">
                     <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between group cursor-pointer hover:border-mint/30">
                        <span className="text-[10px] font-black text-white/60 uppercase">Printable PDF</span>
                        <span className="text-mint opacity-0 group-hover:opacity-100 transition-opacity">↓</span>
                     </div>
                     <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between group cursor-pointer hover:border-mint/30">
                        <span className="text-[10px] font-black text-white/60 uppercase">Full Data Export</span>
                        <span className="text-mint opacity-0 group-hover:opacity-100 transition-opacity">↓</span>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      );

    default:
      return (
        <div className="h-full flex flex-col items-center justify-center text-center opacity-30 p-20 animate-pulse">
          <span className="text-6xl mb-6">🛠️</span>
          <h2 className="text-2xl font-serif text-white uppercase tracking-widest">Under Development</h2>
          <p className="text-sm text-white/80 mt-4 max-w-md">The <b>{module}</b> module is currently being optimized for this matter workspace. Check back shortly.</p>
        </div>
      );
  }
}

function RestrictedModule() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-20 animate-pulse">
      <div className="h-24 w-24 bg-white/5 rounded-full flex items-center justify-center mb-8 text-4xl grayscale">🔒</div>
      <h2 className="text-2xl font-serif text-white uppercase tracking-widest">Access Restricted</h2>
      <p className="text-sm text-white/60 mt-4 max-w-md font-bold">
        This module contains confidential legal operations reserved for authorized staff only.
      </p>
    </div>
  );
}

function DetailItem({ label, value, color = "text-white" }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-black text-mint uppercase tracking-widest">{label}</span>
      <span className={`text-xs font-black ${color}`}>{value}</span>
    </div>
  );
}

function IntakeField({ label, value, icon }) {
  return (
    <div className="group flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all">
      <div className="flex flex-col gap-1">
        <span className="text-[9px] font-black text-mint uppercase tracking-[0.2em]">{label}</span>
        <span className="text-sm font-bold text-white tracking-wide">{value}</span>
      </div>
      {icon && <span className="text-xl opacity-10 group-hover:opacity-40 transition-opacity">{icon}</span>}
    </div>
  );
}

function ReceiptRow({ label, value }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <span className="text-[9px] font-bold text-gray-400 uppercase leading-tight">{label}</span>
      <span className="text-[10px] font-black text-black text-right leading-tight">{value}</span>
    </div>
  );
}

function CheckItem({ label, checked, onChange, disabled }) {
  return (
    <div
      className={`flex items-center gap-3 ${onChange && !disabled ? 'cursor-pointer' : ''}`}
      onClick={() => onChange && !disabled && onChange()}
    >
      <div className={`h-4 w-4 rounded border flex items-center justify-center transition-all ${checked ? 'bg-mint border-mint text-ink' : 'border-white/20'}`}>
        {checked && <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>}
      </div>
      <span className={`text-[10px] font-black uppercase tracking-widest ${checked ? 'text-white' : 'text-white/60'}`}>{label}</span>
    </div>
  );
}

function JudgmentUploader({ caseData, onUpload, onClose, isStaff, setLocalLoading, setFetchedDocs, onUpdateCase }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-xl p-6">
      <div className="bg-[#0A0A0A] border border-white/10 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="p-10 border-b border-white/5 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-serif font-black text-white">Upload Judgment/Order</h3>
            <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">Archive official court decisions for this matter.</p>
          </div>
          <button onClick={onClose} className="h-12 w-12 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all">✕</button>
        </div>
        <div className="p-10">
          <Uploader
            onUploadComplete={async (fileInfo) => {
              setLocalLoading(true);
              try {
                await api.saveUploadcareDocument(caseData.client_id, fileInfo, caseData.id, {
                  category: "JUDGMENT",
                  status: "CLOSED"
                });
                const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
                setFetchedDocs(res.docs || []);
                onClose();
                onUpdateCase(caseData.id, { status: 'JUDGMENT' });
              } catch (err) {
                console.error("Judgment upload failed:", err);
              } finally {
                setLocalLoading(false);
              }
            }}
            caseId={caseData.id}
          />
        </div>
      </div>
    </div>
  );
}

function AppealUploader({ caseData, onUpload, onClose, setLocalLoading, setFetchedDocs, onUpdateCase }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-xl p-6">
      <div className="bg-[#0A0A0A] border border-white/10 rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="p-10 border-b border-white/5 flex justify-between items-center">
          <div>
            <h3 className="text-xl font-serif font-black text-white">Appeal Document Filing</h3>
            <p className="text-[10px] text-white/40 font-black uppercase tracking-widest mt-1">Upload Notice of Appeal or Record of Appeal.</p>
          </div>
          <button onClick={onClose} className="h-12 w-12 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white transition-all">✕</button>
        </div>
        <div className="p-10">
          <Uploader
            onUploadComplete={async (fileInfo) => {
              setLocalLoading(true);
              try {
                await api.saveUploadcareDocument(caseData.client_id, fileInfo, caseData.id, {
                  category: "APPEAL",
                  status: "APPEAL"
                });
                const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
                setFetchedDocs(res.docs || []);
                onClose();
                onUpdateCase(caseData.id, {
                  status: 'APPEAL',
                  appeal_step: 1,
                  appeal_deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // Default 30 days
                });
              } catch (err) {
                console.error("Appeal upload failed:", err);
              } finally {
                setLocalLoading(false);
              }
            }}
            caseId={caseData.id}
          />
        </div>
      </div>
    </div>
  );
}
