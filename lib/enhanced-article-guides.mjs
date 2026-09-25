import {sampleArticleGuides} from './sample-article-guides.mjs';
import {p0ArticleGuides} from './p0-article-guides.mjs';
import {p1P2ArticleGuides} from './p1-p2-article-guides.mjs';

export const enhancedArticleGuides=Object.freeze({...sampleArticleGuides,...p0ArticleGuides,...p1P2ArticleGuides});
