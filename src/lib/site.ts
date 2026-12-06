/**
 * 사이트 절대 URL.
 * 주소를 바꾸면 Vercel 환경변수 SITE_URL에 넣는다 (서버에서만 읽음. 예전 이름 NEXT_PUBLIC_SITE_URL도 계속 인식).
 * 없으면 Vercel이 주는 프로덕션 주소(*.vercel.app), 그것도 없으면 로컬 주소.
 */
export function getSiteUrl(): string {
  const explicit = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/** 링크 미리보기(OG) 기본 이미지: 16:9 포스터 v2-64 (public/og.png). 대표 작품 사진이 없는 작가 페이지도 이걸 쓴다. */
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 675, alt: "Over Road : 감정의 풍경 전시 포스터" };
