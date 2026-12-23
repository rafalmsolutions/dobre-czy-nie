/* Ikonka półki przelatuje z kafla na stronę półki i z powrotem. Bez obsługi w przeglądarce: zwykłe przejście. */
(()=>{const N='polka',S='.tw a,.twelve a',A=u=>String(u||'').split(/[?#]/)[0],set=(el,v)=>{if(el)el.style.viewTransitionName=v},own=()=>document.querySelector('.hi');
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest(S);if(a&&!e.ctrlKey&&!e.metaKey){set(own(),'none');set(a.firstElementChild,N)}});
addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll(S).forEach(a=>set(a.firstElementChild,''))});
addEventListener('pagereveal',e=>{if(!e.viewTransition||!self.navigation||!navigation.activation||!navigation.activation.from)return;const f=A(navigation.activation.from.url),a=[...document.querySelectorAll(S)].find(x=>A(x.href)===f);if(own()&&!a){set(own(),N)}else if(a&&!own()){set(a.firstElementChild,N)}else if(own()&&a){set(own(),N)}e.viewTransition.finished.finally(()=>{if(a)set(a.firstElementChild,'')})})})();
