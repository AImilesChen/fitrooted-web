import Link from 'next/link';
import {starterProduct as product} from '../lib/starter-product.mjs';
import {freeStarterPack} from '../lib/commerce-catalog.mjs';
import {PdfCommerce} from './pdf-commerce';
import './guide-store.css';

export function GuideStore({detail=false}){
 return <section className="guide-store">
  <div className="store-nav"><Link href={detail?'/guides':'/knowledge'}>{detail?'← All digital guides':'← Free knowledge library'}</Link><Link href="/account/downloads">My library →</Link></div>
  <header className="store-heading"><span className="eyebrow">DIGITAL GUIDES · BUY INDIVIDUALLY</span><h1>{detail?product.title:'Practical guides. Yours to keep.'}</h1><p>{detail?'A four-week learning structure, with printable planning and recording sheets.':'Explore downloadable fitness resources. Read a free sample and see exactly what each purchase includes.'}</p></header>
  {detail?<>
   <div className="store-detail"><div className="store-cover"><img src="/assets/guide-cover-480.webp" alt="FitRooted Starter Guide cover design"/><p>Cover preview · English PDF</p></div><PdfCommerce/></div>
   <section className="store-included"><h2>One purchase. One complete PDF.</h2><div className="store-columns"><div><h3>Included in US$9</h3><ul><li>The 16-page Starter Guide, version {product.version}.</li><li>Home and gym learning routes.</li><li>Four weekly planning sheets, a filled example and a review sheet.</li><li>Source references and included corrections to this guide.</li></ul></div><div><h3>Sold separately</h3><p>AI membership, other guides and future releases are not included. This is not an all-access library subscription.</p><Link href="/pricing">Compare the guide and AI membership →</Link></div></div></section>
   <FreeStarterPack/><StoreHelp/>
  </>:<>
   <p className="store-status">1 guide · Free starter pack available · Purchases not open yet</p>
   <FreeStarterPack/>
   <article className="store-card"><Link href="/guides/fat-loss-strength-starter" className="store-cover"><img src="/assets/guide-cover-480.webp" alt="FitRooted Starter Guide cover design"/></Link><div><span className="eyebrow">BEGINNER FITNESS · PRINTABLE PDF</span><h2><Link href="/guides/fat-loss-strength-starter">{product.title}</Link></h2><p>Build a starting routine with home and gym learning routes, weekly sheets and a worked recording example.</p><p>{product.pages} pages · {product.language} · Version {product.version}</p><p className="store-price">US$9 <span>planned one-time price</span></p><p>One guide and its included corrections. No AI subscription or access to other guides included.</p><div className="store-actions"><Link className="button" href="/guides/fat-loss-strength-starter">View guide & contents →</Link><a className="button secondary" href={product.sample_url}>Read free sample · {product.sample_pages} pages</a></div></div></article>
   <StoreHelp/>
  </>}
 </section>;
}

function FreeStarterPack(){return <section className="store-free-pack"><div><span className="eyebrow">FREE · NO ACCOUNT REQUIRED</span><h2>{freeStarterPack.title}</h2><p>{freeStarterPack.summary}</p><p>{freeStarterPack.files[0].pages} pages · English PDF · Version {freeStarterPack.version}</p></div><a className="button secondary" href={freeStarterPack.sampleUrl}>Download the free pack →</a></section>;}

function StoreHelp(){return <section className="store-help"><h2>From sample to your library</h2><ol className="store-columns"><li><h3>Explore first</h3><p>Read the free sample without an account. Check the contents before choosing a guide.</p></li><li><h3>Purchase when available</h3><p>Sign in and complete checkout once purchasing opens. The final total is shown before payment.</p></li><li><h3>Download in My library</h3><p>After payment is confirmed, your purchase appears in My library. Generate a fresh link there if a download link expires.</p></li></ol><details><summary>Do I need an AI subscription?</summary><p>No. Digital guides are purchased individually. AI membership is a separate product.</p></details><details><summary>Can I download again?</summary><p>Use the same account to find your purchase in My library. Download links last five minutes; generating another link does not require another purchase.</p></details><details><summary>What if there is a payment or download problem?</summary><p>Check your order status in My library. A pending order does not yet grant access. For help, contact <a href="mailto:hello@fitrooted.com">hello@fitrooted.com</a>.</p><Link href="/refunds">Refund and cancellation information →</Link></details></section>;}
