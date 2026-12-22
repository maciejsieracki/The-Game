// PRZED: odtworzenie licznika z run-gpu3d-proba.mjs:68 na zamrożonym __TAURI__.core (bundle.global.js tauri 2.11.5: Object.freeze)
let real=0; const core=Object.freeze({invoke:(c,a)=>{real++;return Promise.resolve(null)}});
const window={__TAURI__:{core}}; window.__gi={ok:0,err:[]};
(function(){const c=window.__TAURI__.core,o=c.invoke.bind(c);c.invoke=function(cmd,a){const p=o(cmd,a);if(cmd==='gpu3d_input'){p.then(()=>window.__gi.ok++)}return p};})();
for(let i=0;i<5;i++) window.__TAURI__.core.invoke('gpu3d_input',{input:{kind:'mouseUp'}});
setTimeout(()=>console.log(JSON.stringify({realCalls:real,harnessOk:window.__gi.ok,wrapped:window.__TAURI__.core.invoke!==core.invoke?'tak':'nie'})),10);
