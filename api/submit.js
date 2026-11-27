import {authed,putUser} from '../lib/core.js';
export default async(req,res)=>{const a=await authed(req,res);if(!a)return;const u=a.u;
if(!['follow','like','rt','qt','cm','wl'].every(k=>u.tasks[k]))return res.status(400).json({ok:false,error:'Complete and verify every task first'});
if(u.submitted)return res.json({ok:true});
try{const x=await fetch(process.env.APPS_SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({key:process.env.APPS_SCRIPT_KEY,id:u.id,handle:u.handle,wallet:u.wallet,qt:u.qt,cm:u.cm,time:new Date().toISOString()})});
const j=await x.json();if(!j.ok)throw new Error('sheet')}catch(e){return res.status(502).json({ok:false,error:'Could not save to the whitelist sheet. Try again.'})}
u.submitted=true;await putUser(u);res.json({ok:true})}
