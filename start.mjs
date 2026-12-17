import {start} from './device.mjs?r=f66340658be19b560e30';
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
void start();
