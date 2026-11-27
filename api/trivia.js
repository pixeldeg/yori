import crypto from 'node:crypto';import {authed,putUser,r,lock,slot,give,pub} from '../lib/core.js';import {WORDS} from '../lib/words.js';
const N=WORDS.length,P=[7919,7907,7901].find(p=>N%p)||1;
const LAB={exchange:'Exchange',wallet:'Wallet',memecoin:'Memecoin',founder:'Crypto/NFT Founder',influencer:'NFT/Memecoin Influencer',nft:'NFT'};
const GTD=['founder','influencer','nft'],norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const at=i=>WORDS[(i*P)%N];
export default async(req,res)=>{const a=await authed(req,res);if(!a)return;const u=a.u;const idx=+(await r('GET','word:idx')||0);const[w,cat,clue]=at(idx);
if(req.method!=='POST'){const shape=[...w].map((c,i)=>c===' '?' ':i===0?c:'_').join(' ');return res.json({id:idx,category:LAB[cat],gtd:GTD.includes(cat),clue,shape})}
if(!u.submitted)return res.status(403).json({error:'Submit your application first'});
if(!await lock('t'+u.id,2))return res.status(429).json({error:'Slow down'});
const{id,answer}=req.body||{};if(+id!==idx)return res.json({ok:false,stale:true});
if(norm(answer)!==norm(w))return res.json({ok:false});
if(!await r('SET','solved:'+idx,u.id,'NX'))return res.json({ok:false,stale:true});await r('INCR','word:idx');
let p;if(GTD.includes(cat))p=await slot('gtd')?'GTD':'5K $YORI';else{p=['FCFS','5K $YORI','1K $YORI','50 points','30 points','2 free spins'][crypto.randomInt(6)];if(p==='FCFS'&&!await slot('fcfs'))p='1K $YORI'}
u.wins++;give(u,p);await putUser(u);res.json({ok:true,prize:p,user:pub(u)})}
