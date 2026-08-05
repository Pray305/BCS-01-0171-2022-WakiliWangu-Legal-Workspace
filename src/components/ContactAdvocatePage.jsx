import React, { useState, useRef, useEffect } from "react";
import { translations } from "../lib/translations";
import { api } from "../lib/api";
import { getSpecializationLabel } from "../lib/utils";

export default function ContactAdvocatePage({ user, lawyer, lang, onCreateCase, onBack, existingCases = [] }) {
  const t = translations[lang] || translations.en;
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeCaseId, setActiveCaseId] = useState(null);

  useEffect(() => {
    // If there's an existing open case with this lawyer, use it
    const openCase = existingCases.find(c => c.status === 'OPEN');
    if (openCase) {
      setActiveCaseId(openCase.id);
    }
  }, [existingCases]);
  const [chatMessages, setChatMessages] = useState([
    {
      text: "Hello! I am available to assist you. Please provide a brief description of your legal matter or question below, and I will review it shortly.",
      sender: 'lawyer',
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
    }
  ]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || isSubmitting) return;

    const currentMsg = message;
    setIsSubmitting(true);

    try {
      if (!activeCaseId) {
        // First message: Create the case
        const payload = {
          title: `INQUIRY: From ${user.full_name || user.email}`,
          description: "New inquiry from client portal.",
          initialMessage: currentMsg,
          lawyer_id: lawyer?.id,
          lawyer_name: lawyer?.full_name,
          lawyer_email: lawyer?.email,
          client_name: user.full_name,
          client_email: user.email,
          status: 'OPEN',
          priority: 'LOW',
          client_id: user.uid || user.id
        };
        const res = await onCreateCase(payload, []);
        if (res && res.id) {
          setActiveCaseId(res.id);
        }
      } else {
        // Subsequent messages: Send directly to the existing case chat
        await api.sendMessage({
          case_id: activeCaseId,
          sender_uid: user.uid || user.id,
          sender_email: user.email,
          sender_role: user.role,
          text: currentMsg,
          recipientEmail: lawyer?.email || "myombopraygod2001@gmail.com"
        });
      }

      // Update local chat view immediately
      setChatMessages(prev => [...prev, {
        text: currentMsg,
        sender: 'user',
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
      }]);
      setMessage("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto h-[75vh] flex flex-col bg-[#0b141a] rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden animate-rise">
      {/* Chat Header */}
      <div className="p-4 border-b border-white/5 bg-[#202c33] flex items-center">
        <button onClick={onBack} className="text-white/70 hover:text-white transition-colors mr-3">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <div className="h-10 w-10 rounded-full bg-mint/10 border border-mint/20 flex items-center justify-center overflow-hidden mr-3">
           {lawyer?.profile_image ? (
              <img src={lawyer.profile_image} className="h-full w-full object-cover" />
           ) : (
              <span className="text-xl">⚖️</span>
           )}
        </div>
        <h2 className="text-base font-bold text-white leading-tight">{lawyer?.full_name || 'Advocate'}</h2>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar bg-[#0b141a] bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat">
        {/* E2EE Notice */}
        <div className="flex flex-col items-center justify-center py-4 mb-4">
          <div className="max-w-[85%] text-center bg-[#182229] p-2.5 rounded-xl border border-white/5 shadow-sm">
            <p className="text-[12px] text-[#ffd279] leading-relaxed">
              <svg className="h-3 w-3 inline mr-1 -mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Messages and calls are end-to-end encrypted. No one outside of this chat, not even Wakili Portal, can read or listen to them.
            </p>
          </div>
          <div className="mt-4 bg-[#182229] px-3 py-1 rounded-lg">
             <p className="text-[11px] text-white/50 font-medium uppercase tracking-wide">Today</p>
          </div>
        </div>

        {/* Chat History bubbles */}
        {chatMessages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} w-full`}>
            <div className={`relative max-w-[80%] px-3 py-1.5 rounded-xl shadow-sm ${
              msg.sender === 'user'
                ? 'bg-[#005c4b] text-white rounded-tr-none'
                : 'bg-[#202c33] text-white rounded-tl-none'
            }`}>
              <p className="text-[14.5px] leading-tight pr-12">{msg.text}</p>
              <div className="flex items-center justify-end gap-1 mt-1 -mr-1">
                <span className="text-[10px] text-white/50">{msg.time}</span>
                {msg.sender === 'user' && (
                  <svg className="h-3.5 w-3.5 text-mint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7m-5 0l4 4L10 18" />
                  </svg>
                )}
              </div>
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-[#202c33] flex items-center gap-3">
        <div className="flex-1">
          <textarea
            required
            rows={1}
            className="w-full rounded-xl bg-[#2a3942] border-none p-3 text-sm text-white outline-none placeholder:text-white/30 resize-none max-h-[150px]"
            placeholder="Message"
            value={message}
            onChange={e => {
              setMessage(e.target.value);
              e.target.style.height = '42px';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!message.trim() || isSubmitting}
          className="h-12 w-12 bg-[#00a884] rounded-full flex items-center justify-center text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
        >
          {isSubmitting ? (
             <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
          ) : (
            <svg className="h-6 w-6 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          )}
        </button>
      </div>
    </div>

  );
}
