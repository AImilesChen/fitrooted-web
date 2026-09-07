import type {Metadata} from 'next';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import './globals.css';
import AnalyticsConsent from '../components/analytics-consent';
export const metadata:Metadata={metadataBase:new URL('https://fitrooted.com'),title:{default:'FitRooted — Make room for stronger',template:'%s | FitRooted'},description:'Understand fat loss. Build strength. Find your pace. Explore the upcoming FitRooted knowledge library, PDF guides and AI assistant.',openGraph:{type:'website',siteName:'FitRooted',title:'FitRooted — Make room for stronger',description:'Understand fat loss. Build strength. Find your pace.',images:[{url:'/assets/hero-training.png',width:1721,height:914,alt:'Two women training in a bright gym'}]},twitter:{card:'summary_large_image',title:'FitRooted — Make room for stronger',images:['/assets/hero-training.png']},robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}<AnalyticsConsent/></body></html>}
