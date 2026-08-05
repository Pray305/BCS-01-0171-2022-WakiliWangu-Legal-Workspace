import React, { useEffect, useMemo, useState, lazy, Suspense, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./lib/firebase";
import { api } from "./lib/api";
import { stampDocumentPDF } from "./lib/pdf-gen";
import LandingPage from "./components/LandingPage";
import ContactUs from "./components/Contact-Us";
import Uploader from "./components/Uploader";
import { translations, getT } from "./lib/translations";
import ErrorBoundary from "./components/ErrorBoundary";

// Lazy load dashboards to reduce initial bundle size
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
const CasesDashboard = lazy(() => import("./components/CasesDashboard"));
const DocumentsDashboard = lazy(() => import("./components/DocumentsDashboard"));
const ClientsDashboard = lazy(() => import("./components/ClientsDashboard"));
const ServicesDashboard = lazy(() => import("./components/ServicesDashboard"));
const LawyersDashboard = lazy(() => import("./components/LawyersDashboard"));
const ClientPortal = lazy(() => import("./components/ClientPortal"));
const EducationHub = lazy(() => import("./components/EducationHub"));
const SmartIntake = lazy(() => import("./components/SmartIntake"));
const LegalAidDashboard = lazy(() => import("./components/LegalAidDashboard"));
const LawyerCommandCenter = lazy(() => import("./components/LawyerCommandCenter"));
const ConflictCheckDashboard = lazy(() => import("./components/ConflictCheckDashboard"));
const OverviewDashboard = lazy(() => import("./components/OverviewDashboard"));
const ProfileDashboard = lazy(() => import("./components/ProfileDashboard"));
const NotesDashboard = lazy(() => import("./components/NotesDashboard"));
const CalendarDashboard = lazy(() => import("./components/CalendarDashboard"));
const PublicVerification = lazy(() => import("./components/PublicVerification"));
const CaseDetailsModal = lazy(() => import("./components/CaseDetailsModal"));
const MatterWorkspace = lazy(() => import("./components/MatterWorkspace"));
const EmergencyHelp = lazy(() => import("./components/EmergencyHelp"));
const InboxDashboard = lazy(() => import("./components/InboxDashboard"));
const FinancialComponents = lazy(() => import("./components/FinancialDashboard").then(m => ({
  default: (props) => (
    <>
      {props.tab === "Orders" && <m.OrdersDashboard {...props} />}
      {props.tab === "Payments" && <m.PaymentsDashboard {...props} />}
      {props.tab === "Invoices" && <m.InvoicesDashboard {...props} />}
    </>
  )
})));

// Error Boundary to prevent the "Blank Screen" on runtime errors
// Moved to its own file for use at root level

const getInitialPath = () => {
  if (typeof window === "undefined") return "/";
  const path = window.location.pathname;
  if (path.startsWith("/verify")) return "/verify";
  if (path.startsWith("/app")) return "/app";
  if (path.startsWith("/register")) return "/register";
  if (path.startsWith("/login")) return "/login";
  if (path.startsWith("/contact")) return "/contact";
  return "/";
};

function Surface({ title, children, aside }) {
  return (
    <section className="rounded-2xl bg-white/5 p-5 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Login({ onLogin, onLoginGoogle, onLoginApple, onForgotPassword, onGoRegister, loading, error, forgotNotice, t }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotReason, setForgotReason] = useState("");
  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-8 overflow-hidden bg-black">
      {/* Background Image - Sharp, Clear and Distant */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src="/background/court.jpg"
          className="h-full w-full object-cover opacity-100"
          alt="background"
        />
        {/* Very light overlay to protect text readability without hiding the image */}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      <section className="relative z-10 mx-auto grid w-full max-w-[1400px] gap-8 lg:grid-cols-2 items-stretch">
        <div className="animate-rise rounded-3xl bg-black/30 p-8 text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-[2px] sm:p-10 flex flex-col justify-center border border-white/10">
          <p className="text-sm uppercase tracking-[0.4em] text-mint font-bold drop-shadow-md">Legal Operations</p>
          <h1 className="mt-6 font-serif text-4xl leading-tight sm:text-6xl text-white drop-shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
            Professional <br/>Legal Workspace
          </h1>
          <div className="mt-8 h-1 w-20 bg-mint rounded-full shadow-lg" />
          <p className="mt-8 max-w-md text-white drop-shadow-md text-lg leading-relaxed font-medium">
            Manage clients, services, orders, payments, documents and invoices in one secure, high-performance environment.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onLogin(email, password);
          }}
          className="animate-rise rounded-3xl bg-black/40 p-8 shadow-2xl ring-1 ring-white/20 backdrop-blur-[4px] sm:p-10 border border-white/10"
        >
          <h2 className="text-2xl font-semibold text-white">Secure Log in</h2>
          <p className="mt-2 text-sm text-white/40">Use your secure account credentials.</p>

          <label className="mt-8 block text-sm font-medium text-white/70">Email</label>
          <input className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white focus:ring-1 focus:ring-mint outline-none" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="mt-5 block text-sm font-medium text-white/70">Password</label>
          <div className="relative mt-2">
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 pr-12 text-white focus:ring-1 focus:ring-mint outline-none"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-mint hover:text-white transition-colors"
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              )}
            </button>
          </div>
          <button type="button" onClick={() => setForgotOpen((v) => !v)} className="mt-3 text-xs font-semibold text-mint hover:underline">
            {forgotOpen ? "Close forgot password" : "Forgot password?"}
          </button>
          {forgotOpen ? (
            <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-white/50">Clients and lawyers can request a reset. Admin will review and set a new password.</p>
              <input
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
                type="email"
                placeholder="Your account email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
              />
              <textarea
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:ring-1 focus:ring-mint outline-none"
                placeholder="Reason (optional)"
                value={forgotReason}
                onChange={(e) => setForgotReason(e.target.value)}
                rows={2}
              />
              <button
                type="button"
                onClick={async () => {
                  await onForgotPassword(forgotEmail, forgotReason);
                  setForgotReason("");
                }}
                className="w-full rounded-lg border border-mint/30 bg-mint/10 px-3 py-2 text-sm font-semibold text-mint transition hover:bg-mint/20 disabled:opacity-50"
                disabled={loading || !forgotEmail}
              >
                {loading ? "Sending..." : "Send reset request"}
              </button>
              {forgotNotice ? <p className="text-xs text-mint">{forgotNotice}</p> : null}
            </div>
          ) : null}
          {error ? <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400 border border-red-500/20">{error}</p> : null}
          <button type="submit" className="mt-7 w-full rounded-xl bg-mint px-4 py-3 text-sm font-semibold text-ink transition hover:scale-[1.02]" disabled={loading}>
            {loading ? "Logging in..." : "Log in"}
          </button>



          <div className="mt-8">
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
              <span className="relative bg-[#1A1A1A] px-4 text-[10px] font-bold uppercase tracking-widest text-white/30">Or Continue With</span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                onClick={onLoginGoogle}
                disabled={loading}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Google
              </button>
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                onClick={onLoginApple}
                disabled={loading}
              >
                <svg className="h-4 w-4 fill-white" viewBox="0 0 384 512">
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
                </svg>
                Apple
              </button>
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-white/40">
            Need an account?{" "}
            <button type="button" onClick={onGoRegister} className="font-semibold text-mint hover:underline">
              Register here
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}

function Register({ onRegister, onLoginGoogle, onLoginApple, onGoLogin, loading, error, lang, t }) {
  const [mode, setMode] = useState("CLIENT"); // CLIENT or LAWYER
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Lawyer specific fields
  const [fullName, setFullName] = useState("");
  const [barNumber, setBarNumber] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [location, setLocation] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState([]);
  const [licenseFile, setLicenseFile] = useState(null);
  const [stampFile, setStampFile] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return;

    const extraData = mode === "LAWYER" ? {
      full_name: fullName,
      bar_number: barNumber,
      specialization: specialization,
      location: location,
      years_experience: yearsExperience,
      languages: selectedLanguages
    } : {
      full_name: "New Client"
    };

    setUploading(true);
    try {
      await onRegister(email, password, mode, extraData, {
        licenseFile,
        stampFile,
        signatureFile
      });
      // Redirection and notice are handled by the onRegister function
    } catch (err) {
      console.error("Submit error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 py-12 sm:p-8 overflow-hidden bg-black">
      {/* Background Image - Matches Login for Consistency */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src="/background/court.jpg"
          className="h-full w-full object-cover opacity-100"
          alt="background"
        />
        <div className="absolute inset-0 bg-black/20" />
      </div>

      <section className="relative z-10 mx-auto grid w-full max-w-[1500px] gap-8 lg:grid-cols-2 items-stretch">
        <div className="animate-rise rounded-3xl bg-black/30 p-8 text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-[2px] sm:p-10 flex flex-col justify-center border border-white/10">
          <p className="text-sm uppercase tracking-[0.4em] text-mint font-bold drop-shadow-md">
            {mode === "CLIENT" ? "Client Onboarding" : "Lawyer Portal"}
          </p>
          <h1 className="mt-6 font-serif text-4xl leading-tight sm:text-6xl text-white drop-shadow-[0_5px_15px_rgba(0,0,0,0.5)]">
            {mode === "CLIENT" ? "Create Secure Account" : "Join as an Approved Lawyer"}
          </h1>
          <div className="mt-8 h-1 w-20 bg-mint rounded-full shadow-lg" />
          <p className="mt-8 max-w-md text-white drop-shadow-md text-lg leading-relaxed font-medium">
            {mode === "CLIENT"
              ? "Access professional legal services, track your cases, and manage documents securely."
              : "Expand your practice. Register your credentials for verification to start accepting digital cases."}
          </p>

          <div className="mt-10 flex gap-4">
            <button
              onClick={() => setMode("CLIENT")}
              className={`flex-1 rounded-2xl p-4 text-left transition ring-1 shadow-lg ${mode === "CLIENT" ? "bg-mint text-ink ring-mint" : "bg-black/40 text-white ring-white/10 hover:bg-black/60 backdrop-blur-md"}`}
            >
              <p className="text-xs font-bold uppercase tracking-widest opacity-60">I am a</p>
              <p className="text-lg font-bold">Client</p>
            </button>
            <button
              onClick={() => setMode("LAWYER")}
              className={`flex-1 rounded-2xl p-4 text-left transition ring-1 shadow-lg ${mode === "LAWYER" ? "bg-ocean text-white ring-ocean" : "bg-black/40 text-white ring-white/10 hover:bg-black/60 backdrop-blur-md"}`}
            >
              <p className="text-xs font-bold uppercase tracking-widest opacity-60">I am a</p>
              <p className="text-lg font-bold">Lawyer</p>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="animate-rise rounded-3xl bg-black/40 p-8 shadow-2xl ring-1 ring-white/20 backdrop-blur-[4px] sm:p-10 border border-white/10"
        >
          <h2 className="text-2xl font-semibold text-white">
            {mode === "CLIENT" ? t.common.submit : t.verification.submitAdvocate}
          </h2>
          <p className="mt-2 text-sm text-white/40">
            {mode === "LAWYER" ? t.verification.pendingDesc.split('(')[0].trim() : "Use a strong password for your security."}
          </p>

          <div className="mt-8 space-y-5">
            {mode === "LAWYER" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.fullName}</label>
                  <input className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-ocean outline-none" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.barNumber}</label>
                  <input className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-ocean outline-none" placeholder="e.g. Roll No. 1234" type="text" value={barNumber} onChange={(e) => setBarNumber(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.specialization}</label>
                  <select
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-bold focus:ring-1 focus:ring-ocean outline-none [&>option]:bg-[#121212] [&>option]:font-bold"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    required
                  >
                    <option value="" className="bg-[#121212] font-bold">{t.profile.selectSpecialty}</option>
                    {Object.entries(t.profile.specialties).map(([key, label]) => (
                      <option key={key} value={translations.en.profile.specialties[key]} className="bg-[#121212] font-bold">
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.lawyers.yearsExpLabel}</label>
                  <input className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-ocean outline-none" placeholder="e.g. 5" type="number" value={yearsExperience} onChange={(e) => setYearsExperience(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.lawyers.location}</label>
                  <input className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-ocean outline-none" placeholder="e.g. Dar es Salaam, Tanzania" type="text" value={location} onChange={(e) => setLocation(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.lawyers.selectLanguages}</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {["English", "Swahili", "French", "Arabic"].map(l => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setSelectedLanguages(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l])}
                        className={`rounded-xl px-4 py-2 text-xs font-bold transition ring-1 ${selectedLanguages.includes(l) ? "bg-ocean text-white ring-ocean" : "bg-white/5 text-white/40 ring-white/10 hover:bg-white/10"}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.licenseFile}</label>
                  <div className="mt-2 relative">
                    <Uploader
                      onUploadComplete={(files) => setLicenseFile(files[0])}
                      ctxName="lawyer-license-upload"
                    />
                    {licenseFile && (
                      <p className="mt-2 text-[10px] text-ocean font-bold uppercase">
                        Selected: {licenseFile.name || licenseFile.originalFilename}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.stampFile}</label>
                  <div className="mt-2 relative">
                    <Uploader
                      onUploadComplete={(files) => setStampFile(files[0])}
                      ctxName="lawyer-stamp-upload"
                    />
                    {stampFile && (
                      <p className="mt-2 text-[10px] text-ocean font-bold uppercase">
                        Selected: {stampFile.name || stampFile.originalFilename}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70">{t.verification.signatureFile}</label>
                  <div className="mt-2 relative">
                    <Uploader
                      onUploadComplete={(files) => setSignatureFile(files[0])}
                      ctxName="lawyer-signature-upload"
                    />
                    {signatureFile && (
                      <p className="mt-2 text-[10px] text-ocean font-bold uppercase">
                        Selected: {signatureFile.name || signatureFile.originalFilename}
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-white/70">{t.common.email}</label>
              <input className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-mint outline-none" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-white/70">{t.common.password}</label>
                <div className="relative mt-2">
                  <input
                    className="w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 pr-12 text-white font-semibold focus:ring-1 focus:ring-mint outline-none"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-mint hover:text-white transition-colors">
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/70">{lang === 'sw' ? 'Thibitisha Nywila' : 'Confirm Password'}</label>
                <input
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-white font-semibold focus:ring-1 focus:ring-mint outline-none"
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {password && confirm && password !== confirm ? <p className="mt-3 text-xs text-red-400">Passwords do not match.</p> : null}
          {error ? <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400 border border-red-500/20">{error}</p> : null}

          <button
            className={`mt-8 w-full rounded-xl px-4 py-4 text-sm font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 shadow-[0_8px_30px_rgb(0,245,212,0.2)] ${mode === 'CLIENT' ? 'bg-mint text-ink' : 'bg-mint text-ink'}`}
            disabled={loading || uploading || !email || !password || password !== confirm}
          >
            {loading || uploading ? t.verification.processing : (mode === "CLIENT" ? t.verification.createClient : t.verification.submitAdvocate)}
          </button>

          <div className="mt-8">
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
              <span className="relative bg-[#1A1A1A] px-4 text-[10px] font-bold uppercase tracking-widest text-white/30">Or Continue With</span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <button type="button" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10" onClick={onLoginGoogle} disabled={loading}>
                <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                Google
              </button>
              <button type="button" className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10" onClick={onLoginApple} disabled={loading}>
                <svg className="h-4 w-4 fill-white" viewBox="0 0 384 512"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>
                Apple
              </button>
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-white/40">
            Already have an account?{" "}
            <button type="button" onClick={onGoLogin} className="font-semibold text-mint hover:underline">
              Log in
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}

function AppHeader({ user, onLogout, tab, setTab, lang }) {
  const t = useMemo(() => getT(lang), [lang]);
  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const isAdmin = user?.role === "ADMIN";
  const tabs = isAdmin
    ? ["Overview", "Clients", "Services", "Orders", "Payments", "Notes", "Documents", "Admin"]
    : isStaff
      ? ["Overview", "Clients", "Services", "Orders", "Payments", "Notes", "Documents", "Invoices"]
      : ["Overview", "Clients", "Orders", "Payments", "Notes", "Documents", "Invoices"];

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{t.sidebar.controlPanel}</p>
            <h1 className="font-serif text-2xl text-ink">{user.email}</h1>
            <p className="text-xs text-slate-500">{t.common.role}: {user.role}</p>
          </div>
          <button onClick={onLogout} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100">{t.nav.logout}</button>
        </div>
        <nav className="flex flex-wrap gap-2 rounded-2xl bg-slate-100/90 p-2 ring-1 ring-slate-200">
          {tabs.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                tab === item ? "bg-ink text-white shadow" : "bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.tabs[item.toLowerCase().replace(" ", "")] || item}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

const TAB_ITEMS = [
  { key: "Overview", title: "Overview", desc: "System and activity" },
  { key: "Inbox", title: "Inbox", desc: "Client Communications" },
  { key: "Profile", title: "Profile", desc: "Username and password" },
  { key: "Lawyers", title: "Advocates", desc: "Approved Lawyers" },
  { key: "Clients", title: "Clients", desc: "Client Directory" },
  { key: "Cases", title: "Matters", desc: "Active & Closed Matters" },
  { key: "Calendar", title: "Calendar", desc: "Deadlines & Court Dates" },
  { key: "Payments", title: "Payments", desc: "Collection tracking" },
  { key: "Documents", title: "Documents", desc: "File management" },
  { key: "Invoices", title: "Invoices", desc: "Invoice output" },
  { key: "Emergency", title: "Emergency Help", desc: "Immediate legal support" },
  { key: "Consultation", title: "Consultation", desc: "Book a session" },
  { key: "Appointments", title: "My Appointments", desc: "Track your sessions" },
  { key: "Contact", title: "Contact", desc: "Message your lawyer" },
  { key: "Admin", title: "Admin", desc: "User & Security Console" }
];

const Sidebar = React.memo(({ tabs, activeTab, onTabChange, onLogout, lang }) => {
  const t = useMemo(() => getT(lang) || {}, [lang]);
  return (
    <aside className="rounded-3xl bg-white/5 p-5 text-white shadow-card ring-1 ring-white/10 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:overflow-auto">
      <div className="mb-6 border-b border-white/10 pb-5">
        <p className="font-serif text-2xl">WakiliWangu</p>
        <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-mint">{t.sidebar.controlPanel}</p>
      </div>
      <nav className="space-y-2">
        {tabs.filter(t => t.key !== "Profile").map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onTabChange(item.key)}
            className={`w-full rounded-xl px-3 py-3 text-left transition ${
              activeTab === item.key ? "bg-mint text-ink shadow" : "bg-white/5 text-white hover:bg-white/10"
            }`}
          >
            <p className="text-sm font-semibold">{item.title}</p>
            <p className={`text-[11px] ${activeTab === item.key ? "text-ink/60" : "text-white/40"}`}>{item.desc}</p>
          </button>
        ))}
      </nav>
      <button onClick={onLogout} className="mt-6 w-full rounded-xl border border-white/10 bg-transparent px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5">
        {t.nav.logout}
      </button>
    </aside>
  );
});

const WorkspaceHeader = React.memo(({ activeTab, user, onProfileClick, lang }) => {
  const t = useMemo(() => getT(lang) || {}, [lang]);

  // Defensive fallback to prevent crashes if activeTab is temporarily undefined
  const title = activeTab?.title || "Workspace";
  const desc = activeTab?.desc || "Management Portal";
  const userRole = user?.role || "USER";

  return (
    <header className="rounded-3xl bg-white/5 p-5 shadow-card ring-1 ring-white/10 backdrop-blur-sm">
      <p className="text-[11px] uppercase tracking-[0.2em] text-mint">{t.sidebar.workspace}</p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-white">{title}</h1>
          <p className="text-sm text-white/40">{desc}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onProfileClick}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-2 py-1.5 text-left shadow-sm transition hover:bg-white/10"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-mint text-xs font-bold text-ink">
              {(user?.email?.[0] || "U").toUpperCase()}
            </span>
            <span className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">{t.common.profile}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-tight ${
                  userRole === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' :
                  userRole === 'LAWYER' ? 'bg-ocean/20 text-ocean' : 'bg-mint/20 text-mint'
                }`}>
                  {userRole}
                </span>
              </div>
              <span className="block text-xs font-semibold text-white">{user?.email || "No Email"}</span>
            </span>
          </button>
          <div className="inline-flex items-center gap-2 rounded-full bg-mint/10 px-3 py-1 text-xs font-semibold text-mint ring-1 ring-mint/20">
            <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_rgba(0,245,212,0.4)]" />
            {t.sidebar.systemOnline}
          </div>
        </div>
      </div>
    </header>
  );
});

export default function App() {
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const authLoadingRef = React.useRef(false);

  useEffect(() => {
    authLoadingRef.current = authLoading;
  }, [authLoading]);
  const [busyCount, setBusyCount] = useState(0);
  const [delayedBusy, setDelayedBusy] = useState(false);
  const busy = busyCount > 0;

  useEffect(() => {
    let timer;
    if (busy || authLoading) {
      timer = setTimeout(() => setDelayedBusy(true), 150);
    } else {
      setDelayedBusy(false);
    }
    return () => clearTimeout(timer);
  }, [busy, authLoading]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [forgotNotice, setForgotNotice] = useState("");
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [routePath, setRoutePath] = useState(getInitialPath);

  // Theme & Language State
  const [theme, setTheme] = useState(() => localStorage.getItem("w-theme") || "dark");
  const [lang, setLang] = useState(() => localStorage.getItem("w-lang") || "en");

  // Data State with local cache check to speed up UI
  const [health, setHealth] = useState(null);
  const [clients, setClients] = useState([]);
  const [cases, setCases] = useState([]);
  const [lastCaseDoc, setLastCaseDoc] = useState(null);
  const [hasMoreCases, setHasMoreCases] = useState(true);
  const [services, setServices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [orderResult, setOrderResult] = useState(null);
  const [paymentRows, setPaymentRows] = useState([]);
  const [notes, setNotes] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [lastDocDoc, setLastDocDoc] = useState(null);
  const [hasMoreDocs, setHasMoreDocs] = useState(true);
  const [invoice, setInvoice] = useState(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState("");
  const [allOrders, setAllOrders] = useState([]);
  const [lastOrderDoc, setLastOrderDoc] = useState(null);
  const [hasMoreOrders, setHasMoreOrders] = useState(true);
  const [allDocuments, setAllDocuments] = useState([]);
  const [selectedGlobalCase, setSelectedGlobalCase] = useState(null);
  const [conflictResult, setConflictResult] = useState(null);
  const [clientJumpQuery, setClientJumpQuery] = useState("");
  const [caseJumpQuery, setCaseJumpQuery] = useState("");
  const [docJumpClientId, setDocJumpClientId] = useState("");
  const [selectedLawyerId, setSelectedLawyerId] = useState(null);
  const [resetRequests, setResetRequests] = useState([]);
  const [legalAidRequests, setLegalAidRequests] = useState([]);
  const [clientUsers, setClientUsers] = useState([]);
  const [lawyerUsers, setLawyerUsers] = useState([]);
  const [lawyerApplications, setLawyerApplications] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [quickStats, setQuickStats] = useState({ clients: 0, cases: 0, orders: 0, lawyers: 0, admins: 0 });
  const [clientPortalLoaded, setClientPortalLoaded] = useState(false);

  const isStaff = user?.role === "ADMIN" || user?.role === "LAWYER";
  const isAdmin = user?.role === "ADMIN";
  const isLawyer = user?.role === "LAWYER";
  const isClientPortal = user?.role === "CLIENT";

  const t = useMemo(() => getT(lang) || {}, [lang]);

  const resolveTranslationPath = useCallback((path, fallback) => {
    if (!path || typeof path !== 'string') return fallback || path;

    // Support both "errors.loginFailed" and just "loginFailed"
    const cleanPath = (path && typeof path === 'string' && path.includes('.')) ? path.split('.')[1] : path;

    if (t.errors && cleanPath && t.errors[cleanPath]) {
      return t.errors[cleanPath];
    }

    const parts = path.split('.');
    let current = t;
    for (const part of parts) {
      if (!current || current[part] === undefined) return fallback || path;
      current = current[part];
    }
    return current;
  }, [t]);

  useEffect(() => {
    localStorage.setItem("w-theme", theme);
    localStorage.setItem("w-lang", lang);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, lang]);

  // Background check for deadlines and notification permissions
  useEffect(() => {
    if (!user) return;

    // Request notification permissions
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    // Real-time notification listener
    const unsubNotifs = api.subscribeNotifications(user.email, (notifs) => {
      setNotifications(notifs);
    });

    const checkDeadlines = async () => {
      try {
        const events = await api.listCalendarEvents({
          client_id: user.role === "CLIENT" ? user.id : undefined
        });

        const now = new Date();
        const upcoming = events.filter(e => {
          const start = new Date(e.start);
          const diff = start.getTime() - now.getTime();
          return diff > 0 && diff < 86400000; // Next 24 hours
        });

        if (upcoming.length > 0 && Notification.permission === "granted") {
          upcoming.forEach(event => {
            new Notification("Upcoming Legal Deadline", {
              body: `${event.title} is scheduled for ${new Date(event.start).toLocaleTimeString()}`,
              icon: "/favicon.ico"
            });
          });
        }
      } catch (e) {
        console.error("Deadline check failed:", e);
      }
    };

    const interval = setInterval(checkDeadlines, 3600000); // Hourly check
    checkDeadlines();

    return () => {
      clearInterval(interval);
      unsubNotifs();
    };
  }, [user]);

  const refreshBaseData = async (activeUser = null) => {
    const currentUser = activeUser || user;
    if (!currentUser) return;

    try {
      // 1. Load ONLY essential dashboard numbers and logs first (Very Fast)
      const [stats, logsRes, healthRes, notifsRes] = await Promise.allSettled([
        api.getQuickStats(),
        api.getAuditLogs(),
        api.health(),
        api.listNotifications(currentUser.email)
      ]);

      if (stats.status === "fulfilled") setQuickStats(stats.value);
      setLogs(logsRes.status === "fulfilled" ? logsRes.value : []);
      setHealth(healthRes.status === "fulfilled" ? healthRes.value : null);
      setNotifications(notifsRes.status === "fulfilled" ? notifsRes.value : []);

      // 2. Pre-fetch relevant data based on role with Session Caching
      if (currentUser.role === "CLIENT") {
        const myClient = await api.getClientByEmail(currentUser.email);
        if (myClient) {
          setClients([myClient]);
          const [docsRes, ordsRes, casesRes, verifiedLawyers] = await Promise.all([
            api.listDocuments({ client_id: myClient.id, limit: 20 }),
            api.listAllOrders({ client_id: myClient.id, limit: 20 }),
            api.listCases({ client_id: myClient.id, limit: 20 }),
            api.listVerifiedLawyers()
          ]);
          setAllDocuments(docsRes.docs || []);
          setDocuments(docsRes.docs || []);
          setLawyerUsers(verifiedLawyers || []);
          setLastDocDoc(docsRes.lastDoc);
          setHasMoreDocs(!!docsRes.lastDoc);

          setAllOrders(ordsRes.docs || []);
          setLastOrderDoc(ordsRes.lastDoc);
          setHasMoreOrders(!!ordsRes.lastDoc);

          setCases(casesRes.docs || []);
          setLastCaseDoc(casesRes.lastDoc);
          setHasMoreCases(!!casesRes.lastDoc);
          setClientPortalLoaded(true);
        }
      } else if (currentUser.role === "LAWYER" || currentUser.role === "ADMIN") {
        const [docsRes, casesRes, clientsRes, ordersRes] = await Promise.all([
          api.listDocuments({ limit: 20 }), // Optimized: Limit initial docs too
          api.listCases({ limit: 20 }), // Limit initial load
          api.listClients(200),
          api.listAllOrders({ limit: 20 })
        ]);
        setAllDocuments(docsRes.docs || []);
        setDocuments(docsRes.docs || []);
        setLastDocDoc(docsRes.lastDoc);
        setHasMoreDocs(!!docsRes.lastDoc);

        setCases(casesRes.docs || []);
        setLastCaseDoc(casesRes.lastDoc);
        setHasMoreCases(!!casesRes.lastDoc);

        setAllOrders(ordersRes.docs || []);
        setLastOrderDoc(ordersRes.lastDoc);
        setHasMoreOrders(!!ordersRes.lastDoc);

        setClients(clientsRes || []);
      }

      if (currentUser.role === "ADMIN") {
        loadPendingResetRequests();
        loadLegalAidRequests();
      }
    } catch (e) {
      console.error("Base data refresh failed:", e);
    }
  };

  // Global REAL-TIME Subscriptions for Clients (Session Stability)
  useEffect(() => {
    if (!user || user.role !== "CLIENT") return;

    // 1. Maintain verified lawyers for the entire session (needed for Smart Intake, Advocates list, etc.)
    const unsubLawyers = api.subscribeVerifiedLawyers((lawyers) => {
      console.log("Client Portal: Global verified lawyers synced", lawyers.length);
      setLawyerUsers(lawyers);
    });

    // 2. Maintain orders for status badges and billing accuracy
    let unsubOrders = null;
    if (clients[0]?.id) {
      unsubOrders = api.subscribeOrders({ client_id: clients[0].id }, (res) => {
        setAllOrders(res.docs);
        setLastOrderDoc(res.lastDoc);
        setHasMoreOrders(!!res.lastDoc);
      });
    }

    return () => {
      unsubLawyers();
      if (unsubOrders) unsubOrders();
    };
  }, [user?.id, user?.role, clients[0]?.id]);

  // Lazy load heavy data based on active tab (Primarily for Staff/Admin)
  useEffect(() => {
    if (!user) return;

    let unsubOrders = null;
    let unsubLawyers = null;

    // Staff-only Real-time Subscriptions
    if (isStaff) {
      if (tab === "Orders" || tab === "Invoices" || tab === "Payments" || tab === "Overview") {
        unsubOrders = api.subscribeOrders({}, (res) => {
          setAllOrders(res.docs);
          setLastOrderDoc(res.lastDoc);
          setHasMoreOrders(!!res.lastDoc);
        });
      }

      if (tab === "Lawyers") {
        unsubLawyers = api.subscribeAllLawyers((lawyers) => {
          console.log("Admin Panel: All lawyers loaded", lawyers.length);
          setLawyerUsers(lawyers);
        });
      }
    }

    // Load data for Staff views or Client searching for lawyers
    if (isStaff || (user.role === "CLIENT" && tab === "Lawyers")) {
      if ((tab === "Clients" || tab === "Payments") && isStaff && clients.length === 0) {
        api.listClients(200).then(res => setClients(res || []));
      }
      if ((tab === "Cases" || tab === "Admin" || tab === "Calendar") && isStaff && cases.length === 0) {
        api.listCases({ limit: 200 }).then(res => setCases(res.docs || []));
      }
      if ((tab === "Orders" || tab === "Invoices" || tab === "Payments" || tab === "Clients") && isStaff && clients.length === 0) {
        api.listClients(200).then(res => setClients(res || []));
      }
      if ((tab === "Services" || tab === "Admin" || tab === "Payments") && isStaff && services.length === 0) {
        api.listServices().then(res => setServices(res || []));
      }
      if ((tab === "Orders" || tab === "Invoices" || tab === "Payments") && isStaff && allOrders.length === 0) {
        api.listAllOrders({ limit: 100 }).then(res => {
          setAllOrders(res.docs || []);
          setLastOrderDoc(res.lastDoc);
          setHasMoreOrders(!!res.lastDoc);
        });
      }
      if (tab === "Payments" && isStaff) {
        api.listPayments().then(res => setPaymentRows(res || []));
        if (clients.length === 0) api.listClients(200).then(res => setClients(res || []));
      }
      if ((tab === "Admin" || tab === "Lawyers" || tab === "Cases") && adminUsers.length === 0) {
        loadAllUsers();
      }
    }

    // Client portal data is now primarily handled in refreshBaseData on login
    // but we can ensure it reloads if for some reason it's missing and they hit a client tab
    if (user.role === "CLIENT" && !clientPortalLoaded && (tab === "Overview" || tab === "Documents" || tab === "Cases" || tab === "Payments" || tab === "Invoices")) {
      api.getClientByEmail(user.email).then(async (myClient) => {
        if (myClient) {
          setClients([myClient]);
          const [docRes, ordsRes, casesRes] = await Promise.all([
            api.listDocuments({ client_id: myClient.id, limit: 100 }),
            api.listAllOrders({ client_id: myClient.id, limit: 20 }),
            api.listCases({ client_id: myClient.id, limit: 20 })
          ]);
          setAllDocuments(docRes.docs || []);
          setAllOrders(ordsRes.docs || []);
          setLastOrderDoc(ordsRes.lastDoc);
          setHasMoreOrders(!!ordsRes.lastDoc);
          setCases(casesRes.docs || []);
          setLastCaseDoc(casesRes.lastDoc);
          setHasMoreCases(!!casesRes.lastDoc);
          setClientPortalLoaded(true);
        }
      });
    }

    return () => {
      if (unsubOrders) unsubOrders();
      if (unsubLawyers) unsubLawyers();
    };
  }, [tab, user, clientPortalLoaded, clients]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setTab("Overview");
        setClients([]);
        setCases([]);
        setServices([]);
        setLogs([]);
        setAllOrders([]);
        setAllDocuments([]);
        setLawyerUsers([]);
        setAdminUsers([]);
        setNotifications([]);
        setLoading(false);

        // Specifically clear profile load errors on logout to prevent them sticking on landing page
        setError(prev => {
          const profileError = resolveTranslationPath("errors.loadProfileFailed", t.errors.loadProfileFailed);
          return prev === profileError ? "" : prev;
        });
        return;
      }

      // If we are currently mid-login in handleLogin, let it handle the profile resolution
      // to avoid race conditions and double-calling api.me()
      if (authLoadingRef.current) {
        console.log("[Auth] Observer skipped: handleLogin is active.");
        return;
      }

      try {
        setError("");
        const me = await api.me(firebaseUser);
        setUser(me);

        // REAL-TIME LISTENER for Lawyers to handle automatic entry upon verification
        if (me && me.role === "LAWYER" && me.verification_status !== "VERIFIED") {
          const { db } = await import("./lib/firebase");
          const { doc, onSnapshot } = await import("firebase/firestore");

          const unsubProfile = onSnapshot(doc(db, "lawyers", me.uid), (docSnap) => {
            if (docSnap.exists()) {
              const newData = docSnap.data();
              if (newData.verification_status === "VERIFIED") {
                setUser(prev => ({ ...prev, ...newData }));
                console.log("[Auth] Lawyer verified! Moving to workspace.");
              }
            }
          });
          // Note: In a production app, we should store unsubProfile to clean it up on logout
        }

        const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
        if (currentPath === "/" || currentPath === "/login" || currentPath === "/app") {
          if (me.role === "ADMIN") {
            setTab("Admin");
          } else {
            setTab("Overview");
          }
        }

        refreshBaseData(me).catch(err => console.error("Background data load error:", err));
      } catch (err) {
        console.error("Profile load error in observer:", err);
        const path = window.location.pathname.replace(/\/$/, "") || "/";
        const isPublic = path === "/" || path === "/login" || path === "/register" || path === "/contact" || path === "/verify";

        // Suppress profile load errors on public pages to avoid distracting toasts
        if (!isPublic && !authLoadingRef.current) {
           const msg = resolveTranslationPath(err.translationKey || err.message, t.errors.loadProfileFailed);
           setError(msg);
        }

        // On fatal profile error, ensure session is cleared to prevent UI glitches
        if (!authLoadingRef.current) {
           api.logout();
           setUser(null);
           // Force clear any profile-related errors if we've landed on a public page
           if (isPublic) {
             setError(prev => {
               const profileError = resolveTranslationPath("errors.loadProfileFailed", t.errors.loadProfileFailed);
               return (prev === profileError || (prev && prev.includes("profile"))) ? "" : prev;
             });
           }
        }
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [t, resolveTranslationPath]);

  useEffect(() => {
    const onPop = () => {
      setRoutePath(getInitialPath());
      setError("");
      setNotice("");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Clear transient errors when navigating to landing or public pages
  useEffect(() => {
    const path = routePath.replace(/\/$/, "") || "/";
    const isPublic = path === "/" || path === "/contact" || path === "/verify" || path === "/register";

    // Specifically clear profile and login errors on the main landing page and public routes
    // On /login, we keep the error if it was a direct result of a login attempt
    if (isPublic && error) {
      console.log("[Auth] Aggressive cleanup of sticky error on public page:", path);
      setError("");
    }
  }, [routePath, error]);

  const goTo = useCallback((path) => {
    setError("");
    // We don't clear notice here to allow success messages to persist across redirects (like login)
    setForgotNotice("");
    if (typeof window === "undefined") return;
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setRoutePath(path);
  }, []);

  const goHome = useCallback(() => goTo("/"), [goTo]);
  const goApp = useCallback(() => goTo("/app"), [goTo]);
  const goRegister = useCallback(() => goTo("/register"), [goTo]);
  const goLogin = useCallback(() => goTo("/login"), [goTo]);
  const goContact = useCallback(() => goTo("/contact"), [goTo]);

  const run = useCallback(async (fn, silent = false) => {
    setError("");
    setNotice("");
    if (!silent) setBusyCount(prev => prev + 1);
    try {
      return await fn();
    } catch (e) {
      setError(e.message || "Action failed");
    } finally {
      if (!silent) setBusyCount(prev => Math.max(0, prev - 1));
    }
  }, []);

  const handleUploadDocument = useCallback((clientId, file, requiresStamp, caseId, onProgress, recipientId = null) => run(async () => {
    // Use provided clientId, or fallback to current user's UID to prevent "Client ID required" error
    let targetId = clientId || user?.uid || user?.id;

    if (clientId && clientId.toString().toUpperCase().startsWith("WW-")) {
      const client = await api.getClientByNo(clientId.toUpperCase());
      if (client) targetId = client.id;
    }

    if (!targetId) throw new Error("Authentication error: Please log in again.");

    const fileName = file.name || file.originalFilename || "document";
    const tempId = `temp-${Date.now()}`;
    const tempDoc = {
      id: tempId,
      original_filename: fileName,
      status: 'PENDING',
      requires_stamp: requiresStamp,
      created_at: new Date().toISOString(),
      client_id: targetId,
      case_id: caseId,
      recipient_id: recipientId,
      url: file.cdnUrl || '#'
    };

    setAllDocuments(prev => [tempDoc, ...prev]);
    setDocuments(prev => [tempDoc, ...prev]);

    try {
      let uploadedDoc;

      // Detect if this is an Uploadcare metadata object
      if (file.uuid && file.cdnUrl) {
        uploadedDoc = await api.saveUploadcareDocument(targetId, file, caseId, {
          recipient_id: recipientId,
          requires_stamp: requiresStamp
        });
      } else {
        // Legacy manual encryption path
        let fileToUpload = file;
        let extraMetadata = {};

        // Auto-stamp if requested during upload (Lawyers/Staff only for security)
        if (requiresStamp && file.type === "application/pdf" && (user.role === "LAWYER" || user.role === "ADMIN")) {
          try {
            const arrayBuffer = await file.arrayBuffer();
            const stampSerial = `WW-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
            const stampedBlob = await stampDocumentPDF(arrayBuffer, { serial: stampSerial });
            fileToUpload = new File([stampedBlob], file.name, { type: "application/pdf" });
            extraMetadata = {
              stamp_serial: stampSerial,
              stamped_at: new Date().toISOString(),
              status: "VERIFIED" // Auto-verify if lawyer stamps it themselves
            };
          } catch (stampErr) {
            console.error("Auto-stamping failed, uploading original:", stampErr);
          }
        }

        uploadedDoc = await api.uploadDocument(targetId, fileToUpload, requiresStamp, caseId, onProgress, recipientId, extraMetadata);
      }

      const updater = prev => prev.map(d => d.id === tempId ? uploadedDoc : d);
      setAllDocuments(updater);
      setDocuments(updater);
      setNotice(t.notices.docUploaded);
      return uploadedDoc;
    } catch (err) {
      const filterer = prev => prev.filter(d => d.id !== tempId);
      setAllDocuments(filterer);
      setDocuments(filterer);
      throw err;
    }
  }, !!onProgress), [user]);

  const handleStamp = useCallback((docId, metadata = {}) => run(async () => {
    console.log("Starting stamp process for doc:", docId);

    // 1. Get Document Metadata (Try cache first, then DB)
    let docToStamp = allDocuments.find(d => d.id === docId) ||
                     cases.flatMap(c => c.documents || []).find(d => d.id === docId);

    if (!docToStamp) {
      console.log("Doc not in cache, fetching from DB...");
      const dSnap = await api.getDocument(docId);
      if (dSnap) docToStamp = dSnap;
    }

    if (!docToStamp) throw new Error("Document meta-data not found.");

    // 2. Decrypt existing document
    const decryptedBlob = await api.getDecryptedDocument(docId);
    const arrayBuffer = await decryptedBlob.arrayBuffer();

    // 3. Generate Stamp
    const stampSerial = metadata.stamp_serial || `LS-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const stampedBlob = await stampDocumentPDF(arrayBuffer, {
      serial: stampSerial,
      marker: metadata.marker,
      stampUrl: user.stamp_url,
      signatureUrl: user.signature_url
    });

    // 4. Re-encrypt and Upload
    const { url } = await api.uploadStampedDocument(
      docToStamp.client_id,
      stampedBlob,
      `stamped_${docToStamp.original_filename}`,
      docToStamp.case_id
    );

    // 5. Update status and metadata in Firestore
    await api.stampDocument(docId, {
      url,
      stamp_serial: stampSerial,
      ...metadata
    });

    // Refresh documents
    const refreshId = selectedGlobalCase?.client_id || (user.role === 'CLIENT' ? (await api.getClientByEmail(user.email))?.id : null);
    const docRes = await api.listDocuments({ client_id: refreshId, limit: 100 });
    setAllDocuments(docRes.docs || []);
    setDocuments(docRes.docs || []);
    setNotice(t.notices.docStamped);
    console.log("Stamp process completed successfully.");
  }), [allDocuments, cases, user, t, selectedGlobalCase]);

  const handleCreateCase = useCallback((payload, files = [], onProgress) => run(async () => {
    // Tenganisha ujumbe wa kuanzia kama upo
    console.log("Starting case creation with payload:", payload);
    const { initialMessage, ...casePayload } = payload;

    // Ensure Lawyer is assigned if they are creating the case
    if (user.role === 'LAWYER' && !casePayload.lawyer_id) {
      console.log("Auto-assigning creating lawyer as lawyer_id");
      casePayload.lawyer_id = user.id;
    }

    console.log("Calling api.createCase...");
    const res = await api.createCase(casePayload);
    const caseId = res.id;
    console.log("Case created with ID:", caseId);

    // Generate an Order for this case automatically (Intake fee)
    // Wrap in try-catch to ensure case creation isn't aborted by billing permission errors
    try {
      console.log("Calling api.createOrder...");
      const order = await api.createOrder({
        client_id: payload.client_id,
        case_id: caseId,
        amount: 10000,
        currency: "TZS",
        status: "PENDING",
        description: `Legal Intake Fee - ${payload.title}`,
        items: [{ name: "Appointment Request / Intake", price: 10000, qty: 1 }]
      });
      console.log("Order created with ID:", order.id);

      // Link order to the case
      console.log("Calling api.updateCase to link order...");
      await api.updateCase(caseId, { order_id: order.id });
      res.order_id = order.id;
    } catch (orderErr) {
      console.warn("Failed to create intake order (Permission issue?), proceeding with case.", orderErr);
    }

    // Kama kuna ujumbe, uingize kwenye chat mara moja
    if (initialMessage) {
      try {
        console.log("Sending initial message...");
        const lawyer = [...adminUsers, ...lawyerUsers].find(u => u.id === payload.lawyer_id);
        await api.sendMessage({
          case_id: caseId,
          sender_uid: user.id,
          sender_email: user.email,
          sender_role: user.role,
          text: initialMessage,
          recipientEmail: lawyer?.email || "myombopraygod2001@gmail.com"
        });
      } catch (msgErr) {
        console.warn("Failed to send initial message, proceeding.", msgErr);
      }
    }

    // Audit Log
    try {
      console.log("Logging action CASE_CREATED...");
      api.logAction("CASE_CREATED", {
        caseId,
        title: payload.title,
        assignedTo: payload.lawyer_id,
        clientId: payload.client_id
      });
    } catch (logErr) {
      console.warn("Failed to log action.", logErr);
    }

    // Upload attachments in parallel with accurate progress tracking
    if (files.length > 0) {
      const fileProgresses = new Array(files.length).fill(0);
      await Promise.all(files.map((file, idx) => {
        const onFileProgress = (p) => {
          if (onProgress) {
            fileProgresses[idx] = p;
            const aggregateProgress = fileProgresses.reduce((a, b) => a + b, 0) / files.length;
            onProgress(Math.min(99, Math.round(aggregateProgress)));
          }
        };

        // Detect if this is an Uploadcare file or a legacy File object
        if (file.uuid && file.cdnUrl) {
          return api.saveUploadcareDocument(payload.client_id, file, caseId, {
            status: "SUBMITTED"
          });
        } else {
          return api.uploadDocument(payload.client_id, file, false, caseId, onFileProgress);
        }
      }));
    }

    // Refresh both cases, documents, and orders in parallel
    // We use payload.client_id to ensure documents for THIS client are fetched, regardless of who created the case
    const [casesRes, docRes, ordersRes] = await Promise.all([
      api.listCases({
        limit: 20,
        client_id: user.role === 'CLIENT' ? payload.client_id : undefined
      }),
      api.listDocuments({ client_id: payload.client_id, limit: 100 }),
      api.listAllOrders({ client_id: payload.client_id, limit: 100 })
    ]);

    setCases(casesRes.docs || []);
    setLastCaseDoc(casesRes.lastDoc);
    setHasMoreCases(!!casesRes.lastDoc);
    setAllDocuments(docRes.docs || []);
    setAllOrders(ordersRes.docs || []);
    if (onProgress) onProgress(100);

    // --- Notifications (Fire and forget) ---
    const client = clients.find(c => c.id === payload.client_id);
    if (client && client.email) {
      api.sendNotification(client.email, t.notices.newCaseClient.replace("{title}", payload.title));
    }

    if (payload.lawyer_id) {
      const lawyer = [...adminUsers, ...lawyerUsers].find(u => u.id === payload.lawyer_id);
      if (lawyer && lawyer.email) {
        api.sendNotification(lawyer.email, t.notices.newCaseLawyer.replace("{title}", payload.title), "CASE_ASSIGNED", { caseId: res.id });
      }
    } else {
      // Notify all lawyers and admins of a new unassigned request
      [...adminUsers, ...lawyerUsers].forEach(staff => {
        if (staff.email) {
          api.sendNotification(staff.email, t.notices.newCaseRequest.replace("{title}", payload.title), "CASE_REQUEST", { caseId: res.id });
        }
      });
    }

    return res;
  }, !!onProgress), [user, clients, adminUsers, lawyerUsers]);

  const handleDeleteCase = useCallback((id) => run(async () => {
    const target = cases.find(c => c.id === id);
    await api.deleteCase(id);
    await api.logAction("CASE_DELETED", { caseId: id, title: target?.title });
    const res = await api.listCases({ limit: 20 });
    setCases(res.docs);
    setLastCaseDoc(res.lastDoc);
    setHasMoreCases(!!res.lastDoc);
    setNotice(t.notices.caseDeleted);
  }), [cases, t]);

  const handleUpdateCase = useCallback((id, payload) => run(async () => {
    const oldCase = cases.find(c => c.id === id);
    await api.updateCase(id, payload);

    // Audit Log
    const auditDetails = {
      caseId: id,
      changes: payload,
      previousLawyer: oldCase?.lawyer_id || null
    };
    if (payload.lawyer_id !== undefined) auditDetails.newLawyer = payload.lawyer_id;

    await api.logAction("CASE_UPDATED", auditDetails);

    const res = await api.listCases({ limit: 20 });
    setCases(res.docs || []);
    setLastCaseDoc(res.lastDoc);
    setHasMoreCases(!!res.lastDoc);

    // Sync selected global case if open
    if (selectedGlobalCase && selectedGlobalCase.id === id) {
      setSelectedGlobalCase({ ...selectedGlobalCase, ...payload });
    }

    // Notify lawyer if assignment changed
    if (payload.lawyer_id && payload.lawyer_id !== oldCase?.lawyer_id) {
      const lawyer = [...adminUsers, ...lawyerUsers].find(u => u.id === payload.lawyer_id);
      if (lawyer && lawyer.email) {
        api.sendNotification(lawyer.email, t.notices.newCaseLawyer.replace("{title}", oldCase?.title || id), "CASE_ASSIGNED", { caseId: id });
      }

      // Also notify the client
      const client = clients.find(c => c.id === (payload.client_id || oldCase?.client_id));
      if (client && client.email) {
        api.sendNotification(client.email, t.notices.newCaseLawyer.replace("{title}", oldCase?.title || ""), "CASE_UPDATE", { caseId: id, activeTab: "communication" });
      }
    }
  }), [cases, adminUsers, lawyerUsers]);

  const handleLogin = useCallback(async (email, password) => {
    setAuthLoading(true);
    setError("");
    setNotice("");
    try {
      console.log("Starting login for:", email);
      const credential = await api.login(email, password);

      // MUHIMU: Tunapitisha credential.user, sio credential yenyewe
      const me = await api.me(credential.user);

      if (me) {
        setUser(me);
        // Load background data immediately
        refreshBaseData(me).catch(err => console.error("Login data load error:", err));
        goApp();
      } else {
        throw new Error("errors.loadProfileFailed");
      }
    } catch (e) {
      console.error("Login process exception:", e);
      let targetKey = e.translationKey || e.message;

      const isInvalid = e.code === 'auth/invalid-credential' ||
                       e.code === 'auth/user-not-found' ||
                       e.code === 'auth/wrong-password' ||
                       e.message?.includes('invalid-credential');

      if (isInvalid) {
        targetKey = 'errors.invalidCredentials';
      } else if (e.code === 'auth/too-many-requests') {
        targetKey = 'errors.tooManyRequests';
      }

      const msg = resolveTranslationPath(targetKey, t.errors.loginFailed);
      setError(msg);
    } finally {
      setAuthLoading(false);
    }
  }, [t, resolveTranslationPath, goApp]);

  const handleLoginGoogle = useCallback(async () => {
    setAuthLoading(true);
    setError("");
    try {
      await api.loginWithGoogle();
      goApp();
    } catch (e) {
      const msg = resolveTranslationPath(e.translationKey || e.message, t.errors.googleLoginFailed);
      setError(msg);
    } finally {
      setAuthLoading(false);
    }
  }, [goApp, resolveTranslationPath, t.errors.googleLoginFailed]);

  const handleLoginApple = useCallback(async () => {
    setAuthLoading(true);
    setError("");
    try {
      await api.loginWithApple();
      goApp();
    } catch (e) {
      const msg = resolveTranslationPath(e.translationKey || e.message, t.errors.appleLoginFailed);
      setError(msg);
    } finally {
      setAuthLoading(false);
    }
  }, [goApp, resolveTranslationPath, t.errors.appleLoginFailed]);

  const handleRegister = useCallback(async (email, password, role = "CLIENT", extraData = {}, files = {}) => {
    setAuthLoading(true);
    setError("");
    setNotice("");
    try {
      // Logic moved into api.register to handle everything in one atomic-like operation
      const profile = await api.register(email, password, role, extraData, files);

      // Direct logout and redirect
      await api.logout();
      setAuthLoading(false);
      setNotice(t.notices?.registrationSuccessful || "Registration successful! Please login to continue.");
      goLogin();

      return profile;
    } catch (e) {
      console.error("[Register] Error:", e);
      setAuthLoading(false);
      const msg = resolveTranslationPath(e.translationKey || e.message, t.errors.registrationFailed);
      setError(msg);
      throw e;
    }
  }, [goLogin, resolveTranslationPath, t.errors.registrationFailed, t.notices]);

  const handleForgotPassword = async (email, reason) => {
    setAuthLoading(true);
    setError("");
    setForgotNotice("");
    try {
      const response = await api.forgotPassword(email, reason);
      setForgotNotice(resolveTranslationPath(response?.detail, t.common.success));
    } catch (e) {
      const msg = resolveTranslationPath(e.translationKey || e.message, t.errors.resetFailed);
      setError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const loadPendingResetRequests = async () => {
    if (user?.role !== "ADMIN") return;
    const rows = await api.listPasswordResetRequests("PENDING");
    setResetRequests(rows || []);
  };

  const loadLegalAidRequests = async () => {
    if (user?.role !== "ADMIN") return;
    const rows = await api.listLegalAidRequests();
    setLegalAidRequests(rows || []);
  };

  const loadAllUsers = async (activeUser = null) => {
    const currentUser = activeUser || user;
    try {
      if (currentUser?.role === "CLIENT") {
        // Ikiwa ni Client, onSnapshot tayari inashughulikia LawyerUsers.
        // Huna haja ya kuita listVerifiedLawyers hapa kwani itasababisha "flickering"
        if (lawyerUsers.length === 0) {
          const verifiedLawyers = await api.listVerifiedLawyers();
          setLawyerUsers(verifiedLawyers);
        }
        setAdminUsers([]);
        return;
      }

      const res = await api.listAllUsers({ limit: 100 });
      const allUsers = res.docs;
      setAdminUsers(allUsers.filter(u => u.role === "ADMIN"));
      setLawyerUsers(allUsers.filter(u => u.role === "LAWYER" && u.verification_status === "VERIFIED"));

      if (currentUser?.role === "ADMIN" || currentUser?.role === "LAWYER") {
        setLawyerApplications(allUsers.filter(u => u.role === "LAWYER" && u.verification_status === "PENDING"));
        setClientUsers(allUsers.filter(u => u.role === "CLIENT"));
      }
    } catch (e) {
      console.error("Failed to load users:", e);
    }
  };

  const handleVerifyLawyer = async (lawyerId, status, notes) => {
    await run(async () => {
      await api.verifyLawyer(lawyerId, status, notes);
      await loadAllUsers();
      setNotice(t.notices.lawyerApplicationStatus?.replace("{status}", status.toLowerCase()) || `Lawyer application ${status.toLowerCase()}.`);
    });
  };

  const handleUpdateLegalAidStatus = async (requestId, status, notes) => {
    await run(async () => {
      await api.updateLegalAidRequest(requestId, status, notes);
      await loadLegalAidRequests();
      setNotice(t.notices.legalAidStatus?.replace("{status}", status.toLowerCase()) || `Legal aid request ${status.toLowerCase()}.`);
    });
  };

  const handleUpdateProfile = async (payload) => {
    await run(async () => {
      const updated = await api.updateMyProfile(payload);
      setUser(updated);
      setNotice(t.notices.profileUpdated);
    });
  };

  const handleApproveResetRequest = async (requestId, newPassword) => {
    await run(async () => {
      await api.approvePasswordResetRequest(requestId, newPassword);
      await loadPendingResetRequests();
      setNotice(t.notices.passwordResetApproved);
    });
  };

  const handleCheckConflicts = async (partyName, opponentName) => {
    await run(async () => {
      const data = await api.checkConflicts(partyName, opponentName);
      setConflictResult(data);
      setNotice(t.notices.conflictCheckCompleted);
    });
  };

  const handleSearchCases = useCallback(async (q, status, clientId, isLoadMore = false) => {
    await run(async () => {
      const res = await api.listCases({
        q: q || undefined,
        status: status || undefined,
        client_id: clientId || undefined,
        limit: 20,
        lastDoc: isLoadMore ? lastCaseDoc : null
      });

      if (isLoadMore) {
        setCases(prev => [...(Array.isArray(prev) ? prev : []), ...(res.docs || [])]);
      } else {
        setCases(res.docs || []);
      }

      setLastCaseDoc(res.lastDoc);
      setHasMoreCases(!!res.lastDoc);
      if (isLoadMore) setNotice(t.notices.loadMoreCases);
    });
  }, [run, lastCaseDoc, t.notices.loadMoreCases]);

  const openClientFromConflict = (match) => {
    setClientJumpQuery(match.label || String(match.id));
    setTab("Clients");
  };

  const openCaseFromConflict = (match) => {
    setCaseJumpQuery(match.label || String(match.id));
    setTab("Cases");
  };

  const handleAdminCreateUser = async (payload) => {
    await run(async () => {
      await api.createAdminUser({
        email: payload.email,
        password: payload.password,
        role: payload.role,
        full_name: payload.full_name
      });
      await Promise.all([loadAllUsers()]);
      setNotice(t.notices.userCreated);
    });
  };

  const handleAdminUpdateUser = async (userId, payload) => {
    await run(async () => {
      await api.updateAdminUser(userId, {
        email: payload.email,
        role: payload.role,
        full_name: payload.full_name,
        bar_number: payload.bar_number,
        specialization: payload.specialization,
        years_experience: payload.years_experience || payload.experience,
        languages: payload.languages,
        bio: payload.bio
      });
      await Promise.all([loadAllUsers()]);
      setNotice(t.notices.userUpdated);
    });
  };

  const handleAdminDeleteUser = async (userId) => {
    await run(async () => {
      await api.deleteAdminUser(userId);
      await Promise.all([loadAllUsers()]);
      setNotice(t.notices.userDeleted);
    });
  };

  const logout = useCallback(async () => {
    await api.logout();
    setTab("Overview");
    // Clear all data states on logout to ensure privacy
    setClients([]);
    setCases([]);
    setServices([]);
    setAllDocuments([]);
    setAllOrders([]);
    setNotifications([]);
    goHome();
  }, [goHome]);

  const handleProfileClick = useCallback(() => setTab("Profile"), []);

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadPendingResetRequests().catch(() => {});
      loadLegalAidRequests().catch(() => {});
      loadAllUsers().catch(() => {});
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (tab === "Cases") {
      handleSearchCases(caseJumpQuery || "", "", "").catch(() => {});
    }
  }, [tab]);



  const availableTabs = useMemo(() => {
    const t_base = t;
    if (!user) return []; // Defensive check

    const filtered = TAB_ITEMS.filter((t_item) => {
      // 1. Always allow Overview and Profile for everyone
      if (t_item.key === "Overview" || t_item.key === "Profile") return true;

      // 2. Admin-only tabs
      if (t_item.key === "Admin") {
        return isAdmin;
      }

      // 3. Client restrictions
      if (user?.role === "CLIENT") {
        const clientAllowed = ["Invoices", "Cases", "Calendar", "Education", "Smart Intake", "Legal Aid", "Lawyers", "Emergency", "Consultation", "Appointments", "Contact", "Case", "Inbox"];
        return clientAllowed.includes(t_item.key);
      }

      // 4. Global Staff/Lawyer Tabs
      if (isAdmin) {
        const adminAllowed = ["Lawyers", "Cases", "Calendar", "Payments", "Clients", "Documents", "Overview", "Profile", "Admin", "Inbox"];
        return adminAllowed.includes(t_item.key);
      }

      if (isLawyer) {
        // Lawyers have access to the core operational suite
        const lawyerAllowed = ["Cases", "Calendar", "Payments", "Clients", "Documents", "Overview", "Profile", "Inbox"];
        return lawyerAllowed.includes(t_item.key);
      }

      return false;
    });

    // Refine titles and descriptions for all roles
    return filtered.map(t_item => {
      const transKey = t_item.key.toLowerCase().replace(" ", "");
      const baseTitle = (t_base.tabs && t_base.tabs[transKey]) || t_item.title;
      let baseDesc = t_item.desc;

      // Translate descriptions if available in translations.js (optional, but good for UX)
      // For now, let's focus on ensuring clients have clear labels
      if (user?.role === "CLIENT") {
        const cp = t_base.clientPortal || {};
        const cm = t_base.common || {};
        const tb = t_base.tabs || {};
        const cs = t_base.cases || {};

        if (t_item.key === "Clients") return { ...t_item, title: (cp.myVault || "Vault").split(" ")[0] + " " + (cm.details || "Details"), desc: (cm.phone || "Phone") + " & " + (cm.name || "Name") };
        if (t_item.key === "Invoices") return { ...t_item, title: cp.billing || "Billing", desc: (tb.payments || "Payments") + " & " + (tb.invoices || "Invoices") };
        if (t_item.key === "Cases") return { ...t_item, title: tb.cases || "Matters", desc: cs.subtitle || "Track your matters" };
        if (t_item.key === "Calendar") return { ...t_item, title: tb.calendar || "Calendar", desc: tb.calendar || "Calendar" };
        if (t_item.key === "Education") return { ...t_item, title: lang === "sw" ? "Elimu ya Sheria" : "Legal Education", desc: lang === "sw" ? "Jifunze haki zako" : "Learn your rights" };
        if (t_item.key === "Smart Intake") return { ...t_item, title: lang === "sw" ? "Fungua Shauri" : "Smart Intake", desc: lang === "sw" ? "Anza kesi yako hapa" : "Start your case here" };
        if (t_item.key === "Legal Aid") return { ...t_item, title: lang === "sw" ? "Msaada wa Kisheria" : "Legal Aid", desc: lang === "sw" ? "Omba msaada wa bure" : "Apply for pro-bono aid" };
        if (t_item.key === "Lawyers") return { ...t_item, title: lang === "sw" ? "Mawakili Amilifu" : "Active Advocates", desc: lang === "sw" ? "Wasiliana na mawakili" : "View and contact verified advocates" };
        if (t_item.key === "Emergency") return { ...t_item, title: lang === "sw" ? "Msaada wa Dharura" : "Emergency Help", desc: lang === "sw" ? "Msaada wa dharura wa kisheria" : "Immediate legal support" };
        if (t_item.key === "Case") return { ...t_item, title: lang === "sw" ? "Kesi" : "Case", desc: lang === "sw" ? "Maelezo ya Kesi" : "Case Details" };
        if (t_item.key === "Overview") return { ...t_item, title: tb.overview || "Overview", desc: cp.welcome || "Welcome" };
      }

      return { ...t_item, title: baseTitle, desc: baseDesc };
    });
  }, [isAdmin, isLawyer, user, lang]);

  const activeTab = useMemo(() => {
    // Guaranteed fallback object to prevent TypeError: Cannot read property 'title' of undefined
    const fallback = { key: "Overview", title: "Overview", desc: "System and activity" };
    if (!availableTabs || availableTabs.length === 0) return fallback;

    return availableTabs.find((t) => t.key === tab)
           || availableTabs.find(t => t.key === "Overview")
           || availableTabs[0]
           || fallback;
  }, [tab, availableTabs]);

  // Consolidated View Logic to ensure ErrorBoundary protection everywhere
  const renderView = () => {
    if (loading) return (
      <main className="grid min-h-screen place-items-center text-white bg-ink">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 mx-auto border-4 border-mint/20 border-t-mint rounded-full animate-spin"></div>
          <p className="animate-pulse">Loading workspace...</p>
        </div>
      </main>
    );

    if (routePath === "/") return (
      <LandingPage
        onEnter={user ? goApp : goLogin}
        onRegister={goRegister}
        onContact={goContact}
        theme={theme}
        setTheme={setTheme}
        lang={lang}
        setLang={setLang}
        t={t}
      />
    );

    if (routePath === "/contact") return <ContactUs onHome={goHome} onEnter={user ? goApp : goLogin} onRegister={goRegister} />;

    if (routePath === "/verify") return (
      <Suspense fallback={<div className="min-h-screen bg-ink grid place-items-center"><div className="h-10 w-10 border-4 border-mint/20 border-t-mint rounded-full animate-spin"></div></div>}>
        <PublicVerification />
      </Suspense>
    );

    if (routePath === "/register") return <Register onRegister={handleRegister} onLoginGoogle={handleLoginGoogle} onLoginApple={handleLoginApple} onGoLogin={goLogin} loading={authLoading} error={error} lang={lang} t={t} />;
    if (routePath === "/login" || !user) return <Login onLogin={handleLogin} onLoginGoogle={handleLoginGoogle} onLoginApple={handleLoginApple} onForgotPassword={handleForgotPassword} onGoRegister={goRegister} loading={authLoading} error={error} forgotNotice={forgotNotice} t={t} />;

    if (user.role === "LAWYER" && user.status === "PENDING") {
      const vt = t.verification || {};
      return (
        <main className="grid min-h-screen place-items-center text-white bg-ink px-6">
          <div className="max-w-md text-center space-y-6">
            <div className="h-20 w-20 mx-auto bg-ocean/20 rounded-3xl flex items-center justify-center text-ocean animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h1 className="font-serif text-3xl">{vt.pendingTitle}</h1>
            <p className="text-white/60">
              {vt.pendingDesc.replace('{email}', user.email)}
            </p>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-left space-y-2">
              <p className="font-bold text-ocean">{vt.nextSteps}:</p>
              <ul className="list-disc list-inside space-y-1 opacity-70">
                <li>{vt.step1}</li>
                <li>{vt.step2}</li>
                <li>{vt.step3}</li>
              </ul>
            </div>
            <button onClick={logout} className="w-full rounded-xl border border-white/10 py-3 text-sm font-bold hover:bg-white/5 transition">
              {t.nav.logout}
            </button>
          </div>
        </main>
      );
    }

    return (
      <main className="min-h-screen bg-ink text-white">
        {isClientPortal ? (
          <div className="mx-auto max-w-7xl px-4 py-6">
            <ErrorBoundary>
              <Suspense fallback={<div className="py-20 text-center animate-pulse">Loading Portal...</div>}>
                <ClientPortal
                  user={user}
                  tab={tab}
                  t={t}
                  clients={clients}
                  cases={cases}
                  orders={allOrders}
                  documents={allDocuments}
                  onNavigate={(k, params) => {
                    if (params?.lawyerId) setSelectedLawyerId(params.lawyerId);
                    if (params?.caseId) {
                      const targetCase = (Array.isArray(cases) ? cases : []).find(c => c.id === params.caseId);
                      if (targetCase) {
                        setSelectedGlobalCase({
                          ...targetCase,
                          _initialTab: params.activeTab || params.initialTab
                        });
                      }
                    }
                    setTab(k);
                  }}
                  onClearLawyer={() => setSelectedLawyerId(null)}
                  onLogout={logout}
                  onViewInvoice={(oid) => {
                    setInvoiceOrderId(oid);
                    setTab("Invoices");
                  }}
                  lang={lang}
                  // Pass necessary props for sub-components
                  lawyerUsers={lawyerUsers}
                  adminUsers={adminUsers}
                  busy={busy}
                  selectedLawyerId={selectedLawyerId}
                  handleCreateCase={handleCreateCase}
                  handleSearchCases={handleSearchCases}
                  caseJumpQuery={caseJumpQuery}
                  allDocuments={allDocuments}
                  handleUploadDocument={handleUploadDocument}
                  onClearGlobalCase={() => setSelectedGlobalCase(null)}
                  onDeleteCase={handleDeleteCase}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-[1900px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:px-8 lg:py-8">
            <Sidebar
              tabs={availableTabs}
              activeTab={tab}
              onTabChange={setTab}
              onLogout={logout}
              lang={lang}
            />

            <section className="space-y-6">
              <WorkspaceHeader
                activeTab={activeTab}
                user={user}
                onProfileClick={handleProfileClick}
                lang={lang}
              />

              <div className="rounded-3xl bg-white/5 p-4 shadow-card ring-1 ring-white/10 sm:p-6">
                <ErrorBoundary>
                  <Suspense fallback={<div className="py-20 text-center text-white/20 animate-pulse">Loading module...</div>}>
                    {tab === "Overview" ? (
                    user.role === "LAWYER" ? (
                    <LawyerCommandCenter
                      user={user}
                      cases={cases}
                      clients={clients}
                      orders={allOrders}
                      documents={allDocuments}
                      notifications={notifications}
                      busy={busy}
                      lang={lang}
                      t={t}
                      onNavigate={(k, params) => {
                        if (params?.lawyer_id) setSelectedLawyerId(params.lawyer_id);
                        if (params?.caseId) {
                           const targetCase = (Array.isArray(cases) ? cases : []).find(c => c.id === params.caseId);
                           if (targetCase) {
                             setSelectedGlobalCase({
                               ...targetCase,
                               _initialTab: params.activeTab || params.initialTab
                             });
                           }
                        }
                        setTab(k);
                      }}
                      onUpdateCase={handleUpdateCase}
                      onViewCase={(c) => setSelectedGlobalCase(c)}
                      onMarkNotificationRead={(id) => run(async () => {
                        await api.markNotificationRead(id);
                        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
                      }, true)}
                      hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                  ) : (
                    <OverviewDashboard
                      user={user}
                      health={health}
                      clients={clients}
                      services={services}
                      logs={logs}
                      adminUsers={adminUsers}
                      lawyerUsers={lawyerUsers}
                      cases={cases}
                      quickStats={quickStats}
                      lang={lang}
                      t={t}
                      hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                  )
                ) : null}
                {tab === "Clients" ? (
                  <ClientsDashboard
                    user={user}
                    clients={clients}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    externalQuery={clientJumpQuery}
                    lang={lang}
                    t={t}
                    onViewCases={(clientId) => {
                      setCaseJumpQuery(`#${clientId}`);
                      setTab("Cases");
                    }}
                    onViewDocuments={(clientId) => {
                      setDocJumpClientId(clientId);
                      setTab("Documents");
                    }}
                    onCreate={(p) => run(async () => {
                      const payload = user.role === "CLIENT" ? { ...p, email: user.email } : p;
                      await api.createClient(payload);
                      if (user.role === "CLIENT") {
                        const res = await api.getClientByEmail(user.email);
                        setClients(res ? [res] : []);
                      } else {
                        setClients(await api.listClients());
                      }
                      setNotice(user.role === "CLIENT" ? "Profile created successfully." : "Client created.");
                    })}
                    onUpdate={(id, p) => run(async () => {
                      await api.updateClient(id, p);
                      if (user.role === "CLIENT") {
                        const res = await api.getClientByEmail(user.email);
                        setClients(res ? [res] : []);
                      } else {
                        setClients(await api.listClients());
                      }
                      setNotice("Record updated.");
                    })}
                    onDelete={(id) => run(async () => {
                      await api.deleteClient(id);
                      if (user.role === "CLIENT") {
                        setClients([]);
                      } else {
                        setClients(await api.listClients());
                      }
                      setNotice("Client deleted.");
                    })}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}

                {["Orders", "Payments", "Invoices"].includes(tab) && (
                  <FinancialComponents
                    tab={tab}
                    services={services}
                    orderResult={orderResult}
                    allOrders={allOrders}
                    clients={clients}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    paymentRows={paymentRows}
                    invoice={invoice}
                    orderId={invoiceOrderId}
                    setOrderId={setInvoiceOrderId}
                    onUpdateStatus={(oid, status) => run(async () => {
                      await api.updateOrderStatus(oid, status);
                      const res = await api.listAllOrders({ limit: 20 });
                      setAllOrders(res.docs);
                      setLastOrderDoc(res.lastDoc);
                      setHasMoreOrders(!!res.lastDoc);
                      setNotice(t.notices.orderUpdated);
                    })}
                    onCreateOrder={(p) => run(async () => {
                      const res = await api.createOrder(p);
                      setOrderResult(res);
                      const listRes = await api.listAllOrders({ limit: 20 });
                      setAllOrders(listRes.docs);
                      setLastOrderDoc(listRes.lastDoc);
                      setHasMoreOrders(!!listRes.lastDoc);
                      setNotice(t.notices.orderCreated);
                    })}
                    onLoadMoreOrders={() => run(async () => {
                      if (!hasMoreOrders || !lastOrderDoc) return;
                      const res = await api.listAllOrders({
                        limit: 20,
                        lastDoc: lastOrderDoc,
                        client_id: user.role === "CLIENT" ? clients[0]?.id : undefined
                      });
                      setAllOrders(prev => [...prev, ...res.docs]);
                      setLastOrderDoc(res.lastDoc);
                      setHasMoreOrders(!!res.lastDoc);
                    })}
                    hasMoreOrders={hasMoreOrders}
                    onGetOrder={(id) => run(async () => setOrderResult(await api.getOrder(id)))}
                    onCreatePayment={(p) => run(async () => {
                      const mobileProviders = ["M-PESA", "AIRTEL_MONEY", "TIGO_PESA", "HALOPESA"];
                      if (mobileProviders.includes(p.provider)) {
                        await api.initiateMobilePayment({ ...p, email: user.email });
                        setNotice(t.notices.paymentSubmitted);
                      } else {
                        await api.createPayment(p);
                        setNotice(t.notices.paymentSubmitted);
                      }

                      // Refresh data if client
                      if (user.role === 'CLIENT') {
                        const myClient = await api.getClientByEmail(user.email);
                        if (myClient) {
                           // Wait a bit for simulation if mobile provider
                           if (mobileProviders.includes(p.provider)) await new Promise(r => setTimeout(r, 3500));

                           const [ordsRes, notifs] = await Promise.all([
                             api.listAllOrders({ client_id: myClient.id, limit: 20 }),
                             api.listNotifications(user.email)
                           ]);
                           setAllOrders(ordsRes.docs || []);
                           setLastOrderDoc(ordsRes.lastDoc);
                           setHasMoreOrders(!!ordsRes.lastDoc);
                           setNotifications(notifs || []);

                           if (invoiceOrderId) {
                             setInvoice(await api.getInvoice(invoiceOrderId));
                           }
                        }
                      }
                    })}
                    onListPayments={(oid) => run(async () => setPaymentRows(await api.listPayments(oid)))}
                    onMarkPaid={(pid) => run(async () => {
                      await api.markPaid(pid);
                      setPaymentRows(prev => prev.map(p => p.id === pid ? { ...p, status: "PAID" } : p));
                      const freshOrders = await api.listAllOrders({ limit: 100 });
                      setAllOrders(freshOrders.docs || []);
                      setNotice(t.notices.paymentSubmitted);
                    })}
                    onGetInvoice={(oid) => run(async () => setInvoice(await api.getInvoice(oid)))}
                    onUploadDocument={handleUploadDocument}
                    invoicePdfUrl={api.invoicePdfUrl}
                    user={user}
                    cases={cases}
                    documents={allDocuments}
                    lang={lang}
                    t={t}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                )}
                {tab === "Lawyers" ? (
                  <LawyersDashboard
                    user={user}
                    lawyers={lawyerUsers}
                    busy={busy}
                    lang={lang}
                    t={t}
                    onCreateUser={handleAdminCreateUser}
                    onUpdateUser={handleAdminUpdateUser}
                    onDeleteUser={handleAdminDeleteUser}
                    onCreateCase={async (payload, files, onProgress) => {
                      const res = await handleCreateCase(payload, files, onProgress);
                      return res;
                    }}
                    clients={clients}
                    cases={cases}
                    allDocuments={allDocuments}
                    onNavigate={(target, params) => {
                      if (target === "Cases") {
                        setTab("Cases");
                        if (params?.startNew) {
                          setCaseJumpQuery(""); // Clear search
                          setSelectedLawyerId(params.lawyer_id);
                        }
                      } else if (target === "Smart Intake") {
                        setTab("Smart Intake");
                        if (params?.lawyer_id) setSelectedLawyerId(params.lawyer_id);
                      } else if (target === "Legal Aid") {
                        setTab("Legal Aid");
                      } else if (target === "Documents") {
                        setTab("Documents");
                      }
                    }}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}
                {tab === "Services" ? (
                  <ServicesDashboard
                    user={user}
                    services={services}
                    busy={busy}
                    onCreate={(p) => run(async () => { await api.createService(p); setServices(await api.listServices()); setNotice(t.notices.orderCreated); })}
                    onUpdate={(id, p) => run(async () => { await api.updateService(id, p); setServices(await api.listServices()); setNotice(t.notices.orderUpdated); })}
                    onDelete={(id) => run(async () => { await api.deleteService(id); setServices(await api.listServices()); setNotice(t.notices.caseDeleted); })}
                    lang={lang}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}
                {tab === "Cases" ? (
                  <CasesDashboard
                    user={user}
                    clients={clients}
                    cases={cases}
                    documents={allDocuments}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    externalQuery={caseJumpQuery}
                    selectedLawyerId={selectedLawyerId}
                    onClearLawyer={() => setSelectedLawyerId(null)}
                    onSearchCases={handleSearchCases}
                    initialCase={selectedGlobalCase}
                    lang={lang}
                    t={t}
                    onCreateCase={async (payload, files, onProgress) => {
                      const res = await handleCreateCase(payload, files, onProgress);
                      return res;
                    }}
                    onUpdateCase={handleUpdateCase}
                    onDeleteCase={handleDeleteCase}
                    onUploadDocument={handleUploadDocument}

                    onUpdateStatus={(docId, status, meta) => run(async () => {
                      await api.updateDocumentStatus(docId, status, meta);
                      const myClient = await api.getClientByEmail(user.email);
                      const refreshId = user.role === 'CLIENT' ? myClient?.id : null;
                      const res = await api.listDocuments({ client_id: refreshId, limit: 20 });
                      setAllDocuments(res.docs);
                      setDocuments(res.docs);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                      setNotice(t.notices.docStatusUpdated?.replace("{status}", status.toLowerCase()) || `Document ${status.toLowerCase()}.`);
                    })}
                    onViewCase={(c) => run(async () => {
                      const client = (Array.isArray(clients) ? clients : []).find(cl => String(cl.id) === String(c.client_id));
                      setSelectedGlobalCase({ ...c, client });
                      const res = await api.listDocuments({ client_id: c.client_id, limit: 20 });
                      setAllDocuments(res.docs);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                    })}
                    onStamp={handleStamp}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}

                {selectedGlobalCase && (
                  <Suspense fallback={null}>
                    <MatterWorkspace
                      caseData={selectedGlobalCase}
                      onClose={() => setSelectedGlobalCase(null)}
                      user={user}
                      clients={clients}
                      documents={allDocuments}
                      lawyers={[...adminUsers, ...lawyerUsers]}
                      onUpdateStatus={(docId, status, meta, u) => run(async () => {
                        await api.updateDocumentStatus(docId, status, meta, u || user);
                        const refreshId = selectedGlobalCase?.client_id;
                        const res = await api.listDocuments({ client_id: refreshId, limit: 50 });
                        setAllDocuments(res.docs);
                        setDocuments(res.docs);
                        if (res.lastDoc) setLastDocDoc(res.lastDoc);
                        setHasMoreDocs(!!res.lastDoc);
                        setNotice(t.notices.docStatusUpdated?.replace("{status}", status.toLowerCase()) || `Document ${status.toLowerCase()}.`);
                      })}
                      onUploadDocument={handleUploadDocument}
                      onStamp={handleStamp}
                      onUpdateCase={handleUpdateCase}
                      lang={lang}
                      t={t}
                    />
                  </Suspense>
                )}
                {tab === "Conflict Check" ? <ConflictCheckDashboard busy={busy} onCheckConflicts={handleCheckConflicts} result={conflictResult} onOpenClient={openClientFromConflict} onOpenCase={openCaseFromConflict} /> : null}



                {tab === "Inbox" ? (
                  <Suspense fallback={null}>
                    <InboxDashboard
                      user={user}
                      cases={cases}
                      clients={clients}
                      lang={lang}
                      onNavigate={(k, params) => {
                        if (params?.caseId) {
                           const targetCase = cases.find(c => c.id === params.caseId);
                           if (targetCase) {
                             setSelectedGlobalCase({
                               ...targetCase,
                               _initialTab: params.activeTab
                             });
                           }
                        }
                        setTab(k);
                      }}
                      hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                  </Suspense>
                ) : null}
                {tab === "Notes" ? <NotesDashboard notes={notes} onCreateNote={(cid, p) => run(async () => { await api.createNote(cid, p); setNotes(await api.listNotes(cid)); setNotice("Note created."); })} onListNotes={(cid) => run(async () => setNotes(await api.listNotes(cid)))} /> : null}
                {tab === "Calendar" ? (
                  <CalendarDashboard
                    user={user}
                    cases={cases}
                    clients={clients}
                    lang={lang}
                    t={t}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}
                {tab === "Documents" ? (
                  <DocumentsDashboard
                    user={user}
                    documents={documents}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    lang={lang}
                    t={t}
                    clientProfile={user.role === "CLIENT" ? clients.find(c => c.email === user.email) : (docJumpClientId ? { id: docJumpClientId } : null)}
                    onListDocuments={(cid) => run(async () => {
                      let targetId = cid;
                      if (cid && cid.toString().toUpperCase().startsWith("WW-")) {
                        const client = await api.getClientByNo(cid.toUpperCase());
                        if (client) targetId = client.id;
                      }
                      const res = await api.listDocuments({ client_id: targetId, limit: 20 });
                      setDocuments(res.docs);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                      if (cid) setDocJumpClientId(""); // Clear jumper once used
                    })}
                    onLoadMore={() => run(async () => {
                      if (!hasMoreDocs || !lastDocDoc) return;
                      const currentCid = user.role === "CLIENT" ? clients.find(c => c.email === user.email)?.id : null;
                      const res = await api.listDocuments({ client_id: currentCid, lastDoc: lastDocDoc, limit: 20 });
                      setDocuments(prev => [...prev, ...res.docs]);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                    })}
                    hasMore={hasMoreDocs}
                    onUploadDocument={handleUploadDocument}
                    onUpdateStatus={(docId, status, meta) => run(async () => {
                      await api.updateDocumentStatus(docId, status, meta, user);
                      const doc = documents.find(d => d.id === docId);
                      if (doc) {
                        const cid = doc.client_id;
                        const res = await api.listDocuments({ client_id: cid, limit: 20 });
                        setDocuments(res.docs);
                        setLastDocDoc(res.lastDoc);
                        setHasMoreDocs(!!res.lastDoc);

                        // Notify client for verified, approved, or returned documents
                        if ((status === "VERIFIED" && !doc.requires_stamp) || status === "APPROVED" || status === "RETURNED") {
                          const client = clients.find(c => c.id === cid);
                          if (client && client.email) {
                            let msg = t.notices.docProcessed.replace("{name}", doc.original_filename);
                            if (status === "APPROVED") msg = t.notices.docApproved.replace("{name}", doc.original_filename);
                            if (status === "VERIFIED") msg = t.notices.docVerified.replace("{name}", doc.original_filename);
                            if (status === "RETURNED") msg = t.notices.docReturned.replace("{name}", doc.original_filename).replace("{reason}", meta?.return_reason || 'N/A');

                            api.sendNotification(client.email, msg, "DOCUMENT_UPDATE", {
                              docId: doc.id,
                              caseId: doc.case_id,
                              activeTab: "evidence"
                            });
                          }
                        }
                      }
                      setNotice(t.notices.docStatusUpdated?.replace("{status}", status.toLowerCase()) || `Document status updated to ${status}.`);
                    })}
                    onStamp={handleStamp}
                    onRouteDocument={(docId, targetId) => run(async () => {
                      await api.routeDocument(docId, targetId, user);

                      // Notify the recipient lawyer
                      const targetLawyer = [...adminUsers, ...lawyerUsers].find(u => u.id === targetId);
                      if (targetLawyer && targetLawyer.email) {
                        api.sendNotification(
                          targetLawyer.email,
                          t.notices.docRoutedRecipient.replace("{user}", user.email),
                          "INTERNAL",
                          { docId, routedBy: user.id }
                        );
                      }

                      setNotice(t.notices.docRouted);
                      // Refresh documents
                      const doc = documents.find(d => d.id === docId);
                      if (doc) {
                         const res = await api.listDocuments({ client_id: doc.client_id, limit: 20 });
                         setDocuments(res.docs);
                      }
                    })}
                    onAddDocumentMessage={(docId, text) => run(async () => {
                      await api.addDocumentMessage(docId, user, text);
                      // Refresh documents to show new message
                      const doc = documents.find(d => d.id === docId);
                      if (doc) {
                         const res = await api.listDocuments({ client_id: doc.client_id, limit: 20 });
                         setDocuments(res.docs);
                      }
                    })}
                    onUpdateLawyerStatus={(uid, status) => run(async () => {
                       await api.updateLawyerStatus(uid, status);
                       if (user.id === uid) {
                          setUser(prev => ({ ...prev, availability_status: status }));
                       }
                    })}
                  />
                ) : null}
                {tab === "Profile" ? <ProfileDashboard user={user} busy={busy} onUpdateProfile={handleUpdateProfile} lang={lang} /> : null}
                {tab === "Closed Cases" ? (
                  <CasesDashboard
                    user={user}
                    clients={clients}
                    cases={cases.filter(c => c.status === "CLOSED")}
                    documents={allDocuments}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    lang={lang}
                    t={t}
                    onCreateCase={async (payload, files, onProgress) => {
                      const res = await handleCreateCase(payload, files, onProgress);
                      return res;
                    }}
                    onUpdateCase={handleUpdateCase}
                    onDeleteCase={handleDeleteCase}
                    onUploadDocument={handleUploadDocument}
                    onUpdateStatus={(docId, status, meta) => run(async () => {
                      await api.updateDocumentStatus(docId, status, meta);
                      const myClient = await api.getClientByEmail(user.email);
                      const refreshId = user.role === 'CLIENT' ? myClient?.id : null;
                      const res = await api.listDocuments({ client_id: refreshId, limit: 20 });
                      setAllDocuments(res.docs);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                      setNotice(t.notices.docStatusUpdated?.replace("{status}", status.toLowerCase()) || `Document ${status.toLowerCase()}.`);
                    })}
                    onViewCase={(c) => run(async () => {
                      const client = (Array.isArray(clients) ? clients : []).find(cl => String(cl.id) === String(c.client_id));
                      setSelectedGlobalCase({ ...c, client });
                      const res = await api.listDocuments({ client_id: c.client_id, limit: 20 });
                      setAllDocuments(res.docs);
                      setLastDocDoc(res.lastDoc);
                      setHasMoreDocs(!!res.lastDoc);
                    })}
                    onStamp={handleStamp}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}
                {tab === "Education" ? <EducationHub lang={lang} /> : null}
                {tab === "Smart Intake" ? (
                  <SmartIntake
                    lang={lang}
                    t={t}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    initialLawyerId={selectedLawyerId}
                    onComplete={(form, files) => run(async () => {
                      const myClient = await api.getClientByEmail(user.email);
                      if (!myClient) throw new Error("Please complete your profile first.");

                      let targetLawyerId = form.lawyer_id;
                      if (!targetLawyerId) {
                        // Auto-assign algorithm: Pick 'Available' lawyer with least 'OPEN' cases
                        const pool = [...adminUsers, ...lawyerUsers].filter(l => l.availability_status === 'Available');
                        if (pool.length > 0) {
                          const counts = pool.map(l => ({
                            id: l.id,
                            count: (Array.isArray(cases) ? cases : []).filter(c => c.lawyer_id === l.id && c.status === 'OPEN').length
                          }));
                          counts.sort((a, b) => a.count - b.count);
                          targetLawyerId = counts[0].id;
                        } else {
                          // Fallback to any non-offline staff
                          const backupPool = [...adminUsers, ...lawyerUsers].filter(l => l.availability_status !== 'Offline');
                          if (backupPool.length > 0) {
                            targetLawyerId = backupPool[Math.floor(Math.random() * backupPool.length)].id;
                          }
                        }
                      }

                      await handleCreateCase({
                        client_id: myClient.id,
                        lawyer_id: targetLawyerId,
                        title: `[INTAKE] ${form.category.toUpperCase()}: ${form.description.substring(0, 30)}...`,
                        description: form.description,
                        priority: form.urgency,
                        status: "OPEN",
                        client_phone: form.client_phone,
                        notes: form.notes,
                        category: form.category
                      }, files);

                      setTab("Cases");
                      setNotice(targetLawyerId ? t.notices.intakeAssigned : t.notices.intakePending);
                    })}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                  />
                ) : null}
                {tab === "Legal Aid" ? <LegalAidDashboard lang={lang} user={user} t={t} /> : null}
                {tab === "Emergency" ? <EmergencyHelp user={user} lang={lang} onBack={() => setTab("Overview")} /> : null}
                {tab === "Admin" ? (
                  <AdminDashboard
                    user={user}
                    resetRequests={resetRequests}
                    legalAidRequests={legalAidRequests}
                    clientUsers={clientUsers}
                    lawyerUsers={lawyerUsers}
                    lawyerApplications={lawyerApplications}
                    adminUsers={adminUsers}
                    quickStats={quickStats}
                    logs={logs}
                    cases={cases}
                    lang={lang}
                    lawyers={[...adminUsers, ...lawyerUsers]}
                    busy={busy}
                    onRefresh={async () => {
                      await run(async () => {
                        await Promise.all([loadPendingResetRequests(), loadLegalAidRequests(), loadAllUsers(), refreshBaseData()]);
                        setNotice(t.notices.adminDataRefreshed);
                      });
                    }}
                    onApproveReset={handleApproveResetRequest}
                    onVerifyLawyer={handleVerifyLawyer}
                    onUpdateLegalAidStatus={handleUpdateLegalAidStatus}
                    onCreateUser={handleAdminCreateUser}
                    onUpdateUser={handleAdminUpdateUser}
                    onDeleteUser={handleAdminDeleteUser}
                    services={services}
                    onCreateService={(p) => run(async () => { await api.createService(p); setServices(await api.listServices()); setNotice(t.notices.orderCreated); })}
                    onUpdateService={(id, p) => run(async () => { await api.updateService(id, p); setServices(await api.listServices()); setNotice(t.notices.orderUpdated); })}
                    onDeleteService={(id) => run(async () => { await api.deleteService(id); setServices(await api.listServices()); setNotice(t.notices.caseDeleted); })}
                    hasMoreCases={hasMoreCases}
                    onLoadMore={() => handleSearchCases(caseJumpQuery || "", "", "", true)}
                    t={t}
                  />
                ) : null}
              </Suspense>
            </ErrorBoundary>
          </div>
        </section>
      </div>
      )}
      </main>
    );
  };

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen">
        {renderView()}

        {/* Global Notification Toast (Prevents layout shifts) */}
        <div className="fixed bottom-8 right-8 z-[100000] flex flex-col gap-3 max-w-md w-full pointer-events-none">
          {error && (
            <div className="animate-rise bg-[#1a0505] text-red-400 p-5 rounded-2xl shadow-2xl flex items-center justify-between gap-4 pointer-events-auto ring-1 ring-red-500/30 border border-red-500/20">
              <div className="flex items-center gap-3">
                <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-sm font-semibold">{error}</p>
              </div>
              <button onClick={() => setError("")} className="shrink-0 rounded-full p-1 hover:bg-white/5 transition">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          )}
          {notice && (
            <div className="animate-rise bg-mint/10 text-mint p-5 rounded-2xl shadow-2xl flex items-center justify-between gap-4 pointer-events-auto ring-1 ring-mint/30 border border-mint/20 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                <p className="text-sm font-semibold">{notice}</p>
              </div>
              <button onClick={() => setNotice("")} className="shrink-0 rounded-full p-1 hover:bg-white/5 transition">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          )}
        </div>

        {/* Unified Processing Overlay - Always in DOM to prevent layout recalcs */}
        <div className={`fixed inset-0 z-[99999] flex items-center justify-center bg-[#050505]/60 pointer-events-none transition-all duration-200 ${delayedBusy ? 'opacity-100 backdrop-blur-[2px] pointer-events-auto' : 'opacity-0 backdrop-blur-0'}`}>
          <div className={`flex flex-col items-center bg-[#0a0a0a] p-10 rounded-[2.5rem] border border-white/5 shadow-2xl transition-transform duration-200 ${delayedBusy ? 'scale-100' : 'scale-95'}`}>
            <div className="relative h-10 w-10">
              <div className="absolute inset-0 border-2 border-mint/10 rounded-full"></div>
              <div className="absolute inset-0 border-t-2 border-mint rounded-full animate-spin"></div>
            </div>
            <p className="mt-6 text-[9px] font-black tracking-[0.6em] text-mint uppercase opacity-80">{authLoading ? 'Authenticating' : 'Processing'}</p>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
