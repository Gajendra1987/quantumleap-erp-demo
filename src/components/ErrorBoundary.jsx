import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

/**
 * Reusable React ErrorBoundary preventing runtime render crashes from white-screening the SPA (QLV2-130).
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' }
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-900 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
            <span>Something went wrong in this view</span>
          </div>
          <p className="text-rose-800">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 font-bold text-white hover:bg-rose-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try Again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
