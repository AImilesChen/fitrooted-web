import {runtimeEnv} from '../lib/runtime-env.mjs';
import {loadEditorialContent} from '../lib/editorial-store.mjs';
import {publicEditorial} from '../lib/public-editorial.mjs';
export const dynamic='force-dynamic';
import Site from '../components/site';
export const metadata={alternates:{canonical:'https://fitrooted.com'}};
export default async function Home(){const env=await runtimeEnv();const editorial=publicEditorial(await loadEditorialContent(env.DB));return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'FitRooted',url:'https://fitrooted.com',inLanguage:'en'})}}/><Site path="/" editorial={editorial}/></>}
