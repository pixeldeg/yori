import crypto from 'node:crypto';import {pack,setCookie} from '../../lib/core.js';
export default async(req,res)=>{try{const state=crypto.randomBytes(16).toString('hex'),ver=crypto.randomBytes(32).toString('base64url'),ch=crypto.createHash('sha256').update(ver).digest('base64url');
setCookie(res,'yori_o',pack({state,ver,exp:Date.now()+600000}),600);
const site=(process.env.SITE_URL||('https://'+req.headers.host)).replace(/\/$/,'');
const q=new URLSearchParams({response_type:'code',client_id:process.env.X_CLIENT_ID,redirect_uri:site+'/api/auth/callback',scope:'tweet.read users.read',state,code_challenge:ch,code_challenge_method:'S256'});
res.redirect(302,'https://x.com/i/oauth2/authorize?'+q)}catch(e){res.redirect(302,'/?err=server')}}
