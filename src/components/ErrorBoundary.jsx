import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error, info) {
    console.error('Workspace crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div
        role="alert"
        className="mx-auto my-10 max-w-lg rounded-lg border-2 border-stamp bg-paper p-6 text-ink"
      >
        <h2 className="font-display text-2xl">Something went wrong</h2>
        <p className="mt-2 text-sm">
          The itinerary board hit an error: <code>{this.state.message}</code>. Your saved data is
          safe in local storage.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="rounded bg-navy px-4 py-2 text-sm font-semibold text-cream"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded border border-navy px-4 py-2 text-sm"
          >
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
