import {r,exchange,newSession,getUser,putUser,blank} from '../../lib/core.js';
export default async(req,res)=>{try{const{code,state}=req.query;const ver=await r('GET','o:'+state);if(!code||!ver)return res.redirect(302,'/?err=login');await r('DEL','o:'+state);
const site=(process.env.SITE_URL||('https://'+req.headers.host)).replace(/\/$/,'');
const t=await exchange({code,grant_type:'authorization_code',client_id:process.env.X_CLIENT_ID,redirect_uri:site+'/api/auth/callback',code_verifier:ver});
if(!t.access_token)return res.redirect(302,'/?err=token');
const me=(await(await fetch('https://api.x.com/2/users/me?user.fields=profile_image_url',{headers:{Authorization:'Bearer '+t.access_token}})).json()).data;
if(!me)return res.redirect(302,'/?err=profile');
let u=await getUser(me.id);if(!u)u=blank(me.id,me.username,me.profile_image_url);u.handle=me.username;u.pfp=me.profile_image_url;await putUser(u);
await newSession(res,{uid:me.id,token:t.access_token,refresh:t.refresh_token,exp:Date.now()+(t.expires_in||7200)*1000});
res.redirect(302,'/#tasks')}catch(e){res.redirect(302,'/?err=server')}}
