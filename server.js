const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const html=fs.readFileSync(path.join(__dirname,'index.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(html)});
const wss=new WebSocketServer({server:srv,maxPayload:4096});
const rooms=new Map();let n=0;
wss.on('connection',(ws,req)=>{
 const key=(new URL(req.url,'http://x').searchParams.get('room')||'main').slice(0,32);
 if(!rooms.has(key))rooms.set(key,new Map());const room=rooms.get(key);
 if(room.size>=8){ws.close();return}
 const id='p'+(++n).toString(36);const me={ws,p:{}};
 const peers={};for(const [k,v] of room)peers[k]=v.p;room.set(id,me);
 ws.send(JSON.stringify({t:'hello',id,peers}));
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}if(m.t!=='p'||!m.p||typeof m.p!=='object')return;me.p=m.p;
  const s=JSON.stringify({t:'s',id,p:m.p});for(const [k,v] of room)if(k!==id&&v.ws.readyState===1)v.ws.send(s)});
 ws.on('close',()=>{room.delete(id);if(!room.size)rooms.delete(key);const s=JSON.stringify({t:'l',id});for(const v of room.values())if(v.ws.readyState===1)v.ws.send(s)});
 ws.on('error',()=>{});
});
setInterval(()=>wss.clients.forEach(c=>c.ping()),25000);
srv.listen(process.env.PORT||3000,()=>console.log('PERIMETR on port '+(process.env.PORT||3000)));
