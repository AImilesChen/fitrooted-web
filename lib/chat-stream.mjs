// Never stream unverified model text. Emit progress, then checked answer chunks.
export function checkedChatStream(work){
 const encoder=new TextEncoder();let closed=false;
 const stream=new ReadableStream({
  async start(controller){
   const emit=(event,data)=>{if(!closed)controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));};
   const pulse=setInterval(()=>emit('progress',{stage:'checking_sources'}),10000);
   try{
    emit('progress',{stage:'checking_sources'});
    const response=await work(),data=await response.json();
    if(!response.ok){emit('failure',{...data,status:response.status});return;}
    const words=data.answer.match(/.{1,120}(?:\s|$)|.{1,120}/gs)||[];
    for(const text of words)emit('text',{text});
    emit('complete',data);
   }catch{emit('failure',{code:'CONNECTION_INTERRUPTED',status:503,message:'Retry the same request to check its result.'});}
   finally{clearInterval(pulse);if(!closed){closed=true;controller.close();}}
  },cancel(){closed=true;}
 });
 return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Content-Type-Options':'nosniff'}});
}
export async function readChatStream(response,onText=()=>{}){
 if(!response.headers.get('content-type')?.includes('text/event-stream'))return {ok:response.ok,status:response.status,data:await response.json()};
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result;
 try{while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let boundary;while((boundary=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,boundary);buffer=buffer.slice(boundary+2);const type=frame.match(/^event: (.+)$/m)?.[1],payload=frame.match(/^data: (.+)$/m)?.[1];if(!payload)continue;const data=JSON.parse(payload);if(type==='text')onText(data.text);if(type==='complete')result={ok:true,status:200,data};if(type==='failure')result={ok:false,status:data.status||503,data};}}}finally{reader.releaseLock();}
 if(!result)throw new TypeError('Incomplete stream');return result;
}
