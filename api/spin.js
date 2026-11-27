import crypto from 'node:crypto';import {authed,putUser,lock,slot,give,pub,SEG} from '../lib/core.js';
export default async(req,res)=>{const a=await authed(req,res);if(!a)return;const u=a.u;
if(!u.submitted)return res.status(403).json({error:'Submit your application first'});
if(!await lock('s'+u.id,2))return res.status(429).json({error:'Slow down'});
if(u.spins<1)return res.status(400).json({error:'No spins left today'});u.spins--;
const n=crypto.randomInt(100);let p=n<2?'GTD':n<8?'FCFS':n<24?'Try again':n<32?'2x spin':n<44?'5K $YORI':n<68?'1K $YORI':n<84?'Nothing':'30 points';
if(p==='GTD'&&!await slot('gtd'))p='1K $YORI';if(p==='FCFS'&&!await slot('fcfs'))p='30 points';
give(u,p);await putUser(u);res.json({prize:p,idx:SEG.indexOf(p),user:pub(u)})}
