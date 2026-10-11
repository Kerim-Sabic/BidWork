/**
 * Error Boundary Component
 * Catches and displays React errors gracefully
 */

'use client';

import { Component, type ReactNode } from 'react';
import { Button } from './Button';
import { Card, CardContent, CardHeader, CardTitle } from './Card';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <DefaultErrorFallback error={this.state.error} onReset={this.handleReset} />;
    }

    return this.props.children;
  }
}

const DefaultErrorFallback = ({ error, onReset }: { error: Error | null; onReset: () => void }) => (
  <div className="min-h-screen flex items-center justify-center p-4 bg-neutral-50">
    <Card className="max-w-md w-full">
      <CardHeader>
        <CardTitle className="text-error-600">Something went wrong</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-body text-neutral-600">
          We encountered an unexpected error. Please try again.
        </p>
        {error && (
          <details className="text-caption text-neutral-500">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="mt-2 p-2 bg-neutral-100 rounded text-micro overflow-auto">
              {error.message}
            </pre>
          </details>
        )}
        <Button onClick={onReset} variant="primary" className="w-full">
          Try Again
        </Button>
      </CardContent>
    </Card>
  </div>
);
