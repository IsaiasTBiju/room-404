import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { Landing } from '@/pages/Landing';

const ModeSelect = lazy(() => import('@/pages/ModeSelect'));
const Join = lazy(() => import('@/pages/Join'));
const Play = lazy(() => import('@/pages/Play'));
const ChallengePage = lazy(() => import('@/pages/ChallengePage'));
const Practice = lazy(() => import('@/pages/Practice'));
const CircuitSandbox = lazy(() => import('@/pages/CircuitSandbox'));
const AutomataSandbox = lazy(() => import('@/pages/AutomataSandbox'));
const Progress = lazy(() => import('@/pages/Progress'));
const Results = lazy(() => import('@/pages/Results'));
const Facilitator = lazy(() => import('@/pages/Facilitator'));
const Projector = lazy(() => import('@/pages/Projector'));
const Escape = lazy(() => import('@/pages/Escape'));
const ActIntro = lazy(() => import('@/pages/ActIntro'));

function Loading() {
  return (
    <div className="page center" role="status" aria-live="polite">
      <p className="muted">Loading…</p>
    </div>
  );
}

function NotFound() {
  return (
    <div className="page center stack" style={{ alignItems: 'center' }}>
      <h1>Error 404</h1>
      <p className="muted">This page does not exist in the machine. (You are in ROOM 404 after all.)</p>
      <a className="btn btn--primary" href="#/">
        Back to the start
      </a>
    </div>
  );
}

/** HashRouter keeps every route working on GitHub Pages sub-directories and on refresh. */
export function App() {
  return (
    <HashRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="modes" element={<ModeSelect />} />
            <Route path="join" element={<Join />} />
            <Route path="play" element={<Play />} />
            <Route path="play/escape" element={<Escape />} />
            <Route path="play/intro/:actId" element={<ActIntro />} />
            <Route path="play/:challengeId" element={<ChallengePage />} />
            <Route path="practice" element={<Practice />} />
            <Route path="practice/:challengeId" element={<ChallengePage practice />} />
            <Route path="sandbox/circuit" element={<CircuitSandbox />} />
            <Route path="sandbox/automata" element={<AutomataSandbox />} />
            <Route path="progress" element={<Progress />} />
            <Route path="results" element={<Results />} />
            <Route path="facilitator" element={<Facilitator />} />
            <Route path="projector" element={<Projector />} />
            <Route path="home" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
