import {exchange,getUser,putUser,blank,unpack,cookies,setCookie} from '../../lib/core.js';
export default async(req,res)=>{try{const{code,state}=req.query;const o=unpack(cookies(req).yori_o);
if(!code||!o||o.state!==state||o.exp<Date.now())return res.redirect(302,'/?err=login');
setCookie(res,'yori_o','',0);
const site=(process.env.SITE_URL||('https://'+req.headers.host)).replace(/\/$/,'');
const t=await exchange({code,grant_type:'authorization_code',client_id:process.env.X_CLIENT_ID,redirect_uri:site+'/api/auth/callback',code_verifier:o.ver});
if(!t.access_token)return res.redirect(302,'/?err=token');
const me=(await(await fetch('https://api.x.com/2/users/me?user.fields=profile_image_url',{headers:{Authorization:'Bearer '+t.access_token}})).json()).data;
if(!me)return res.redirect(302,'/?err=profile');
let u=getUser(req);if(!u||u.id!==me.id)u=blank(me.id,me.username,me.profile_image_url);u.handle=me.username;u.pfp=me.profile_image_url;putUser(res,u);
res.redirect(302,'/#tasks')}catch(e){res.redirect(302,'/?err=server')}}
