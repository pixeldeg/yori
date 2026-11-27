import {authed,putUser,r,lock} from '../lib/core.js';
/* LITE MODE: X is used for login only. Follow/like/retweet are not checked against X yet.
   QT and comment links are checked for format and ownership only. Wallet strictness lives in api/wallet.js (unchanged). */
const parse=u=>{const m=String(u||'').trim().match(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/i);return m?{h:m[1].toLowerCase(),id:m[2]}:null};
export default async(req,res)=>{const a=await authed(req,res);if(!a)return;const{task,url}=req.body||{};const u=a.u;
if(!['follow','like','rt','qt','cm'].includes(task))return res.status(400).json({ok:false,error:'Unknown task'});
if(!await lock('v'+u.id+task,2))return res.status(429).json({ok:false,error:'Slow down'});
try{if(task==='qt'||task==='cm'){const p=parse(url);if(!p)throw new Error('Paste a valid post link (x.com/you/status/123...)');
if(p.h!==u.handle.toLowerCase())throw new Error('That post is not from your account @'+u.handle);
const other=task==='qt'?u.cm:u.qt;if(other&&other.includes(p.id))throw new Error('Use a different post for each task');
if(!await r('SET','p:'+p.id,u.id,'NX')&&await r('GET','p:'+p.id)!==u.id)throw new Error('This post was already used');u[task]=url}
u.tasks[task]=true;await putUser(u);res.json({ok:true,tasks:u.tasks})}catch(e){res.status(400).json({ok:false,error:e.message})}}
