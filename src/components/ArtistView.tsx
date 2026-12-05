import Image from "next/image";
import Link from "next/link";
import ArtistWorks from "@/components/ArtistWorks";
import { formatExhibitionLine, visibleEducation } from "@/lib/content";
import type { ArtistContent } from "@/types/content";

type Neighbor = { slug: string; name: string };

/**
 * 작가 상세 화면 본문. 공개 페이지(/artists/[slug])와 편집 미리보기가 함께 쓴다.
 * preview: 미리보기에서는 다른 페이지로 나가는 링크를 숨긴다.
 */
export default function ArtistView({
  artist,
  prev,
  next,
  preview = false,
}: {
  artist: ArtistContent;
  prev?: Neighbor | null;
  next?: Neighbor | null;
  preview?: boolean;
}) {
  const education = visibleEducation(artist.education);
  return (
    <>
      {!preview && (
        <nav aria-label="사이트">
          <Link href="/#artists" className="inline-block py-2 text-sm underline-offset-4 hover:underline">
            ← 참여작가 목록
          </Link>
        </nav>
      )}

      <header className="mt-8 grid gap-10 tablet:mt-12 desktop:grid-cols-[1fr_1fr] desktop:gap-16">
        <div>
          {artist.portrait_image && (
            // 프로필 사진: 업로드 때 이미 정사각형으로 잘려 있다
            <Image
              src={artist.portrait_image}
              alt={`${artist.name} 프로필 사진`}
              width={800}
              height={800}
              sizes="160px"
              loading="eager"
              className="mb-6 h-32 w-32 object-cover tablet:h-40 tablet:w-40"
            />
          )}
          <h1 className="text-3xl font-bold tablet:text-4xl">{artist.name || "(작가명 없음)"}</h1>
          {artist.bio && <p className="mt-6 leading-loose whitespace-pre-line">{artist.bio}</p>}
          {artist.website && (
            <p className="mt-6">
              <a
                href={artist.website}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                작가 웹사이트 ↗
              </a>
            </p>
          )}
        </div>

        <div className="grid content-start gap-8 text-sm leading-relaxed tablet:grid-cols-2 desktop:grid-cols-1">
          {artist.exhibitions.length > 0 && (
            <section>
              <h2 className="mb-2 font-bold">전시 경력</h2>
              {/* 년도 열 고정, 나머지는 「제목」, 장소, 지역 */}
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 opacity-80">
                {artist.exhibitions.map((e, i) => (
                  <div key={i} className="contents">
                    <dt className="tabular-nums">{e.year}</dt>
                    <dd>{formatExhibitionLine(e)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {education.length > 0 && (
            <section>
              <h2 className="mb-2 font-bold">학력</h2>
              {/* 데스크톱: 학위 · 학교 · 전공을 열로 정렬 (학교 칸은 내용만큼, 최대 절반. auto면 가장 긴 학교명에 맞춰 넓어져 간격이 벌어짐).
                  모바일·태블릿: 좁은 칸에서 전공이 잘게 줄바꿈되지 않게 전공을 학교 아래 줄에 둔다. */}
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 opacity-80 desktop:grid-cols-[auto_fit-content(50%)_1fr] desktop:gap-y-1">
                {education.map((e, i) => (
                  <div key={i} className="contents">
                    <dt>{e.degree}</dt>
                    <dd>{e.school}</dd>
                    <dd className="col-start-2 mb-2 desktop:col-start-auto desktop:mb-0">{e.major}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </header>

      <section aria-labelledby="works-title" className="mt-16 tablet:mt-20">
        <h2 id="works-title" className="mb-6 text-xl font-bold">
          출품작
        </h2>
        {/* 사진이 없는 작품(작성 중)은 표시하지 않는다 */}
        <ArtistWorks works={artist.works.filter((w) => w.image_thumb && w.width && w.height)} />
      </section>

      {!preview && prev && next && (
        <nav
          aria-label="다른 작가"
          className="mt-20 flex items-center justify-between gap-4 border-t border-current/10 pt-6"
        >
          <Link href={`/artists/${prev.slug}`} className="py-2 underline-offset-4 hover:underline">
            ← {prev.name}
          </Link>
          <Link href="/#artists" className="py-2 text-sm opacity-60 hover:opacity-100">
            작가 목록
          </Link>
          <Link href={`/artists/${next.slug}`} className="py-2 underline-offset-4 hover:underline">
            {next.name} →
          </Link>
        </nav>
      )}
    </>
  );
}
