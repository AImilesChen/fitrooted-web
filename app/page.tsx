import Site from '../components/site';
export const metadata={alternates:{canonical:'https://fitrooted.com'}};
export default function Home(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'FitRooted',url:'https://fitrooted.com',inLanguage:'en'})}}/><Site path="/"/></>}
