import { lazy, memo, Suspense } from 'react';
import type {
  AutomataSpec,
  BinarySpec,
  CircuitSpec,
  GraphSpec,
  PixelSpec,
  SearchSpec,
} from '@/types/challenge';
import type { RunnerProps } from './runnerTypes';

const CircuitRunner = lazy(() => import('@/components/engines/circuits/CircuitRunner'));
const AutomataRunner = lazy(() => import('@/components/engines/automata/AutomataRunner'));
const BinaryRunner = lazy(() => import('@/components/engines/binary/BinaryRunner'));
const PixelRunner = lazy(() => import('@/components/engines/pixels/PixelRunner'));
const SearchRunner = lazy(() => import('@/components/engines/search/SearchRunner'));
const GraphRunner = lazy(() => import('@/components/engines/graphs/GraphRunner'));

/** Picks the engine UI for a challenge. Each engine is code-split. */
function RunnerImpl(props: RunnerProps) {
  const { challenge } = props;
  const spec = challenge.spec;
  let body;
  switch (spec.engine) {
    case 'circuit':
      body = <CircuitRunner {...(props as RunnerProps<CircuitSpec>)} />;
      break;
    case 'automata':
      body = <AutomataRunner {...(props as RunnerProps<AutomataSpec>)} />;
      break;
    case 'binary':
      body = <BinaryRunner {...(props as RunnerProps<BinarySpec>)} />;
      break;
    case 'pixels':
      body = <PixelRunner {...(props as RunnerProps<PixelSpec>)} />;
      break;
    case 'search':
      body = <SearchRunner {...(props as RunnerProps<SearchSpec>)} />;
      break;
    case 'graph':
      body = <GraphRunner {...(props as RunnerProps<GraphSpec>)} />;
      break;
  }
  return (
    <Suspense
      fallback={
        <p className="mono muted pulse" role="status">
          loading workspace…
        </p>
      }
    >
      {body}
    </Suspense>
  );
}

export const Runner = memo(RunnerImpl);
