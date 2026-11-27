import {r} from '../lib/core.js';
export default async(req,res)=>{const ids=await r('ZREVRANGE','lb',0,49);if(!ids.length)return res.json({rows:[]});const us=await r('MGET',...ids.map(i=>'u:'+i));
res.json({rows:us.filter(Boolean).map(x=>JSON.parse(x)).filter(u=>u.submitted).map(u=>({handle:u.handle,yori:u.yori,points:u.points}))})}
