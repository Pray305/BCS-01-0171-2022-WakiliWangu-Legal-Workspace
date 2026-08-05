import React from "react";
import { translations } from "../lib/translations";

export default function InboxDashboard({
  user,
  cases = [],
  clients = [],
  lang = "en",
  onNavigate
}) {
  const t = translations[lang] || translations.en;

  // Filter cases that have messages or are active for the lawyer
  // Sort by last_message_at or createdAt
  const chatList = React.useMemo(() => {
    return cases
      .filter(c => {
        if (user.role === "LAWYER") return c.lawyer_id === user.id;
        if (user.role === "CLIENT") return true; // App.jsx already filters cases for clients
        return true; // Admin sees all
      })
      .sort((a, b) => {
        const timeA = a.last_message_at?.seconds || a.createdAt?.seconds || 0;
        const timeB = b.last_message_at?.seconds || b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
  }, [cases, user]);

  const getClientName = (clientId) => {
    const client = clients.find(c => c.id === clientId);
    return client?.full_name || "Unknown Client";
  };

  const getInitials = (name) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp.seconds * 1000);
    const now = new Date();
    const diff = now - date;
    const oneDay = 24 * 60 * 60 * 1000;

    if (diff < oneDay && now.getDate() === date.getDate()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diff < oneDay * 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="max-w-3xl mx-auto animate-rise">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Messages</h2>
          <p className="text-sm text-white/40">Secure end-to-end encrypted conversations</p>
        </div>
        <div className="relative">
           <button className="rounded-full bg-white/5 p-2 text-white/60 hover:bg-white/10 transition">
             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
           </button>
        </div>
      </div>

      <div className="space-y-1">
        {chatList.length > 0 ? (
          chatList.map((c) => {
            const clientName = getClientName(c.client_id);
            const initials = getInitials(user.role === "CLIENT" ? (c.lawyer_name || "Advocate") : clientName);
            const isUnread = c.last_message_sender_role && c.last_message_sender_role !== user.role; // Simplified for UI feedback

            return (
              <button
                key={c.id}
                onClick={() => onNavigate("Cases", { caseId: c.id, activeTab: "communication" })}
                className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 transition text-left group"
              >
                {/* Avatar */}
                <div className={`h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0
                  ${c.priority === 'HIGH' ? 'bg-red-500/20 text-red-400' : 'bg-mint/20 text-mint'}`}>
                  {initials}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 border-b border-white/5 pb-1 group-last:border-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className={`text-base font-semibold truncate ${isUnread ? 'text-white' : 'text-white/90'}`}>
                      {user.role === "CLIENT" ? (c.lawyer_name || "Your Advocate") : clientName}
                    </h4>
                    <span className="text-[11px] text-white/30 whitespace-nowrap ml-2">
                      {formatTime(c.last_message_at || c.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate flex-1 ${isUnread ? 'text-white font-medium' : 'text-white/40'}`}>
                      {c.last_message_sender_role === user.role ? 'You: ' : ''}
                      {c.last_message || "No messages yet. Start a conversation."}
                    </p>
                    {c.priority === 'HIGH' && (
                       <span className="h-1.5 w-1.5 rounded-full bg-red-500 ml-2 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                    )}
                  </div>
                  <div className="mt-1">
                    <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">{c.title}</span>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="py-20 text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-white/20">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            </div>
            <h3 className="text-lg font-bold text-white">No messages yet</h3>
            <p className="text-sm text-white/40">Active matters with messages will appear here.</p>
          </div>
        )}
      </div>

      {/* Floating Action Button (Optional, like in the screenshot) */}
      <button
        onClick={() => onNavigate("Cases")}
        className="fixed bottom-8 right-8 h-14 w-14 rounded-2xl bg-mint text-ink shadow-2xl flex items-center justify-center hover:scale-110 transition active:scale-95 z-50 lg:hidden"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
      </button>
    </div>
  );
}
