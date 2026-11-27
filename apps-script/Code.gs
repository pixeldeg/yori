/* YORI Google Apps Script. Bound to the "YORI Applications" spreadsheet.
   Script properties needed: KEY (secret), CHECKER_SHEET_ID (id of the SEPARATE checker spreadsheet) */
const out=o=>ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const nw=w=>{w=String(w).trim().toLowerCase();return w.startsWith('0x')?'0x'+w.slice(2).padStart(64,'0'):w};
function doPost(e){
  const p=PropertiesService.getScriptProperties(),d=JSON.parse(e.postData.contents);
  if(d.key!==p.getProperty('KEY'))return out({ok:false});
  const ss=SpreadsheetApp.getActive();let sh=ss.getSheetByName('Applications')||ss.insertSheet('Applications');
  if(sh.getLastRow()===0)sh.appendRow(['Time','X username','X ID','Aptos wallet','Status','QT link','Comment link']);
  const ids=sh.getRange(1,3,sh.getLastRow(),1).getValues().flat().map(v=>String(v).replace("'",''));
  if(ids.indexOf(String(d.id))>-1)return out({ok:true,dup:true});
  sh.appendRow([d.time,d.handle,"'"+d.id,d.wallet,'Pending',d.qt,d.cm]);
  return out({ok:true});
}
function doGet(e){
  const p=PropertiesService.getScriptProperties();
  if(e.parameter.key!==p.getProperty('KEY'))return out({error:'unauthorized'});
  if(e.parameter.action!=='check')return out({error:'bad action'});
  const sh=SpreadsheetApp.openById(p.getProperty('CHECKER_SHEET_ID')).getSheetByName('Checker');
  if(!sh||sh.getLastRow()<1)return out({found:false});
  const rows=sh.getRange(1,1,sh.getLastRow(),2).getValues(),w=nw(e.parameter.wallet);
  for(const r of rows){if(nw(r[0])===w)return out({found:true,role:String(r[1]||'')})}
  return out({found:false});
}
