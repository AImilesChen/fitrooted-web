import {retryPendingDeletions} from './lib/account-deletion.mjs';
import handler from './.open-next/worker.js';
import {cleanExpired} from './lib/member-store.mjs';
export {DOQueueHandler,DOShardedTagCache,BucketCachePurge} from './.open-next/worker.js';
const worker={
 fetch:handler.fetch,
 async scheduled(_event,env){if(env.DB){await cleanExpired(env.DB);await retryPendingDeletions(env);}}
};
export default worker;
