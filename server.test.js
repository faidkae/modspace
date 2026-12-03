import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
const metadata={name:'Tes <script>',version:'1.0',category:'Game',description:'Aplikasi tes',features:'Fitur tes',filename:'tes.apk'};
const headers={Authorization:'Bearer test-key','X-App-Metadata':encodeURIComponent(JSON.stringify(metadata))};
async function start(data){
 const child=spawn(process.execPath,['server.js'],{cwd:import.meta.dirname,env:{...process.env,PORT:'0',ADMIN_TOKEN:'test-key',DATA_DIR:data},stdio:['ignore','pipe','pipe']});
 let output='';
 const url=await new Promise((resolve,reject)=>{child.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(match)resolve(match[0]);});child.on('error',reject);child.on('exit',code=>reject(Error(`Server exit ${code}`)));});
 return {url,async stop(){if(child.exitCode!==null||child.signalCode!==null)return;const exit=once(child,'exit');child.kill();await exit;}};
}
test('upload protection, validation, downloads and persistence',async()=>{
 const data=await mkdtemp(path.join(tmpdir(),'modspace-test-'));let server;
 try {
  server=await start(data);let base=server.url;
  assert.equal((await fetch(base)).status,200);
  for(const asset of ['/styles.css','/app.js'])assert.equal((await fetch(base+asset)).status,200);
  assert.deepEqual(await (await fetch(base+'/api/apps')).json(),[]);
  assert.equal((await fetch(base+'/api/apps',{method:'POST',body:'bad'})).status,401);
  assert.equal((await fetch(base+'/api/apps',{method:'POST',headers,body:'bad archive'})).status,400);
  assert.deepEqual(await readdir(path.join(data,'files')),[]);
  const payload=Buffer.from('504b030474657374','hex');
  const uploaded=await fetch(base+'/api/apps',{method:'POST',headers,body:payload});assert.equal(uploaded.status,201);const app=await uploaded.json();assert.equal(app.name,metadata.name);
  const download=await fetch(base+'/download/'+app.id);assert.equal(download.status,200);assert.match(download.headers.get('content-disposition'),/attachment/);assert.deepEqual(Buffer.from(await download.arrayBuffer()),payload);
  assert.equal((await (await fetch(base+'/api/apps')).json())[0].downloads,1);
  assert.equal((await fetch(base+'/data/admin-key.txt')).status,404);
  const invalid={...headers,'X-App-Metadata':encodeURIComponent(JSON.stringify({...metadata,filename:'bad.html'}))};
  assert.equal((await fetch(base+'/api/apps',{method:'POST',headers:invalid,body:payload})).status,400);
  await server.stop();server=await start(data);base=server.url;
  const list=await (await fetch(base+'/api/apps')).json();assert.equal(list.length,1);assert.equal(list[0].id,app.id);assert.equal(list[0].downloads,1);
 }finally{if(server)await server.stop();await rm(data,{recursive:true,force:true});}
});
