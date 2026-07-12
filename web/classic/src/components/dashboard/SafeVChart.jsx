/*
Safe VChart wrapper: catch canvas/env init failures so the whole dashboard
does not white-screen with ErrorBoundary.
*/
import React from 'react';
import { VChart } from '@visactor/react-vchart';

class ChartErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: (error && error.message) || 'chart error',
    };
  }

  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.warn('[VChart]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className='flex h-full w-full items-center justify-center text-xs text-gray-400'>
          图表暂时不可用
        </div>
      );
    }
    return this.props.children;
  }
}

export default function SafeVChart(props) {
  return (
    <ChartErrorBoundary>
      <VChart {...props} />
    </ChartErrorBoundary>
  );
}
