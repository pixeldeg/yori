/* Live mint numbers for the /mint page. Cached at Vercel's edge for a few seconds so a busy
   launch does not hammer the RPC. Needs env: MINT_CONTRACT. Optional: RPC_URL, CHAIN_ID. */
const SEL_MINT_INFO='0x2b291058'; // mintInfo()
export default async(req,res)=>{
res.setHeader('Cache-Control','s-maxage=3, stale-while-revalidate=10');
const c=process.env.MINT_CONTRACT;const chainId=Number(process.env.CHAIN_ID||4663);
const rpc=process.env.RPC_URL||'https://rpc.mainnet.chain.robinhood.com';
const base={chainId,rpc,contract:c||null,explorer:chainId===4663?'https://robinhoodchain.blockscout.com':'https://explorer.testnet.chain.robinhood.com',x:process.env.X_ACCOUNT||'',now:Math.floor(Date.now()/1000)};
if(!/^0x[0-9a-fA-F]{40}$/.test(c||''))return res.json({...base,configured:false});
try{const r=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:c,data:SEL_MINT_INFO},'latest']})});
const j=await r.json();const h=(j.result||'').slice(2);if(h.length<64*8)throw new Error(j.error?.message||'bad response');
const w=i=>BigInt('0x'+h.slice(i*64,i*64+64));
res.json({...base,configured:true,minted:Number(w(0)),max:Number(w(1)),price:w(2).toString(),start:Number(w(3)),gtdEnd:Number(w(4)),fcfsEnd:Number(w(5)),paused:w(6)===1n,locked:w(7)===1n})}
catch(e){res.status(502).json({...base,configured:false,error:'rpc'})}}
