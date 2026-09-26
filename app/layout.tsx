import type {Metadata} from 'next';
import '@fontsource/oswald/latin-500.css';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import './globals.css';
import '../components/wellness.css';
import './layout-refinement.css';
import './feedback.css';
import '../components/meal-center.css';
import '../components/solar-term-center.css';
import AnalyticsConsent from '../components/analytics-consent';
export const metadata:Metadata={metadataBase:new URL('https://fitrooted.com'),title:{default:'FitRooted — Make room for stronger',template:'%s | FitRooted'},description:'Free practical fitness answers for beginners and restarters, with next steps and original sources you can check.',openGraph:{type:'website',siteName:'FitRooted',title:'FitRooted — Make room for stronger',description:'Understand fat loss. Build strength. Find your pace.',images:[{url:'/assets/hero-training.png',width:1721,height:914,alt:'Two women training in a bright gym'}]},twitter:{card:'summary_large_image',title:'FitRooted — Make room for stronger',images:['/assets/hero-training.png']},robots:{index:false,follow:true}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}<AnalyticsConsent/></body></html>}
