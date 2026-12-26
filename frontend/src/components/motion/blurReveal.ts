import { gsap } from 'gsap';

interface RevealOptions {
  duration?: number;
  stagger?: number;
  blur?: number;
}

// Shared blur-to-sharp timing for pages and asynchronously rendered content.
export function blurReveal(
  targets: readonly HTMLElement[],
  { duration = 0.9, stagger = 0.065, blur = 8 }: RevealOptions = {},
): () => void {
  if (!targets.length) return () => undefined;

  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(
      targets,
      { opacity: 0.12, y: 10, filter: `blur(${blur}px)` },
      {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration,
        stagger,
        ease: 'power2.inOut',
        clearProps: 'opacity,transform,filter',
      },
    );
  });
  return () => media.revert();
}
