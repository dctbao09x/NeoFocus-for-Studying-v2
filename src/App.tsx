/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { Layout } from './components/layout/Layout';
import { TimerService } from './components/TimerService';
import Home from './app/page';
import { metadata, viewport } from './app/layout';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="neofocus" element={<Home />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export function AppMetadata() {
  return null;
}

export default function App() {
  useEffect(() => {
    document.title = String(metadata.title ?? 'NeoFocus');
    const viewportTag = document.querySelector('meta[name="viewport"]');
    if (viewportTag) {
      viewportTag.setAttribute('content', String(viewport.width ?? 'width=device-width, initial-scale=1'));
    }
  }, []);

  return (
    <HashRouter>
      <TimerService />
      <AnimatedRoutes />
    </HashRouter>
  );
}
