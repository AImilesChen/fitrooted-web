// Format/size optimization only; keep the approved source artwork unchanged.
import sharp from 'sharp';
import {stat,writeFile} from 'node:fs/promises';
const report=[];
for(const name of ['hero-training','home-training','guide-cover']){
  const input=`public/assets/${name}.png`;
  const meta=await sharp(input).metadata();
  for(const width of [...new Set([480,960,meta.width].filter(w=>w<=meta.width))]){
    const output=`public/assets/${name}-${width}.webp`;
    await sharp(input).resize({width}).webp({quality:82}).toFile(output);
    report.push({file:output,width,bytes:(await stat(output)).size,sourceBytes:(await stat(input)).size});
  }
}
await writeFile('docs/image-sizes.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
