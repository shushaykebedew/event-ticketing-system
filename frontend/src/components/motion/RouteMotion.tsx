import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { blurReveal } from './blurReveal';

// Independent async sections animate themselves; never blur them twice.
function revealTargets(parent: HTMLElement): HTMLElement[] {
  return Array.from(parent.children).flatMap((child) => {
    if (!(child instanceof HTMLElement) || child.hasAttribute('data-motion-region')) return [];
    if (child.querySelector('[data-motion-region]')) return revealTargets(child);
    return [child];
  });
}

export function RouteMotion({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;
    const main = root.querySelector('main') ?? root;
    return blurReveal(revealTargets(main).slice(0, 8));
  }, [pathname]);

  return <div ref={scope} className="contents">{children}</div>;
}
