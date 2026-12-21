/* Services Hub — user-directed launch shortcuts, no credentials or account access. */
const SERVICE_CATALOG=[
 ['verizon','Verizon','Phone & internet','https://www.verizon.com/','com.vzw.hss.myverizon','Bill'],
 ['att','AT&T','Phone & internet','https://www.att.com/','','Bill'],
 ['tmobile','T-Mobile','Phone & internet','https://www.t-mobile.com/','','Bill'],
 ['xfinity','Xfinity','Phone & internet','https://www.xfinity.com/','','Bill'],
 ['spectrum','Spectrum','Phone & internet','https://www.spectrum.com/','','Bill'],
 ['usaa','USAA','Banking & insurance','https://www.usaa.com/','com.usaa.mobile.android.usaa','Bill'],
 ['wells','Wells Fargo','Banking & insurance','https://www.wellsfargo.com/','com.wf.wellsfargomobile','Bill'],
 ['chase','Chase','Banking & insurance','https://www.chase.com/','','Bill'],
 ['capitalone','Capital One','Banking & insurance','https://www.capitalone.com/','com.konylabs.capitalone','Bill'],
 ['boa','Bank of America','Banking & insurance','https://www.bankofamerica.com/','','Bill'],
 ['geico','GEICO','Banking & insurance','https://www.geico.com/','com.geico.mobile','Renewal'],
 ['progressive','Progressive','Banking & insurance','https://www.progressive.com/','','Renewal'],
 ['statefarm','State Farm','Banking & insurance','https://www.statefarm.com/','','Renewal'],
 ['allstate','Allstate','Banking & insurance','https://www.allstate.com/','','Renewal'],
 ['cashapp','Cash App','Banking & insurance','https://cash.app/','com.squareup.cash','Reminder'],
 ['rocketmoney','Rocket Money','Banking & insurance','https://www.rocketmoney.com/','com.truebill','Subscription'],
 ['creditkarma','Credit Karma','Banking & insurance','https://www.creditkarma.com/','com.creditkarma.mobile','Reminder'],
 ['tyndall','Tyndall Federal Credit Union','Banking & insurance','https://www.tyndall.org/','com.architecttyndall.mobile','Bill'],
 ['paypal','PayPal','Banking & insurance','https://www.paypal.com/','com.paypal.android.p2pmobile','Reminder'],
 ['truist','Truist','Banking & insurance','https://www.truist.com/','com.truist.mobile','Bill'],
 ['zelle','Zelle','Banking & insurance','https://www.zelle.com/blog/how-do-i-access-zelle','','Reminder'],
 ['basspro','Bass Pro Shops / CLUB','Banking & insurance','https://www.basspro.com/','com.basspro.bassprocommerce','Bill'],
 ['coinbase','Coinbase','Banking & insurance','https://www.coinbase.com/','com.coinbase.android','Reminder'],
 ['chime','Chime','Banking & insurance','https://www.chime.com/','com.onedebit.chime','Bill'],
 ['netflix','Netflix','Subscriptions','https://www.netflix.com/','','Subscription'],
 ['spotify','Spotify','Subscriptions','https://www.spotify.com/','','Subscription'],
 ['hulu','Hulu','Subscriptions','https://www.hulu.com/','','Subscription'],
 ['disney','Disney+','Subscriptions','https://www.disneyplus.com/','','Subscription'],
 ['amazon','Amazon','Shopping & deliveries','https://www.amazon.com/','','Return'],
 ['walmart','Walmart','Shopping & deliveries','https://www.walmart.com/','','Return'],
 ['target','Target','Shopping & deliveries','https://www.target.com/','','Return'],
 ['ups','UPS','Shopping & deliveries','https://www.ups.com/','','Reminder'],
 ['fedex','FedEx','Shopping & deliveries','https://www.fedex.com/','com.fedex.ida.android','Reminder'],
 ['usps','USPS','Shopping & deliveries','https://www.usps.com/','','Reminder'],
 ['mychart','MyChart','Health & home','https://www.mychart.org/','','Reminder'],
 ['walgreens','Walgreens','Health & home','https://www.walgreens.com/','','Reminder'],
 ['cvs','CVS','Health & home','https://www.cvs.com/','','Reminder'],
 ['googlecalendar','Google Calendar','Google & productivity','https://calendar.google.com/','','Reminder'],
 ['googledrive','Google Drive','Google & productivity','https://drive.google.com/','','Reminder'],
 ['gmail','Gmail','Google & productivity','https://mail.google.com/','','Reminder'],
 ['googlemaps','Google Maps','Google & productivity','https://maps.google.com/','','Reminder'],
 ['googlewallet','Google Wallet','Google & productivity','https://wallet.google.com/','','Reminder'],
 ['googletasks','Google Tasks','Google & productivity','https://tasks.google.com/','','Reminder'],
 ['googlesheets','Google Sheets','Google & productivity','https://sheets.google.com/','','Reminder'],
 ['outlook','Outlook','Google & productivity','https://outlook.com/','','Reminder'],
 ['irs','IRS','Government & utilities','https://www.irs.gov/','','Reminder'],
 ['ssa','Social Security','Government & utilities','https://www.ssa.gov/','','Reminder'],
 ['usa','USA.gov','Government & utilities','https://www.usa.gov/','','Reminder']
].map(([id,name,category,url,pkg,kind])=>({id:'catalog:'+id,name,category,url,pkg,kind}));
const servicePackage=s=>typeof s==='string'&&s.length<=200&&/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)+$/.test(s)&&s!=='com.lifeledger.app';
function safeServiceUrl(s){if(typeof s!=='string'||s.length>500)return false;try{let u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.includes('.')&&!/[\u0000-\u0020\u007f]/.test(s)&&!u.hostname.endsWith('.local')}catch(e){return false}}
function validService(s){if(!s||typeof s.id!=='string'||s.id.length>240||typeof s.name!=='string'||!s.name.trim()||s.name.length>80||typeof s.category!=='string'||s.category.length>80||!['Bill','Subscription','Return','Warranty','Renewal','Reminder','Maintenance'].includes(s.kind)||typeof s.pkg!=='string'||typeof s.url!=='string'||!(s.pkg||s.url))return false;if(s.id.startsWith('catalog:'))return SERVICE_CATALOG.some(c=>c.id===s.id)&&(!s.pkg||servicePackage(s.pkg))&&safeServiceUrl(s.url);if(s.id.startsWith('app:'))return servicePackage(s.pkg)&&s.id==='app:'+s.pkg&&!s.url;if(s.id.startsWith('web:'))return !s.pkg&&safeServiceUrl(s.url);return false}
function canonicalService(s){if(s.id.startsWith('catalog:')){let c=SERVICE_CATALOG.find(c=>c.id===s.id);return {...c,pkg:s.pkg||c.pkg}}return {...s}}
let serviceFilter='All',serviceQuery='',installedApps=[],appsLoaded=false,serviceBindId=null;
function serviceList(){return (life.services||[]).map(canonicalService)}
function getService(id){return serviceList().find(s=>s.id===id)||SERVICE_CATALOG.find(c=>c.id===id)}
function serviceHost(s){try{return new URL(s.url).hostname}catch(e){return ''}}
function serviceIcon33(s){let ic={'Phone & internet':'bell','Banking & insurance':'wallet','Subscriptions':'receipt','Shopping & deliveries':'package','Health & home':'shield','Google & productivity':'calendar','Government & utilities':'folder','Installed app':'gear','Custom website':'folder'}[s.category]||'folder';return icon(ic)}
function serviceRows33(list,catalog=false){if(!list.length)return '<div class="empty">No matching services.</div>';return list.map(s=>'<article class="service-row" data-service-row data-service-search="'+esc((s.name+' '+s.category+' '+serviceHost(s)).toLowerCase())+'" data-service-group="'+esc(s.category)+'"><div class="service-heading"><span class="service-icon">'+serviceIcon33(s)+'</span><div><strong>'+esc(s.name)+'</strong><small>'+esc(s.category)+(s.url?' · '+esc(serviceHost(s)):'')+'</small>'+(s.id==='catalog:zelle'?'<small>Access payments through your participating bank. Choose your banking app after adding.</small>':s.id==='catalog:basspro'?'<small>Shopping app shortcut; use your card issuer for CLUB account servicing.</small>':'')+'</div></div><div class="service-actions">'+(catalog?'<button class="primary" data-service-act="pin" data-service-id="'+esc(s.id)+'">Add &amp; open</button>':'<button class="primary" data-service-act="open" data-service-id="'+esc(s.id)+'">Open</button><button class="secondary" data-service-act="reminder" data-service-id="'+esc(s.id)+'">New reminder</button><button class="secondary" data-service-act="bind" data-service-id="'+esc(s.id)+'" '+(!s.url?'hidden':'')+'>Choose app</button><button class="service-remove" data-service-act="remove" data-service-id="'+esc(s.id)+'" aria-label="Remove '+esc(s.name)+' shortcut">Remove</button>')+'</div></article>').join('')}
function servicesPage33(){let pinned=serviceList(),ids=new Set(pinned.map(s=>s.id)),available=SERVICE_CATALOG.filter(c=>!ids.has(c.id));let categories=['All',...new Set(SERVICE_CATALOG.map(s=>s.category)),'Installed app','Custom website'];return '<h1>Services Hub</h1><p class="muted">One-tap shortcuts to your other apps and account websites. Sign in and manage accounts in the provider’s own app.</p><div class="service-top"><button class="secondary" data-service-act="apps">Add installed app</button><button class="secondary" data-service-act="custom">Add website</button></div><label class="service-filter">Search services<input type="search" id="service-search" value="'+esc(serviceQuery)+'" placeholder="Search Verizon, USAA…"></label><div class="service-categories" aria-label="Filter services">'+categories.map(c=>'<button data-service-act="filter" data-service-id="'+esc(c)+'" aria-pressed="'+(serviceFilter===c)+'">'+esc(c)+'</button>').join('')+'</div><h2>My shortcuts</h2><div class="service-list">'+(pinned.length?serviceRows33(pinned):'<div class="empty">Add a service below or choose an app already on your phone.</div>')+'</div><h2>Popular services</h2><div class="service-list">'+serviceRows33(available,true)+'</div><p class="muted">Shortcuts do not synchronize balances, insurance policies, or payment status. No passwords are collected.</p><button class="secondary" data-page="integrations">Calendar, backups and sharing</button>'}
function applyServiceFilter(){for(let row of document.querySelectorAll('[data-service-row]'))row.hidden=!(row.dataset.serviceSearch.includes(serviceQuery.toLowerCase().trim())&&(serviceFilter==='All'||row.dataset.serviceGroup===serviceFilter))}
function launchService(s){if(!s)return;let x=canonicalService(s);if(window.LifeLedgerNative?.openExternalService){window.LifeLedgerNative.openExternalService(x.pkg,x.url);return}if(x.url&&safeServiceUrl(x.url)){let a=document.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';a.click()}else toast('Opening installed apps requires the Android version.')}
function pinService(s,open=true){if(!validService(s)){toast('Cannot add this shortcut.');return false}let old=serviceList();if(!old.some(x=>x.id===s.id)){if(old.length>=200){toast('Shortcut limit reached. Remove an unused shortcut first.');return false}if(!lifeCommit({...life,services:[...old,canonicalService(s)]}))return false}if(open)launchService(s);return true}
function openApps33(bindId=null){serviceBindId=bindId;appsLoaded=false;installedApps=[];let d=$('#service-app-dialog');d.innerHTML='<div class="dialog-head"><h2>'+(bindId?'Choose app for '+esc(getService(bindId)?.name||'service'):'Choose an installed app')+'</h2><button class="icon" data-close aria-label="Close">×</button></div><p>Choose the app you want to launch. Apps are checked on your phone only.</p><label>Search apps<input id="service-app-search" type="search" placeholder="Search installed apps"></label><div id="installed-service-list"><p>Loading apps…</p></div>';d.showModal();if(window.LifeLedgerNative?.listInstalledServices)window.LifeLedgerNative.listInstalledServices();else $('#installed-service-list').innerHTML='<p>Installed app shortcuts are available in the Android app. You can still add a website.</p>'}
window.receiveLifeLedgerInstalledApps=function(json){try{let v=typeof json==='string'?JSON.parse(json):json;if(!Array.isArray(v))throw Error();let ids=new Set();installedApps=v.filter(x=>x&&servicePackage(x.pkg)&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=80&&!ids.has(x.pkg)&&ids.add(x.pkg)).slice(0,1000);appsLoaded=true;renderInstalled33()}catch(e){let el=$('#installed-service-list');if(el)el.textContent='Could not list apps.'}}
function renderInstalled33(){let el=$('#installed-service-list');if(!el||!appsLoaded)return;let q=($('#service-app-search')?.value||'').toLowerCase(),apps=installedApps.filter(a=>(a.name+' '+a.pkg).toLowerCase().includes(q));el.innerHTML=apps.length?apps.map(a=>'<button class="installed-service" data-service-act="select-app" data-service-id="'+esc(a.pkg)+'"><strong>'+esc(a.name)+'</strong><small>'+esc(a.pkg)+'</small></button>').join(''):'<p>No matching apps found.</p>'}
function customService33(){form3('Add website',field3('Service name','service-custom-name',80)+'<label>Official HTTPS website<input id="service-custom-url" type="url" placeholder="https://www.example.com" maxlength="500" required></label><p class="muted">Enter the provider’s official website. LifeLedger will open it outside the app and never ask for a password.</p>',()=>{let name=$('#service-custom-name').value.trim(),url=$('#service-custom-url').value.trim();if(!name||!safeServiceUrl(url)){toast('Enter a name and valid HTTPS website.');return false;}let host=new URL(url).hostname;if(!confirm('Save a shortcut to '+host+'? Only continue if this is the official provider website.'))return false;let s={id:'web:'+uid(),name,url,pkg:'',category:'Custom website',kind:'Reminder'};return pinService(s,false)})}
function serviceReminder33(s){go('records');edit(s.kind);$('#name').value=s.name+(s.kind==='Bill'?' payment':s.kind==='Subscription'?' subscription':s.kind==='Renewal'?' renewal':'');$('#service-link').value=s.id;updateServiceOpenButton();$('#date').value='';$('#repeat').value='none';$('#date').focus();toast('Set your actual due date and repeat schedule.')}
function initServices33(){
 document.addEventListener('click',e=>{let b=e.target.closest('[data-service-act]');if(!b)return;let a=b.dataset.serviceAct,id=b.dataset.serviceId,s=getService(id);
 if(a==='pin'&&s)pinService(s);else if(a==='open'&&s)launchService(s);else if(a==='remove'&&s){if(confirm('Remove '+s.name+' shortcut? Your records and provider account will be unchanged.'))lifeCommit({...life,services:serviceList().filter(x=>x.id!==s.id)})}
 else if(a==='reminder'&&s)serviceReminder33(s);else if(a==='apps')openApps33();else if(a==='bind'&&s)openApps33(s.id);else if(a==='custom')customService33();else if(a==='filter'){serviceFilter=id;render()}
 else if(a==='select-app'){let app=installedApps.find(x=>x.pkg===id);if(!app)return;let linked=serviceBindId?serviceList().find(x=>x.id===serviceBindId):null;$('#service-app-dialog').close();if(linked){let next={...linked,pkg:app.pkg};if(confirm('Open '+linked.name+' using '+app.name+'?')){if(lifeCommit({...life,services:serviceList().map(s=>s.id===linked.id?next:s)}))launchService(next)}}else{let preset=SERVICE_CATALOG.find(c=>c.pkg===app.pkg);pinService(preset||{id:'app:'+app.pkg,name:app.name,category:'Installed app',pkg:app.pkg,url:'',kind:'Reminder'})}}
 else if(a==='record-open'){let id=$('#service-link').value;if(id)launchService(getService(id));else toast('Choose a saved service first.')}
 },true);
 document.addEventListener('input',e=>{if(e.target.id==='service-search'){serviceQuery=e.target.value;applyServiceFilter()}if(e.target.id==='service-app-search')renderInstalled33()});
 document.addEventListener('change',e=>{if(e.target.id==='service-link')updateServiceOpenButton()});
}
function setupServiceEditor(r){let sel=$('#service-link');sel.replaceChildren(new Option('None',''),...serviceList().map(s=>new Option(s.name,s.id)));if(r?.serviceId&&!serviceList().some(s=>s.id===r.serviceId)&&getService(r.serviceId))sel.add(new Option(getService(r.serviceId).name+' (catalog)',r.serviceId));sel.value=r?.serviceId||'';updateServiceOpenButton()}
function updateServiceOpenButton(){let b=document.querySelector('[data-service-act=record-open]');if(b)b.hidden=!$('#service-link').value}
