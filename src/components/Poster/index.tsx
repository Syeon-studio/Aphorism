import localFont from "next/font/local";
import PosterArt from "./PosterArt";

/**
 * 메인 첫 화면 포스터 — 최종 시안 v2-64 (반응형 + 모션).
 * 그림·모션은 PosterArt.tsx, 레이어 모양·타이밍 수치는 shapes.ts.
 * 디자인만 바꿀 때는 이 폴더와 globals.css의 .poster 블록만 수정하면 된다.
 */

/** OVER ROAD · 감정의 풍경 글꼴: TT북엔드바탕 R (포스터 글자만 서브셋). 나머지 글자는 사이트 기본 Noto Sans KR */
const titleFont = localFont({
  src: "./fonts/title.woff2",
  variable: "--font-poster-title",
  display: "block",
  preload: true,
});

/** 포스터에 그려진 글자와 같은 내용 (포스터 디자인을 바꾸면 함께 수정) */
const POSTER_LABEL =
  "아포리즘 정기전 포스터. OVER ROAD 감정의 풍경. 2026년 12월 22일부터 31일까지, 역삼1동 복합문화센터 1층. 도자, 회화, 미디어 아트.";

export default function Poster() {
  return (
    <section id="top" className={`poster ${titleFont.variable} relative h-svh w-full overflow-hidden`}>
      <PosterArt label={POSTER_LABEL} />
    </section>
  );
}
