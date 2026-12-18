// All model data stays local. Each inference transfers a single ImageBitmap.
function visionThread(){
  let model;
  async function bytes(encoded){
    const raw=atob(encoded),src=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)src[i]=raw.charCodeAt(i);
    return new Uint8Array(await new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  const url=(b,type='application/javascript')=>URL.createObjectURL(new Blob([b],{type}));
  self.onmessage=async({data:d})=>{
    try{
      if(d.assets){
        const a=d.assets;
        self.exports={};
        const [lib,loader,wasm,task]=await Promise.all([a.lib,a.loader,a.wasm,a.model].map(bytes));
        importScripts(url(lib));
        const set={wasmLoaderPath:url(loader), wasmBinaryPath:url(wasm,'application/wasm')};
        model=await self.exports.HandLandmarker.createFromOptions(set,{
          baseOptions:{modelAssetBuffer:task,delegate:d.device},
          runningMode:d.mode,numHands:2,minHandDetectionConfidence:0.5,
          minHandPresenceConfidence:0.5,minTrackingConfidence:0.5});
        postMessage({ready:true});return;
      }
      const start=performance.now();
      const r=d.image?model.detect(d.bitmap):model.detectForVideo(d.bitmap,d.t);
      const ms=performance.now()-start;
      const hands=r.landmarks.map((points,i)=>({points,world:r.worldLandmarks[i],
        side:r.handedness[i][0].categoryName,score:r.handedness[i][0].score}));
      postMessage({hands,ms,t:d.t});
    }catch(e){postMessage({error:e.message||String(e)})}
    finally{d.bitmap?.close()}
  };
}
class Detector{
  constructor(device='CPU',mode='VIDEO'){
    this.image=mode==='IMAGE';
    const url=URL.createObjectURL(new Blob(['('+visionThread.toString()+')()'],{type:'application/javascript'}));
    this.worker=new Worker(url);
    URL.revokeObjectURL(url);
    this.worker.onmessage=({data})=>data.error?this.fail(new Error(data.error)):this.done(data);
    this.worker.onerror=e=>this.fail(new Error(e.message||'浏览器无法加载推理线程'));
    this.ready=this.send({device,mode,assets:JSON.parse(document.getElementById('bundle').textContent)});
  }
  send(msg,transfers=[]){
    return new Promise((resolve,reject)=>{
      if(this.pending||this.closed){reject(Error('推理线程忙或已关闭'));return}
      this.pending=true;
      const timer=setTimeout(()=>this.fail(Error('推理超时')),20000);
      const end=()=>{this.pending=false;clearTimeout(timer)};
      this.done=data=>{end();resolve(data)};
      this.fail=e=>{end();reject(e)};
      this.worker.postMessage(msg,transfers);
    });
  }
  detect(bitmap,t){return this.send({bitmap,t,image:this.image},[bitmap])}
  close(){this.closed=true;this.worker.terminate();if(this.pending)this.fail(Error('推理结束'))}
}
