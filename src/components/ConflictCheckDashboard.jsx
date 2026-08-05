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

export default function ConflictCheckDashboard({ busy, onCheckConflicts, result, onOpenClient, onOpenCase }) {
  const [partyName, setPartyName] = useState("");
  const [opponentName, setOpponentName] = useState("");

  return (
    <div className="space-y-6 animate-rise">
      <div className="grid gap-6 lg:grid-cols-2">
        <Surface title="Initialize Search" aside={<span className="text-[10px] text-mint uppercase tracking-widest">Compliance</span>}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await onCheckConflicts(partyName, opponentName);
            }}
          >
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Primary Party</label>
              <input
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder="Full Legal Name"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Opposing Party (Optional)</label>
              <input
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-mint"
                placeholder="Full Legal Name"
                value={opponentName}
                onChange={(e) => setOpponentName(e.target.value)}
              />
            </div>
            <button
              className="w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-ink transition hover:scale-[1.02] disabled:opacity-50"
              disabled={busy || !partyName.trim()}
            >
              {busy ? "Analyzing Database..." : "Execute Conflict Check"}
            </button>
          </form>
        </Surface>

        <Surface title="Analysis Result" aside={<span className="text-xs text-white/40">Status: {result ? 'Complete' : 'Idle'}</span>}>
          {!result ? (
            <div className="py-20 text-center">
              <p className="text-white/20 italic">Run a check to see potential legal conflicts.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className={`rounded-xl p-4 ring-1 ${
                result.risk === 'HIGH' ? 'bg-red-500/10 ring-red-500/20 text-red-400' :
                result.risk === 'MEDIUM' ? 'bg-amber-500/10 ring-amber-500/20 text-amber-500' : 'bg-mint/10 ring-mint/20 text-mint'
              }`}>
                <div className="flex items-center gap-2">
                  <div className={`h-2 w-2 rounded-full animate-pulse ${
                    result.risk === 'HIGH' ? 'bg-red-500' :
                    result.risk === 'MEDIUM' ? 'bg-amber-500' : 'bg-mint'
                  }`} />
                  <p className="text-xs font-bold uppercase tracking-widest">Risk Level: {result.risk}</p>
                </div>
                <p className="mt-2 text-sm leading-relaxed">{result.summary}</p>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-white/40 uppercase tracking-widest">Matched Entities</p>
                <div className="max-h-[300px] space-y-2 overflow-auto pr-2">
                  {(result.matches || []).map((m) => (
                    <div key={`${m.kind}-${m.id}`} className="group flex items-center justify-between rounded-xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/10">
                      <div>
                        <p className="font-semibold text-white group-hover:text-mint transition">{m.label}</p>
                        <p className="text-[10px] text-white/30 uppercase tracking-widest mt-1">{m.kind} • ID: {m.id}</p>
                      </div>
                      <button
                        onClick={() => m.kind === "CLIENT" ? onOpenClient(m) : onOpenCase(m)}
                        className="rounded-lg bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white uppercase tracking-widest hover:bg-white/20 transition"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                  {(result.matches || []).length === 0 && (
                    <p className="text-sm text-white/20 py-4 text-center">No exact matches found.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </Surface>
      </div>
    </div>
  );
}
