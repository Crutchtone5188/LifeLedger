/* LifeLedger Financial Center — no bank login, server or paid API.
   Keeps the 3.4 storage key and account/transaction/bill shape. */
(()=>{
'use strict';
const KEY='lifeledger-finance-v1',dlg=document.getElementById('finance-dialog');
const empty=()=>({accounts:[],transactions:[],bills:[],reviewed:[]});
let data=empty(),reviewId='',loadError=false,financeTab='accounts';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cent=n=>Math.round(Number(n)*100);
const money=n=>document.documentElement?.dataset?.private==='true'?'••••':Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
const uid=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>date(new Date()),month=()=>today().slice(0,7);
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00');return !isNaN(d)&&date(d)===s}
const txt=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const value=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<1e10;
function validate(v){
 if(!v||!Array.isArray(v.accounts)||!Array.isArray(v.transactions)||!Array.isArray(v.bills)||v.accounts.length>1000||v.transactions.length>10000||v.bills.length>1000)throw Error('Invalid financial backup');
 const ids=new Set(),tids=new Set(),bids=new Set(),rids=new Set();
 for(const a of v.accounts){if(!a||!txt(a.id,120)||ids.has(a.id)||!txt(a.name,80)||!txt(a.type,30)||!value(a.opening))throw Error('Invalid account');ids.add(a.id)}
 for(const b of v.bills){if(!b||!txt(b.id,120)||bids.has(b.id)||!txt(b.name,100)||!value(b.amount)||b.amount<0||!Number.isInteger(b.day)||b.day<1||b.day>31||typeof b.active!=='boolean')throw Error('Invalid recurring payment');bids.add(b.id)}
 for(const t of v.transactions){if(!t||!txt(t.id,120)||tids.has(t.id)||!ids.has(t.account)||!txt(t.name,120)||!validDate(t.date)||!value(t.amount)||t.kind!==undefined&&!['Expense','Income','Refund','Transfer','Adjustment'].includes(t.kind)||t.alertId!==undefined&&!txt(t.alertId,120)||t.pair!==undefined&&!txt(t.pair,120)||t.billId!==undefined&&!txt(t.billId,120))throw Error('Invalid transaction');tids.add(t.id)}
 const reviewed=v.reviewed??[];if(!Array.isArray(reviewed)||reviewed.length>10000)throw Error('Invalid alert history');
 for(const r of reviewed){if(!txt(r,120)||rids.has(r))throw Error('Invalid alert history');rids.add(r)}
 return {accounts:v.accounts.map(a=>({...a,opening:cent(a.opening)/100})),transactions:v.transactions.map(t=>({...t,amount:cent(t.amount)/100})),bills:v.bills.map(b=>({...b,amount:cent(b.amount)/100})),reviewed};
}
try{const raw=localStorage.getItem(KEY);if(raw)data=validate(JSON.parse(raw))}catch(e){loadError=true;console.error('Financial data could not be loaded');}
function persist(next){try{localStorage.setItem(KEY,JSON.stringify(next));data=next;loadError=false;window.LL5SnapshotSchedule?.();return true}catch(e){alert('Could not save financial records. Free storage or export a backup.');return false}}
function change(fn){if(loadError)return alert('Existing financial data could not be loaded. Restore a valid backup or explicitly delete the damaged records first.'),false;const next=JSON.parse(JSON.stringify(data));fn(next);return persist(next)}
const getAccount=id=>data.accounts.find(a=>a.id===id);
const balance=a=>(cent(a.opening)+data.transactions.reduce((n,t)=>n+(t.account===a.id?cent(t.amount):0),0))/100;
const debt=a=>/^(credit|credit card|debt|loan)$/i.test(a.type);
const paid=b=>data.transactions.some(t=>t.billId===b.id&&t.date.startsWith(month())&&t.amount<0);
const kind=t=>t.kind||(t.amount<0?'Expense':'Income');
function ask(msg,def=''){const x=prompt(msg,def);return x===null?null:x.trim()}
function amount(msg,def='0',signed=false){let x=ask(msg,def);if(x===null)return null;let n=Number(x.replace(/[$,]/g,''));if(!x||!value(n)||(!signed&&n<=0))return alert('Enter a valid '+(signed?'signed':'positive')+' amount.'),null;return cent(n)/100}
function chooseAccount(exclude='',msg='Choose an account'){const list=data.accounts.filter(a=>a.id!==exclude);if(!list.length){alert('Add an account first.');return null}const id=ask(msg+':\n'+list.map((a,i)=>(i+1)+'. '+a.name).join('\n'),'1');return id===null?null:list[Number(id)-1]||null}
function alertState(){try{const raw=window.LifeLedgerNative?.moneyAlertState?.();if(raw){const v=JSON.parse(raw);return {granted:!!v.granted,sources:Array.isArray(v.sources)?v.sources:[],queue:Array.isArray(v.queue)?v.queue:[],available:true}}}catch(e){}return {granted:false,sources:[],queue:[],available:false}}
function sourceName(a,s){return s.sources.find(x=>x.pkg===a.pkg)?.name||'Financial app'}
function usableAlerts(s){return s.queue.filter(a=>a&&txt(a.id,120)&&Number.isSafeInteger(a.amount)&&a.amount>0&&a.amount<1e12&&Number.isFinite(a.time)&&['Expense','Income','Refund','Transfer'].includes(a.type)&&!data.reviewed.includes(a.id)&&!data.transactions.some(t=>t.alertId===a.id))}
function options(items,label){return '<option value="">'+esc(label)+'</option>'+items.map(i=>'<option value="'+esc(i.id)+'">'+esc(i.name)+'</option>').join('')}
function renderAlerts(s){
 if(!s.available)return '<h3>Transaction alerts</h3><p class="muted">Available in the LifeLedger Android app. Manual entries and CSV import work here.</p>';
 const alerts=usableAlerts(s),a=alerts.find(x=>x.id===reviewId);
 return `<h3>Transaction alerts <small>(${alerts.length})</small></h3>
 <p class="muted">Optional. Android grants access to notifications; LifeLedger checks only the selected sources and saves an amount, date, type and source for your review. No message text, passwords or bank login is saved. Alerts may be missing, duplicated or incorrect.</p>
 <div class="finance-actions"><button data-f="permission">${s.granted?'Notification access settings':'Enable notification access'}</button><button data-f="refresh">Refresh</button><button data-f="stop-alerts">Stop and clear alerts</button></div>
 <p class="muted">${s.granted?'Permission granted — choose the apps to monitor.':'Permission not granted. New alerts cannot be received.'}</p>
 <details ${s.sources.some(x=>x.enabled)?'':'open'}><summary>Choose financial apps</summary><div class="finance-source-grid">${s.sources.map(x=>`<button class="secondary" data-f="source" data-id="${esc(x.pkg)}" aria-pressed="${!!x.enabled}" ${!x.installed&&!x.enabled?'disabled':''}>${esc(x.name)}<small>${x.enabled?'Monitoring enabled':x.installed?'Enable alerts':'Not detected'}</small></button>`).join('')}</div><p class="muted">Zelle and Bass Pro CLUB payments can be tracked through your participating bank or card provider. Rocket Money and Credit Karma may repeat alerts from your bank; review carefully.</p></details>
 ${a?`<form id="finance-review"><h4>Review ${esc(sourceName(a,s))} alert — ${money(a.amount/100)}</h4><label>Account<select name="account" required>${options(data.accounts,'Choose account')}</select></label><label>Transaction type<select name="kind" required><option value="">Choose type</option>${['Expense','Income','Refund','Transfer','Adjustment'].map(k=>`<option ${k===a.type?'selected':''}>${k}</option>`).join('')}</select></label><label>Transfer destination (only for transfers)<select name="destination">${options(data.accounts,'Choose destination')}</select></label><label>Amount<input type="number" min="0.01" max="9999999999" step="0.01" name="amount" required value="${a.amount/100}"></label><label>Description<input name="description" required maxlength="120" value="${esc(sourceName(a,s))} alert"></label><label>Date<input type="date" name="date" required value="${date(new Date(a.time))}"></label><label>Optional recurring bill<select name="bill">${options(data.bills.filter(b=>b.active&&!paid(b)),'No bill')}</select></label><p class="muted">Check direction and amount against your financial app before approving. A transfer moves money between selected accounts; it is not new spending or income.</p><button type="submit">Approve transaction</button><button type="button" class="secondary" data-f="cancel-review">Cancel</button></form>`:''}
 ${alerts.map(x=>`<div class="finance-entry"><span>${esc(sourceName(x,s))}<small>${esc(x.type)} suggestion · ${date(new Date(x.time))}</small></span><strong>${money(x.amount/100)}</strong><button data-f="review" data-id="${esc(x.id)}">Review</button><button data-f="dismiss" data-id="${esc(x.id)}" aria-label="Dismiss alert">×</button></div>`).join('')||'<p class="muted">No alerts waiting for review. New suggestions expire after seven days.</p>'}`;
}
function render(){
 const cash=data.accounts.filter(a=>!debt(a)).reduce((n,a)=>n+cent(balance(a)),0)/100;
 const net=data.accounts.reduce((n,a)=>n+cent(balance(a)),0)/100;
 const pending=data.bills.filter(b=>b.active&&!paid(b)).reduce((n,b)=>n+cent(b.amount),0)/100;
 const spent=-data.transactions.filter(t=>t.date.startsWith(month())&&kind(t)==='Expense'&&t.amount<0).reduce((n,t)=>n+cent(t.amount),0)/100;
 const earned=data.transactions.filter(t=>t.date.startsWith(month())&&kind(t)==='Income'&&t.amount>0).reduce((n,t)=>n+cent(t.amount),0)/100;
 const s=alertState();
 dlg.innerHTML=`<div class="dialog-head"><h2>Money details</h2><button class="icon" data-f="close" aria-label="Close">×</button></div>
 ${loadError?'<p role="alert">Existing financial data could not be loaded. It has not been changed. Restore a valid backup or delete financial data explicitly.</p>':''}<p class="muted">Estimated balances from your last reconciliation and recorded transactions. No live bank synchronization or payment initiation.</p>
 <div class="ll4-tabs ll4-fin-tabs">${[['accounts','Accounts'],['transactions','Activity'],['alerts','Alerts'],['bills','Bills'],['data','Data']].map(([k,n])=>`<button type="button" data-f="tab" data-id="${k}" ${financeTab===k?'aria-current="page"':''}>${n}</button>`).join('')}</div>
 <section ${financeTab==='accounts'?'':'hidden'}>
 <div class="finance-grid"><div class="finance-tile"><small>Estimated cash</small><strong>${money(cash)}</strong></div><div class="finance-tile"><small>After remaining monthly bills</small><strong>${money(cash-pending)}</strong></div><div class="finance-tile"><small>Net recorded balance</small><strong>${money(net)}</strong></div><div class="finance-tile"><small>Monthly expenses</small><strong>${money(spent)}</strong></div><div class="finance-tile"><small>Monthly income</small><strong>${money(earned)}</strong></div><div class="finance-tile"><small>Remaining monthly bills</small><strong>${money(pending)}</strong></div></div>
 <h3>Accounts</h3><div class="finance-actions"><button data-f="add-account">Add account</button><button data-f="reconcile">Reconcile balance</button><button data-f="transfer">Record transfer</button></div>
 ${data.accounts.map(a=>`<div class="finance-entry"><span>${esc(a.name)} <small>${esc(a.type)}</small></span><strong>${money(balance(a))}</strong></div>`).join('')||'<p class="muted">Add checking, savings, cash, credit or debt accounts. Enter money owed as a negative balance.</p>'}
 </section><section ${financeTab==='alerts'?'':'hidden'}>
 ${renderAlerts(s)}
 </section><section ${financeTab==='transactions'?'':'hidden'}>
 <h3>Transactions</h3><div class="finance-actions"><button data-f="add-transaction">Add transaction</button><button data-f="import-csv">Import CSV</button><button data-f="export-csv">Export CSV</button></div>
 ${data.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50).map(t=>`<div class="finance-entry"><span>${esc(t.name)} <small>${esc(t.date)} · ${esc(getAccount(t.account)?.name||'Account')} · ${esc(kind(t))}</small></span><strong>${money(t.amount)}</strong>${t.amount<0&&kind(t)==='Expense'?'<button data-f="match" data-id="'+esc(t.id)+'">Match bill</button>':''}<button data-f="remove-transaction" data-id="${esc(t.id)}" aria-label="Delete transaction">×</button></div>`).join('')||'<p class="muted">No transactions recorded.</p>'}
 </section><section ${financeTab==='bills'?'':'hidden'}>
 <h3>Recurring payments and subscriptions</h3><button data-f="add-bill">Add recurring payment</button>
 ${data.bills.map(b=>`<div class="finance-entry"><span>${esc(b.name)} <small>Day ${b.day} monthly · ${!b.active?'Paused':paid(b)?'Recorded this month':'Not recorded this month'}</small></span><strong>${money(b.amount)}</strong><button data-f="toggle-bill" data-id="${esc(b.id)}">${b.active?'Pause':'Resume'}</button><button data-f="remove-bill" data-id="${esc(b.id)}" aria-label="Delete recurring bill">×</button></div>`).join('')||'<p class="muted">Track monthly bills and match them to recorded transactions. LifeLedger does not pay your bills.</p>'}
 </section><section ${financeTab==='data'?'':'hidden'}>
 <h3>Data and privacy</h3><div class="finance-actions"><button data-f="export-json">Export financial backup</button><button data-f="import-json">Restore financial backup</button><button class="danger" data-f="clear">Delete financial data</button></div><p class="muted">Records stay on this device. Exports are readable, unencrypted files. The Complete encrypted backups are available in Settings. Separate older-format financial exports are also supported.</p><input type="file" id="finance-file" accept=".csv,.json,text/csv,application/json" hidden></section>`;
}
function addEntries(a,kind,amt,name,d,dest,bill,alertId){
 if(!a||!validDate(d)||!txt(name,120)||!value(amt)||amt<=0||!['Expense','Income','Refund','Transfer','Adjustment'].includes(kind))return alert('Check account, type, name, date and amount.'),false;
 if(kind==='Transfer'&&(!dest||a.id===dest.id))return alert('Choose a different destination account.'),false;
 if(bill&&kind!=='Expense')return alert('A recurring bill can only be matched to an expense.'),false;
 let sign=kind==='Expense'||kind==='Transfer'?-1:1;
 if(kind==='Adjustment'&&!confirm('Increase the account by '+money(amt)+'? For a decrease, cancel and use Reconcile balance.'))return false;
 const amount=cent(amt)/100*sign;
 if(data.transactions.some(t=>t.account===a.id&&t.date===d&&cent(t.amount)===cent(amount))&&!confirm('A same-day transaction for this amount already exists in this account. Record another anyway?'))return false;
 let t={id:uid(),account:a.id,date:d,name,amount,kind};
 if(bill)t.billId=bill;
 if(alertId)t.alertId=alertId;
 const next=[t];
 if(kind==='Transfer'){const pair=uid();t.pair=pair;next.push({id:uid(),pair,account:dest.id,date:d,name,amount:-amount,kind})}
 return change(v=>{v.transactions.push(...next);if(alertId){v.reviewed.push(alertId);v.reviewed=v.reviewed.slice(-10000)}});
}
function manual(kindOverride){let a=chooseAccount();if(!a)return;let name=ask('Merchant or description');if(!name)return;let amt=amount('Transaction amount');if(amt===null)return;let type=kindOverride||({E:'Expense',I:'Income',R:'Refund',T:'Transfer'}[(ask('E = expense, I = income, R = refund, T = transfer','E')||'').toUpperCase()]);if(!type)return;let dest=type==='Transfer'?chooseAccount(a.id,'Destination account'):null;let d=ask('Date (YYYY-MM-DD)',today());if(d)addEntries(a,type,amt,name.slice(0,120),d,dest,'','')}
function match(t){
 if(!t||t.amount>=0||kind(t)!=='Expense')return;
 const bills=data.bills.filter(b=>b.active),items=typeof records!=='undefined'&&!t.objectiveId?records.filter(r=>!r.done&&['Bill','Subscription'].includes(r.kind)):[];
 const candidates=[...bills.map(b=>({bill:b,name:b.name+' (monthly tracker)'})),...items.map(r=>({record:r,name:r.name+' (objective)'}))];
 if(!candidates.length)return alert('No recurring payments or open bill objectives. Add one first.');
 const selected=candidates[Number(ask('Match '+money(-t.amount)+' to:\n'+candidates.map((x,i)=>(i+1)+'. '+x.name).join('\n')))-1];if(!selected)return;
 if(selected.bill){if(confirm('Mark '+selected.bill.name+' as recorded for '+t.date.slice(0,7)+' using this transaction?'))change(v=>{v.transactions.find(x=>x.id===t.id).billId=selected.bill.id});}
 if(selected.record&&typeof toggle==='function'&&confirm('Mark the existing objective "'+selected.record.name+'" complete? This only records completion; it does not make a payment.')){dlg.close();toggle(selected.record.id);if(records.find(r=>r.id===selected.record.id)?.done)change(v=>{v.transactions.find(x=>x.id===t.id).objectiveId=selected.record.id})}
}
function download(name,content,type){if(window.LifeLedgerNative?.exportFile){window.LifeLedgerNative.exportFile(name,type,content);return}const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function parseCSV(str){let rows=[],row=[],cell='',quoted=false;for(let i=0;i<str.length;i++){const c=str[i];if(c==='"'){if(quoted&&str[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&str[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell=''}else cell+=c}if(quoted)throw Error('Unclosed CSV quote');row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows}
function importCSV(str){
 const a=chooseAccount();if(!a)return;const rows=parseCSV(str.replace(/^\uFEFF/,''));if(rows.length<2)throw Error('CSV has no transactions');
 const h=rows.shift().map(x=>x.toLowerCase().trim()),find=(...names)=>h.findIndex(x=>names.includes(x)),di=find('date','transaction date'),ni=find('description','merchant','name'),ai=find('amount'),de=find('debit'),cr=find('credit');
 if(di<0||ni<0||(ai<0&&(de<0||cr<0)))throw Error('CSV needs Date, Description, Amount (or Debit and Credit). Use YYYY-MM-DD.');
 const additions=[];for(const r of rows.slice(0,1000)){
  const d=(r[di]||'').trim(),name=(r[ni]||'').trim().slice(0,120),num=s=>Number((s||'0').replace(/[$,]/g,'').replace(/^\((.*)\)$/,'-$1'));
  let amt=ai>=0?num(r[ai]):num(r[cr])-num(r[de]);if(!validDate(d)||!name||!value(amt)||!amt)continue;amt=cent(amt)/100;
  if([...data.transactions,...additions].some(t=>t.account===a.id&&t.date===d&&t.name===name&&cent(t.amount)===cent(amt)))continue;
  additions.push({id:uid(),account:a.id,date:d,name,amount:amt,kind:amt<0?'Expense':'Income'});
 }
 if(confirm('Import '+additions.length+' unique transactions into '+a.name+'? Negative = expense, positive = income. Review for overlap with your starting/reconciled balance and already recorded alerts.'))change(v=>v.transactions.push(...additions));
}
function receive(raw,csv){try{if(typeof raw!=='string'||raw.length>2e6)throw Error('File missing or over 2 MB');if(csv)importCSV(raw);else{const parsed=JSON.parse(raw);if(parsed.schema!==1)throw Error('Invalid financial backup');const v=validate(parsed);if(confirm('Replace all existing Financial Center data with this backup?'))persist(v)}render()}catch(e){alert(e.message||'Import failed')}}
function clear(){if(persist(empty())){reviewId='';window.LifeLedgerNative?.clearMoneyAlerts?.();render();return true}return false}
dlg.addEventListener('submit',e=>{
 if(e.target.id!=='finance-review')return;e.preventDefault();const f=new FormData(e.target),a=usableAlerts(alertState()).find(x=>x.id===reviewId);
 if(!a){reviewId='';render();return alert('Alert no longer available. Enter it manually if needed.')}
 if(addEntries(getAccount(f.get('account')),f.get('kind'),Number(f.get('amount')),String(f.get('description')).trim(),f.get('date'),getAccount(f.get('destination')),f.get('bill'),a.id)){window.LifeLedgerNative?.dismissMoneyAlert?.(a.id);reviewId='';render()}
});
dlg.addEventListener('click',e=>{
 const b=e.target.closest('[data-f]');if(!b)return;const f=b.dataset.f,id=b.dataset.id,n=window.LifeLedgerNative;
 if(f==='close'){reviewId='';dlg.close();return}
 if(f==='tab'){if(['accounts','transactions','alerts','bills','data'].includes(id)){financeTab=id;reviewId='';render()}return}
 if(f==='permission'&&confirm('Android notification access is broad. LifeLedger processes only financial apps you separately enable, and keeps no raw notification text. Continue to Android settings?'))n?.openMoneyAlertSettings?.();
 if(f==='source'){const x=alertState().sources.find(x=>x.pkg===id);if(x){if(!x.enabled&&!alertState().granted)return alert('Enable Android notification access first.');n?.setMoneyAlertSource?.(id,!x.enabled)}}
 if(f==='stop-alerts'&&confirm('Disable all financial alert sources and delete pending suggestions? You can also revoke Android notification access in settings.')){n?.clearMoneyAlerts?.();reviewId=''}
 if(f==='review'){reviewId=id;render();dlg.querySelector('#finance-review')?.scrollIntoView({block:'nearest'});return}
 if(f==='cancel-review')reviewId='';
 if(f==='dismiss'){n?.dismissMoneyAlert?.(id);reviewId=''}
 if(f==='add-account'){let name=ask('Account name (do not enter account numbers)');if(!name)return;let type=ask('Type: checking, savings, cash, credit, debt','checking');if(!type||!['checking','savings','cash','credit','debt'].includes(type.toLowerCase()))return alert('Choose checking, savings, cash, credit or debt.');let opening=amount('Current balance (negative for debt or credit card money owed)','0',true);if(opening===null)return;change(v=>v.accounts.push({id:uid(),name:name.slice(0,80),type:type.toLowerCase(),opening}))}
 if(f==='reconcile'){let a=chooseAccount();if(!a)return;let current=amount('Actual current balance for '+a.name+' (negative for money owed)',String(balance(a)),true);if(current===null)return;change(v=>{v.accounts.find(x=>x.id===a.id).opening=(cent(a.opening)+cent(current)-cent(balance(a)))/100})}
 if(f==='add-transaction')manual();
 if(f==='transfer')manual('Transfer');
 if(f==='match')match(data.transactions.find(t=>t.id===id));
 if(f==='add-bill'){let name=ask('Bill or subscription name');if(!name)return;let amt=amount('Monthly amount');if(amt===null)return;let day=Number(ask('Day of month due (1–31)','1'));if(!Number.isInteger(day)||day<1||day>31)return alert('Invalid day');change(v=>v.bills.push({id:uid(),name:name.slice(0,100),amount:amt,day,active:true}))}
 if(f==='toggle-bill')change(v=>{let x=v.bills.find(x=>x.id===id);if(x)x.active=!x.active});
 if(f==='remove-bill'&&confirm('Delete recurring payment? Recorded transactions remain.'))change(v=>{v.bills=v.bills.filter(x=>x.id!==id);v.transactions.forEach(t=>{if(t.billId===id)delete t.billId})});
 if(f==='remove-transaction'){let t=data.transactions.find(x=>x.id===id);if(t&&confirm(t.pair?'Delete both sides of this transfer?':'Delete transaction?'))change(v=>{v.transactions=v.transactions.filter(x=>x.id!==id&&(!t.pair||x.pair!==t.pair))})}
 if(f==='clear'&&confirm('Permanently delete all financial records and disable alert monitoring?'))clear();
 if(f==='export-json')download('lifeledger-finances.json',JSON.stringify({schema:1,...data},null,2),'application/json');
 if(f==='export-csv'){const q=v=>'"'+String(v).replace(/"/g,'""')+'"',safe=s=>/^[=+@\-\t\r]/.test(s)?"'"+s:s;download('lifeledger-transactions.csv','Date,Description,Amount,Account,Type\r\n'+data.transactions.map(t=>[t.date,safe(t.name),t.amount,safe(getAccount(t.account)?.name||''),kind(t)].map(q).join(',')).join('\r\n'),'text/csv')}
 if(f==='import-csv'||f==='import-json'){let csv=f==='import-csv';if(n?.importFinanceFile){n.importFinanceFile(csv);return}const input=dlg.querySelector('#finance-file');input.accept=csv?'.csv,text/csv':'.json,application/json';input.onchange=async()=>{let file=input.files[0];if(file&&file.size<=2e6)receive(await file.text(),csv);else if(file)alert('File over 2 MB')};input.click();return}
 if(dlg.open)render();
});
function open(tab='accounts'){financeTab=['accounts','transactions','alerts','bills','data'].includes(tab)?tab:'accounts';reviewId='';document.getElementById('settings-dialog')?.close();render();if(!dlg.open)dlg.showModal()}
document.getElementById('open-finances')?.addEventListener('click',open);
document.addEventListener('click',e=>{if(e.target.closest('[data-open-finance]'))open()});
window.receiveLifeLedgerFinanceFile=(raw,csv)=>{open();receive(raw,csv)};
window.refreshLifeLedgerFinance=()=>{if(dlg.open&&!reviewId)render()};
dlg.addEventListener('close',()=>{if(typeof page!=='undefined'&&page==='money'&&window.LL4){window.LL4.render()}});
window.LifeLedgerFinances={open,clear,validateData:validate,matchObjective(tid,rid){let t=data.transactions.find(x=>x.id===tid),r=typeof records!=='undefined'?records.find(x=>x.id===rid&&!x.done&&['Bill','Subscription'].includes(x.kind)):null;if(!t||!r||t.amount>=0||t.objectiveId||kind(t)!=='Expense')return false;if(!confirm('Record '+r.name+' as paid using '+t.name+'? Verify this is the actual payment. LifeLedger will not move money.'))return false;toggle(rid);if(records.find(x=>x.id===rid)?.done)return change(v=>{v.transactions.find(x=>x.id===tid).objectiveId=rid});return false},reloadData(){let raw=localStorage.getItem(KEY);data=raw?validate(JSON.parse(raw)):empty();loadError=false;if(dlg.open)render()},exportData(){return JSON.parse(JSON.stringify(data))}};

})();
