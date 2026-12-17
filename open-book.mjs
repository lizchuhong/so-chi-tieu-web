import {start} from './device.mjs?r=ebff569f1788cda3f157';
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
void start();
