import {session,r} from '../lib/core.js';
export default async(req,res)=>{const s=await session(req);if(s)await r('DEL','s:'+s.sid);res.setHeader('Set-Cookie','yori_s=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');res.json({ok:true})}
