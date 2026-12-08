const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function load(file, mocks) {
 const m={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 new Function('require','module','exports',code)(name=>{if(!(name in mocks))throw new Error(name);return mocks[name];},m,m.exports);
 return m.exports;
}
for (const platform of ['ios', 'android']) test(`${platform}: image create/edit sends parseable multipart content through authenticated API client`,async()=>{
 const oldUrl=process.env.EXPO_PUBLIC_API_URL;const oldFetch=global.fetch;
 process.env.EXPO_PUBLIC_API_URL='https://test.invalid/api';
 const requests=[];
 const transport=async(url,options)=>{
  const request=new Request(url,options);
  assert.equal(request.headers.get('authorization'),'Bearer test-session');
  const multipart=request.headers.get('content-type')?.startsWith('multipart/form-data; boundary=');
  const body=multipart?await request.formData():await request.json();
  requests.push({url,options,body,multipart});
  return new Response(JSON.stringify({status:'success',data:{_id:'test-reply'}}),{status:200});
 };
 const client=load('lib/api/client.ts',{
  '../auth/token-store':{getAccessToken:async()=> 'test-session',getRefreshToken:async()=>null},
  './auth/auth-storage':{clearPersistedAuth:async()=>{throw new Error('Unexpected session clear');}},
 });
 class MockFile extends Blob {constructor(uri){super(['image bytes'],{type:'image/jpeg'});this.uri=uri;}}
 const api=load('lib/api/discussion/discussion.api.ts',{
  '../client':client,'expo/fetch':{fetch:transport},'expo-file-system':{File:MockFile},'react-native':{Platform:{OS:platform}},
 });
 try {
  const image={uri:'file:///test.jpg',fileName:'test.jpg',mimeType:'image/jpeg'};
  await api.createDiscussionReply('batch','post',{content:'  Here is my working  ',parentReply:'parent',discussionImage:image});
  assert.equal(requests[0].body.get('content'),'Here is my working');assert.equal(requests[0].body.get('parentReply'),'parent');
  assert.equal(requests[0].body.get('discussionImage').name,'test.jpg');assert.equal(await requests[0].body.get('discussionImage').text(),'image bytes');
  assert.equal(requests[0].options.headers['Content-Type'],undefined);
  assert.equal(requests[0].multipart,true);
  await api.updateDiscussionReply('batch','reply',{content:'Updated reply',discussionImage:image});
  assert.equal(requests[1].options.method,'PATCH');assert.equal(requests[1].body.get('content'),'Updated reply');
  global.fetch=transport;
  await api.createDiscussionReply('batch','post',{content:'Text only'});
  assert.equal(requests[2].multipart,false);assert.equal(requests[2].body.content,'Text only');
  await api.updateDiscussionReply('batch','reply',{content:'Remove attachment',removeImage:true});
  assert.equal(requests[3].body.removeImage,true);
  const count=requests.length;
  await assert.rejects(api.createDiscussionReply('batch','post',{content:'  ',discussionImage:image}),/enter reply text/);
  assert.equal(requests.length,count);
 }finally{global.fetch=oldFetch;if(oldUrl===undefined)delete process.env.EXPO_PUBLIC_API_URL;else process.env.EXPO_PUBLIC_API_URL=oldUrl;}
});
