import {bakeGroundPixels} from './nature-ground-kernel.mjs';
self.onmessage=({data})=>{try{const start=performance.now(),result=bakeGroundPixels({...data,rgba:new Uint8ClampedArray(data.rgba)});self.postMessage({ok:true,rgba:result.buffer,workerMs:performance.now()-start},[result.buffer]);}catch(e){self.postMessage({ok:false,error:String(e.message||e)})}};
