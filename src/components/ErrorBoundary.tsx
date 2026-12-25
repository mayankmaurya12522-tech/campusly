import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('CampusConnect ErrorBoundary:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    let displayMsg = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message);
      if (parsed?.error) displayMsg = `${parsed.operationType || 'Operation'} failed: ${parsed.error}`;
    } catch {
      // Plain error string
    }
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F8FA] dark:bg-[#0E1117]">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400 mb-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Something went wrong</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-5 break-words">{displayMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Reload CampusConnect
          </button>
        </div>
      </div>
    );
  }
}
