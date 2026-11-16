import { spawn } from 'node:child_process';
const input=process.argv.slice(2);
const args=['dev','--hostname','0.0.0.0'];
for(let i=0;i<input.length;i++){
  if(input[i]==='--strictPort')continue;
  if(input[i]==='--host'){i++;continue;}
  args.push(input[i]);
}
const child=spawn(process.execPath,['node_modules/next/dist/bin/next',...args],{stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??0));
