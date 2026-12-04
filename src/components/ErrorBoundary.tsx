import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let friendly = 'Something unexpected occurred while loading the studio.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        if (parsed.error.toLowerCase().includes('quota')) {
          friendly =
            'The database daily free-tier quota was reached. Quota resets tomorrow; displaying cached studio experience when you reload.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          friendly =
            'You do not have permission to perform that action. Sign in with an authorized admin account to manage studio data.';
        }
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.hash = '';
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF7F4] text-[#391725] flex items-center justify-center p-6">
          <div className="max-w-lg w-full noor-glass p-8 sm:p-10 text-center">
            <p className="font-subheading text-xs tracking-[0.2em] uppercase text-[#E83E75] mb-3">
              Noor Makeover Studio
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#391725] mb-4">
              Momentary Interruption
            </h1>
            <p className="text-sm leading-relaxed text-[#5C3847] mb-8">
              {this.state.message}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={this.handleReload}
                className="noor-cta-primary px-6 py-3 text-sm text-white rounded-md cursor-pointer"
              >
                Return to Studio
              </button>
              <a
                href="https://wa.me/923239740512"
                target="_blank"
                rel="noopener noreferrer"
                className="noor-cta-secondary px-6 py-3 text-sm rounded-md"
              >
                WhatsApp Concierge
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
