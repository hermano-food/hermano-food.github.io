const SUPABASE_URL='https://nvaklosmrpfihrscwhwm.supabase.co';const KEY='sb_publishable_9jpoDKm4nXI_NVXvI1Q1kw_krb23Z11';const db=window.supabase.createClient(SUPABASE_URL,KEY);document.getElementById('forgotPassword')?.addEventListener('click',async()=>{const email=document.getElementById('email').value.trim();const button=document.getElementById('forgotPassword');const status=document.getElementById('loginMessage');if(!email){status.textContent='دخل الإيميل ديالك أولاً.';return;}button.disabled=true;status.textContent='كنصيفطو رابط الاسترجاع…';try{const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:'https://hermano-food.github.io/admin.html'});if(error)throw error;status.textContent='إلا كان الإيميل مسجل، غادي توصلك رسالة الاسترجاع. شوف Spam حتى هو.';}catch(error){status.textContent='ما قدرناش نصيفطو الرابط: '+(error?.message||'خطأ غير معروف');}finally{button.disabled=false;}});const $=id=>document.getElementById(id);const money=n=>(Number(n)||0).toLocaleString('fr-FR')+' DH';let allOrders=[],allPromos=[],allGiveawayEntries=[],allProducts=[],allDrivers=[],trackingMap=null,trackingLayer=null,trackingTimer=null,trackingBusy=false,dataRefreshTimer=null,dataRefreshBusy=false,knownOrderIds=null;const geocodeCache=new Map();const labels={pending:'En attente',confirmed:'Confirmée',preparing:'En préparation',out_for_delivery:'En livraison',delivered:'Livrée',cancelled:'Annulée'};const promoLabels={pending:'En attente',confirmed:'Confirmée',rejected:'Annulée',cancelled:'Annulée'};function msg(t){$('globalMessage').textContent=t||''}
let visitorCountTimer=null,visitorPeriodBusy=false;
function localDateValue(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
function visitorRange(){
 const period=$('visitorPeriod')?.value||'7';
 if(period==='custom'){
  const start=$('visitorStartDate')?.value,end=$('visitorEndDate')?.value;
  if(!start||!end||end<start)return null;
  const endExclusive=new Date(end+'T00:00:00');endExclusive.setDate(endExclusive.getDate()+1);
  return {start:new Date(start+'T00:00:00').toISOString(),end:endExclusive.toISOString(),label:'Du '+new Date(start+'T00:00:00').toLocaleDateString('fr-FR')+' au '+new Date(end+'T00:00:00').toLocaleDateString('fr-FR')};
 }
 const days=Number(period)||7,now=new Date(),start=new Date(now);
 start.setHours(0,0,0,0);start.setDate(start.getDate()-(days-1));
 const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1);
 const label=days===7?'des 7 derniers jours':days===30?'du dernier mois':'des 3 derniers mois';
 return {start:start.toISOString(),end:end.toISOString(),label};
}
async function refreshVisitorPeriod(){
 const count=$('visitorPeriodCount'),label=$('visitorPeriodLabel');if(!count||visitorPeriodBusy)return;
 const range=visitorRange();
 if(!range){count.textContent='—';label.textContent='Choisis une période valide';return}
 visitorPeriodBusy=true;count.textContent='…';label.textContent='Visiteurs '+range.label;
 try{const {data,error}=await db.rpc('get_site_visitor_count_range',{p_start:range.start,p_end:range.end});if(error)throw error;count.textContent=Number(data||0).toLocaleString('fr-FR')}
 catch(error){count.textContent='—';console.warn('Visitor period count:',error.message)}
 finally{visitorPeriodBusy=false}
}
async function startOnlineVisitors(){
 const count=$('onlineVisitorsCount');if(!count)return;
 count.textContent='…';
 const refreshVisitorCount=async()=>{
  const {data,error}=await db.rpc('get_site_visitor_count');
  if(error){count.textContent='—';console.warn('Visitor count:',error.message);return;}
  count.textContent=Number(data||0).toLocaleString('fr-FR');
 };
 await Promise.all([refreshVisitorCount(),refreshVisitorPeriod()]);
 if(!visitorCountTimer)visitorCountTimer=setInterval(()=>{refreshVisitorCount();refreshVisitorPeriod()},30000);
}

const promoMonthNames=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
function initPromoMonthControls(){
 const input=$('promoMonthYear');if(!input)return;
 input.type='number';input.min='2026';input.max='9999';input.step='1';
 input.value=String(new Date().getFullYear());
 input.onchange=loadPromoMonthSettings;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();loadPromoMonthSettings();}};
 loadPromoMonthSettings();
}
async function loadPromoMonthSettings(){
 const year=Number($('promoMonthYear')?.value||new Date().getFullYear()),host=$('promoMonthsList'),status=$('promoMonthsMessage');if(!host)return;
 if(!Number.isInteger(year)||year<2026||year>9999){status.textContent='دخل سنة صحيحة بين 2026 و9999.';return;}
 status.textContent='كنحمّلو إعدادات الأشهر…';host.replaceChildren();
 const {data,error}=await db.from('promo_month_settings').select('month_start,is_open').gte('month_start',year+'-01-01').lt('month_start',(year+1)+'-01-01');
 if(error){status.textContent='تعذر تحميل الأشهر: '+error.message;return;}
 const settings=new Map((data||[]).map(row=>[row.month_start,row.is_open]));
 promoMonthNames.forEach((name,index)=>{
  const key=year+'-'+String(index+1).padStart(2,'0')+'-01',isOpen=settings.get(key)===true;
  const row=document.createElement('div');row.className='promo-month-row';
  const label=document.createElement('strong');label.textContent=name;
  const state=document.createElement('span');state.className='promo-month-state '+(isOpen?'is-open':'is-closed');state.textContent=isOpen?'مفتوح':'مغلق';
  const toggle=document.createElement('button');toggle.type='button';toggle.className=isOpen?'ghost small':'primary small';toggle.textContent=isOpen?'إغلاق الشهر':'فتح الشهر';
  toggle.onclick=async()=>{toggle.disabled=true;status.textContent='كنحدّثو '+name+'…';try{
   const {error:saveError}=await db.from('promo_month_settings').upsert({month_start:key,is_open:!isOpen,updated_at:new Date().toISOString()},{onConflict:'month_start'});
   if(saveError)throw saveError;await loadPromoMonthSettings();status.textContent='تحدّث '+name+' بنجاح. تقويم الزبائن غادي يتحدّث تلقائياً.';
  }catch(e){toggle.disabled=false;status.textContent='ما قدرناش نحدّثو الشهر: '+e.message;}};
  row.append(label,state,toggle);host.append(row);
 });
 status.textContent='اختار الأشهر اللي بغيتي تكون متاحة للحجز.';
}

const giveawayMonthNames=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
function initGiveawayCalendar(){
 const year=$('giveawayCalendarYear'),month=$('giveawayCalendarMonth');if(!year||!month)return;
 year.value=String(new Date().getFullYear());
 month.replaceChildren(...giveawayMonthNames.map((name,i)=>{const o=document.createElement('option');o.value=String(i+1);o.textContent=name;return o;}));
 month.value=String(new Date().getMonth()+1);
 year.onchange=loadGiveawayCalendar;month.onchange=loadGiveawayCalendar;
 $('giveawayOpenMonth').onclick=()=>setGiveawayMonth(true);$('giveawayCloseMonth').onclick=()=>setGiveawayMonth(false);
 loadGiveawayCalendar();
}
async function setGiveawayMonth(isOpen){
 const year=Number($('giveawayCalendarYear')?.value),month=Number($('giveawayCalendarMonth')?.value),status=$('giveawayCalendarMessage');
 if(!Number.isInteger(year)||year<2026||year>9999||month<1||month>12)return;
 const button=$(isOpen?'giveawayOpenMonth':'giveawayCloseMonth');button.disabled=true;
 try{
  const days=new Date(year,month,0).getDate(),rows=[];
  for(let d=1;d<=days;d++)rows.push({day_date:year+'-'+String(month).padStart(2,'0')+'-'+String(d).padStart(2,'0'),is_open:isOpen,updated_at:new Date().toISOString()});
  const {error}=await db.from('tacos_familia_giveaway_day_settings').upsert(rows,{onConflict:'day_date'});
  if(error)throw error;
  await loadGiveawayCalendar();status.textContent=isOpen?'الشهر كامل تحلّ بنجاح.':'الشهر كامل تسدّ بنجاح.';
 }catch(e){status.textContent='ما قدرناش نحدّثو الشهر: '+e.message;}
 finally{button.disabled=false;}
}
async function loadGiveawayCalendar(){
 const year=Number($('giveawayCalendarYear')?.value),month=Number($('giveawayCalendarMonth')?.value),host=$('giveawayCalendarGrid'),status=$('giveawayCalendarMessage');
 if(!host)return;if(!Number.isInteger(year)||year<2026||year>9999||month<1||month>12){status.textContent='اختار سنة وشهر صحيحين.';return;}
 host.replaceChildren();status.textContent='كنحمّلو الأيام…';
 const start=year+'-'+String(month).padStart(2,'0')+'-01';
 const endDate=new Date(year,month,1),end=localDateValue(endDate);
 const {data,error}=await db.from('tacos_familia_giveaway_day_settings').select('day_date,is_open').gte('day_date',start).lt('day_date',end);
 if(error){status.textContent='تعذر تحميل الأيام: '+error.message;return;}
 const closed=new Set((data||[]).filter(x=>x.is_open===false).map(x=>x.day_date));
 const days=new Date(year,month,0).getDate(),today=localDateValue(new Date());
 for(let d=1;d<=days;d++){
  const date=year+'-'+String(month).padStart(2,'0')+'-'+String(d).padStart(2,'0'),isOpen=!closed.has(date);
  const card=document.createElement('div');card.className='giveaway-day '+(isOpen?'day-open':'day-closed');
  const top=document.createElement('div');top.className='giveaway-day-top';
  const day=document.createElement('strong');day.textContent=String(d);
  const state=document.createElement('span');state.textContent=isOpen?'مفتوح':'مغلق';
  top.append(day,state);
  const dateText=document.createElement('small');dateText.textContent=new Date(year,month-1,d).toLocaleDateString('fr-FR',{weekday:'short'});
  const button=document.createElement('button');button.type='button';button.className=isOpen?'ghost small':'primary small';button.textContent=isOpen?'إغلاق':'فتح';
  button.onclick=async()=>{button.disabled=true;status.textContent='كنحدّثو '+date+'…';try{
   const {error:saveError}=await db.from('tacos_familia_giveaway_day_settings').upsert({day_date:date,is_open:!isOpen,updated_at:new Date().toISOString()},{onConflict:'day_date'});
   if(saveError)throw saveError;await loadGiveawayCalendar();status.textContent='تحدّث نهار '+date+' بنجاح.';
  }catch(e){button.disabled=false;status.textContent='ما قدرناش نحفظو التغيير: '+e.message;}};
  card.append(top,dateText,button);host.append(card);
 }
 status.textContent='الأخضر = المشاركة مفتوحة. الأحمر = المشاركة مسدودة. اليوم: '+today+'.';
}

const PUSH_VAPID_PUBLIC_KEY='BLxjMakR_fVbdx5EBqXt2mO4Dvt9kxkZ2LTlfPDArsEnGYlY486e2v_qPXX-FGYQCk5yib9EDVLg_AH-ROJQlEU';
function pushKeyBytes(value){const pad='='.repeat((4-value.length%4)%4);const raw=atob((value+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
async function requestOrderNotifications(){if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){msg('Les notifications Push ne sont pas prises en charge sur cet appareil.');return}try{const permission=await Notification.requestPermission();if(permission!=='granted'){msg('Autorise les notifications dans les paramètres du navigateur.');return}const reg=await navigator.serviceWorker.register('/sw.js');let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKeyBytes(PUSH_VAPID_PUBLIC_KEY)});const {data,error}=await db.functions.invoke('driver-portal',{body:{action:'push_subscribe_admin',subscription:sub.toJSON()}});if(error||data?.error)throw error||new Error(data.error);if($('enableNotifications'))$('enableNotifications').textContent='Notifications activées ✓';msg('Notifications Push activées sur cet appareil.')}catch(e){msg('Impossible d’activer les notifications : '+(e.message||e))}}
async function notifyNewOrder(order){if(!('Notification'in window)||Notification.permission!=='granted')return;const title='Nouvelle commande HERMANO';const body=(order.customer_name||'Client')+' · '+money(order.total)+' · '+new Date(order.created_at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});try{const reg=await navigator.serviceWorker?.ready;if(reg)await reg.showNotification(title,{body,icon:'/icons/admin.svg',badge:'/icons/badge.svg',tag:'order-'+order.id,renotify:true,data:{url:'/admin.html'}});else new Notification(title,{body})}catch(e){console.warn('Notification:',e)}}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function enter(user){const {data:admin,error}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();if(error||!admin){await db.auth.signOut();throw new Error('Ce compte ne possède pas les droits administrateur.')} startOnlineVisitors();initPromoMonthControls();initGiveawayCalendar();$('login').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;$('who').textContent=user.email;await loadAll();const promoTarget=new URLSearchParams(location.search).get('promo');if(promoTarget){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.tab==='promos'));['orders','promos','products','drivers'].forEach(id=>$(id).hidden=id!=='promos');renderPromos();}initTrackingMap();await refreshTracking();if(!trackingTimer)trackingTimer=setInterval(()=>{if(document.visibilityState==='visible')refreshTracking()},3000);if(!dataRefreshTimer)dataRefreshTimer=setInterval(()=>{const dialog=$('productDialog');const active=document.activeElement;const editing=dialog?.open||active?.matches('input,textarea,select');if(document.visibilityState==='visible'&&!editing&&!dataRefreshBusy)loadAll()},3000)}
async function driverAdmin(action,body={}){const {data,error}=await db.functions.invoke('driver-portal',{body:{action,...body}});if(error)throw error;if(data?.error)throw new Error(data.error);return data}
async function loadDrivers(){try{const data=await driverAdmin('admin_list');allDrivers=data.drivers||[];renderDrivers()}catch(e){msg('Gestion livreurs : '+e.message)}}
async function fetchEveryOrder(){const pageSize=500;let rows=[],from=0;while(true){const {data,error}=await db.from('orders').select('*,order_items(*)').order('created_at',{ascending:false}).range(from,from+pageSize-1);if(error)throw error;rows=rows.concat(data||[]);if(!data||data.length<pageSize)break;from+=pageSize;}return rows}
async function fetchEveryPromo(){const pageSize=500;let rows=[],from=0;while(true){const {data,error}=await db.from('promo_reservations').select('*').order('created_at',{ascending:false}).range(from,from+pageSize-1);if(error)throw error;rows=rows.concat(data||[]);if(!data||data.length<pageSize)break;from+=pageSize;}return rows}
async function fetchGiveawayEntries(){const {data,error}=await db.from('tacos_familia_giveaway_entries').select('*').order('id',{ascending:true});if(error)throw error;return data||[]}
async function loadAll(){if(dataRefreshBusy)return;dataRefreshBusy=true;try{const [orders,promos,giveaway,pr]=await Promise.all([fetchEveryOrder(),fetchEveryPromo(),fetchGiveawayEntries(),db.from('products').select('*').order('category').order('id')]);if(pr.error)throw pr.error;allOrders=orders;knownOrderIds=new Set(allOrders.map(order=>String(order.id)));allPromos=promos;allGiveawayEntries=giveaway;allProducts=pr.data||[];await loadDrivers();renderStats();renderOrders();renderPromos();renderGiveaway();renderProducts();msg('Données actualisées.');}catch(e){msg(e.message||'Impossible de charger les données.')}finally{dataRefreshBusy=false}}
function renderStats(){$('ordersCount').textContent=allOrders.length;$('pendingCount').textContent=allOrders.filter(x=>x.status==='pending').length;$('revenue').textContent=money(allOrders.filter(x=>x.status==='delivered').reduce((s,x)=>s+Number(x.total),0));$('promoCount').textContent=allPromos.filter(x=>x.status==='pending').length}
function monthKey(value){const d=new Date(value);return Number.isNaN(d.getTime())?'date-inconnue':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function monthTitle(key){if(key==='date-inconnue')return 'Date inconnue';const [year,month]=key.split('-').map(Number);return new Date(year,month-1,1).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}
function renderOrders(){const filter=$('orderFilter').value;const months=[...new Set(allOrders.map(o=>monthKey(o.created_at)))].sort((a,b)=>b.localeCompare(a));$('ordersList').innerHTML=months.map((month,index)=>{const monthOrders=allOrders.filter(o=>monthKey(o.created_at)===month);const visible=monthOrders.filter(o=>filter==='all'||o.status===filter);const delivered=monthOrders.filter(o=>o.status==='delivered').reduce((sum,o)=>sum+Number(o.total||0),0);const cards=visible.map(o=>{const items=(o.order_items||[]).map(i=>{const product=allProducts.find(p=>String(p.id)===String(i.product_id))||allProducts.find(p=>p.name===i.product_name);const image=product?.image_url?'<img src="'+esc(product.image_url)+'" alt="'+esc(i.product_name)+'" loading="lazy" style="width:54px;height:54px;object-fit:cover;border-radius:9px;border:1px solid #444;flex:0 0 54px">':'<span aria-hidden="true" style="width:54px;height:54px;display:grid;place-items:center;border-radius:9px;background:#292929;font-size:23px;flex:0 0 54px">🍽️</span>';return '<div class="order-item">'+image+'<div><strong>'+esc(i.quantity)+' × '+esc(i.product_name)+'</strong><div>'+money(i.line_total??i.unit_price*i.quantity)+'</div></div></div>'}).join('');const assigned=allDrivers.find(d=>d.id===o.assigned_driver_id);const assign=o.order_type==='Livraison'?'<p>Livreur : <strong>'+esc(assigned?.label||'Non attribué')+'</strong></p><select data-assign="'+o.id+'" aria-label="Attribuer un livreur"><option value="">— Sans livreur —</option>'+allDrivers.filter(d=>d.active).map(d=>'<option value="'+d.id+'" '+(d.id===o.assigned_driver_id?'selected':'')+'>'+esc(d.label)+'</option>').join('')+'</select>':'';return '<article class="record"><div><h3>'+esc(o.customer_name)+' · '+money(o.total)+'</h3><p>'+esc(o.customer_phone)+' · '+esc(o.order_type)+' · '+new Date(o.created_at).toLocaleString('fr-FR')+'</p><div class="order-items">'+items+'</div><p>'+esc(o.delivery_zone||'')+' '+esc(o.delivery_address||'')+'</p><p>Sous-total '+money(o.subtotal)+' · Livraison '+money(o.delivery_fee)+' '+(o.note?'· Note : '+esc(o.note):'')+'</p>'+assign+'<span class="pill">'+esc(labels[o.status]||o.status)+'</span></div><div class="record-actions"><a class="ghost" href="https://wa.me/'+esc(String(o.customer_phone||'').replace(/\D/g,''))+'" target="_blank" rel="noopener">WhatsApp</a><select data-order="'+o.id+'" aria-label="Statut commande">'+Object.entries(labels).map(([v,l])=>'<option value="'+v+'" '+(o.status===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div></article>'}).join('');return '<details class="month-group" '+(index===0?'open':'')+'><summary><span>'+esc(monthTitle(month))+'</span><span class="month-meta">'+monthOrders.length+' commande(s) · CA livré : '+money(delivered)+'</span></summary><div class="month-orders">'+(cards||'<div class="empty">Aucune commande pour ce filtre dans ce mois.</div>')+'</div></details>'}).join('')||'<div class="empty">Aucune commande enregistrée.</div>';document.querySelectorAll('[data-order]').forEach(s=>s.onchange=()=>updateOrder(s.dataset.order,s.value));document.querySelectorAll('[data-assign]').forEach(s=>s.onchange=()=>assignDriver(s.dataset.assign,s.value||null))}
async function assignDriver(orderId,driverId){try{msg('Attribution du livreur…');await driverAdmin('admin_assign',{order_id:orderId,driver_id:driverId});const o=allOrders.find(x=>x.id===orderId);if(o)o.assigned_driver_id=driverId;renderOrders();msg('Livreur attribué.')}catch(e){msg(e.message)}}
function renderDrivers(){const box=$('driversList');if(!box)return;box.innerHTML=allDrivers.map(d=>'<article class="record product-row"><div><h3>'+esc(d.label)+'</h3><p>'+ (d.active?'Actif':'Désactivé')+' · PIN مخفي</p></div><div class="record-actions"><button class="ghost" data-driver-edit="'+esc(d.label)+'">Changer PIN</button><button class="ghost" data-driver-delete="'+esc(d.id)+'" aria-label="Supprimer '+esc(d.label)+'">Supprimer</button></div></article>').join('')||'<div class="empty">مازال ما زدتي حتى livreur.</div>';document.querySelectorAll('[data-driver-edit]').forEach(b=>b.onclick=()=>{$('driverLabel').value=b.dataset.driverEdit;$('driverPin').focus()});document.querySelectorAll('[data-driver-delete]').forEach(b=>b.onclick=()=>deleteDriver(b.dataset.driverDelete));}
async function deleteDriver(id){const d=allDrivers.find(x=>x.id===id);if(!d)return;if(!window.confirm('Supprimer '+d.label+' ? Ses sessions et son historique GPS seront supprimés, et les commandes associées ne seront plus attribuées.'))return;try{await driverAdmin('admin_delete',{driver_id:id});await loadDrivers();await loadAll();msg(d.label+' supprimé.')}catch(e){msg('Suppression impossible : '+e.message)}}
async function saveDriver(e){e.preventDefault();const label=$('driverLabel').value.trim(),pin=$('driverPin').value;try{$('driverSave').disabled=true;await driverAdmin('admin_save',{label,pin});$('driverPin').value='';await loadDrivers();msg(label+' تسجل بنجاح.');}catch(e){msg(e.message)}finally{$('driverSave').disabled=false}}

function initTrackingMap(){if(trackingMap||!window.L||!$('trackingMap'))return;trackingMap=L.map('trackingMap').setView([33.5731,-7.5898],12);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(trackingMap);trackingLayer=L.layerGroup().addTo(trackingMap)}
async function geocodeAddress(address){if(!address)return null;if(geocodeCache.has(address))return geocodeCache.get(address);try{const url='https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(address+' Casablanca Morocco');const r=await fetch(url,{headers:{'Accept':'application/json'}});if(!r.ok)return null;const data=await r.json();const point=data?.[0]?{lat:Number(data[0].lat),lng:Number(data[0].lon)}:null;geocodeCache.set(address,point);return point}catch(_){return null}}
async function refreshTracking(){if(trackingBusy||!$('dashboard')||$('dashboard').hidden)return;trackingBusy=true;try{const data=await driverAdmin('admin_tracking');await renderTracking(data.deliveries||[])}catch(e){if($('trackingStatus'))$('trackingStatus').textContent='Erreur GPS';console.warn('Tracking:',e.message)}finally{trackingBusy=false}}
async function renderTracking(deliveries){if(!trackingMap)initTrackingMap();if(!trackingMap)return;trackingLayer.clearLayers();const bounds=[];const list=$('trackingList');list.innerHTML='';if(!deliveries.length){$('trackingStatus').textContent='Aucune livraison active';list.innerHTML='<div class="tracking-item">ما كاين حتى livreur فطريق التوصيل دابا.</div>';return}
let fresh=0;for(const d of deliveries){const hasGps=Number.isFinite(d.latitude)&&Number.isFinite(d.longitude);if(hasGps){const ll=[d.latitude,d.longitude];bounds.push(ll);const driverIcon=L.divIcon({className:'',html:'<div class="driver-pin"></div>',iconSize:[19,19],iconAnchor:[9,9]});L.marker(ll,{icon:driverIcon}).bindPopup('<b>'+esc(d.driver_label)+'</b><br>Commande : '+esc(d.customer_name)+'<br>Position actuelle du livreur').addTo(trackingLayer);if(d.track?.length>1){const path=d.track.map(p=>[p.latitude,p.longitude]);L.polyline(path,{color:'#2563eb',weight:5,opacity:.85}).addTo(trackingLayer);path.forEach(x=>bounds.push(x))}if(d.recorded_at&&Date.now()-new Date(d.recorded_at).getTime()<90000)fresh++}
const address=[d.delivery_address,d.delivery_zone,'Casablanca','Morocco'].filter(Boolean).join(', ');const client=await geocodeAddress(address);if(client){const clientIcon=L.divIcon({className:'',html:'<div class="client-pin"></div>',iconSize:[20,20],iconAnchor:[7,18]});L.marker([client.lat,client.lng],{icon:clientIcon}).bindPopup('<b>Client : '+esc(d.customer_name)+'</b><br>Destination').addTo(trackingLayer);bounds.push([client.lat,client.lng])}
const when=d.recorded_at?new Date(d.recorded_at).toLocaleTimeString('fr-FR'):'Aucun signal GPS';list.insertAdjacentHTML('beforeend','<div class="tracking-item"><strong>'+esc(d.driver_label)+'</strong> → '+esc(d.customer_name)+' · '+(hasGps?'GPS : '+when:'En attente de la première position')+(client?' · Client en rouge':' · Adresse client non localisée')+'</div>')}
$('trackingStatus').textContent=fresh+' livreur(s) GPS récent(s) / '+deliveries.length+' livraison(s)';if(bounds.length)trackingMap.fitBounds(bounds,{padding:[35,35],maxZoom:15})}

async function updateOrder(id,status){msg('Mise à jour…');const {error}=await db.from('orders').update({status,updated_at:new Date().toISOString()}).eq('id',id);if(error){msg(error.message);return}await loadAll()}
function renderGiveaway(){
 const host=$('giveawayList');if(!host)return;
 const groups=[...new Set(allGiveawayEntries.map(x=>String(x.month_start||x.created_at||'').slice(0,7)).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
 const currentMonth=monthKey(new Date());
 host.innerHTML=groups.map(month=>{
  const entries=allGiveawayEntries.filter(x=>String(x.month_start||x.created_at||'').slice(0,7)===month);
  const first=entries.find(x=>x.status!=='rejected');
  const cards=entries.map(entry=>{
   const isFirst=first&&Number(first.id)===Number(entry.id);
   const status=entry.status==='rejected'?'ANNULÉ':isFirst?'PREMIER PARTICIPANT — EN TÊTE':'Après le premier';
   const cls=entry.status==='rejected'?'pill danger':isFirst?'pill success':'pill';
   return '<article class="record"><div><h3>#'+esc(entry.id)+' · @'+esc(entry.instagram_username)+'</h3><p><a href="https://www.instagram.com/'+encodeURIComponent(entry.instagram_username)+'/" target="_blank" rel="noopener">Voir le compte Instagram ↗</a></p><p>Participation : '+new Date(entry.created_at).toLocaleString('fr-FR')+'</p><span class="'+cls+'">'+status+'</span></div><div class="record-actions">'+(isFirst&&entry.status!=='rejected'?'<button class="ghost" data-giveaway-action="cancel" data-id="'+entry.id+'">Annuler / libérer la place</button>':'')+'</div></article>';
  }).join('');
  const [year,number]=month.split('-').map(Number);
  const title=new Date(year,number-1,1).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  return '<details class="month-group" '+(month===currentMonth?'open':'')+'><summary><span>'+esc(title)+'</span><span class="month-meta">'+entries.length+' participation(s)</span></summary><div class="month-orders">'+cards+'</div></details>';
 }).join('')||'<div class="empty">Aucune participation pour le moment.</div>';
 document.querySelectorAll('[data-giveaway-action="cancel"]').forEach(button=>button.onclick=async()=>{
  const id=button.dataset.id,entry=allGiveawayEntries.find(x=>String(x.id)===String(id));if(!entry)return;
  if(!confirm('Annuler la participation de @'+entry.instagram_username+' ? Le prochain participant de ce mois prendra la première place.'))return;
  button.disabled=true;
  const {error}=await db.from('tacos_familia_giveaway_entries').update({status:'rejected'}).eq('id',id);
  if(error){msg('Annulation impossible : '+error.message);button.disabled=false;return}
  await loadAll();msg('Participation annulée. La place est libérée pour ce mois.');
 });
}
function renderPromos(){
 const filter=$('promoFilter').value;
 const visiblePromos=allPromos.filter(p=>filter==='all'||(filter==='cancelled'&&(p.status==='cancelled'||p.status==='rejected'))||p.status===filter);
 const months=[...new Set(visiblePromos.map(p=>monthKey(p.reservation_date)))].sort((a,b)=>b.localeCompare(a));
 const currentMonth=monthKey(new Date());
 const target=new URLSearchParams(location.search).get('promo');
 $('promosList').innerHTML=months.map(month=>{
  const monthPromos=visiblePromos.filter(p=>monthKey(p.reservation_date)===month);
  const cards=monthPromos.map(p=>{
   const username=String(p.instagram_username||'').replace(/^@/,'');
   const follow=p.instagram_followed===true?'OUI':p.instagram_followed===false?'NON':'À VÉRIFIER';
   const followClass=p.instagram_followed===true?'pill success':p.instagram_followed===false?'pill danger':'pill';
   const currentStatus=promoLabels[p.status]||p.status;
   return '<article class="record" id="promo-'+p.id+'"><div><h3>@'+esc(username)+' · '+money(p.promo_price)+'</h3><p>Instagram : <a href="https://www.instagram.com/'+encodeURIComponent(username)+'/" target="_blank" rel="noopener">@'+esc(username)+'</a></p><p>'+esc(p.product_name)+' · Référence : <strong>'+esc(p.confirmation_code||("HERMANO "+String(p.id).slice(0,6).toUpperCase()))+'</strong></p><p>Le '+esc(p.reservation_date)+' à '+esc(String(p.reservation_time).slice(0,5))+' · Demande '+new Date(p.created_at).toLocaleString('fr-FR')+'</p><span class="'+followClass+'">FOLLOW : '+follow+'</span> <span class="pill">'+esc(currentStatus)+'</span><p class="hint">Tu peux modifier cette décision à tout moment.</p></div><div class="record-actions"><button class="primary" data-follow="yes" data-id="'+p.id+'">OUI — Confirmer</button><button class="ghost" data-follow="no" data-id="'+p.id+'">NON — Annuler</button></div></article>';
  }).join('');
  const isTargetMonth=target&&monthPromos.some(p=>String(p.id)===String(target));
  return '<details class="month-group" '+(month===currentMonth||isTargetMonth?'open':'')+'><summary><span>'+esc(monthTitle(month))+'</span><span class="month-meta">'+monthPromos.length+' réservation(s) promo</span></summary><div class="month-orders">'+cards+'</div></details>';
 }).join('')||'<div class="empty">Aucune demande promo.</div>';
 document.querySelectorAll('[data-follow]').forEach(b=>b.onclick=()=>{const choice=b.dataset.follow==='yes';const p=allPromos.find(x=>String(x.id)===String(b.dataset.id));const alreadyDone=choice?p?.status==='confirmed':(p?.status==='cancelled'||p?.status==='rejected');if(alreadyDone){msg('Cette décision est déjà enregistrée.');return;}const promptText=choice?'Confirmer ce client ?':'Annuler cette confirmation et libérer la date ?';if(confirm(promptText))updatePromoFollow(b.dataset.id,choice);});
 if(target){const el=document.getElementById('promo-'+target);if(el){el.closest('details')?.setAttribute('open','');el.scrollIntoView({behavior:'smooth',block:'center'});el.style.outline='3px solid #c9a45c';el.style.outlineOffset='5px';}}
}
async function updatePromoFollow(id,followed){msg('Enregistrement de la vérification…');const {error}=await db.from('promo_reservations').update({instagram_followed:followed,status:followed?'confirmed':'cancelled',updated_at:new Date().toISOString()}).eq('id',id);if(error){msg(error.message);return}await loadAll();const target=new URLSearchParams(location.search).get('promo');if(target){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.tab==='promos'));['orders','promos','giveaway','products','drivers'].forEach(x=>$(x).hidden=x!=='promos');renderPromos();}}
async function updatePromo(id,status){const {error}=await db.from('promo_reservations').update({status,updated_at:new Date().toISOString()}).eq('id',id);if(error){msg(error.message);return}await loadAll()}
function renderProducts(){$('productsList').innerHTML=allProducts.map(p=>'<article class="record product-row"><div><h3>'+esc(p.name)+' · '+(p.price===null?'Prix à définir':money(p.price))+'</h3><p>'+esc(p.category)+' · '+(p.is_available?'Disponible':'Indisponible')+' · '+(p.promo_eligible?'Éligible promo':'Hors promo')+'</p></div><div class="record-actions"><button class="ghost" data-edit="'+p.id+'">Modifier</button><button class="ghost" data-toggle="'+p.id+'">'+(p.is_available?'Désactiver':'Activer')+'</button><button class="ghost" data-product-delete="'+p.id+'">Supprimer</button></div></article>').join('')||'<div class="empty">Aucun produit.</div>';document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openProduct(Number(b.dataset.edit)));document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>toggleProduct(Number(b.dataset.toggle)));document.querySelectorAll('[data-product-delete]').forEach(b=>b.onclick=()=>deleteProduct(Number(b.dataset.productDelete)))}
function renderCategoryOptions(selected){
 const defaults=["TACOS","POUTCHI","PIZZA","PASTICCIO","MHIRICHA","SUPPLÉMENTS","BURGERS","SANDWICHS","BOISSONS","PROMO"];
 const categories=[...new Set([...defaults,...allProducts.map(p=>p.category).filter(Boolean)].map(c=>String(c).trim().toUpperCase()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"fr"));
 const select=$("productCategory");
 select.innerHTML='<option value="" disabled>Choisir une catégorie</option>'+categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");
 if(selected&&!categories.includes(String(selected).toUpperCase())){const option=document.createElement("option");option.value=String(selected).toUpperCase();option.textContent=String(selected).toUpperCase();select.append(option)}
 select.value=selected?String(selected).toUpperCase():'';
}
function openProduct(id){const p=allProducts.find(x=>x.id===id);$('productDialogTitle').textContent=p?'Modifier le produit':'Ajouter un produit';$('productId').value=p?.id||'';$('productName').value=p?.name||'';renderCategoryOptions(p?.category||'');$('productPrice').value=p?.price??'';$('productDescription').value=p?.description||'';$('productImage').value=p?.image_url||'';$('productImageFile').value='';const preview=$('productImagePreview');preview.src=p?.image_url||'';preview.hidden=!p?.image_url;$('productAvailable').checked=p?.is_available??true;$('productPromo').checked=p?.promo_eligible??true;$('productMessage').textContent='';$('productDialog').showModal()}
async function saveProduct(e){e.preventDefault();const button=$('productForm').querySelector('button[type="submit"]');button.disabled=true;const id=$('productId').value;let imageUrl=$('productImage').value.trim()||null;try{const file=$('productImageFile').files[0];if(file){if(!file.type.startsWith('image/'))throw new Error('اختار ملف صورة صالح.');if(file.size>5*1024*1024)throw new Error('الصورة خاصها تكون أقل من 5 Mo.');$('productMessage').textContent='كنرفعو الصورة…';const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];if(!ext)throw new Error('الصيغة غير مدعومة. استعمل JPG أو PNG أو WEBP أو GIF.');const path='products/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await db.storage.from('product-images').upload(path,file,{cacheControl:'31536000',contentType:file.type,upsert:false});if(uploadError)throw uploadError;imageUrl=db.storage.from('product-images').getPublicUrl(path).data.publicUrl;$('productImage').value=imageUrl;}const row={name:$('productName').value.trim(),category:$('productCategory').value.trim().toUpperCase(),price:$('productPrice').value===''?null:Number($('productPrice').value),description:$('productDescription').value.trim()||null,image_url:imageUrl,is_available:$('productAvailable').checked,promo_eligible:$('productPromo').checked,updated_at:new Date().toISOString()};$('productMessage').textContent='كنحفظو المنتج…';const q=id?db.from('products').update(row).eq('id',id):db.from('products').insert(row);const {error}=await q;if(error)throw error;$('productDialog').close();await loadAll()}catch(error){$('productMessage').textContent=error.message||'وقع خطأ أثناء حفظ المنتج.';}finally{button.disabled=false;}}
async function toggleProduct(id){const p=allProducts.find(x=>x.id===id);const {error}=await db.from('products').update({is_available:!p.is_available,updated_at:new Date().toISOString()}).eq('id',id);if(error){msg(error.message);return}await loadAll()}
async function deleteProduct(id){const p=allProducts.find(x=>x.id===id);if(!p)return;if(!window.confirm('Supprimer définitivement « '+p.name+' » ? Les anciennes commandes garderont leur historique, mais le produit ne sera plus dans le menu.'))return;try{msg('Suppression du produit…');const {error}=await db.from('products').delete().eq('id',id);if(error)throw error;await loadAll();msg('Produit supprimé : '+p.name)}catch(e){msg('Suppression impossible : '+(e.message||'Erreur inconnue'))}}
$('changeAdminPasswordForm').onsubmit=async e=>{e.preventDefault();const current=$('adminCurrentPassword').value,next=$('adminNewPassword').value,confirmNext=$('adminConfirmPassword').value;const status=$('adminPasswordMessage');if(next.length<8){status.textContent='استعمل 8 حروف على الأقل.';return}if(next!==confirmNext){status.textContent='كلمتا المرور الجديدتان ما متطابقينش.';return}status.textContent='كنبدلو كلمة المرور…';try{const {data:{user},error:signInError}=await db.auth.signInWithPassword({email:$('who').textContent,password:current});if(signInError||!user)throw new Error('كلمة المرور الحالية غير صحيحة.');const {error}=await db.auth.updateUser({password:next});if(error)throw error;$('adminCurrentPassword').value='';$('adminNewPassword').value='';$('adminConfirmPassword').value='';status.textContent='تبدلات كلمة المرور بنجاح.'}catch(error){status.textContent=error.message||'تعذر تغيير كلمة المرور.'}};
function showRecovery(){ $('login').hidden=true;$('recovery').hidden=false;$('dashboard').hidden=true; }db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY')showRecovery()});(async()=>{const hash=new URLSearchParams(location.hash.slice(1));if(hash.get('type')==='recovery'){const {data:{session},error}=await db.auth.getSession();if(session)showRecovery();else $('recoveryMessage').textContent='Lien de récupération invalide ou expiré. Demande un nouveau lien.';}})();$('recoveryForm').onsubmit=async e=>{e.preventDefault();const password=$('newPassword').value;if(password.length<8){$('recoveryMessage').textContent='استعمل 8 حروف على الأقل.';return}$('recoveryMessage').textContent='كنحدّثو كلمة السر…';const {error}=await db.auth.updateUser({password});if(error){$('recoveryMessage').textContent=error.message;return}await db.auth.signOut();$('recovery').hidden=true;$('login').hidden=false;$('password').value='';$('loginMessage').textContent='تبدلات كلمة السر بنجاح. دخل دابا بالكلمة الجديدة.'};$('loginForm').onsubmit=async e=>{e.preventDefault();$('loginMessage').textContent='Connexion…';const {data,error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error){$('loginMessage').textContent=error.message;return}try{await enter(data.user)}catch(err){$('loginMessage').textContent=err.message}};$('logout').onclick=async()=>{await db.auth.signOut();location.reload()};$('refresh').onclick=loadAll;if($('enableNotifications')){$('enableNotifications').onclick=requestOrderNotifications;if('Notification'in window&&Notification.permission==='granted')$('enableNotifications').textContent='Notifications activées ✓';}$('orderFilter').onchange=renderOrders;$('promoFilter').onchange=renderPromos;
$('visitorPeriod').onchange=()=>{const custom=$('visitorPeriod').value==='custom';$('visitorCustomDates').hidden=!custom;if(custom){const today=new Date(),week=new Date(today);week.setDate(week.getDate()-6);$('visitorEndDate').value=localDateValue(today);$('visitorStartDate').value=localDateValue(week);}refreshVisitorPeriod()};
$('visitorApply').onclick=refreshVisitorPeriod;document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));['orders','promos','giveaway','products','drivers'].forEach(id=>$(id).hidden=id!==b.dataset.tab);if(b.dataset.tab==='drivers'){initTrackingMap();setTimeout(()=>{if(trackingMap)trackingMap.invalidateSize(true);refreshTracking();},150);}});$('newProduct').onclick=()=>openProduct(null);$('cancelProduct').onclick=()=>$('productDialog').close();$('productImageFile').onchange=()=>{const file=$('productImageFile').files[0];const preview=$('productImagePreview');if(file){preview.src=URL.createObjectURL(file);preview.hidden=false;}else{preview.src=$('productImage').value||'';preview.hidden=!preview.src;}};$('productForm').onsubmit=saveProduct;$('driverForm').onsubmit=saveDriver;(async()=>{const {data:{session}}=await db.auth.getSession();if(session){try{await enter(session.user)}catch(e){$('loginMessage').textContent=e.message}}})();