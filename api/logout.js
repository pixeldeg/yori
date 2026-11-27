import {setCookie} from '../lib/core.js';
export default async(req,res)=>{setCookie(res,'yori_u','',0);res.json({ok:true})}
