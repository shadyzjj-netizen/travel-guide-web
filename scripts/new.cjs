// Allocate a new, independent project. Never reuse or overwrite an existing directory.
const fs=require('node:fs'),path=require('node:path');
if(process.argv.length!==3)throw Error('node new.cjs <new project folder>');
const dir=path.resolve(process.argv[2]);
fs.mkdirSync(dir);
fs.cpSync(path.join(__dirname,'../assets/site'),dir,{recursive:true,errorOnExist:true,force:false});
fs.mkdirSync(path.join(dir,'assets'));
console.log('Project:',dir,'— edit trip.json, add approved photos, then run node build.cjs');
