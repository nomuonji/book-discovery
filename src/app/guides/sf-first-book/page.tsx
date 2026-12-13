import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbListNode, webPageNode } from "@/lib/jsonld";
import {
  getBookBySlug,
  getPathsContainingBook,
  getRecommendationsFrom,
} from "@/lib/data";

const GUIDE_TITLE = "SF小説の最初の一冊｜読みたい体験から選ぶ固定ガイド";
const GUIDE_DESCRIPTION = "SF小説を何から読めばいいか迷う人へ。読みたい体験と読書負荷から最初の一冊を6冊に絞り、次の一冊や読書パスまで案内します。";
export const metadata = buildMetadata({ title: GUIDE_TITLE, description: GUIDE_DESCRIPTION, path: "/guides/sf-first-book" });

const STARTS = [
  {
    "slug": "stories-of-your-life-and-others",
    "prompt": "短い話から思考実験を味わいたい",
    "reason": "『あなたの人生の物語』は、言語学や物理学をモチーフにした短編集。一編ずつ区切って読み、設定が何を問い直しているかを考えられる。",
    "friction": "短編でも理解の負荷は低いとは限らない。アイデアを一つずつ追う読書に向く。"
  },
  {
    "slug": "the-city-and-the-city",
    "prompt": "ミステリのように都市の謎から入りたい",
    "reason": "『都市と都市』は、重なり合う二つの都市のルールを、捜査の進展に合わせて理解していく物語。",
    "friction": "謎を追うのが好きでも、最初に都市の区別を意識する必要がある。"
  },
  {
    "slug": "fahrenheit-451",
    "prompt": "社会制度を考えたい",
    "reason": "『華氏451度』は、本を燃やす消防士という設定から、本や情報を失う社会を考える物語。題名を科学的な発火温度の一般値として扱わず、作品の問いに集中したい。",
    "friction": "架空の制度と現実の社会を比較しながら読むときの入口。"
  },
  {
    "slug": "dune",
    "prompt": "宇宙と政治のスケールを味わいたい",
    "reason": "『デューン』は、砂漠の惑星を舞台にした生態系と権力の物語。",
    "friction": "用語と勢力の把握に時間をかけたい人向け。"
  },
  {
    "slug": "solaris",
    "prompt": "未知との接触を考えたい",
    "reason": "『ソラリス』は、理解しきれない存在との接触から、人間の認識そのものに疑問を投げかける。",
    "friction": "明快な謎解きより思索を読みたい人へ。"
  },
  {
    "slug": "the-martian",
    "prompt": "科学と生存の工夫を追いたい",
    "reason": "『火星の人』は、火星に取り残された主人公の問題解決を追う物語。",
    "friction": "技術的な説明を楽しめるかが選ぶ目安。"
  }
] as const;

function buildRoute(slug: string) {
  const book = getBookBySlug(slug);
  if (!book) return null;

  const nextFromGraph = getRecommendationsFrom(slug).find((rec) => rec.type !== "reading-path");
  const path = getPathsContainingBook(slug)[0];

  // This collection has no outgoing recommendation or curated path yet.
  // Keep the reader's next step useful by linking to an existing catalog record.
  const curatedNext =
    slug === "stories-of-your-life-and-others"
      ? {
          book: getBookBySlug("the-left-hand-of-darkness"),
          reasonJa:
            "短編で思考実験の切れ味を味わったら、次は長編で社会の前提をずらす一冊へ。『闇の左手』は性別や文化の違いから、人間という概念を考え直す読書へつなげられます。",
        }
      : null;
  const next =
    nextFromGraph ??
    (curatedNext?.book
      ? { book: curatedNext.book, reasonJa: curatedNext.reasonJa }
      : undefined);

  return { book, next, path };
}

export default function SfFirstBookGuidePage() {
  const routes = STARTS.map((start) => ({
    ...start,
    route: buildRoute(start.slug),
  })).filter((item) => item.route !== null);

  return (
    <main className="reading-interior reading-literary-guide max-w-5xl mx-auto px-4 py-10 sm:py-14">
      <JsonLd data={[webPageNode({ name: GUIDE_TITLE, description: GUIDE_DESCRIPTION, path: "/guides/sf-first-book" }), breadcrumbListNode([{ name: "ホーム", path: "/" }, { name: "SF小説の最初の一冊", path: "/guides/sf-first-book" }])]} />
      <header className="max-w-3xl mb-10">
        <span className="text-xs font-semibold tracking-[0.18em] text-[var(--accent)]">
          FIRST BOOK GUIDE
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold mt-3 mb-4 leading-tight">
          SF小説ガイド<br className="hidden sm:block" />
          読みたい体験から最初の一冊を選ぶ
        </h1>
        <p className="text-[var(--muted)] leading-relaxed">
          大量の作品名を眺める前に、まず「どんな体験を読みたいか」から一冊だけ選びます。
          ここではランキングを作らず、6つの読書体験から入口を決め、その本を読み終えた後の
          <strong className="text-[var(--fg)]">次の一冊</strong>までつなぎます。読書負荷は版や個人で違うので、ページ数ではなく読み方の目安で比較します。
        </p>
      </header>

      <nav className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 mb-10" aria-label="SFの選び方">
        <p className="text-sm font-semibold mb-3">いま近いものを選ぶ</p>
        <div className="flex flex-wrap gap-2">
          {routes.map((item, index) => (
            <a
              key={item.slug}
              href={`#route-${index + 1}`}
              className="text-sm px-3 py-1.5 rounded-full border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
            >
              {item.prompt}
            </a>
          ))}
        </div>
      </nav>

      <div className="space-y-7">
        {routes.map((item, index) => {
          const { book, next, path } = item.route!;
          return (
            <section
              key={item.slug}
              id={`route-${index + 1}`}
              className="scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--background)] text-sm font-bold">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-[var(--accent)] font-medium mb-1">{item.prompt}</p>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    <Link href={`/books/${book.slug}/`} className="hover:text-[var(--accent)] transition-colors">
                      『{book.titleJa}』
                    </Link>
                  </h2>
                  <p className="text-sm text-[var(--muted)] mt-1">{book.authorJa}</p>
                </div>
              </div>

              <p className="mt-5 leading-relaxed">{item.reason}</p>
              <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
                読書負荷の目安：{item.friction}
              </p>
              <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
                このサイトでの選書理由：{book.selectionReasonJa}
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mt-6">
                {next && (
                  <Link
                    href={`/books/${next.book.slug}/`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 hover:border-[var(--accent)] transition-colors"
                  >
                    <span className="text-[11px] font-semibold tracking-wider text-[var(--accent)]">NEXT BOOK</span>
                    <p className="font-semibold mt-1">次は『{next.book.titleJa}』へ</p>
                    <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed">{next.reasonJa}</p>
                  </Link>
                )}
                {path && (
                  <Link
                    href={`/paths/${path.slug}/`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 hover:border-[var(--accent)] transition-colors"
                  >
                    <span className="text-[11px] font-semibold tracking-wider text-[var(--accent)]">READING PATH</span>
                    <p className="font-semibold mt-1">順番に広げる</p>
                    <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed">{path.titleJa}</p>
                  </Link>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-12 border-t border-[var(--border)] pt-8">
        <h2 className="text-xl font-bold mb-3">まだ決められないなら</h2>
        <p className="text-sm text-[var(--muted)] leading-relaxed mb-5">
          ここにない本が好きでも大丈夫です。読書の羅針盤の推薦ツールでは、
          好きな本・作家・テーマを入力して、収録済みの推薦関係から次の候補を探せます。
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/recommend/"
            className="inline-flex items-center px-5 py-2.5 bg-[var(--accent)] text-[var(--background)] rounded-lg font-medium hover:opacity-90"
          >
            次の一冊を探す
          </Link>
          <Link
            href="/tags/SF/"
            className="inline-flex items-center px-5 py-2.5 border border-[var(--border)] rounded-lg font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            SFの棚を見る
          </Link>
        </div>
      </section>
    </main>
  );
}
