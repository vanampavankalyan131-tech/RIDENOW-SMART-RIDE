import React from 'react';
import Button from './Button';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error, info) {
    console.error('RideNow UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-theme-auth text-stone-100 flex items-center justify-center p-6">
          <div className="glass-card max-w-md w-full rounded-2xl p-6 space-y-4 text-center">
            <h2 className="text-xl font-bold text-red-400">Something went wrong</h2>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => window.location.reload()}>Reload Page</Button>
              <Button
                variant="outline"
                onClick={() => {
                  sessionStorage.removeItem('rn_token');
                  sessionStorage.removeItem('rn_user');
                  window.location.href = '/login';
                }}
              >
                Reset Session
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
