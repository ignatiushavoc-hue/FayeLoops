import { Component } from 'react';
import type { ReactNode } from 'react';

export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="section" role="alert">
      <h1>Faye Loops</h1>
      <p>The storefront could not load. Please reload the page to try again.</p>
      <button className="primary" onClick={() => window.location.reload()}><span>Reload storefront</span></button>
    </main>;
    return this.props.children;
  }
}
