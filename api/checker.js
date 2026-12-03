import {normAny} from '../lib/core.js';
export default async(req,res)=>{const w=normAny(req.query.wallet);if(!w)return res.status(400).json({error:'Not a valid wallet address. Use an EVM (0x + 40 characters) or Aptos address.'});
try{const x=await fetch(process.env.APPS_SCRIPT_URL+'?action=check&wallet='+w+'&key='+encodeURIComponent(process.env.APPS_SCRIPT_KEY));res.json(await x.json())}catch(e){res.status(502).json({error:'Checker unavailable'})}}
