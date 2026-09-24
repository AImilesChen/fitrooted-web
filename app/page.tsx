import {runtimeEnv} from '../lib/runtime-env.mjs';
import {loadEditorialContent} from '../lib/editorial-store.mjs';
import {publicEditorial} from '../lib/public-editorial.mjs';
export const dynamic='force-dynamic';
import Site from '../components/site';
const homeTitle='Fitness Answers for Beginners and Restarters | FitRooted';
const homeDescription='Find clear answers about fat loss, strength training, nutrition and getting back into a routine. Start with a free answer, then choose your next step.';
export const metadata={title:{absolute:homeTitle},description:homeDescription,alternates:{canonical:'https://fitrooted.com'},robots:{index:true,follow:true},openGraph:{title:homeTitle,description:homeDescription,url:'https://fitrooted.com'},twitter:{title:homeTitle,description:homeDescription}};
export default async function Home(){const env=await runtimeEnv();const editorial=publicEditorial(await loadEditorialContent(env.DB));return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'FitRooted',url:'https://fitrooted.com',inLanguage:'en'})}}/><Site path="/" editorial={editorial}/></>}
