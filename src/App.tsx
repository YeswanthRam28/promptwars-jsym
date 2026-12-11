/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ARC_PROJECTS, ArcProject } from './data/projects';
import { computeTickBarCounts } from './utils/carouselMath';
import { ActiveRoute, CrtShell } from './components/CrtShell';
import { TickProgressBar } from './components/TickProgressBar';
import { HomeCarouselView } from './components/HomeCarouselView';
import { WorkCaseStudyView } from './components/WorkCaseStudyView';
import { ProfileView } from './components/ProfileView';
import { NewsWatchView } from './components/NewsWatchView';
import { ResearchDeskView } from './components/ResearchDeskView';

function parseRouteFromPathname(pathname: string): ActiveRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/profile') return { page: 'profile' };
  if (clean === '/news-watch') return { page: 'news-watch' };
  if (clean === '/desk') return { page: 'desk' };
  if (clean.startsWith('/work/')) {
    const slug = clean.replace('/work/', '');
    const found = ARC_PROJECTS.find((p) => p.slug === slug);
    if (found) return { page: 'work', slug: found.slug };
  }
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(() =>
    typeof window !== 'undefined'
      ? parseRouteFromPathname(window.location.pathname)
      : { page: 'home' }
  );

  // Support ?autostart=1 to skip straight to 100% loaded state for instant testing
  const [loadProgress, setLoadProgress] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 100;
    }
    return 0;
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => loadProgress < 100);

  const [activeCarouselIndex, setActiveCarouselIndex] = useState<number>(0);
  const [ambientGlowColor, setAmbientGlowColor] = useState<string | null>(null);
  const [vhsBlueFlash, setVhsBlueFlash] = useState<boolean>(false);
  const [cursorCaption, setCursorCaption] = useState<string | null>(null);

  // Smooth 0 -> 100 loading counter & tick bar animation
  useEffect(() => {
    if (!isLoading) return;
    let current = 0;
    const interval = window.setInterval(() => {
      current += Math.floor(Math.random() * 4) + 2;
      if (current >= 100) {
        current = 100;
        setLoadProgress(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          setIsLoading(false);
        }, 320);
      } else {
        setLoadProgress(current);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [isLoading]);

  // Keep browser history and document title in sync with the active CRT route
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route.page === 'home') {
      document.title = "Arc ©'26";
    } else if (route.page === 'profile') {
      document.title = "Profile — Arc ©'26";
    } else if (route.page === 'news-watch') {
      document.title = "News Watch — Arc ©'26";
    } else if (route.page === 'desk') {
      document.title = "Research Desk — Arc ©'26";
    } else if (route.page === 'work') {
      const proj = ARC_PROJECTS.find((p) => p.slug === route.slug);
      document.title = `${proj ? proj.title : 'Work'} — Arc ©'26`;
    }
  }, [route]);

  const handleNavigate = useCallback(
    (nextRoute: ActiveRoute, withVhsFlash: boolean = false) => {
      setCursorCaption(null);
      setAmbientGlowColor(null);

      const targetPath =
        nextRoute.page === 'home'
          ? '/'
          : nextRoute.page === 'profile'
          ? '/profile'
          : nextRoute.page === 'news-watch'
          ? '/news-watch'
          : nextRoute.page === 'desk'
          ? '/desk'
          : `/work/${nextRoute.slug}`;

      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== targetPath
      ) {
        window.history.pushState({}, '', targetPath);
      }

      if (withVhsFlash) {
        setVhsBlueFlash(true);
        window.setTimeout(() => {
          setRoute(nextRoute);
        }, 160);
        window.setTimeout(() => {
          setVhsBlueFlash(false);
        }, 440);
      } else {
        setRoute(nextRoute);
      }
    },
    []
  );

  const handleOpenProject = useCallback(
    (project: ArcProject) => {
      const idx = ARC_PROJECTS.findIndex((p) => p.slug === project.slug);
      if (idx !== -1) setActiveCarouselIndex(idx);
      handleNavigate({ page: 'work', slug: project.slug }, true);
    },
    [handleNavigate]
  );

  const { rollingYear } = computeTickBarCounts(loadProgress, 116);
  const currentProject =
    route.page === 'work'
      ? ARC_PROJECTS.find((p) => p.slug === route.slug) || ARC_PROJECTS[0]
      : ARC_PROJECTS[activeCarouselIndex];

  return (
    <CrtShell
      route={route}
      onNavigate={handleNavigate}
      isLoading={isLoading}
      displayYear={isLoading ? rollingYear : 2026}
      ambientGlowColor={ambientGlowColor}
      vhsBlueFlash={vhsBlueFlash}
      cursorCaption={cursorCaption}
    >
      {/* Initial Loading Screen Overlay */}
      {isLoading ? (
        <div
          role="status"
          aria-label={`Loading, ${loadProgress}%`}
          className="flex-1 w-full h-full flex flex-col justify-end px-7 sm:px-11 pb-8 sm:pb-10"
        >
          <TickProgressBar
            progressPercent={loadProgress}
            totalTicks={116}
            showLabels
            labelText="LOADING"
          />
        </div>
      ) : (
        <>
          {route.page === 'home' && (
            <HomeCarouselView
              activeIndex={activeCarouselIndex}
              onChangeIndex={setActiveCarouselIndex}
              onOpenProject={handleOpenProject}
              onHoverCenterChange={setAmbientGlowColor}
              onCursorCaptionChange={setCursorCaption}
            />
          )}

          {route.page === 'work' && (
            <WorkCaseStudyView
              project={currentProject}
              onSelectProject={handleOpenProject}
              onCursorCaptionChange={setCursorCaption}
            />
          )}

          {route.page === 'profile' && (
            <ProfileView onCursorCaptionChange={setCursorCaption} />
          )}

          {route.page === 'news-watch' && (
            <NewsWatchView
              onOpenProject={handleOpenProject}
              onCursorCaptionChange={setCursorCaption}
            />
          )}

          {route.page === 'desk' && (
            <ResearchDeskView onCursorCaptionChange={setCursorCaption} />
          )}
        </>
      )}
    </CrtShell>
  );
}
