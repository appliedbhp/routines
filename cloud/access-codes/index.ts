import {createClient} from 'npm:@supabase/supabase-js@2.57.4';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
Deno.serve(async req=>{
 const origin=req.headers.get('Origin'),site='https://routines.getadhd.care';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin===site?{'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'}:{})};
 const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&origin!==site)return reply(403,{error:'Origin not allowed.'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'Use POST.'});
 try{
 const token=req.headers.get('Authorization')?.replace(/^Bearer /,'');
 if(!token)return reply(401,{error:'Sign in with a confirmed email first.'});
 const {data,error}=await db.auth.getUser(token);const user=data.user;
 if(error||!user?.email_confirmed_at||user.is_anonymous)return reply(401,{error:'Sign in with a confirmed email first.'});
 const {data:rate,error:rateError}=await db.rpc('routine_beta_action',{caller:null,action:'limit',args:{bucket:'access-code:'+user.id,max:12,seconds:3600}});
 if(rateError||!rate?.allowed)return reply(429,{error:'Please wait before trying again.'});
 const reader=req.body?.getReader();let body='',size=0;const decoder=new TextDecoder();if(!reader)throw Error();
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512){await reader.cancel();return reply(413,{error:'Enter a valid access code.'});}body+=decoder.decode(value,{stream:true});}
 const code=JSON.parse(body+decoder.decode()).code;
 if(typeof code!=='string'||!/^[a-z0-9-]{1,32}$/i.test(code.trim()))return reply(400,{error:'Enter a valid access code.'});
 const result=await db.rpc('routine_redeem_access_code',{caller:user.id,code_input:code});
 if(result.error){const msg=result.error.message;return reply(400,{error:/^(Enter |This access|Please contact|Sign in)/.test(msg)?msg:'Unable to redeem access. Please try again.'});}
 return reply(200,result.data);
 }catch{return reply(400,{error:'Unable to redeem access. Please try again.'});}
});
