import {getCloudflareContext} from '@opennextjs/cloudflare';
/** @returns {Promise<Record<string, any>>} */
export async function runtimeEnv(){
 try {return (await getCloudflareContext({async:true})).env;}catch{return {};}
}
