import {authed,putUser,normWallet} from '../lib/core.js';
export default async(req,res)=>{const a=authed(req,res);if(!a)return;const u=a.u;if(u.submitted)return res.status(400).json({ok:false,error:'Application already submitted'});
const w=normWallet(req.body?.wallet);if(!w)return res.status(400).json({ok:false,error:'Not a valid Aptos address. It must start with 0x followed by 64 characters (0-9, a-f).'});
if(process.env.REQUIRE_ONCHAIN==='true'){const x=await fetch('https://fullnode.mainnet.aptoslabs.com/v1/accounts/'+w);if(!x.ok)return res.status(400).json({ok:false,error:'This address does not exist on Aptos mainnet yet. Make a transaction first.'})}
u.wallet=w;u.tasks.wl=true;putUser(res,u);res.json({ok:true,wallet:w,tasks:u.tasks})}
