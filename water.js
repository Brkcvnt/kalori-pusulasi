import {dateKey} from './core.js';
import {validDate} from './planner.js?v=15';

export function validateWater(water){
 if(!water || typeof water!=='object' || Array.isArray(water))throw Error('Su kayıtları geçersiz.');
 for(const [date,amount] of Object.entries(water)){
  if(!validDate(date)||!Number.isInteger(amount)||amount<0||amount>20000)throw Error('Su kaydı geçersiz.');
 }
 return water;
}

export function setupWaterReminder(hasWater,notify){
 const form=document.querySelector('#water-reminder-form'), info=document.querySelector('#water-reminder-status');
 const native=window.AndroidBackup?.setWaterReminderTime?window.AndroidBackup:null;
 const key='kalori-water-reminder-v1',sentKey=key+'-sent';
 let time=native?.getWaterReminderTime()||'';
 try{if(!native)time=localStorage.getItem(key)||'';}catch{}
 if(time)form.elements.time.value=time;
 document.querySelector('#water-reminder-help').textContent=native
  ? 'Seçtiğin saatte o gün henüz su kaydı yoksa bildirim gönderilir. Pil tasarrufu bildirimi geciktirebilir.'
  : 'Tarayıcı açıkken, o gün henüz su kaydı yoksa hatırlatır. Kapalıyken hatırlatma için Android uygulamasını kullan.';
 function show(){info.textContent=time?'Hatırlatıcı açık · '+time:'Hatırlatıcı kapalı.';}
 function update(){
  if(native){native.updateWaterReminder(dateKey(),hasWater());return;}
  if(!time||hasWater()||document.hidden)return;
  try{if(localStorage.getItem(sentKey)===dateKey())return;}catch{return;}
  const now=new Date(), current=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  if(current<time)return;
  try{localStorage.setItem(sentKey,dateKey());}catch{return;}
  notify('Bugün henüz su kaydetmedin.');
  if('Notification'in window&&'serviceWorker'in navigator&&Notification.permission==='granted'){
   navigator.serviceWorker.ready.then(registration=>registration.showNotification('Su içmeyi hatırla',{
    body:'Bugün henüz su kaydetmedin.',tag:'kalori-water-reminder'
   })).catch(()=>{});
  }
 }
 form.onsubmit=async event=>{
  event.preventDefault();const next=form.elements.time.value;
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(next))return;
  if(native){native.updateWaterReminder(dateKey(),hasWater());native.setWaterReminderTime(next);info.textContent='Hatırlatma saati · '+next+'. Android bildirim izni gerektirir.';return;}
  if('Notification'in window&&Notification.permission==='default'){try{await Notification.requestPermission();}catch{}}
  time=next;try{localStorage.setItem(key,time);}catch{info.textContent='Hatırlatıcı kaydedilemedi.';return;}
  show();update();
 };
 document.querySelector('#water-reminder-off').onclick=()=>{
  if(native)native.setWaterReminderTime('');else try{localStorage.removeItem(key);}catch{}
  time='';show();
 };
 window.addEventListener('kalori-water-reminder-change',()=>{time=native?.getWaterReminderTime()||'';show();});
 show();if(!native){setInterval(update,30000);document.addEventListener('visibilitychange',update);}update();return update;
}
