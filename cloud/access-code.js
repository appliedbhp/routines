import {cloudConfig} from './config.js';
export const plannerCode='PLANNER6';
export function giftFromURL(search){return new URLSearchParams(search).get('gift')?.toUpperCase()===plannerCode?plannerCode:'';}
export async function redeemAccessCode(client,code){
 const {data}=await client.auth.getSession();if(!data.session)throw Error('Sign in with a confirmed email first.');
 const response=await fetch(cloudConfig.url+'/functions/v1/routines-access-code',{method:'POST',headers:{'Content-Type':'application/json',apikey:cloudConfig.publishableKey,Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({code})});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Unable to redeem access. Please try again.');return result;
}
