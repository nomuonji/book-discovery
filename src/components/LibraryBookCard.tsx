import Link from "next/link";
import { ReadingBookCover } from "@/components/ReadingBookCover";
import { dossierBookRecord } from "@/lib/reading-library-catalog";
import { type ReadingDossier } from "@/lib/reading-library";
import { quickOverviews } from "@/lib/reading-quick-overviews";
export function LibraryBookCard({book}:{book:ReadingDossier}) {
  const {catalog,editionCover}=dossierBookRecord(book);
  const href="/library/"+book.slug+"/";
  return <article className="library-shelf-card" data-library-card>
    <Link href={href} className="library-card-cover-link" aria-label={book.title+"の解説を読む"}><ReadingBookCover title={book.title} author={book.author} editionCover={editionCover} catalogCover={catalog?.coverUrl}/></Link>
    <div className="library-card-copy">
      <p className="library-card-eyebrow">{book.kind==="fiction"?"物語・文学":"思想・歴史・実用"}{book.status==="draft"?" / 制作中":""}</p>
      <h3><Link href={href}>{book.title}</Link></h3>
      <p className="library-card-author">{book.author}{catalog&&" / "+catalog.year+"年"}</p>
      <p className="library-card-description">{(book.kind!=="fiction"&&quickOverviews[book.slug]?.[0])||book.seo.description}</p>
      <div className="library-card-actions"><Link className="library-primary-link" href={href}>あらすじ・解説を読む <span aria-hidden="true">→</span></Link>{catalog&&<Link href={"/books/"+catalog.slug+"/"} data-catalog-link>作品情報</Link>}</div>
    </div>
  </article>;
}
