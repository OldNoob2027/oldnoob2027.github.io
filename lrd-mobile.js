/* lrd-mobile.js — мобильный патч для «Последний рабочий день».
   Подключать ОДНОЙ строкой в самом низу body, ПОСЛЕ lrd-override.js:
   <script src="lrd-mobile.js"></script>
   Ничего не переписывает: графика, тексты, логика, сохранения — ваши.
   На компьютере патч сам отключается и не меняет вообще ничего.
   Отключить на телефоне: в консоли lrdMobileFix.off() (включить: lrdMobileFix.on()). */
(function(){
'use strict';
try{ if(localStorage.getItem('lrdMobileFix')==='off')return; }catch(e){}
var coarse=false,narrow=false;
try{
  coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  narrow=!!(window.matchMedia&&matchMedia('(max-width:820px)').matches);
}catch(e){}
if(!coarse&&!narrow)return; /* десктоп не трогаем вообще */

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function $(id){return document.getElementById(id);}
function dlgOpen(){var d=$('dlg');return !!d&&getComputedStyle(d).display!=='none';}
function stageBusy(){var st=$('stage');return dlgOpen()||(st&&st.classList.contains('dialoguing'));}

function currentHotspots(){
  try{
    if(typeof SCENES!=='undefined'&&typeof S!=='undefined'&&S&&SCENES[S.loc]){
      var r=SCENES[S.loc]();
      if(r&&r.hs&&r.hs.length)return r.hs;
    }
  }catch(e){}
  var out=[],nodes=document.querySelectorAll('#scene .hs');
  for(var i=0;i<nodes.length;i++){
    var g=nodes[i],id=g.getAttribute('data-id')||g.id||('hs'+i);
    var t=g.querySelector('title');
    out.push({id:id,l:t?t.textContent:('Объект '+(i+1))});
  }
  return out;
}

function fireHotspot(id){
  try{
    if(dlgOpen())return;
    var nodes=document.querySelectorAll('#scene .hs'),target=null,i,g;
    for(i=0;i<nodes.length;i++){
      g=nodes[i];
      if((g.getAttribute('data-id')||g.id)===id){target=g;break;}
    }
    if(!target){
      var hs=currentHotspots(),h=null;
      for(i=0;i<hs.length;i++)if(hs[i].id===id){h=hs[i];break;}
      if(h&&h.x!=null){
        for(i=0;i<nodes.length;i++){
          var r=nodes[i].querySelector('rect.hit')||nodes[i].querySelector('rect');
          if(r&&parseFloat(r.getAttribute('x'))===h.x&&parseFloat(r.getAttribute('y'))===h.y){target=nodes[i];break;}
        }
      }
    }
    if(target){
      var el=target.querySelector('rect.hit')||target,ev;
      try{ev=new MouseEvent('click',{bubbles:true,cancelable:true,view:window});}
      catch(e){ev=document.createEvent('MouseEvents');ev.initMouseEvent('click',true,true,window,0,0,0,0,0,false,false,false,false,0,null);}
      el.dispatchEvent(ev);
      return;
    }
    if(typeof HOTSPOTS!=='undefined'&&typeof HOTSPOTS[id]==='function')HOTSPOTS[id]();
  }catch(e){}
}

function fallbackList(hs,locName){
  var ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;z-index:300;background:rgba(10,14,22,.78);display:flex;align-items:center;justify-content:center;padding:12px;';
  var box=document.createElement('div');
  box.style.cssText='background:#f1e7d0;color:#241f1c;border:4px solid #241f1c;border-radius:8px;max-height:86vh;overflow-y:auto;width:min(96vw,560px);padding:14px;';
  var h=document.createElement('div');
  h.style.cssText='font-weight:900;margin-bottom:10px;font-family:Arial Black,Arial,sans-serif;';
  h.textContent='Объекты · '+locName;
  box.appendChild(h);
  hs.forEach(function(o){
    var b=document.createElement('button');
    b.type='button';b.className='btn';
    b.style.cssText='display:block;width:100%;text-align:left;margin-bottom:8px;min-height:48px;';
    b.textContent=o.l||o.id;
    b.onclick=function(){if(ov.parentNode)ov.parentNode.removeChild(ov);setTimeout(function(){fireHotspot(o.id);},60);};
    box.appendChild(b);
  });
  var x=document.createElement('button');
  x.type='button';x.className='btn red';x.style.cssText='display:block;width:100%;min-height:48px;';
  x.textContent='Закрыть';
  x.onclick=function(){if(ov.parentNode)ov.parentNode.removeChild(ov);};
  box.appendChild(x);
  ov.appendChild(box);
  ov.addEventListener('click',function(e){if(e.target===ov&&ov.parentNode)ov.parentNode.removeChild(ov);});
  document.body.appendChild(ov);
}

function openObjects(){
  if(stageBusy()){if(typeof toast==='function')toast('Сначала завершите текущий разговор.','warn');return;}
  var hs=currentHotspots();
  if(!hs.length){if(typeof toast==='function')toast('Здесь пока нечего осматривать.','info');return;}
  var locName='Локация';
  try{locName=LOCS[S.loc].n;}catch(e){}
  if(typeof openModal==='function'){
    var html='<p class="muted" style="margin-bottom:10px">Те же объекты, что на сцене. Нажатие равносильно клику по объекту.</p>';
    for(var i=0;i<hs.length;i++){
      html+='<button class="btn" type="button" data-lrdobj="'+esc(hs[i].id)+'" style="display:block;width:100%;text-align:left;margin-bottom:8px;min-height:48px">'+esc(hs[i].l||hs[i].id)+'</button>';
    }
    openModal(html,{title:'Объекты · '+locName});
    var btns=document.querySelectorAll('[data-lrdobj]');
    for(var j=0;j<btns.length;j++){
      btns[j].onclick=function(){
        var id=this.getAttribute('data-lrdobj');
        if(typeof closeModal==='function')closeModal();
        setTimeout(function(){fireHotspot(id);},60);
      };
    }
  }else{
    fallbackList(hs,locName);
  }
}

function init(){
 try{
  var de=document.documentElement;
  de.classList.add('lrd-mobile');
  if(coarse)de.classList.add('lrd-touch');

  var vp=document.querySelector('meta[name="viewport"]');
  if(vp)vp.setAttribute('content','width=device-width, initial-scale=1, viewport-fit=cover');

  var css=[
  'html.lrd-mobile body{overscroll-behavior:none;-webkit-tap-highlight-color:transparent;}',
  'html.lrd-mobile *{touch-action:manipulation;}',
  'html.lrd-mobile #app{height:100%;height:100dvh;}',
  'html.lrd-mobile #topbar{flex:0 0 auto;height:auto;min-height:52px;flex-wrap:wrap;row-gap:6px;padding:6px 8px;}',
  'html.lrd-mobile #topbar .loc{font-size:14px;}',
  'html.lrd-mobile #topbar .clock{font-size:14px;padding:6px 9px;}',
  'html.lrd-mobile #deadline{font-size:12px;padding:6px 9px;}',
  'html.lrd-mobile .tbtn{min-height:40px;font-size:13.5px;padding:8px 12px;}',
  'html.lrd-mobile #stagewrap{padding:6px;}',
  'html.lrd-mobile #stage{width:min(100%,calc((100vh - 120px)*16/9));width:min(100%,calc((100dvh - 120px)*16/9));box-shadow:0 0 0 2px var(--teal-l),4px 5px 0 rgba(0,0,0,.5);}',
  '@media (orientation:portrait){html.lrd-mobile #stagewrap{align-items:flex-start;}}',
  'html.lrd-touch .hs rect.hit{stroke-width:30;}',
  'html.lrd-touch #tip{display:none!important;}',
  '@media (hover:none){html.lrd-mobile .hs:hover rect.hit{stroke:transparent;fill:transparent;}}',
  'html.lrd-mobile #dlg{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:95;max-height:70vh;max-height:70dvh;overflow-y:auto;border-radius:14px 14px 0 0;border-width:3px 3px 0;box-shadow:0 -12px 40px rgba(0,0,0,.65);}',
  'html.lrd-mobile #dlg .inner{padding:12px 14px 8px;gap:10px;}',
  'html.lrd-mobile #dlg .port{display:block;flex:0 0 56px;width:56px;height:56px;}',
  'html.lrd-mobile #dlg .who{font-size:13px;margin-bottom:2px;}',
  'html.lrd-mobile #dlg .txt{font-size:16px;line-height:1.5;max-height:30vh;max-height:30dvh;padding-right:2px;}',
  'html.lrd-mobile #dlg .choices{display:flex;flex-direction:column;flex-wrap:nowrap;gap:8px;padding:4px 14px calc(14px + env(safe-area-inset-bottom));}',
  'html.lrd-mobile #dlg .choices .btn{flex:1 1 auto;width:100%;min-height:50px;font-size:15.5px;padding:12px 14px;text-align:left;box-shadow:3px 3px 0 var(--ink);}',
  'html.lrd-mobile #dlg .hintkey{display:none;}',
  '@media (max-height:480px){html.lrd-mobile #dlg{max-height:92vh;max-height:92dvh;}html.lrd-mobile #dlg .txt{max-height:22vh;max-height:22dvh;}html.lrd-mobile #dlg .port{flex-basis:44px;width:44px;height:44px;}html.lrd-mobile #dlg .choices .btn{min-height:44px;}}',
  'html.lrd-mobile .btn{min-height:48px;}',
  'html.lrd-mobile .btn.small{min-height:44px;font-size:14px;padding:9px 12px;}',
  'html.lrd-mobile .modal{width:min(96vw,860px);max-height:92vh;max-height:92dvh;}',
  'html.lrd-mobile .modal .mbody{padding:14px 14px calc(16px + env(safe-area-inset-bottom));font-size:15px;}',
  'html.lrd-mobile .modal .mhead h3{font-size:15px;}',
  'html.lrd-mobile .mx{width:42px;height:42px;font-size:17px;}',
  'html.lrd-mobile .tab{min-height:42px;font-size:13.5px;padding:9px 12px;}',
  'html.lrd-mobile .card p{font-size:14px;}',
  'html.lrd-mobile .invitem{padding:12px 8px;}',
  'html.lrd-mobile .invitem .nm{font-size:13px;}',
  'html.lrd-mobile .doc .fld{padding:10px 8px;font-size:14.5px;}',
  'html.lrd-mobile .decidebar .btn{min-height:52px;font-size:15px;}',
  'html.lrd-mobile .finaleopt{min-height:56px;font-size:15px;}',
  'html.lrd-mobile .finaleopt small{font-size:12.5px;}',
  'html.lrd-mobile .cwin{width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;border-width:0;}',
  'html.lrd-mobile .cmain{flex-direction:column;}',
  'html.lrd-mobile .cside{flex:0 0 auto;flex-direction:row;flex-wrap:wrap;gap:6px;border-right:none;border-bottom:3px solid var(--ink);max-height:30vh;max-height:30dvh;padding:8px;}',
  'html.lrd-mobile .cside>div{display:none;}',
  'html.lrd-mobile .cicon{flex:1 1 46%;min-height:44px;font-size:12.5px;padding:8px;}',
  'html.lrd-mobile .cbody{font-size:14.5px;padding:12px 12px calc(16px + env(safe-area-inset-bottom));}',
  'html.lrd-mobile .cbody .cbtn{min-height:44px;font-size:14px;padding:10px 14px;margin:4px 6px 4px 0;}',
  'html.lrd-mobile .cbody input,html.lrd-mobile .cbody select{font-size:16px;min-height:42px;}',
  'html.lrd-mobile .chebbar{flex-wrap:wrap;}',
  'html.lrd-mobile .chebbar button{min-height:40px;font-size:13px;padding:8px 12px;}',
  'html.lrd-mobile .chebbar .addr{font-size:12px;min-width:120px;}',
  'html.lrd-mobile .chebpage{padding:12px 12px 24px;font-size:14.5px;}',
  'html.lrd-mobile .chebpage .site{padding:12px 14px;font-size:13.5px;}',
  'html.lrd-mobile .chebpage .site small{max-width:240px;}',
  'html.lrd-mobile .chebpage button.act{min-height:44px;font-size:14px;padding:10px 14px;}',
  'html.lrd-mobile .chebpage .lnk{display:inline-block;padding:6px 2px;}',
  'html.lrd-mobile .anfmsg{font-size:14px;}',
  'html.lrd-mobile .anfin input{font-size:16px;min-height:44px;}',
  'html.lrd-mobile .anfchips button{min-height:40px;font-size:13px;padding:8px 12px;}',
  'html.lrd-mobile .anflog{max-height:none;}',
  'html.lrd-mobile #ending .etext{max-height:44vh;max-height:44dvh;}',
  'html.lrd-mobile #ending .ebtns .btn{min-height:50px;}',
  'html.lrd-mobile #menu .mbtns{width:min(92vw,380px);}',
  'html.lrd-mobile #menu .mbtns .btn{min-height:54px;}',
  'html.lrd-mobile .setrow{flex-wrap:wrap;gap:8px;}',
  'html.lrd-mobile .setrow label{flex:1 1 100%;font-size:14px;}',
  'html.lrd-mobile #toasts{left:8px;right:8px;max-width:none;}',
  'html.lrd-mobile .toast{font-size:13.5px;}'
  ].join('\n');
  var st=document.createElement('style');
  st.id='lrd-mobile-fix';st.textContent=css;
  document.head.appendChild(st);

  var toasts=$('toasts'),tb=$('topbar');
  function placeToasts(){try{if(toasts&&tb)toasts.style.top=(tb.getBoundingClientRect().bottom+8)+'px';}catch(e){}}
  placeToasts();
  window.addEventListener('resize',placeToasts);
  window.addEventListener('orientationchange',function(){setTimeout(placeToasts,250);});
  if(window.ResizeObserver&&tb){try{new ResizeObserver(placeToasts).observe(tb);}catch(e){}}

  var dlg=$('dlg');
  if(dlg&&window.MutationObserver){
    var was=false;
    try{
      new MutationObserver(function(){
        var open=getComputedStyle(dlg).display!=='none';
        if(open&&!was){
          var t=dlg.querySelector('.txt');if(t)t.scrollTop=0;
          var c=dlg.querySelector('.choices');if(c)c.scrollTop=0;
          dlg.scrollTop=0;
          placeToasts();
        }
        was=open;
      }).observe(dlg,{attributes:true,attributeFilter:['style','class']});
    }catch(e){}
  }

  if(tb&&!$('lrd-objs')){
    var b=document.createElement('button');
    b.type='button';b.className='tbtn';b.id='lrd-objs';
    b.textContent='🔍 Объекты';
    b.addEventListener('click',function(){try{openObjects();}catch(e){}});
    tb.appendChild(b);
    placeToasts();
  }

  window.lrdMobileFix={version:1,
    off:function(){try{localStorage.setItem('lrdMobileFix','off');}catch(e){}location.reload();},
    on:function(){try{localStorage.removeItem('lrdMobileFix');}catch(e){}location.reload();}};
 }catch(e){/* патч не имеет права ломать игру */}
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();