import { Component } from 'react';

// Catches unexpected render errors and shows a friendly 500 page (no technical details exposed).
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="container text-center py-5">
        <h1 className="display-4">500</h1>
        <p className="lead">Something went wrong on our side.</p>
        <a className="btn btn-primary" href="/">Back to home</a>
      </main>
    );
  }
}
