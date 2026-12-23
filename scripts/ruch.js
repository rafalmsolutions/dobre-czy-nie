/* Ikonka półki przelatuje z kafla na stronę półki i z powrotem. Bez obsługi w przeglądarce: zwykłe przejście. */
(()=>{const N='polka',S='.tw a,.twelve a',A=u=>String(u||'').split(/[?#]/)[0],set=(el,v)=>{if(el)el.style.viewTransitionName=v},own=()=>document.querySelector('.hi');
const cicho=v=>v&&['ready','finished','updateCallbackDone'].forEach(k=>v[k]&&v[k].catch(()=>{}));
['pageswap','pagereveal'].forEach(t=>addEventListener(t,e=>cicho(e.viewTransition)));
const stop=()=>{const x=document.createElement('style');x.textContent='@view-transition{navigation:none}';document.head.append(x);void document.documentElement.offsetWidth};if(/^#\//.test(location.hash)){stop();return}addEventListener('hashchange',()=>{if(/^#\//.test(location.hash))stop()});addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.target&&/\/app\/([?#]|$)/.test(a.href))stop()},true);
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest(S);if(a&&!e.ctrlKey&&!e.metaKey){set(own(),'none');set(a.firstElementChild,N)}});
addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll(S).forEach(a=>set(a.firstElementChild,''))});
addEventListener('pagereveal',e=>{if(!e.viewTransition||!self.navigation||!navigation.activation||!navigation.activation.from)return;const f=A(navigation.activation.from.url),a=[...document.querySelectorAll(S)].find(x=>A(x.href)===f);if(own()&&!a){set(own(),N)}else if(a&&!own()){set(a.firstElementChild,N)}else if(own()&&a){set(own(),N)}const po=()=>{if(a)set(a.firstElementChild,'')};e.viewTransition.finished.then(po,po)})})();
