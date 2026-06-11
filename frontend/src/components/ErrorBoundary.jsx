import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Application render failed', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-surface px-4">
          <div className="max-w-lg rounded-md border border-line bg-white p-6 shadow-soft">
            <h1 className="text-xl font-semibold text-ink">Application failed to load</h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.error.message}</p>
            <button
              className="mt-4 rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white"
              onClick={() => {
                localStorage.clear();
                window.location.href = '/login';
              }}
            >
              Reset session
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
