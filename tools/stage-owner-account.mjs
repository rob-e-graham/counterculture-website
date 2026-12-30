// Only the existing Cloudflare Pages build receives account assets. GitHub Pages stays static.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
if (process.env.CF_PAGES === '1') {
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 const source=path.join(root,'deploy','owner-account'),out=path.join(root,'dist');
 const oldWorker=fs.readFileSync(path.join(source,'_worker.js'));
 const worker=fs.readFileSync(path.join(source,'_worker-creator-pilot.js'));
 if(createHash('sha256').update(oldWorker).digest('hex')!=='c919018206ce0874b03daf1eaf18e035d9821ada105262737427451f339a25ca') throw Error('Unreviewed account worker');
 if(createHash('sha256').update(worker).digest('hex')!=='c16d20386642b2c3d678f34064eadb5cd70fba1913fc69624422976c0c0efef4') throw Error('Unreviewed creator pilot worker');
 const routes=fs.readFileSync(path.join(source,'_routes.json'));
 const parsed=JSON.parse(routes);
 if(parsed.version!==1||JSON.stringify(parsed.include)!=='["/api/account/*","/api/creator-pilot/*"]'||JSON.stringify(parsed.exclude)!=='[]') throw Error('Unexpected account route scope');
 for(const name of ['_worker.js','_routes.json','account','creator-pilot'])if(fs.existsSync(path.join(out,name)))throw Error('Account output collision: '+name);
 const headers=path.join(out,'_headers');
 const previous=fs.readFileSync(headers);
 if(previous.toString().includes('\n/account'))throw Error('Existing account header rules');
 fs.appendFileSync(headers,fs.readFileSync(path.join(source,'headers.append')));
 fs.cpSync(path.join(source,'account'),path.join(out,'account'),{recursive:true,errorOnExist:true,force:false});
 fs.cpSync(path.join(source,'creator-pilot'),path.join(out,'creator-pilot'),{recursive:true,errorOnExist:true,force:false});
 fs.writeFileSync(path.join(out,'_routes.json'),routes,{flag:'wx'});
 fs.writeFileSync(path.join(out,'_worker.js'),worker,{flag:'wx'});
 console.log('Cloudflare Pages: scoped disabled account overlay staged; runtime flags remain unset by build.');
}
