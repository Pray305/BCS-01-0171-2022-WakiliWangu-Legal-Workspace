import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Critical UI Crash:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6 text-center text-white">
          <div className="max-w-md space-y-6">
            <div className="h-20 w-20 mx-auto bg-red-500/20 rounded-full flex items-center justify-center text-red-500">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h1 className="font-serif text-3xl">Workspace Encountered an Error</h1>
            <p className="text-white/60 text-sm">
              {this.state.error?.message || "A runtime error occurred while rendering the dashboard logic."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-[#00f5d4] py-3 text-[#0c0c0c] font-bold hover:scale-[1.02] transition"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
