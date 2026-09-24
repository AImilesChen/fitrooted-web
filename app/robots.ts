import type {MetadataRoute} from 'next';

export default function robots():MetadataRoute.Robots{
 return {
  rules:{userAgent:'*',allow:'/',disallow:['/api/','/admin/','/app/','/account/','/checkout/','/auth/']},
  sitemap:'https://fitrooted.com/sitemap.xml',
 };
}
