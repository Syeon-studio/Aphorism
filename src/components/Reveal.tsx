"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 스크롤해서 화면에 들어오는 글자·항목이 하나씩 은은하게 나타나는 효과.
 * - 안의 제목·문단·목록 항목(REVEAL_ITEMS, 가장 바깥 것만)을 각각 지켜보다가 화면에 들어오면 나타나게 한다.
 *   같은 순간에 들어온 항목끼리는 STAGGER_MS씩 차례로(최대 MAX_STAGGER개까지).
 * - 처음 열었을 때 이미 화면 안에 있는 항목은 건드리지 않는다(첫 화면이 깜빡이지 않게).
 * - JS가 없거나 prefers-reduced-motion이면 처음부터 보인다.
 * - 클래스 대신 data-rv 속성으로 상태를 표시(React가 다시 그려도 지워지지 않게). 스타일은 globals.css [data-rv].
 */
const REVEAL_ITEMS = "h1, h2, h3, h4, p, li, dt, dd, figure, blockquote, [data-reveal]";
const STAGGER_MS = 90;
const MAX_STAGGER = 6;

export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // 바깥 항목만 (li 안의 p 같은 건 li와 함께 움직임)
    const items = [...root.querySelectorAll<HTMLElement>(REVEAL_ITEMS)].filter((el) => {
      const outer = el.parentElement?.closest(REVEAL_ITEMS);
      return !outer || !root.contains(outer);
    });
    const below = items.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    if (!below.length) return;

    below.forEach((el) => (el.dataset.rv = "wait"));
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.transitionDelay = `${Math.min(i, MAX_STAGGER) * STAGGER_MS}ms`;
            el.dataset.rv = "in";
            io.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    below.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
