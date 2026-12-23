/* 1. Ikonka półki przelatuje z kafla na stronę półki i z powrotem. Bez obsługi w przeglądarce: zwykłe przejście.
   2. Wejścia części strony: startują, gdy część wejdzie na ekran, i trwają swój czas. Liczby się naliczają, klocki składu dochodzą po jednym.
   Czeka (jest niewidoczne) tylko to, co leży pod ekranem; gdy obserwator nie zadziała, po 2 s pokazujemy wszystko.
   Czas liczymy od pierwszej narysowanej klatki: strona otwarta w karcie w tle też zagra, gdy ktoś na nią przejdzie. */
(()=>{const N='polka',S='.tw a,.twelve a',A=u=>String(u||'').split(/[?#]/)[0],set=(el,v)=>{if(el)el.style.viewTransitionName=v},own=()=>document.querySelector('.hi');
const cicho=v=>v&&['ready','finished','updateCallbackDone'].forEach(k=>v[k]&&v[k].catch(()=>{}));
['pageswap','pagereveal'].forEach(t=>addEventListener(t,e=>cicho(e.viewTransition)));
const stop=()=>{const x=document.createElement('style');x.textContent='@view-transition{navigation:none}';document.head.append(x);void document.documentElement.offsetWidth};if(/^#\//.test(location.hash)){stop();return}addEventListener('hashchange',()=>{if(/^#\//.test(location.hash))stop()});addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.target&&/\/app\/([?#]|$)/.test(a.href))stop()},true);
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest(S);if(a&&!e.ctrlKey&&!e.metaKey){set(own(),'none');set(a.firstElementChild,N)}});
addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll(S).forEach(a=>set(a.firstElementChild,''))});
addEventListener('pagereveal',e=>{if(!e.viewTransition||!self.navigation||!navigation.activation||!navigation.activation.from)return;const f=A(navigation.activation.from.url),a=[...document.querySelectorAll(S)].find(x=>A(x.href)===f);if(own()&&!a){set(own(),N)}else if(a&&!own()){set(a.firstElementChild,N)}else if(own()&&a){set(own(),N)}const po=()=>{if(a)set(a.firstElementChild,'')};e.viewTransition.finished.then(po,po)})})();
(()=>{if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if(nav&&nav.type==='back_forward')return;
const S='[data-r]:not(.mark),.faq>div>details,.sec>h2,.gr>h2,.p,.tw>a,.rs>li,.sk-a,.sk li,.vd>div,.ti>div,.kr>li,.uw,.qa>details,.plist>li,.tbl,.cta,.mark>span,.end>b';
const licz=(t,d,ms)=>{const m=t.data.match(/^(\s*)(\d+)(.*)$/s);if(!m||+m[2]<2)return;const cel=+m[2],k=m[3],start=performance.now()+d;t.data=m[1]+'0'+k;const krok=n=>{const x=Math.min(1,Math.max(0,(n-start)/ms));t.data=m[1]+Math.round(cel*(1-Math.pow(1-x,3)))+k;if(x<1)requestAnimationFrame(krok);else t.data=m[1]+m[2]+k};requestAnimationFrame(krok)};
const tekst=e=>{const b=e.querySelector(':scope>b,:scope>div>b');return b&&b.firstChild&&b.firstChild.nodeType===3?b.firstChild:null};
const graj=(e,i)=>{const d=Math.min(i,9)*(e.parentNode.className==='vd'?140:85);e.style.setProperty('--d',d+'ms');e.classList.remove('r-w');e.classList.add('r-g');
if(e.matches('.sk-a,.vd>div,.ti>div')){const t=tekst(e);if(t)licz(t,d+100,1000)}
if(e.matches('.sk li')){const n=e.querySelector('.sk-n'),ile=+n.textContent;if(ile>1){n.textContent='1';for(let j=1;j<ile;j++)setTimeout(()=>{n.textContent=j+1},d+330+j*95)}}};
const start=()=>{const l=[...document.querySelectorAll(S)].filter(e=>e.getBoundingClientRect().top>innerHeight*.92);if(!l.length)return;let zyje=false;const pokaz=()=>l.forEach(e=>e.classList.remove('r-w'));
const io=new IntersectionObserver(es=>{zyje=true;let i=0;es.forEach(x=>{const e=x.target;if(x.isIntersecting){io.unobserve(e);graj(e,i++)}else if(x.boundingClientRect.bottom<0){io.unobserve(e);e.classList.remove('r-w')}})},{rootMargin:'0px 0px -9% 0px',threshold:.12});
l.forEach(e=>{e.classList.add('r-w');io.observe(e)});const f=requestAnimationFrame;f(()=>f(()=>setTimeout(()=>{if(!zyje){io.disconnect();pokaz()}},2000)));addEventListener('beforeprint',pokaz)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start()})();
