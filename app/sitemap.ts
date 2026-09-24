import type {MetadataRoute} from 'next';
import {runtimeEnv} from '../lib/runtime-env.mjs';
import {loadEditorialContent} from '../lib/editorial-store.mjs';
import {loadKnowledgePolicies} from '../lib/knowledge-access.mjs';
import {publicEditorial} from '../lib/public-editorial.mjs';
import {indexablePublicUrls} from '../lib/seo-publication.mjs';

export const dynamic='force-dynamic';

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const env=await runtimeEnv();
 const [content,policies]=await Promise.all([loadEditorialContent(env.DB),loadKnowledgePolicies(env.DB)]);
 return indexablePublicUrls(publicEditorial(content,{status:'guest'},policies));
}
