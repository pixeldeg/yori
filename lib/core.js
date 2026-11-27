import crypto from 'node:crypto';
const URL_=process.env.UPSTASH_REDIS_REST_URL,TOK=process.env.UPSTASH_REDIS_REST_TOKEN,SEC=process.env.SESSION_SECRET||'';
export const CAP={gtd:1,fcfs:5};
export const SEG=['GTD','FCFS','Try again','2x spin','5K $YORI','1K $YORI','Nothing','30 points'];
export const r=async(...c)=>{const x=await fetch(URL_,{method:'POST',headers:{Authorization:'Bearer '+TOK},body:JSON.stringify(c)});const j=await x.json();if(j.error)throw new Error(j.error);return j.result};
export const today=()=>new Date().toISOString().slice(0,10);
const sign=v=>crypto.createHmac('sha256',SEC).update(v).digest('base64url');
const basic=()=>'Basic '+Buffer.from(process.env.X_CLIENT_ID+':'+process.env.X_CLIENT_SECRET).toString('base64');
export const cookies=q=>Object.fromEntries((q.headers.cookie||'').split(';').map(s=>s.trim().split('=')).filter(a=>a[0]));
export async function session(q){const c=cookies(q).yori_s;if(!c)return null;const[sid,sig]=c.split('.');if(!sig||sign(sid)!==sig)return null;const s=await r('GET','s:'+sid);return s?{sid,...JSON.parse(s)}:null}
export async function newSession(res,d){const sid=crypto.randomBytes(24).toString('base64url');await r('SET','s:'+sid,JSON.stringify(d),'EX',604800);res.setHeader('Set-Cookie',`yori_s=${sid}.${sign(sid)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`)}
export const blank=(id,handle,pfp)=>({id,handle,pfp,tasks:{},qt:'',cm:'',wallet:'',submitted:false,points:0,yori:0,wins:0,role:'',spins:10,spinDay:today()});
export async function getUser(id){const u=JSON.parse(await r('GET','u:'+id)||'null');if(u&&u.spinDay!==today()){u.spins=10;u.spinDay=today()}return u}
export async function putUser(u){await r('SET','u:'+u.id,JSON.stringify(u));await r('ZADD','lb',u.yori*100000+u.points,u.id)}
export async function authed(q,res){const s=await session(q);if(!s){res.status(401).json({error:'Please connect X first'});return null}const u=await getUser(s.uid);if(!u){res.status(401).json({error:'Please connect X again'});return null}return{s,u}}
export const pub=u=>({handle:u.handle,pfp:u.pfp,tasks:u.tasks,qt:u.qt,cm:u.cm,wallet:u.wallet,submitted:u.submitted,points:u.points,yori:u.yori,wins:u.wins,role:u.role,spins:u.spins});
export async function lock(k,sec=3){return (await r('SET','l:'+k,1,'NX','EX',sec))==='OK'}
export async function slot(kind){const k=`d:${today()}:${kind}`;const n=await r('INCR',k);if(n===1)await r('EXPIRE',k,172800);if(n>CAP[kind]){await r('DECR',k);return false}return true}
export function give(u,p){if(p==='5K $YORI')u.yori+=5000;else if(p==='1K $YORI')u.yori+=1000;else if(p==='30 points')u.points+=30;else if(p==='50 points')u.points+=50;else if(p==='2 free spins'||p==='2x spin')u.spins+=2;else if(p==='Try again')u.spins+=1;else if(p==='GTD')u.role='GTD';else if(p==='FCFS'&&u.role!=='GTD')u.role='FCFS'}
export async function xtoken(s){if(Date.now()<s.exp-60000)return s.token;const b=new URLSearchParams({grant_type:'refresh_token',refresh_token:s.refresh,client_id:process.env.X_CLIENT_ID});const t=await(await fetch('https://api.x.com/2/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:basic()},body:b})).json();if(!t.access_token)throw new Error('X session expired. Please disconnect and reconnect X.');s.token=t.access_token;s.refresh=t.refresh_token||s.refresh;s.exp=Date.now()+t.expires_in*1000;await r('SET','s:'+s.sid,JSON.stringify({uid:s.uid,token:s.token,refresh:s.refresh,exp:s.exp}),'EX',604800);return s.token}
export async function xget(s,path){const t=await xtoken(s);const x=await fetch('https://api.x.com/2'+path,{headers:{Authorization:'Bearer '+t}});const j=await x.json();if(!x.ok)throw new Error(j.detail||j.title||'X API error');return j}
export const exchange=async b=>(await fetch('https://api.x.com/2/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:basic()},body:new URLSearchParams(b)})).json();
/* Strict Aptos address: 0x + 60-64 hex chars (leading zeros may be trimmed), normalised to 64 */
export function normWallet(w){w=String(w||'').trim().toLowerCase();if(!/^0x[0-9a-f]{60,64}$/.test(w))return null;return '0x'+w.slice(2).padStart(64,'0')}
