import React, { useEffect, useState } from "react";
import { api } from "../lib/api";

export default function PublicVerification() {
  const [serial, setSerial] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const path = window.location.pathname;
    const parts = path.split("/verify/");
    if (parts.length > 1) {
      const s = parts[1].trim();
      if (s) {
        setSerial(s);
        handleVerify(s);
      }
    }
  }, []);

  const handleVerify = async (s) => {
    const targetSerial = s || serial;
    if (!targetSerial) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const doc = await api.getDocumentBySerial(targetSerial);
      if (doc) {
        setResult(doc);
      } else {
        setError("Invalid Serial Number. No document found matching this record.");
      }
    } catch (e) {
      setError("Verification service is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-ink text-white selection:bg-mint/30 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-mint/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 top-20 h-96 w-96 rounded-full bg-ocean/10 blur-3xl" />

      <div className="w-full max-w-xl animate-rise">
        <div className="text-center mb-10">
          <p className="text-sm font-bold text-mint uppercase tracking-[0.3em] mb-4">WakiliWangu Trust Network</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-white">Document Verification</h1>
          <p className="mt-4 text-white/40">Validate the authenticity of stamped legal documents.</p>
        </div>

        <div className="rounded-3xl bg-white/5 p-8 shadow-card ring-1 ring-white/10 backdrop-blur-md">
          <div className="space-y-6">
            <div>
              <label className="text-xs font-semibold text-white/40 uppercase tracking-widest">Stamp Serial Number</label>
              <div className="mt-2 flex gap-3">
                <input
                  className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-lg font-mono text-white outline-none focus:ring-2 focus:ring-mint transition-all"
                  placeholder="e.g. WAKILI-..."
                  value={serial}
                  onChange={(e) => setSerial(e.target.value.toUpperCase())}
                />
                <button
                  onClick={() => handleVerify()}
                  disabled={loading || !serial}
                  className="rounded-2xl bg-mint px-8 py-4 font-bold text-ink hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-4 flex gap-3 items-center animate-fade-in">
                <div className="h-10 w-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-500">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-red-400">Verification Failed</p>
                  <p className="text-xs text-red-400/60">{error}</p>
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-6 animate-fade-in">
                <div className="rounded-2xl bg-mint/10 border border-mint/20 p-6 flex gap-4 items-start">
                  <div className="h-12 w-12 rounded-2xl bg-mint flex items-center justify-center text-ink shadow-[0_0_20px_rgba(0,245,212,0.4)]">
                    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-mint">Authenticity Confirmed</p>
                    <p className="text-sm text-mint/60">This document is a legitimate WakiliWangu stamped object.</p>
                  </div>
                </div>

                <div className="grid gap-4 rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                  <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-4">
                    <div>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Document Name</p>
                      <p className="font-semibold text-white mt-1">{result.original_filename}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Serial Number</p>
                      <p className="font-mono font-semibold text-mint mt-1">{result.stamp_serial}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Date Stamped</p>
                      <p className="font-semibold text-white mt-1">
                        {result.stampedAt?.seconds ? new Date(result.stampedAt.seconds * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Status</p>
                      <p className="font-semibold text-ocean mt-1 uppercase tracking-tighter">{result.status}</p>
                    </div>
                  </div>
                </div>

                {/* Secure Document Preview/Download for Verification */}
                <div className="pt-4">
                   <button
                     onClick={async () => {
                        try {
                           setLoading(true);
                           const decryptedBlob = await api.getDecryptedDocument(result.id);
                           const url = window.URL.createObjectURL(decryptedBlob);
                           const link = document.createElement('a');
                           link.href = url;
                           link.setAttribute('download', `VERIFIED_${result.original_filename}`);
                           document.body.appendChild(link);
                           link.click();
                           document.body.removeChild(link);
                           window.URL.revokeObjectURL(url);
                        } catch (e) {
                           console.error("Verification download failed", e);
                           alert("Unable to decrypt document for preview.");
                        } finally {
                           setLoading(false);
                        }
                     }}
                     disabled={loading}
                     className="w-full py-4 rounded-2xl bg-white/10 border border-white/10 text-sm font-bold hover:bg-white/20 transition-all flex items-center justify-center gap-3 group"
                   >
                     <svg className="h-5 w-5 text-mint group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                     </svg>
                     {loading ? "Decrypting for Preview..." : "Download & View Stamped Document"}
                   </button>
                   <p className="mt-3 text-[10px] text-center text-white/20 uppercase tracking-widest">End-to-end encrypted verification enabled</p>
                </div>

                <div className="text-center">
                   <p className="text-[10px] text-white/20 uppercase tracking-[0.2em]">Verified by WakiliWangu Blockchain-style Audit Trail</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 text-center">
          <a href="/" className="text-sm font-semibold text-white/40 hover:text-mint transition">Back to Home</a>
        </div>
      </div>
    </main>
  );
}
