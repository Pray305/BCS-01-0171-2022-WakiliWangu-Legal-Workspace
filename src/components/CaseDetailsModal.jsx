import React, { useState, useEffect, useRef } from "react";
import { api } from "../lib/api";
import { getT } from "../lib/translations";
import Uploader from "./Uploader";

export default function CaseDetailsModal({
  isOpen,
  onClose,
  caseData,
  user,
  clients = [],
  documents = [],
  lawyers = [],
  onUpdateStatus,
  onUploadDocument,
  onStamp,
  onUpdateCase,
  lang = "en",
  initialEditing = false,
  initialTab = "details",
  t: propsT
}) {
  const t = propsT || getT(lang);
  const [activeTab, setActiveTab] = useState(initialTab); // details, documents, messages
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [localLoading, setLocalLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fetchedDocs, setFetchedDocs] = useState([]);

  const [isEditing, setIsEditing] = useState(initialEditing);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [requiresStamp, setRequiresStamp] = useState(false);
  const [viewingHistoryDoc, setViewingHistoryDoc] = useState(null);
  const [isUploadingVersion, setIsUploadingVersion] = useState(false);

  const messagesEndRef = useRef(null);

  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const isLawyer = user?.role === "LAWYER";
  const isClient = user?.role === "CLIENT";

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (activeTab === "messages") {
      scrollToBottom();
    }
  }, [messages, activeTab]);

  useEffect(() => {
    if (caseData) {
      setEditForm({
        title: caseData.title || "",
        description: caseData.description || ""
      });
    }
  }, [caseData]);

  const lastCaseId = useRef(null);

  useEffect(() => {
    if (caseData?.id && caseData.id !== lastCaseId.current) {
      setIsEditing(initialEditing);
      setActiveTab(initialEditing ? "details" : initialTab);
      setMessages([]);
      setFetchedDocs([]);
      lastCaseId.current = caseData.id;
    }
  }, [caseData?.id, initialEditing, initialTab]);

  // Ensure we have all documents for this specific client/case
  useEffect(() => {
    if (isOpen && caseData?.client_id) {
      api.listDocuments({ client_id: caseData.client_id, limit: 100 })
        .then(res => setFetchedDocs(res.docs || []))
        .catch(err => console.error("Failed to fetch documents:", err));
    }
  }, [isOpen, caseData?.client_id]);

  const caseDocs = React.useMemo(() => {
    const combined = [...documents, ...fetchedDocs];
    const uniqueMap = new Map();
    combined.forEach(d => {
      if (d.id) uniqueMap.set(d.id, d);
    });
    const unique = Array.from(uniqueMap.values());

    return unique.filter(d =>
      String(d.case_id) === String(caseData?.id) ||
      (!d.case_id && String(d.client_id) === String(caseData?.client_id))
    );
  }, [caseData?.id, caseData?.client_id, documents, fetchedDocs]);

  useEffect(() => {
    if (isOpen && activeTab === "messages" && caseData?.id) {
      api.listMessages(caseData.id).then(setMessages);
    }
  }, [isOpen, activeTab, caseData?.id]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const textToSend = newMessage.trim();
    if (!textToSend || localLoading || !caseData?.id) return;

    const payload = {
      case_id: caseData.id,
      sender_uid: user?.uid || user?.id || "unknown",
      sender_email: user?.email || "unknown",
      sender_role: user?.role || "USER",
      text: textToSend,
      recipientEmail: (user?.role === "CLIENT" ? (caseData.lawyer_email || "myombopraygod2001@gmail.com") : (caseData.client_email || "client@wakiliwangu.com")) || "myombopraygod2001@gmail.com"
    };

    try {
      setLocalLoading(true);
      await api.sendMessage(payload);
      setNewMessage("");
      const updated = await api.listMessages(caseData.id);
      setMessages(updated);
    } catch (err) {
      console.error("Chat Error:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleUploadVersion = async (docId, fileInfo) => {
    if (!fileInfo || !user) return;
    setIsUploadingVersion(true);
    try {
      await api.uploadNewVersion(docId, fileInfo, user);
      // Refresh documents
      const res = await api.listDocuments({ client_id: caseData.client_id, limit: 100 });
      setFetchedDocs(res.docs || []);
    } catch (err) {
      console.error("Failed to upload version:", err);
      alert("Version upload failed: " + err.message);
    } finally {
      setIsUploadingVersion(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!onUpdateCase || !caseData?.id) return;
    setLocalLoading(true);
    try {
      await onUpdateCase(caseData.id, editForm);
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to update case:", err);
    } finally {
      setLocalLoading(false);
    }
  };

  if (!caseData) return null;

  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-ink/90 backdrop-blur-md transition-all duration-300 ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}>
      <div className={`w-full max-w-6xl h-[90vh] bg-[#121212] rounded-[2.5rem] border border-white/10 shadow-2xl flex flex-col overflow-hidden transition-all duration-500 ${isOpen ? 'scale-100 translate-y-0 opacity-100' : 'scale-95 translate-y-8 opacity-0'}`}>
        {/* Header */}
        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-white/[0.02] to-transparent">
          <div className="flex-1 mr-8">
            {isEditing ? (
              <input
                className="w-full rounded-2xl border border-white/20 bg-white/5 px-6 py-3 text-xl font-bold text-white outline-none focus:border-mint/50 focus:ring-1 focus:ring-mint/50 transition-all"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder={t.cases.enterTitle}
              />
            ) : (
              <>
                <h2 className="text-3xl font-serif text-white tracking-tight">{caseData.title}</h2>
                <p className="text-xs text-white/40 uppercase font-black tracking-[0.2em] mt-2">
                  {t.cases.caseId}: {caseData.case_no || `MAT-${caseData.id.substring(0, 10).toUpperCase()}`}
                </p>
              </>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isEditing ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSaveEdit}
                  disabled={localLoading}
                  className="rounded-xl bg-mint px-6 py-2.5 text-sm font-bold text-ink hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
                >
                  {localLoading ? t.common.loading : t.common.save}
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl bg-white/5 border border-white/10 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/10 transition-all"
                >
                  {t.common.cancel}
                </button>
              </div>
            ) : (
              (isStaff || isClient) && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="rounded-xl bg-white/5 border border-white/10 p-3 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                  title={t?.cases?.editDetails}
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )
            )}
            <button onClick={onClose} className="h-12 w-12 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white hover:bg-red-500/20 transition-all">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-8 border-b border-white/5 flex gap-12 bg-[#161616]">
          {[
            { id: 'details', label: t.cases.detailsTimeline },
            { id: 'documents', label: t.cases.documents },
            { id: 'messages', label: t.cases.messages }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-6 text-xs font-black uppercase tracking-[0.2em] border-b-2 transition-all ${
                activeTab === tab.id ? 'border-mint text-mint' : 'border-transparent text-white/30 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar">
          {activeTab === 'details' && (
            <div className="space-y-12">
               {/* Visual Timeline */}
               <div className="space-y-8 bg-white/[0.02] p-8 pb-16 rounded-[2rem] border border-white/5">
                  <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.caseProgression}</p>
                  <div className="relative flex justify-between items-center px-10">
                    <div className="absolute top-1/2 left-0 h-1 w-full -translate-y-1/2 bg-white/5 rounded-full" />
                    <div
                      className="absolute top-1/2 left-0 h-1 -translate-y-1/2 bg-mint transition-all duration-1000 shadow-[0_0_15px_rgba(0,245,212,0.4)] rounded-full"
                      style={{
                        width: (() => {
                          const stages = Object.keys(t.cases.workflow || {});
                          const currentIndex = stages.indexOf(caseData.status);
                          if (currentIndex === -1) return '0%';
                          return `${(currentIndex / (stages.length - 1)) * 100}%`;
                        })()
                      }}
                    />
                    {Object.keys(t.cases.workflow || {}).map((stageKey, i) => {
                      const stages = Object.keys(t.cases.workflow || {});
                      const currentIndex = stages.indexOf(caseData.status);
                      const isCompleted = i <= currentIndex;
                      const isActive = i === currentIndex;

                      return (
                        <div key={stageKey} className="relative flex flex-col items-center gap-4">
                          <div className={`h-5 w-5 rounded-full border-2 z-10 transition-all duration-500 ${
                            isCompleted
                            ? 'bg-mint border-mint shadow-[0_0_20px_rgba(0,245,212,0.6)]'
                            : 'bg-ink border-white/20'
                          } ${isActive ? 'scale-125' : 'scale-100'}`} />
                          <div className="absolute -bottom-10 w-32 text-center">
                            <p className={`text-[10px] font-black uppercase tracking-widest leading-tight transition-colors duration-500 ${
                              isCompleted ? 'text-white' : 'text-white/20'
                            }`}>
                              {t.cases.workflow[stageKey]}
                            </p>
                            {isActive && (
                              <div className="mt-1 h-1 w-1 bg-mint rounded-full mx-auto animate-pulse" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
               </div>

               <div className="grid gap-10 sm:grid-cols-2">
                  <div className="space-y-4">
                    <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.clientInfo}</p>
                    <div className="space-y-3 bg-white/[0.03] p-6 rounded-2xl border border-white/5">
                      <p className="text-lg text-white font-bold">
                        {caseData.client?.full_name || caseData.client_name || t.common.unknownClient}
                      </p>
                      <div className="flex flex-col gap-2">
                        <p className="text-sm text-white/50 font-medium flex items-center gap-3">
                          <svg className="h-4 w-4 text-mint/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                          {caseData.client?.email || caseData.client_email}
                        </p>
                        {(caseData.client?.phone || caseData.client_phone) && (
                          <p className="text-sm text-white/50 font-medium flex items-center gap-3">
                            <svg className="h-4 w-4 text-mint/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                            {caseData.client?.phone || caseData.client_phone}
                          </p>
                        )}
                        {(caseData.client_gender || caseData.client_age || caseData.client_region || caseData.client_occupation) && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                            {caseData.client_gender && (
                              <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">{caseData.client_gender}</span>
                            )}
                            {caseData.client_age && (
                              <>
                                <span className="h-1 w-1 rounded-full bg-white/10" />
                                <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">{caseData.client_age} YRS</span>
                              </>
                            )}
                            {caseData.client_occupation && (
                              <>
                                <span className="h-1 w-1 rounded-full bg-white/10" />
                                <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">{caseData.client_occupation}</span>
                              </>
                            )}
                            {caseData.client_region && (
                              <>
                                <span className="h-1 w-1 rounded-full bg-white/10" />
                                <span className="text-[10px] text-white/40 font-black uppercase tracking-widest">{caseData.client_region}</span>
                              </>
                            )}
                          </div>
                        )}
                        {caseData.id_type && (
                          <div className="mt-1">
                            <span className="px-2 py-0.5 rounded bg-mint/5 border border-mint/10 text-[9px] font-black text-mint uppercase tracking-widest">
                              ID: {caseData.id_type.replace(/_/g, ' ')}
                            </span>
                          </div>
                        )}
                        {(caseData.id_front_url || caseData.id_back_url) && (
                          <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                            <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Identity Documents</p>
                            <div className="flex gap-3">
                              {caseData.id_front_url && (
                                <button
                                  onClick={() => window.open(caseData.id_front_url, '_blank')}
                                  className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-mint/10 hover:border-mint/20 transition-all text-[10px] font-bold text-white/60 hover:text-mint uppercase"
                                >
                                  ID Front
                                </button>
                              )}
                              {caseData.id_back_url && (
                                <button
                                  onClick={() => window.open(caseData.id_back_url, '_blank')}
                                  className="flex-1 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-mint/10 hover:border-mint/20 transition-all text-[10px] font-bold text-white/60 hover:text-mint uppercase"
                                >
                                  ID Back
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      {(caseData.client?.client_no || caseData.client_no) && (
                        <p className="text-xs font-bold text-mint/60 uppercase tracking-widest mt-2">{t.cases.clientId}: {caseData.client?.client_no || caseData.client_no}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.statusPriority}</p>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-mint/10 border border-mint/20">
                        <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
                        <span className="text-xs font-black text-mint uppercase tracking-wider">
                          {caseData.status === 'OPEN' ? t.cases.active :
                           caseData.status === 'CLOSED' ? t.cases.closed :
                           caseData.status === 'PENDING' ? t.common.pending : caseData.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-orange-500/10 border border-orange-500/20">
                        <span className="text-xs font-black text-orange-400 uppercase tracking-wider">
                          {t.cases.priorityLevel.replace('{priority}', caseData.priority === 'HIGH' ? t.cases.urgent : caseData.priority === 'MEDIUM' ? t.cases.medium : t.cases.low)}
                        </span>
                      </div>
                    </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.matterDescription}</p>
                    {caseData.category && (
                      <span className="px-3 py-1 rounded bg-white/5 text-[10px] font-black text-mint uppercase tracking-[0.15em]">{caseData.category}</span>
                    )}
                  </div>
                  {isEditing ? (
                    <textarea
                      className="w-full rounded-[2rem] border border-white/10 bg-white/[0.03] p-8 text-base text-white outline-none focus:border-mint/50 focus:ring-1 focus:ring-mint/50 transition-all resize-none shadow-inner"
                      rows={8}
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      placeholder={t.cases.descPlaceholder}
                    />
                  ) : (
                    <div className="rounded-[2rem] bg-white/[0.03] border border-white/5 p-8 text-base text-white/70 leading-relaxed whitespace-pre-wrap min-h-[160px] shadow-inner">
                      {caseData.description || t.cases.noDescription}
                    </div>
                  )}
               </div>

               {caseData.client_notes && (
                 <div className="space-y-6">
                    <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.clientNotes}</p>
                    <div className="rounded-[2rem] bg-ocean/5 border border-ocean/10 p-8 text-base text-white/60 italic leading-relaxed">
                      {caseData.client_notes}
                    </div>
                 </div>
               )}

               <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.associatedDocs}</p>
                    <div className="flex items-center gap-4">
                       {isStaff && (
                         <button
                           onClick={() => setActiveTab('documents')}
                           className="flex items-center gap-2 px-4 py-2 rounded-full bg-mint/10 border border-mint/20 text-xs font-black text-mint uppercase hover:bg-mint/20 transition-all"
                         >
                           <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                           {t.cases.associateDoc}
                         </button>
                       )}
                       <span className="text-xs font-bold text-mint uppercase tracking-wider">{caseDocs.length} {t?.cases?.documents}</span>
                    </div>
                  </div>

                  {caseDocs.length > 0 ? (
                    <div className="grid gap-4">
                      {caseDocs.map(doc => (
                        <div key={doc.id} className="group flex items-center justify-between p-6 rounded-[1.5rem] bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] transition-all">
                          <div className="flex items-center gap-5">
                            <div className="h-12 w-12 rounded-2xl bg-ocean/10 text-ocean flex items-center justify-center text-xl relative group-hover:scale-110 transition-transform">
                              📄
                            </div>
                            <div>
                              <p className="text-sm font-bold text-white">{doc.original_filename}</p>
                              <div className="flex items-center gap-3 mt-1.5">
                                <p className="text-[10px] text-white/30 uppercase tracking-[0.1em] font-black">
                                  {doc.status === 'APPROVED' ? t.common.approved :
                                  doc.status === 'REJECTED' ? t.common.rejected :
                                  doc.status === 'PENDING' ? t.common.pending : doc.status}
                                </p>
                                {doc.is_stamped && (
                                  <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-mint bg-mint/10 px-2 py-0.5 rounded-full border border-mint/20">
                                    <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                    Stamped & Signed
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                               onClick={() => {
                                 const link = document.createElement('a');
                                 link.href = doc.url;
                                 link.setAttribute('download', doc.original_filename);
                                 link.setAttribute('target', '_blank');
                                 document.body.appendChild(link);
                                 link.click();
                                 document.body.removeChild(link);
                               }}
                               className="h-10 w-10 rounded-full bg-mint/10 flex items-center justify-center text-mint hover:bg-mint/20 transition-all"
                               title="Download Document"
                            >
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            </button>
                            <button
                               onClick={() => doc.is_encrypted ? api.downloadEncryptedFile(doc) : window.open(doc.url, '_blank')}
                               className="h-10 w-10 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-mint hover:bg-mint/10 transition-all"
                               title={t?.common?.view}
                            >
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-[2rem] border-2 border-dashed border-white/5 p-12 text-center bg-white/[0.01]">
                       <p className="text-sm text-white/20 font-medium italic">{t?.cases?.noDocsAttached}</p>
                    </div>
                  )}

                  <div
                    onClick={() => {
                      if (caseDocs.length === 0) return;
                      caseDocs.forEach((doc, i) => {
                        setTimeout(() => {
                          if (doc.is_encrypted) {
                            api.downloadEncryptedFile(doc);
                          } else {
                            const link = document.createElement('a');
                            link.href = doc.url;
                            link.setAttribute('download', doc.original_filename);
                            link.setAttribute('target', '_blank');
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }
                          if (!doc.is_read && doc.sender_id !== user.id && onUpdateStatus) {
                            onUpdateStatus(doc.id, doc.status, { is_read: true });
                          }
                        }, i * 800);
                      });
                    }}
                    className={`rounded-[2rem] border-2 border-dashed border-ocean/30 p-12 text-center transition-all bg-ocean/5 relative ${caseDocs.length > 0 ? 'cursor-pointer hover:border-ocean hover:bg-ocean/10' : 'opacity-50'}`}
                  >
                    <div className="flex flex-col items-center gap-4">
                      <div className="h-16 w-16 rounded-full bg-ocean/10 text-ocean flex items-center justify-center">
                        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-base font-bold text-white">
                          {caseDocs.length > 0 ? t?.cases?.downloadAll : t?.cases?.noDocsDownload}
                        </p>
                        <p className="text-xs text-white/40 uppercase font-black tracking-widest mt-2">
                          {caseDocs.length} {t?.cases?.associatedDocs?.toLowerCase()}
                        </p>
                      </div>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-10">
              <div className="flex items-center justify-between border-b border-white/5 pb-6">
                <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t.cases.associatedDocs}</p>
                <span className="px-4 py-1 rounded-full bg-white/5 text-xs font-bold text-white/40 uppercase tracking-wider">{t.cases.filesCount.replace('{n}', caseDocs.length)}</span>
              </div>

              {/* Inline Upload for Clients & Staff */}
              {(isClient || isStaff) && (
                <div className="space-y-6 bg-white/[0.02] p-8 rounded-[2rem] border border-white/5">
                  {/* Visual Stamp Preview */}
                  <div className="flex flex-col items-center justify-center py-8 bg-black/20 rounded-[2rem] border border-white/5 overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-mint/5 via-transparent to-ocean/5 opacity-30" />
                    <div className="relative">
                      {/* Animated Dashed Ring */}
                      <div className={`absolute -inset-6 rounded-full border-2 border-dashed transition-all duration-1000 ${requiresStamp ? 'border-mint/30 rotate-180 scale-110' : 'border-white/5 scale-100'}`} />

                      <div className="relative h-32 w-32 flex items-center justify-center">
                        <img
                          src={user?.stamp_url || "/stamp.png"}
                          alt="WakiliWangu Digital Stamp"
                          className={`h-28 w-28 object-contain transition-all duration-700 pointer-events-none select-none ${requiresStamp ? 'opacity-100 scale-110 rotate-[-12deg] filter drop-shadow-[0_0_20px_rgba(0,255,194,0.4)]' : 'opacity-[0.03] scale-95 grayscale'}`}
                        />
                        {!requiresStamp && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="px-3 py-1.5 border border-white/10 rounded-full bg-white/5 backdrop-blur-sm -rotate-12">
                              <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em]">
                                DIGITAL STAMP
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 px-2">
                    <input
                      type="checkbox"
                      id="require-stamp-modal"
                      checked={requiresStamp}
                      onChange={(e) => setRequiresStamp(e.target.checked)}
                      className="h-5 w-5 rounded border-white/20 bg-white/5 text-mint focus:ring-mint transition-all"
                    />
                    <label htmlFor="require-stamp-modal" className="text-xs font-black uppercase tracking-widest text-white/50 cursor-pointer hover:text-white transition-colors">
                      {t?.documents?.applyStampSig}
                    </label>
                  </div>

                  <div className="rounded-[2rem] border-2 border-dashed border-white/10 p-10 text-center hover:border-mint/50 transition-all bg-white/[0.01] relative group">
                    <Uploader
                      onUploadComplete={async (files) => {
                        if (files && files.length > 0) {
                          setLocalLoading(true);
                          try {
                            const targetClientId = (isClient ? (clients.find(c => c.email === user.email)?.id) : caseData.client_id) || user?.uid;
                            for (const fileInfo of files) {
                              await onUploadDocument(targetClientId, fileInfo, requiresStamp, caseData.id);
                            }
                            setRequiresStamp(false);
                          } catch (err) {
                            console.error("Uploadcare save failed:", err);
                          } finally {
                            setLocalLoading(false);
                          }
                        }
                      }}
                    />
                    <div className="mt-6 space-y-2">
                      <p className="text-sm font-bold text-white">
                        {localLoading ? t.cases.uploading : t.cases.uploadMissing}
                      </p>
                      <p className="text-xs text-white/30 font-medium">{t.cases.uploadLimit}</p>
                    </div>
                  </div>
              </div>
            )}

              <div className="grid gap-6">
                {caseDocs.map(doc => (
                  <div key={doc.id} className="flex flex-col p-6 rounded-[2rem] bg-white/[0.03] border border-white/5 space-y-6 hover:bg-white/[0.04] transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-5">
                        <div className="h-14 w-14 rounded-2xl bg-mint/10 text-mint flex items-center justify-center text-2xl relative shadow-inner">
                          📄
                          {doc.is_encrypted && (
                            <span className="absolute -top-1 -right-1 text-xs" title="Encrypted">🔐</span>
                          )}
                        </div>
                        <div>
                          <p className="text-base font-bold text-white flex items-center gap-3">
                            {doc.original_filename}
                            {!doc.is_read && doc.sender_id !== user.id && (
                              <span className="h-2 w-2 rounded-full bg-mint animate-pulse" />
                            )}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <p className="text-[10px] text-white/40 uppercase font-black tracking-[0.15em]">
                              {doc.status === 'APPROVED' ? t.common.approved :
                               doc.status === 'REJECTED' ? t.common.rejected :
                               doc.status === 'PENDING' ? t.common.pending : doc.status}
                            </p>
                            {doc.is_stamped && (
                              <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-mint bg-mint/10 px-2 py-0.5 rounded-full border border-mint/20">
                                <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                Stamped & Signed
                              </span>
                            )}
                            {doc.versions?.length > 0 && (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-ocean/20 text-ocean font-black tracking-widest">V{doc.versions.length + 1}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = doc.url;
                            link.setAttribute('download', doc.original_filename);
                            link.setAttribute('target', '_blank');
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          className="h-11 w-11 rounded-full bg-mint/10 flex items-center justify-center text-mint hover:bg-mint/20 transition-all shadow-sm"
                          title="Download"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        </button>
                        <button
                          onClick={() => {
                            if (doc.is_encrypted) {
                              api.downloadEncryptedFile(doc);
                            } else {
                              window.open(doc.url, '_blank');
                            }
                            if (!doc.is_read && doc.sender_id !== user.id && onUpdateStatus) {
                              onUpdateStatus(doc.id, doc.status, { is_read: true });
                            }
                          }}
                          className="h-11 w-11 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-mint hover:bg-mint/10 transition-all shadow-sm"
                          title={t.common.view}
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </button>
                        <button
                          onClick={() => setViewingHistoryDoc(viewingHistoryDoc === doc.id ? null : doc.id)}
                          className={`h-11 w-11 rounded-full flex items-center justify-center transition-all shadow-sm ${viewingHistoryDoc === doc.id ? 'bg-mint text-ink' : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'}`}
                          title={t.cases.auditTrail}
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </button>
                      </div>
                    </div>

                    {/* Workflow Controls for Client */}
                    {isClient && doc.status === "DELIVERED" && (
                      <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-white/5">
                        <button
                          onClick={() => onUpdateStatus(doc.id, "CLOSED", { note: t?.notices?.clientAccepted }, user)}
                          className="px-6 py-2.5 rounded-xl bg-mint text-xs font-black uppercase tracking-widest text-ink hover:brightness-110 transition-all shadow-lg shadow-mint/10"
                        >
                          {t?.cases?.acceptClose}
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt(t.cases.reasonPrompt);
                            if (reason) onUpdateStatus(doc.id, "REVISION_REQUESTED", { return_reason: reason, note: t?.notices?.clientRequestedRevision?.replace('{reason}', reason) }, user);
                          }}
                          className="px-6 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-black uppercase tracking-widest text-red-400 hover:bg-red-500/20 transition-all"
                        >
                          {t?.cases?.requestRevision}
                        </button>
                      </div>
                    )}

                    {/* Workflow Controls for Lawyer */}
                    {isLawyer && (
                      <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-white/5">
                        {doc.status === "SUBMITTED" && (
                          <>
                            <button
                              onClick={() => onUpdateStatus(doc.id, "UNDER_REVIEW", { note: t?.notices?.advocateAcceptedReview }, user)}
                              className="px-6 py-2.5 rounded-xl bg-mint text-xs font-black uppercase tracking-widest text-ink hover:brightness-110 transition-all shadow-lg shadow-mint/10"
                            >
                              {t?.cases?.acceptReview}
                            </button>
                            <button
                              onClick={() => {
                                const reason = prompt(t.cases.reasonPrompt);
                                if (reason) onUpdateStatus(doc.id, "REVISION_REQUESTED", { return_reason: reason, note: t?.notices?.advocateRequestedRevision?.replace('{reason}', reason) }, user);
                              }}
                              className="px-6 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-black uppercase tracking-widest text-red-400 hover:bg-red-500/20 transition-all"
                            >
                              {t?.cases?.rejectRevise}
                            </button>
                          </>
                        )}

                        {(doc.status === "UNDER_REVIEW" || doc.status === "IN_PROGRESS" || doc.status === "REVISION_REQUESTED") && (
                          <div className="flex items-center gap-4">
                             <Uploader
                                onUploadComplete={(files) => {
                                  if (files && files[0]) {
                                    handleUploadVersion(doc.id, files[0]);
                                  }
                                }}
                                ctxName={`version-upload-${doc.id}`}
                             />

                             {doc.status !== "PENDING_STAMP" && (
                               <button
                                 onClick={() => onUpdateStatus(doc.id, "PENDING_STAMP", { note: t?.notices?.requestedStamping }, user)}
                                 className="px-6 py-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs font-black uppercase tracking-widest text-purple-400 hover:bg-purple-500/20 transition-all"
                               >
                                 {t?.cases?.requestStamp}
                               </button>
                             )}
                          </div>
                        )}

                        {doc.status === "STAMPED" && (
                          <button
                            onClick={() => onUpdateStatus(doc.id, "DELIVERED", { note: t?.notices?.documentDelivered }, user)}
                            className="px-6 py-2.5 rounded-xl bg-mint text-xs font-black uppercase tracking-widest text-ink hover:brightness-110 transition-all shadow-lg shadow-mint/10"
                          >
                            {t?.cases?.deliverToClient}
                          </button>
                        )}
                      </div>
                    )}

                    {/* History & Audit Trail Viewer */}
                    {viewingHistoryDoc === doc.id && (
                      <div className="mt-6 p-8 rounded-[2rem] bg-black/40 border border-white/5 space-y-8 animate-fadeIn shadow-inner">
                        {/* Audit Trail */}
                        <div className="space-y-6">
                          <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t?.cases?.auditTrail}</p>
                          <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-4">
                            {(doc.audit_trail || []).slice().reverse().map((entry, idx) => (
                              <div key={idx} className="flex gap-4 text-sm">
                                <div className="mt-2 h-2 w-2 rounded-full bg-mint shrink-0 shadow-[0_0_8px_rgba(0,245,212,0.4)]" />
                                <div className="space-y-1">
                                  <p className="font-bold text-white/90">{entry.action.replace(/_/g, ' ')}</p>
                                  <p className="text-white/40 text-[11px] font-medium tracking-wide">
                                    {new Date(entry.at).toLocaleString()} • {entry.by_role || 'User'}: {entry.by}
                                  </p>
                                  {entry.note && <p className="text-mint/60 italic text-xs mt-1 leading-relaxed bg-mint/5 px-3 py-1.5 rounded-lg border border-mint/10">{entry.note}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Versions */}
                        {doc.versions?.length > 0 && (
                          <div className="space-y-6 pt-8 border-t border-white/5">
                            <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em]">{t?.cases?.previousVersions}</p>
                            <div className="grid gap-3">
                              {doc.versions.slice().reverse().map((ver, idx) => (
                                <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 group hover:bg-white/10 transition-all">
                                  <div className="flex items-center gap-4">
                                    <span className="text-xs font-black text-ocean/60 tracking-widest">V{ver.version_no}</span>
                                    <div>
                                      <p className="text-sm font-bold text-white/80">{ver.original_filename}</p>
                                      <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest">{new Date(ver.at?.seconds ? ver.at.seconds * 1000 : ver.at).toLocaleDateString()}</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => api.downloadEncryptedFile({ ...doc, url: ver.url, original_filename: ver.original_filename })}
                                    className="h-9 w-9 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-ocean hover:bg-ocean/10 transition-all"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="flex flex-col h-[65vh] overflow-hidden bg-white/[0.01] rounded-[2.5rem] border border-white/5">
              {/* Secure Banner */}
              <div className="flex justify-center p-6 border-b border-white/5 bg-gradient-to-b from-white/[0.02] to-transparent">
                <div className="flex items-center gap-3 rounded-full bg-white/5 px-6 py-2.5 border border-white/10">
                  <svg className="h-4 w-4 text-mint/40" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                  <p className="text-xs font-black text-white/40 uppercase tracking-[0.2em]">
                    {t.cases.chatDesc}
                  </p>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto px-8 space-y-8 custom-scrollbar py-8">
                {messages.length > 0 ? (
                  messages.map((m, i) => {
                    const isMe = m.sender_uid === (user?.id || user?.uid);
                    const senderName = m.sender_email?.split('@')[0] || m.sender_role;

                    const mDate = m.createdAt?.seconds ? new Date(m.createdAt.seconds * 1000) : new Date(m.createdAt);
                    const prevM = messages[i-1];
                    const prevMDate = prevM ? (prevM.createdAt?.seconds ? new Date(prevM.createdAt.seconds * 1000) : new Date(prevM.createdAt)) : null;

                    const showDate = !prevMDate || mDate.toDateString() !== prevMDate.toDateString();
                    let dateLabel = "";
                    if (showDate) {
                      const today = new Date();
                      const yesterday = new Date();
                      yesterday.setDate(today.getDate() - 1);
                      if (mDate.toDateString() === today.toDateString()) dateLabel = "Today";
                      else if (mDate.toDateString() === yesterday.toDateString()) dateLabel = "Yesterday";
                      else dateLabel = mDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
                    }

                    return (
                      <React.Fragment key={m.id || i}>
                        {showDate && (
                          <div className="flex justify-center my-10">
                            <span className="text-xs font-black text-white/20 uppercase tracking-[0.3em] bg-white/5 px-4 py-1.5 rounded-full border border-white/5">{dateLabel}</span>
                          </div>
                        )}
                        <div className={`flex w-full ${isMe ? 'justify-end' : 'justify-start items-end gap-4'}`}>
                          {!isMe && (
                            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-ocean/40 to-ocean/10 border border-white/10 flex items-center justify-center text-xs font-black text-white shrink-0 shadow-lg">
                              {senderName.substring(0, 1).toUpperCase()}
                            </div>
                          )}

                          <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[70%]`}>
                            <div
                              className={`relative px-6 py-4 shadow-xl transition-all ${
                                isMe
                                  ? 'bg-mint text-ink rounded-[2rem] rounded-tr-md'
                                  : 'bg-[#2a2a2a] text-white rounded-[2rem] rounded-bl-md'
                              }`}
                              onMouseEnter={() => {
                                if (!isMe && !m.is_read && m.id) {
                                  api.markMessageRead(m.id).then(() => {
                                    setMessages(prev => prev.map(msg => msg.id === m.id ? { ...msg, is_read: true } : msg));
                                  });
                                }
                              }}
                            >
                              <p className="text-sm font-medium leading-relaxed">{m.text}</p>
                            </div>
                            <div className="flex items-center gap-2 mt-2 px-2">
                               <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">
                                  {mDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                               </span>
                               {isMe && (
                                 <span className={`text-xs ${m.is_read ? 'text-mint' : 'text-white/20'}`}>
                                   {m.is_read ? '✓✓' : '✓'}
                                 </span>
                               )}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
                    <div className="h-24 w-24 mb-6 rounded-[2rem] border-2 border-dashed border-white flex items-center justify-center">
                       <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    </div>
                    <p className="italic text-base font-medium">{t.common.noData}</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggestion Chips */}
              <div className="flex flex-wrap justify-center gap-3 py-6 border-t border-white/5 bg-white/[0.02]">
                {['Okay', 'Sounds good', 'Sure'].map(chip => (
                  <button
                    key={chip}
                    onClick={() => setNewMessage(chip)}
                    className="px-6 py-2 rounded-full border border-white/10 bg-white/5 text-xs font-black text-white/40 uppercase tracking-[0.15em] hover:bg-white/10 hover:text-white transition-all active:scale-95 shadow-sm"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input Area */}
              <div className="p-8 bg-ink/50 border-t border-white/5">
                <form onSubmit={handleSendMessage} className="flex items-center gap-4">
                   <button type="button" className="h-12 w-12 flex items-center justify-center rounded-full text-white/30 hover:bg-white/5 hover:text-white transition-all">
                      <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                   </button>
                   <button type="button" className="h-12 w-12 flex items-center justify-center rounded-full text-white/30 hover:bg-white/5 hover:text-white transition-all">
                      <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                   </button>

                   <div className="flex-1 flex items-center bg-white/5 rounded-full px-8 py-1.5 border border-white/10 focus-within:border-mint/40 transition-all shadow-inner">
                      <input
                        className="flex-1 bg-transparent border-none outline-none py-3.5 text-base text-white placeholder:text-white/20 font-medium"
                        placeholder="Text message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                      />
                      <button type="button" className="ml-4 text-white/20 hover:text-white transition-colors">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </button>
                   </div>

                   {newMessage.trim() ? (
                     <button
                        type="submit"
                        disabled={localLoading}
                        className="h-14 w-14 flex items-center justify-center rounded-full bg-mint text-ink shadow-xl shadow-mint/20 hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
                     >
                        <svg className="h-6 w-6 rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                     </button>
                   ) : (
                     <button type="button" className="h-14 w-14 flex items-center justify-center rounded-full text-white/30 hover:bg-white/5 hover:text-white transition-all">
                        <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                     </button>
                   )}
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 bg-white/[0.01] text-center">
          <button onClick={onClose} className="text-xs font-black uppercase tracking-[0.3em] text-white/20 hover:text-white transition-all">{t.common.close}</button>
        </div>
      </div>
    </div>
  );
}
