"use client";

import { useEffect, useRef } from "react";
import {
  LAYER_5,
  LAYERS_AFTER_5,
  LAYERS_BEFORE_5,
  MOTION_DUR,
  OUTLINE,
  STILL_TIME,
  type Layer,
} from "./shapes";

/**
 * 포스터 v2-64 반응형 (원본: poster/v2-64-16x9-responsive-2, v2-64-9x16-responsive-2).
 * - 화면(첫 화면 section) 전체를 채움. 5:4 이하 화면은 9:16 기준, 5:4보다 넓은 화면은 16:9 기준 모서리 글자 배치(CSS 컨테이너 쿼리로 전환, globals.css).
 * - 가운데 그룹(1200×1600)은 배율 min(폭/1200, 높이/1600)으로 화면 가운데. 모서리 글자와 겹치면 겹치지 않는 가장 큰 배율로 줄임.
 * - 모서리 글자: 위치 = 화면 폭·높이 %, 크기 = 원래 크기 × 같은 배율 (cqw·cqh).
 * - 스크롤 화살표: 가운데 아래. 아래쪽 모서리 글자와 겹치면 그 모서리 글자 크기만 줄임(최소 50%). 가운데 그룹도 화살표를 피함.
 * - 모션: SVG animate (11.5초 반복). 동작 줄이기 설정이면 3초 장면(포스터 자리)에서 멈춤, 화면 밖이면 일시정지.
 */

const ID = "pv"; // 문서 안에서 겹치지 않게 붙이는 id 접두사
const ref = (name: string) => `url(#${ID}-${name})`;

const TEXT_GAP = 40; // 글자와 그룹 사이 최소 여백(그룹 단위)

type Corner = {
  x: string;
  y: string;
  dy?: string;
  size: string;
  anchor?: "end";
  spacing?: string;
  text: string;
};

/** 세로 화면(9:16 기준). 위쪽 글자는 왼쪽 위 두 줄 */
const CORNERS_PORTRAIT: Corner[] = [
  // 오른쪽 위는 메뉴 버튼 자리라 위쪽 글자를 왼쪽 위에 모음
  { x: "7.1667%", y: "6.1454%", size: "min(2.75cqw, 2.0625cqh)", text: "아포리즘 정기전" },
  { x: "7.1667%", y: "6.1454%", dy: "1.2182em", size: "min(2.75cqw, 2.0625cqh)", text: "Aphorism Annual Exhibition" },
  { x: "7.1667%", y: "94.9843%", dy: "-1.3844em", size: "min(3.75cqw, 2.8125cqh)", spacing: ".02em", text: "2026.12.22 – 12.31" },
  { x: "7.1667%", y: "94.9843%", size: "min(2.8333cqw, 2.125cqh)", spacing: ".04em", text: "역삼1동 복합문화센터 1층" },
  { x: "92.8333%", y: "94.9843%", dy: "-1.2182em", size: "min(2.75cqw, 2.0625cqh)", anchor: "end", text: "도자 · 회화 · 미디어 아트" },
  { x: "92.8333%", y: "94.9843%", size: "min(2.75cqw, 2.0625cqh)", anchor: "end", text: "CERAMICS · PAINTING · MEDIA ART" },
];

/** 가로 화면(16:9 기준) */
const CORNERS_LANDSCAPE: Corner[] = [
  { x: "3.0938%", y: "8.8938%", size: "min(4cqw, 3cqh)", text: "아포리즘" },
  { x: "3.0938%", y: "8.8938%", dy: "1.2167em", size: "min(4cqw, 3cqh)", text: "정기전" },
  { x: "96.9062%", y: "8.8938%", size: "min(4cqw, 3cqh)", anchor: "end", text: "Aphorism" },
  { x: "96.9062%", y: "8.8938%", dy: "1.2167em", size: "min(4cqw, 3cqh)", anchor: "end", text: "Annual Exhibition" },
  { x: "3.0938%", y: "93.325%", dy: "-1.4967em", size: "min(5cqw, 3.75cqh)", spacing: ".02em", text: "2026.12.22 – 12.31" },
  { x: "3.0938%", y: "93.325%", size: "min(4.0833cqw, 3.0625cqh)", spacing: ".04em", text: "역삼1동 복합문화센터 1층" },
  { x: "96.9062%", y: "93.325%", dy: "-1.2167em", size: "min(4cqw, 3cqh)", anchor: "end", text: "도자 · 회화 · 미디어 아트" },
  { x: "96.9062%", y: "93.325%", size: "min(4cqw, 3cqh)", anchor: "end", text: "CERAMICS · PAINTING · MEDIA ART" },
];

type CornerKey = "tl" | "tr" | "bl" | "br";
const cornerOf = (c: Corner): CornerKey =>
  `${parseFloat(c.y) > 50 ? "b" : "t"}${c.anchor === "end" ? "r" : "l"}` as CornerKey;

/**
 * 모서리 글자. 모서리마다 <g data-corner>로 묶고, 글자 크기에 --k-{모서리} 배율을 곱한다
 * (아래쪽 글자가 스크롤 화살표와 겹치면 JS가 그 모서리만 줄임).
 */
function Corners({ items, className }: { items: Corner[]; className: string }) {
  const keys: CornerKey[] = ["tl", "tr", "bl", "br"];
  return (
    <g className={className} data-corners="">
      {keys.map((k) => {
        const list = items.filter((c) => cornerOf(c) === k);
        if (!list.length) return null;
        return (
          <g key={k} data-corner={k}>
            {list.map((c) => (
              <text
                key={c.text}
                x={c.x}
                y={c.y}
                dy={c.dy}
                textAnchor={c.anchor}
                letterSpacing={c.spacing}
                style={{ fontSize: `calc(${c.size} * var(--k-${k}, 1))` }}
              >
                {c.text}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** 스크롤 화살표와 아래쪽 모서리 글자 사이 최소 여백: px와 (화살표 글자 크기 × em) 중 큰 쪽 */
const ARROW_GAP_PX = 12;
const ARROW_GAP_EM = 1;
/** 글자를 줄이는 최소 배율 */
const MIN_TEXT_SCALE = 0.5;

/** 안쪽 흰 그림자 (offset = 퍼짐 × 0.875) */
function InnerShadow({ dir, blur }: Layer["shadow"]) {
  const dy = Math.round(blur * 0.875) * (dir === "up" ? -1 : 1);
  return (
    <filter id={`${ID}-in-${dir}-${blur}`} filterUnits="userSpaceOnUse" x="-300" y="-300" width="1800" height="2200">
      <feFlood floodColor="#fff" floodOpacity=".7" />
      <feComposite in2="SourceAlpha" operator="out" />
      <feGaussianBlur stdDeviation={blur} />
      <feOffset dy={dy} />
      <feComposite in2="SourceAlpha" operator="in" />
    </filter>
  );
}

const SHADOWS: Layer["shadow"][] = [
  { dir: "down", blur: 20 },
  { dir: "up", blur: 20 },
  { dir: "down", blur: 30 },
  { dir: "up", blur: 30 },
  { dir: "down", blur: 40 },
  { dir: "up", blur: 40 },
  { dir: "down", blur: 60 },
  { dir: "up", blur: 60 },
];

function LayerPath({ layer }: { layer: Layer }) {
  const { shadow, clip, d, motion } = layer;
  return (
    <g clipPath={ref(clip === "up" ? "cxU" : "cxD")}>
      <g filter={ref(`in-${shadow.dir}-${shadow.blur}`)}>
        <path d={d}>
          {motion && (
            <animate
              attributeName="d"
              values={motion.values.join(";")}
              dur={MOTION_DUR}
              calcMode="spline"
              keyTimes={motion.keyTimes}
              keySplines={motion.keySplines}
              repeatCount="indefinite"
            />
          )}
        </path>
      </g>
    </g>
  );
}

/** 사각형 r(그룹 단위)이 그룹 윤곽(위 반타원 + 띠 + 아래 반타원)과 겹치는지 */
function hitsOutline(r: { x1: number; x2: number; y1: number; y2: number }) {
  const { cx, ax, ay, yUp, yDown } = OUTLINE;
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const u1 = (r.x1 - cx) / ax;
  const u2 = (r.x2 - cx) / ax;
  const du = clamp(0, u1, u2);
  if (r.y1 < yUp) {
    const dv = clamp(0, (r.y1 - yUp) / ay, Math.min(0, (r.y2 - yUp) / ay));
    if (du * du + dv * dv <= 1) return true;
  }
  if (r.y2 > yDown) {
    const dv = clamp(0, Math.max(0, (r.y1 - yDown) / ay), (r.y2 - yDown) / ay);
    if (du * du + dv * dv <= 1) return true;
  }
  return r.y1 <= yDown && r.y2 >= yUp && u1 <= 1 && u2 >= -1;
}

export default function PosterArt({ label }: { label: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<SVGSVGElement>(null);
  const arrowRef = useRef<HTMLAnchorElement>(null);

  // 가운데 그룹 크기: 모서리 글자와 겹치지 않는 가장 큰 배율
  useEffect(() => {
    const svg = svgRef.current;
    const box = boxRef.current;
    if (!svg || !box) return;

    const layout = () => {
      const W = svg.clientWidth;
      const H = svg.clientHeight;
      if (!W || !H) return;
      const s0 = Math.min(W / 1200, H / 1600);
      // 지금 보이는 모서리 글자(세로/가로 중 하나)만
      const set = [...svg.querySelectorAll<SVGGElement>("[data-corners]")].find(
        (g) => getComputedStyle(g).display !== "none",
      );
      if (!set) return;

      // 1) 아래쪽 모서리 글자가 스크롤 화살표와 겹치면 그 모서리 글자만 줄임
      svg.style.setProperty("--k-bl", "1");
      svg.style.setProperty("--k-br", "1");
      const arrow = arrowRef.current;
      const mark = arrow?.querySelector("svg");
      let arrowBox: { x: number; y: number; width: number; height: number } | null = null;
      if (arrow && mark) {
        const base = svg.getBoundingClientRect();
        const a = mark.getBoundingClientRect(); // 화살표 그림 (가로 범위)
        arrowBox = { x: a.left - base.left, y: a.top - base.top, width: a.width, height: a.height };
        const hit = arrow.getBoundingClientRect(); // 누르는 영역 (세로 범위, 여유 포함)
        const gap = Math.max(ARROW_GAP_PX, parseFloat(getComputedStyle(arrow).fontSize) * ARROW_GAP_EM);
        const aLeft = a.left - base.left - gap;
        const aRight = a.right - base.left + gap;
        const aTop = hit.top - base.top;
        const aBottom = hit.bottom - base.top;
        for (const k of ["bl", "br"] as const) {
          const g = set.querySelector<SVGGElement>(`[data-corner="${k}"]`);
          if (!g) continue;
          const b = g.getBBox();
          if (!b.width || b.y > aBottom || b.y + b.height < aTop) continue;
          // 왼쪽 글자는 왼쪽 끝, 오른쪽 글자는 오른쪽 끝이 고정이라 폭이 배율에 비례해 줄어듦
          const room = k === "bl" ? aLeft - b.x : b.x + b.width - aRight;
          if (room < b.width) {
            svg.style.setProperty(`--k-${k}`, String(Math.max(MIN_TEXT_SCALE, room / b.width)));
          }
        }
      }

      // 2) 가운데 그룹: 모서리 글자와 겹치지 않는 가장 큰 배율
      // (화살표도 글자처럼 피함)
      const texts = [...set.querySelectorAll("text")];
      const rects: { x: number; y: number; width: number; height: number }[] = texts.map((t) => t.getBBox());
      // 화살표는 글자보다 여백을 좁게(그룹 단위 10): 위쪽을 (TEXT_GAP - 10) 만큼 깎아 넣음
      if (arrowBox) {
        const trim = (TEXT_GAP - 10) * s0;
        rects.push({ ...arrowBox, y: arrowBox.y + trim, height: Math.max(0, arrowBox.height - trim) });
      }
      const ok = (s: number) =>
        rects.every(
          (b) =>
            !hitsOutline({
              x1: 600 + (b.x - W / 2) / s - TEXT_GAP,
              x2: 600 + (b.x + b.width - W / 2) / s + TEXT_GAP,
              y1: 800 + (b.y - H / 2) / s - TEXT_GAP,
              y2: 800 + (b.y + b.height - H / 2) / s + TEXT_GAP,
            }),
        );
      let s = s0;
      if (!ok(s)) {
        let lo = 0;
        let hi = s0;
        for (let i = 0; i < 30; i++) {
          const m = (lo + hi) / 2;
          if (ok(m)) lo = m;
          else hi = m;
        }
        s = lo;
      }
      box.setAttribute("x", String(W / 2 - 600 * s));
      box.setAttribute("y", String(H / 2 - 800 * s));
      box.setAttribute("width", String(1200 * s));
      box.setAttribute("height", String(1600 * s));
    };

    layout();
    document.fonts?.ready.then(layout);
    const ro = new ResizeObserver(layout);
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  // 모션: 동작 줄이기면 포스터 자리에서 멈춤, 화면 밖이면 일시정지(배터리 절약)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const apply = () => {
      if (reduce.matches) {
        svg.pauseAnimations();
        svg.setCurrentTime(STILL_TIME);
      } else if (visible) {
        svg.unpauseAnimations();
      } else {
        svg.pauseAnimations();
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      apply();
    });
    io.observe(svg);
    reduce.addEventListener("change", apply);
    apply();
    return () => {
      io.disconnect();
      reduce.removeEventListener("change", apply);
    };
  }, []);

  return (
    <>
    <svg ref={svgRef} className="poster-art absolute inset-0 block h-full w-full" role="img" aria-label={label}>
      <defs>
        {/* 바탕 타원: 파랑 → 연보라 → 연노랑 → 연한 주황 → 연보라 → 파랑 */}
        <linearGradient id={`${ID}-base`} gradientUnits="userSpaceOnUse" x1="0" y1="115" x2="0" y2="1445">
          <stop offset="0" stopColor="#7aa6fb" />
          <stop offset=".06" stopColor="#3f7cfa" />
          <stop offset=".2" stopColor="#5b8ffb" />
          <stop offset=".34" stopColor="#b6b2f5" />
          <stop offset=".52" stopColor="#fff0b4" />
          <stop offset=".565" stopColor="#fcc88d" />
          <stop offset=".73" stopColor="#fdd0a8" />
          <stop offset=".8" stopColor="#bba8ef" />
          <stop offset=".93" stopColor="#4f88fb" />
          <stop offset="1" stopColor="#9dbafc" />
        </linearGradient>
        <filter id={`${ID}-baseSoft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        {SHADOWS.map((s) => (
          <InnerShadow key={`${s.dir}${s.blur}`} {...s} />
        ))}
        {/* 바깥 그림자, 아래쪽, 짙은 주황 (레이어 5) */}
        <filter id={`${ID}-outerDownOrange`} filterUnits="userSpaceOnUse" x="-300" y="-300" width="1800" height="2200">
          <feFlood floodColor="#fe7f0a" floodOpacity=".7" />
          <feComposite in2="SourceAlpha" operator="in" />
          <feGaussianBlur stdDeviation="30" />
          <feOffset dy="25" />
          <feComposite in2="SourceAlpha" operator="out" />
        </filter>
        {/* 흰 레이어 테두리가 타원 밖에서는 옅어지게 */}
        <linearGradient id={`${ID}-sidesG`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" />
          <stop offset=".08" stopColor="#333" />
          <stop offset=".22" stopColor="#fff" />
          <stop offset=".78" stopColor="#fff" />
          <stop offset=".92" stopColor="#333" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${ID}-sides`} maskUnits="userSpaceOnUse" x="-300" y="0" width="1800" height="1600">
          <rect x="-57.7" width="1315.4" height="1600" fill={ref("sidesG")} />
        </mask>
        {/* 바탕 타원 좌우를 넓게 흐리게 */}
        <linearGradient id={`${ID}-baseFadeG`} x1="0" y1="0" x2="1" y2="0">
          <stop offset=".04" stopColor="#000" />
          <stop offset=".14" stopColor="#555" />
          <stop offset=".3" stopColor="#fff" />
          <stop offset=".7" stopColor="#fff" />
          <stop offset=".86" stopColor="#555" />
          <stop offset=".96" stopColor="#000" />
        </linearGradient>
        <mask id={`${ID}-baseFade`} maskUnits="userSpaceOnUse" x="-300" y="0" width="1800" height="1600">
          <rect x="-57.7" width="1315.4" height="1600" fill={ref("baseFadeG")} />
        </mask>
        {/* 꼭지점 바깥(평평한 변)에 생기는 그림자 잘라냄 */}
        <clipPath id={`${ID}-cxU`}>
          <rect x="20" y="0" width="1160" height="1600" />
        </clipPath>
        <clipPath id={`${ID}-cxD`}>
          <rect x="20" y="0" width="1160" height="1600" />
        </clipPath>
        {/* 바깥 그림자가 꼭지점 쪽에서 서서히 사라지게 */}
        <linearGradient id={`${ID}-fadeUG`} gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="1170" y2="0">
          <stop offset="0" stopColor="#000" />
          <stop offset=".22" stopColor="#fff" />
          <stop offset=".78" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${ID}-fadeU`} maskUnits="userSpaceOnUse" x="-300" y="0" width="1800" height="1600">
          <rect width="1200" height="1600" fill={ref("fadeUG")} />
        </mask>
        {/* 바탕 타원을 가장 바깥 흰 레이어 테두리에 맞춰 자름 */}
        <filter id={`${ID}-edge`} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <mask id={`${ID}-outline`} maskUnits="userSpaceOnUse" x="-300" y="0" width="1800" height="1600">
          <path d="M30 750 A570 625 0 0 1 1170 750 L1170 815 A570 625 0 0 1 30 815Z" fill="#fff" filter={ref("edge")} />
        </mask>
        {/* 종이 질감 */}
        <filter id={`${ID}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves={2} seed={3} />
          <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .6 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>

      <rect width="100%" height="100%" fill="var(--poster-bg)" />

      {/* 가운데 그룹: 처음(스크립트 전)에는 화면 가운데 contain, 이후 모서리 글자와 겹치지 않게 조정 */}
      <svg
        ref={boxRef}
        x="0"
        y="0"
        width="100%"
        height="100%"
        viewBox="0 0 1200 1600"
        preserveAspectRatio="xMidYMid meet"
        overflow="visible"
      >
        <g mask={ref("outline")}>
          <ellipse cx="600" cy="780" rx="613.8" ry="665" fill={ref("base")} filter={ref("baseSoft")} mask={ref("baseFade")} />
        </g>

        <g mask={ref("sides")}>
          {LAYERS_BEFORE_5.map((l, i) => (
            <LayerPath key={`a${i}`} layer={l} />
          ))}
          <g clipPath={ref("cxU")}>
            <g mask={ref("fadeU")} filter={ref("outerDownOrange")}>
              <path d={LAYER_5} />
            </g>
            <g filter={ref("in-up-20")}>
              <path d={LAYER_5} />
            </g>
          </g>
          {LAYERS_AFTER_5.map((l, i) => (
            <LayerPath key={`b${i}`} layer={l} />
          ))}
        </g>

        {/* 제목 글자 */}
        <g fill="var(--poster-fg)" textAnchor="middle">
          <text x="600" y="692" dx=".05em" fontSize="99" letterSpacing=".1em" style={{ fontFamily: "var(--font-poster-title), serif" }}>
            OVER ROAD
          </text>
          <text x="600" y="768" dx=".14em" fontSize="40" letterSpacing=".28em" style={{ fontFamily: "var(--font-poster-title), serif" }}>
            감정의 풍경
          </text>
          <text x="600" y="812" dx=".248em" fontSize="19" letterSpacing=".496em">
            LANDSCAPES OF EMOTION
          </text>
        </g>
      </svg>

      {/* 종이 질감: 세로·가로 기준 화면 크기에 맞춰 늘림 */}
      <svg
        className="poster-portrait"
        width="100%"
        height="100%"
        viewBox="0 -266.7 1200 2133.3"
        preserveAspectRatio="none"
        style={{ mixBlendMode: "soft-light" }}
      >
        <rect x="0" y="-266.7" width="1200" height="2133.3" fill="#fff" filter={ref("grain")} opacity=".22" />
      </svg>
      <svg
        className="poster-landscape"
        width="100%"
        height="100%"
        viewBox="-822.2 0 2844.4 1600"
        preserveAspectRatio="none"
        style={{ mixBlendMode: "soft-light" }}
      >
        <rect x="-822.2" y="0" width="2844.4" height="1600" fill="#fff" filter={ref("grain")} opacity=".22" />
      </svg>

      {/* 모서리 글자 */}
      <g fill="var(--poster-fg)">
        <Corners items={CORNERS_PORTRAIT} className="poster-portrait" />
        <Corners items={CORNERS_LANDSCAPE} className="poster-landscape" />
      </g>
    </svg>

    {/* 스크롤 화살표: 화면 가운데 아래, 아래쪽 모서리 글자 마지막 줄에 맞춤 (위치·크기는 globals.css .poster-arrow) */}
    <a ref={arrowRef} href="#intro" aria-label="아래로 스크롤" className="poster-arrow">
      <svg viewBox="0 0 12 32" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
        <path d="M6 0V31M1 25.5L6 31L11 25.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </a>
    </>
  );
}
