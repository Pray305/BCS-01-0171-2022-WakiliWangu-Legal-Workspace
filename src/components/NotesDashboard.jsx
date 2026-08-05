import React, { useState } from "react";

const Surface = ({ title, children, aside }) => (
  <section className="rounded-2xl bg-white/5 p-6 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

export default function NotesDashboard({ notes = [], onCreateNote, onListNotes, busy }) {
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Surface title="New Internal Note" aside={<span className="text-[10px] text-mint uppercase tracking-widest">Memos</span>}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await onCreateNote(clientId, { title, body });
              setTitle("");
              setBody("");
            }}
          >
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Target Client ID</label>
              <input
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder="Client Reference"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Subject</label>
              <input
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder="Brief title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Content</label>
              <textarea
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder="Detailed internal notes..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                required
              />
            </div>
            <button
              className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
              disabled={busy}
            >
              Archive Note
            </button>
          </form>
        </Surface>

        <Surface title="Archived Memos" aside={
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await onListNotes(clientId); }}>
            <input
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-mint w-24"
              placeholder="Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              required
            />
            <button className="text-[10px] font-bold text-mint uppercase tracking-widest hover:underline">Sync</button>
          </form>
        }>
          <div className="space-y-4 max-h-[600px] overflow-auto pr-2">
            {(Array.isArray(notes) ? notes : []).map((n) => (
              <div key={n.id} className="group rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-white group-hover:text-mint transition">{n.title}</h3>
                  <span className="text-[10px] font-mono text-white/20">#{n.id}</span>
                </div>
                <p className="text-sm text-white/60 leading-relaxed">{n.body}</p>
                <div className="mt-4 flex justify-end border-t border-white/5 pt-3">
                  <span className="text-[10px] text-white/20 uppercase tracking-tighter italic">Verified Internal Record</span>
                </div>
              </div>
            ))}
            {notes.length === 0 && (
              <div className="py-24 text-center">
                <svg className="mx-auto h-12 w-12 text-white/10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p className="mt-4 text-white/20 italic">Select a client to view the case history.</p>
              </div>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}
