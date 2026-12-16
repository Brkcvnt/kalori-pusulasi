import {loadUsdaFoods,productFood,searchFoods,searchUrl,fallbackSearchUrl,responseFoods,normalize} from './food-search.js?v=15';

export function setupFoodPicker({form,onChange,onError,getQuickFoods}){
 const input=form.elements.name,per100=form.elements.per100;
 const results=document.querySelector('#food-results'),status=document.querySelector('#food-search-status'),detail=document.querySelector('#selected-food'),online=document.querySelector('#search-online');
 let catalog=[],bundled=[],selected=null,controller,revision=0,lastRequest=0,lastQuery='',lastResults=[],searchTimer,active=-1;
 const addButtons=['#add-food','#add-ingredient'].map(id=>document.querySelector(id));
 function setAdding(enabled){for(const button of addButtons)button.disabled=!enabled;}
 const setStatus=text=>status.textContent=text;
 function closeResults(){clearTimeout(searchTimer);results.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
 function openResults(){results.hidden=!results.childElementCount;input.setAttribute('aria-expanded',String(!results.hidden));}
 function cancelSearch(){clearTimeout(searchTimer);++revision;controller?.abort();}
 function scheduleSearch(){
  closeResults();results.replaceChildren();
  if(!input.value.trim()){const foods=getQuickFoods();show(foods);setStatus(foods.length?'Favoriler ve son kullanılanlar.':'Besin adı yaz ve sonuçlardan seç.');return;}
  if(normalize(input.value).length<2){setStatus('En az 2 harf yaz veya barkod gir.');return;}
  setStatus('Besinler aranıyor…');
  searchTimer=setTimeout(searchLocal,150);
 }
 function clear(){selected=null;per100.value='';detail.replaceChildren();setAdding(false);onChange(selected);}
 async function choose(food,{quick=false}={}){
  if(food.per100===null)return;
  cancelSearch();closeResults();selected=food;input.value=food.name.slice(0,80);per100.value=food.per100;
  detail.replaceChildren();const strong=document.createElement('strong');strong.textContent=food.name;
  const p=document.createElement('p');p.textContent=(food.brand?food.brand+' · ':'')+food.per100.toLocaleString('tr-TR')+' kcal / 100 '+food.unit;
  const a=document.createElement('a');a.href=food.url;a.target='_blank';a.rel='noopener';a.textContent='Kaynak: '+food.source+' ↗';
  detail.append(strong,p,a);if(food.original&&food.original!==food.name){const s=document.createElement('small');s.textContent=food.original;detail.append(s);}
  detail.hidden=false;results.replaceChildren();setStatus(quick?'Kayıtlı besin seçildi. Miktarı kontrol edip günlüğe ekle.':'Besin seçildi. Yediğin miktarı gir.');document.querySelector('#amount-label').textContent='Miktar ('+food.unit+')';setAdding(true);onChange(selected);
  if(!quick&&food.source==='Open Food Facts'&&navigator.onLine){
   const id=revision;const refresh=new AbortController();controller=refresh;const timeout=setTimeout(()=>refresh.abort(),8000);
   setStatus('Ürünün güncel etiketi internetten kontrol ediliyor…');setAdding(false);
   try{const response=await fetch(searchUrl(food.code),{signal:refresh.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error();const live=responseFoods(await response.json())[0];if(id!==revision)return;
    if(live&&live.id!==food.id)throw Error('Product identity mismatch');
    if(!live||live.per100===null){clear();detail.hidden=true;setStatus('Bu ürünün güncel kaynağında kalori bilgisi bulunamadı. Başka bir ürün seç.');return;}
    selected=live;input.value=live.name.slice(0,80);per100.value=live.per100;strong.textContent=live.name;p.textContent=(live.brand?live.brand+' · ':'')+live.per100.toLocaleString('tr-TR')+' kcal / 100 '+live.unit;
    document.querySelector('#amount-label').textContent='Miktar ('+live.unit+')';
    setStatus('Güncel kalori internetten alındı. Yediğin miktarı gir.');onChange(selected);
   }catch{if(id===revision)setStatus('Güncel etikete erişilemedi. Cihazdaki kaynak değeri kullanılıyor; ambalajdaki ürünle eşleştiğini kontrol et.');}
   finally{clearTimeout(timeout);if(id===revision&&selected)setAdding(true);}
  }
 }
 function show(foods){
  closeResults();const fragment=document.createDocumentFragment();
  for(const f of foods){
   const b=document.createElement('button');b.type='button';b.className='food-result';b.id='food-option-'+fragment.childElementCount;b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.disabled=f.per100===null;
   const title=document.createElement('strong');title.textContent=f.name;
   const subtitle=document.createElement('small');subtitle.textContent=[f.quickLabel,f.brand,f.source,f.per100===null?'Kalori bilgisi yok':f.per100.toLocaleString('tr-TR')+' kcal / 100 '+f.unit].filter(Boolean).join(' · ');
   b.append(title,subtitle);b.onclick=()=>choose(f);fragment.append(b);
  }
  results.replaceChildren(fragment);if(document.activeElement===input)openResults();
 }
 function searchLocal(){
  const query=input.value.trim();const found=searchFoods(catalog,query,12);
  show(found);setStatus(query.length<2?'En az 2 harf yaz veya barkod gir.':found.length?found.length+' sonuç gösteriliyor. Marka ve hazırlanışına göre bir besin seç; farklı ürün için İnternette ara’ya dokun.':'Katalogda bulunamadı. İnternette ara’yı dene.');
  return found.length;
 }
 input.addEventListener('input',e=>{cancelSearch();clear();detail.hidden=true;closeResults();if(!e.isComposing)scheduleSearch();});
 input.addEventListener('compositionend',scheduleSearch);
 input.addEventListener('focus',()=>{if(!selected)scheduleSearch();});
 input.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();closeResults();return;}
  const options=[...results.children].filter(b=>!b.disabled);
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&options.length){
   e.preventDefault();openResults();active=active<0?(e.key==='ArrowDown'?0:options.length-1):(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
   for(const b of results.children)b.setAttribute('aria-selected',String(b===options[active]));
   input.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView({block:'nearest'});return;
  }
  if(e.key==='Enter'){e.preventDefault();if(!results.hidden&&active>=0)options[active]?.click();else online.click();}
 });
 // Keep touch/click selection reliable when focus leaves the input.
 results.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
 document.addEventListener('pointerdown',e=>{if(e.target!==input&&!results.contains(e.target))closeResults();});
 document.addEventListener('focusin',e=>{if(e.target!==input&&!results.contains(e.target))closeResults();});
 async function searchOnline(){
  clearTimeout(searchTimer);const query=input.value.trim();if(normalize(query).length<2){setStatus('Aramak için en az 2 harf yaz veya barkod gir.');return;}
  if(lastQuery===query&&lastResults.length){show(lastResults);openResults();setStatus('Son çevrimiçi aramanın sonuçları. Bir ürün seç.');return;}
  const wait=7000-(Date.now()-lastRequest);if(wait>0){setStatus('Yeni internet araması için '+Math.ceil(wait/1000)+' saniye bekle.');return;}
  const id=++revision;controller?.abort();const ownController=new AbortController();controller=ownController;lastRequest=Date.now();online.disabled=true;
  setStatus('İnternette aranıyor…');const timeout=setTimeout(()=>ownController.abort(),20000);
  try{
   let response;
   const options={signal:ownController.signal,credentials:'omit',referrerPolicy:'no-referrer'};
   try{response=await fetch(searchUrl(query),options);}catch(err){if(ownController.signal.aborted||/^\d{8,14}$/.test(query)||window.AndroidBackup)throw err;response=await fetch(fallbackSearchUrl(query),options);}
   if(!response.ok)throw Error(response.status===429?'Arama sınırına ulaşıldı. Bir dakika sonra dene.':'Ürün servisine şu anda erişilemiyor.');
   const foods=responseFoods(await response.json());if(id!==revision)return;
   lastQuery=query;lastResults=foods;show(foods);openResults();
   setStatus(foods.length?foods.length+' çevrimiçi sonuç. Kalorisi bulunmayan ürünler seçilemez.':'Ürün bulunamadı. Marka + ürün adıyla veya barkodla tekrar dene.');
  }catch(err){
   if(id!==revision)return;const localCount=searchLocal();openResults();
   setStatus((err.name==='AbortError'?'Arama zaman aşımına uğradı.':err.message==='Failed to fetch'?'Çevrimiçi arama servisine erişilemiyor.':err.message)+' '+(localCount?'Aşağıdaki sonuçlar cihazdaki kaynak kataloğundan gösteriliyor.':'Bağlantını kontrol et veya daha genel bir besin adı dene.'));
  }finally{clearTimeout(timeout);online.disabled=false;}
 }
 online.onclick=searchOnline;
 // Only the selected public nutrition records are cached; diary and profile data are never sent.
 let remembered=[];try{const saved=JSON.parse(localStorage.getItem('kalori-pusulasi-food-cache')||'[]');remembered=saved.filter(f=>f.source==='Open Food Facts'&&/^off:\d{4,14}$/.test(f.id)&&typeof f.name==='string'&&Number.isFinite(f.per100)&&f.per100>=0&&f.per100<=1000).slice(-100).map(f=>({...f,url:'https://world.openfoodfacts.org/product/'+f.id.slice(4)}));}catch{}
 function refreshCatalog(){
  const unique=new Map(bundled.map(food=>[food.id,food]));
  for(const food of remembered)unique.set(food.id,food);
  catalog=[...unique.values()];
  document.querySelector('#catalog-count').textContent=catalog.length.toLocaleString('tr-TR')+' besin ve ürün cihaz kataloğunda';
 }
 refreshCatalog();
 Promise.allSettled([loadUsdaFoods(),fetch('./packaged-foods.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>d.products.map(productFood).filter(Boolean))]).then(parts=>{
  bundled=parts.flatMap(part=>part.status==='fulfilled'?part.value:[]);
  refreshCatalog();
  if(!selected&&document.activeElement===input)scheduleSearch();if(parts.some(p=>p.status==='rejected'))onError('Besin kataloğunun bir bölümü yüklenemedi. İnternet aramasını kullanabilir veya sayfayı yenileyebilirsin.');
 });
 clear();
 return {
  selectQuick(food){return choose(food,{quick:true});},
  findBarcode(code){
   cancelSearch();closeResults();clear();detail.hidden=true;input.value=code;
   const match=catalog.find(food=>food.code===code&&food.per100!==null);
   if(match)choose(match);
   else if(online.disabled)setStatus('Barkod hazır. Önceki arama bitince İnternette ara’ya dokun.');
   else searchOnline();
  },
  searchLocalFoods(query){return query.trim().length>=2?searchFoods(catalog,query,12).filter(food=>food.per100!==null):[];},
  getSelected(){return selected;},remember(){if(selected?.source==='Open Food Facts'){remembered=[...remembered.filter(f=>f.id!==selected.id),selected].slice(-100);refreshCatalog();try{localStorage.setItem('kalori-pusulasi-food-cache',JSON.stringify(remembered));}catch{}}},reset(){cancelSearch();closeResults();clear();detail.hidden=true;results.replaceChildren();setStatus('Yeni besin için ad veya barkod yaz.');}};
}
