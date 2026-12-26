// Local PCM capture only. No playback, storage, network or encoder. Hard frame cap.
class RecordMicCapture extends AudioWorkletProcessor {
  constructor(options){super();const n=Number(options?.processorOptions?.frames);this.limit=Number.isSafeInteger(n)&&n>0&&n<=30*192000?n:0;this.count=0;this.offset=0;this.chunk=new Float32Array(2048);this.done=false;}
  flush(){if(!this.offset)return;const payload=this.offset===this.chunk.length?this.chunk:this.chunk.slice(0,this.offset);this.port.postMessage({kind:'pcm',pcm:payload.buffer,frames:payload.length},[payload.buffer]);this.chunk=new Float32Array(2048);this.offset=0;}
  process(inputs,outputs){
    for(const bus of outputs)for(const channel of bus)channel.fill(0); // Always silent output.
    if(this.done||!this.limit)return false;
    const channels=inputs[0];if(!channels?.length||!channels[0]?.length)return true;
    for(let i=0;i<channels[0].length&&this.count<this.limit;i++){
      let v=0;for(let c of channels)v+=(Number.isFinite(c[i])?c[i]:0);
      this.chunk[this.offset++]=Math.max(-1,Math.min(1,v/channels.length));this.count++;
      if(this.offset===this.chunk.length)this.flush();
    }
    if(this.count>=this.limit){this.flush();this.done=true;this.port.postMessage({kind:'done',frames:this.count});return false;}
    return true;
  }
}
registerProcessor('cc-record-mic-capture',RecordMicCapture);
