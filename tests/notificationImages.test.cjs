const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const xcode=require('xcode');
const {configureProject}=require('../plugins/withNotificationImages');
test('image extension is embedded, signs consistently and is idempotent',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nk-notification-target-'));
 try {
  const project=xcode.project(path.join(__dirname,'../ios/NKEducation.xcodeproj/project.pbxproj'));project.parseSync();
  const config=require('../app.json').expo;
  configureProject(project,config,root);
  const once=project.writeSync();configureProject(project,config,root);assert.equal(project.writeSync(),once);
  const targets=project.pbxNativeTargetSection();
  const extension=Object.values(targets).find(t=>t?.name==='"NKNotificationService"');
  assert.ok(extension);
  assert.equal(extension.productType,'"com.apple.product-type.app-extension"');
  const settings=project.pbxXCBuildConfigurationSection();
  for(const ref of project.pbxXCConfigurationList()[extension.buildConfigurationList].buildConfigurations){
   const s=settings[ref.value].buildSettings;
   assert.equal(s.PRODUCT_BUNDLE_IDENTIFIER,'"com.nkeducation.app.notifications"');
   assert.equal(String(s.CURRENT_PROJECT_VERSION),config.ios.buildNumber);
   assert.equal(s.MARKETING_VERSION,config.version);
   assert.equal(s.APPLICATION_EXTENSION_API_ONLY,'YES');
   assert.ok(s.DEVELOPMENT_TEAM);
  }
  const sources=project.hash.project.objects.PBXSourcesBuildPhase;
  assert.equal(sources[extension.buildPhases.find(p=>p.comment==='Sources').value].files.length,1);
  const main=project.getFirstTarget().firstTarget;
  const copy=project.hash.project.objects.PBXCopyFilesBuildPhase;
  assert.ok(main.buildPhases.some(p=>copy[p.value]?.dstSubfolderSpec===13 && copy[p.value].files.length>0));
  const output=path.join(root,'test.pbxproj');fs.writeFileSync(output,once);const roundtrip=xcode.project(output);roundtrip.parseSync();
  assert.equal(roundtrip.writeSync(),once);
  assert.ok(fs.existsSync(path.join(root,'NKNotificationService/NotificationService.swift')));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
