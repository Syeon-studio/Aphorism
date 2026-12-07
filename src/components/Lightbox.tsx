"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import WorkCredit from "@/components/WorkCredit";
import type { Work } from "@/types/content";

/** 목록 썸네일과 같은 sizes → 브라우저가 같은 주소를 골라 캐시에서 바로 보여 준다 */
export const THUMB_SIZES = "(min-width: 1200px) 360px, (min-width: 768px) 33vw, 50vw";
const FULL_SIZES = "(min-width: 1200px) calc(100vw - 424px), 100vw";
const ratio = (w: Work) => (w.width > 0 && w.height > 0 ? w.width / w.height : 1);

/**
 * 작품 라이트박스 (기획서 2-3).
 * - 모바일·태블릿 세로: 사진(가로 폭 맞춤) → 가운데 캡션 → ← → → 작품 설명 (세로 스크롤)
 * - 데스크톱·태블릿 가로(wide:): 왼쪽 사진, 오른쪽 360px 텍스트 패널(패널 안에서만 스크롤)
 * - 이동: ← → 버튼, 키보드 ← →, 모바일 좌우 스와이프
 * - 닫기: ✕, ESC, 배경 클릭
 * <dialog>를 항상 마운트해 두고 showModal/close로 열고 닫는다 (포커스 가두기·복귀를 브라우저가 처리).
 */
export default function Lightbox({
  works,
  index,
  onClose,
  onNavigate,
}: {
  works: Work[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const open = index !== null;
  const work = open ? works[index] : null;
  const count = works.length;

  const go = useCallback(
    (delta: number) => {
      if (index === null) return;
      onNavigate((index + delta + count) % count);
    },
    [index, count, onNavigate],
  );

  // 열고 닫기 + 배경 스크롤 잠금
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.style.overflow = "";
  }, [open]);

  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  // 작품이 바뀌면 스크롤을 맨 위로
  useEffect(() => {
    dialogRef.current?.querySelectorAll("[data-scroll]").forEach((el) => el.scrollTo(0, 0));
  }, [index]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  };

  // 스와이프: 사진·설명 어디서든 좌우로 밀면 이동 (두 손가락 확대 중에는 무시)
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      touchStart.current = null;
      return;
    }
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const navButtons = (
    <div className="flex items-center justify-center gap-6 wide:justify-between">
      <button type="button" onClick={() => go(-1)} aria-label="이전 작품" className="lb-btn">
        ←
      </button>
      <span className="text-sm tabular-nums opacity-60" aria-live="polite">
        {index !== null ? index + 1 : 0} / {count}
      </span>
      <button type="button" onClick={() => go(1)} aria-label="다음 작품" className="lb-btn">
        →
      </button>
    </div>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-label={work ? `작품 보기: ${work.title}` : "작품 보기"}
      onCancel={(e) => {
        e.preventDefault(); // ESC: 상태로 닫아 동기화
        onClose();
      }}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        // 배경 클릭으로 닫기: 사진·버튼·글자 이외의 빈 곳을 누르면 닫는다
        if (!(e.target as HTMLElement).closest("img, button, a, p, span, [data-keep]")) onClose();
      }}
      className="lightbox m-0 h-dvh max-h-none w-screen max-w-none bg-black/85 p-0 text-white backdrop:bg-transparent"
    >
      {work && (
        <div
          data-scroll
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => (touchStart.current = null)}
          // 가로 움직임은 브라우저가 가져가지 않게(세로 스크롤·두 손가락 확대는 그대로) → 스와이프가 touchcancel로 끊기지 않음
          className="flex min-h-full touch-pan-y touch-pinch-zoom flex-col overflow-y-auto wide:h-full wide:flex-row wide:overflow-hidden"
        >
          {/* 사진 영역 */}
          <div
            className="flex justify-center px-4 pt-[calc(4rem+env(safe-area-inset-top))] wide:min-w-0 wide:flex-1 wide:px-8 wide:pt-[max(2rem,env(safe-area-inset-top))] wide:pb-[max(2rem,env(safe-area-inset-bottom))] wide:pl-[max(2rem,env(safe-area-inset-left))]"
          >
            <div className="relative w-full wide:h-full">
              {/* 사진 크기만큼 자리를 먼저 잡아 둔다 (로딩 중에 글자가 위아래로 튀지 않게) */}
              <div
                style={{ "--ar": ratio(work) } as React.CSSProperties}
                className="relative mx-auto aspect-(--ar) max-h-[70svh] w-[min(100%,calc(70svh*var(--ar)))] wide:absolute wide:inset-0 wide:aspect-auto wide:max-h-none wide:w-full"
              >
                {/* 목록에서 이미 받은 썸네일을 먼저 보여 주고, 큰 사진이 오면 그 위에 덮는다 */}
                <Image
                  key={`${work.id}-thumb`}
                  src={work.image_thumb}
                  alt=""
                  aria-hidden
                  fill
                  loading="eager"
                  sizes={THUMB_SIZES}
                  className="object-contain"
                />
                <Image
                  key={work.id}
                  src={work.image_full}
                  alt={work.title}
                  fill
                  loading="eager"
                  fetchPriority="high"
                  sizes={FULL_SIZES}
                  className="object-contain"
                />
              </div>
            </div>
            {/* 앞뒤 작품의 큰 사진을 미리 받아 둔다 */}
            {count > 1 &&
              [works[(index! + 1) % count], works[(index! - 1 + count) % count]].map((w) => (
                <Image
                  key={`pre-${w.id}`}
                  src={w.image_full}
                  alt=""
                  aria-hidden
                  width={w.width || 1}
                  height={w.height || 1}
                  loading="eager"
                  sizes={FULL_SIZES}
                  className="hidden"
                />
              ))}
          </div>

          {/* 텍스트 영역 */}
          <div className="px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] wide:flex wide:h-full wide:w-[360px] wide:shrink-0 wide:flex-col wide:border-l wide:border-white/10 wide:bg-black/50 wide:p-0 wide:pr-[env(safe-area-inset-right)]">
            <div
              data-scroll
              className="contents wide:block wide:flex-1 wide:overflow-y-auto wide:px-6 wide:pt-[calc(4.5rem+env(safe-area-inset-top))] wide:pb-6"
            >
              <WorkCredit
                work={work}
                className="space-y-1 text-center text-[11px] leading-relaxed wide:text-left [&>p:first-child]:text-lg"
              />
              {work.description && (
                <p className="mx-auto mt-6 max-w-prose text-sm leading-loose whitespace-pre-line opacity-85">
                  {work.description}
                </p>
              )}
            </div>
            <div className="hidden border-t border-white/10 px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] wide:block">
              {navButtons}
            </div>
          </div>
        </div>
      )}

      {/* 모바일·태블릿 세로: 이동 버튼은 화면 하단에 고정 (작품 설명을 스크롤해도 항상 보이게) */}
      {work && (
        <div data-keep className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-black/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:hidden">
          {navButtons}
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        aria-label="닫기"
        className="lb-btn fixed top-[calc(0.75rem+env(safe-area-inset-top))] right-[calc(0.75rem+env(safe-area-inset-right))]"
      >
        ✕
      </button>
    </dialog>
  );
}
