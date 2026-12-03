import crypto from 'node:crypto';
const SEC=process.env.SESSION_SECRET||'';
export const sign=v=>crypto.createHmac('sha256',SEC).update(v).digest('base64url');
export const pack=o=>{const b=Buffer.from(JSON.stringify(o)).toString('base64url');return b+'.'+sign(b)};
export const unpack=c=>{try{const[b,s]=String(c||'').split('.');if(!b||!s||sign(b)!==s)return null;return JSON.parse(Buffer.from(b,'base64url').toString())}catch{return null}};
export const cookies=q=>Object.fromEntries((q.headers.cookie||'').split(';').map(s=>s.trim().split('=')).filter(a=>a[0]));
export function setCookie(res,name,val,age){const c=`${name}=${val}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;const p=res.getHeader('Set-Cookie');res.setHeader('Set-Cookie',p?[].concat(p,c):c)}
const basic=()=>'Basic '+Buffer.from(process.env.X_CLIENT_ID+':'+process.env.X_CLIENT_SECRET).toString('base64');
export const blank=(id,handle,pfp)=>({id,handle,pfp,tasks:{},qt:'',cm:'',wallet:'',submitted:false});
export const getUser=q=>unpack(cookies(q).yori_u);
export const putUser=(res,u)=>setCookie(res,'yori_u',pack(u),2592000);
export function authed(q,res){const u=getUser(q);if(!u){res.status(401).json({error:'Please connect X first'});return null}return{u}}
export const pub=u=>({handle:u.handle,pfp:u.pfp,tasks:u.tasks,qt:u.qt,cm:u.cm,wallet:u.wallet,submitted:u.submitted});
export const exchange=async b=>(await fetch('https://api.x.com/2/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:basic()},body:new URLSearchParams(b)})).json();
/* Strict Aptos address: 0x + 60-64 hex chars (leading zeros may be trimmed), normalised to 64 */
export function normWallet(w){w=String(w||'').trim().toLowerCase();if(!/^0x[0-9a-f]{60,64}$/.test(w))return null;return '0x'+w.slice(2).padStart(64,'0')}
/* Checker accepts Aptos (0x + 60-64 hex) and any EVM address (0x + 40 hex) */
export function normAny(w){w=String(w||'').trim().toLowerCase();return /^0x[0-9a-f]{40}$/.test(w)?w:normWallet(w)}
