import {authed,pub} from '../lib/core.js';
export default async(req,res)=>{const a=await authed(req,res);if(!a)return;res.json({user:pub(a.u),cfg:{account:process.env.X_ACCOUNT||'yoricolors',pinned:process.env.PINNED_TWEET_ID}})}
