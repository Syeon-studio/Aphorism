"use client";

import { useEffect } from "react";

/**
 * 메인 페이지의 같은 페이지 앵커(#intro, #artists… 스크롤 화살표·메뉴)를 눌러도 주소창에 #…가 붙지 않게 한다.
 * 주소를 복사해 공유했을 때 받는 사람이 포스터가 아닌 중간 위치에서 시작하는 일을 막기 위함.
 * 다른 페이지에서 /#artists 등으로 들어온 경우에도 스크롤이 끝난 뒤 주소에서 #…를 지운다.
 */
export default function CleanHashLinks() {
  useEffect(() => {
    const clean = () => {
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    const initial = window.location.hash ? window.setTimeout(clean, 1200) : undefined;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self")) return;
      const url = new URL(a.href, window.location.href);
      if (!url.hash || url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
      const id = decodeURIComponent(url.hash.slice(1));
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      clean();
      // 메뉴 닫힘(스크롤 잠금 해제)이 먼저 반영된 뒤 스크롤
      window.setTimeout(() => {
        if (id === "top") window.scrollTo({ top: 0 });
        else target.scrollIntoView();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }, 30);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(initial);
    };
  }, []);

  return null;
}
