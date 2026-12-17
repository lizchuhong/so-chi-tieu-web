import {start} from './device.mjs?r=bf996c779779f445f63e';
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
void start();
