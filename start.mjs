import {start} from './device.mjs?r=250580d1b3d68ace0363';
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
void start();
