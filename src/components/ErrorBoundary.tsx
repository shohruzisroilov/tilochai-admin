import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui/button';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[AdminErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 border border-destructive/30 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">Kutilmagan xatolik yuz berdi</h2>
            <p className="text-xs text-muted-foreground max-w-md">
              Sahifani ko&apos;rsatishda xatolik yuz berdi. Qayta yuklab ko&apos;ring.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Sahifani yangilash
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
