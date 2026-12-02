import {test,expect} from '../design/auditoria-integral/qa-final-network';

// Detecção local (modelo no navegador, sem chamadas externas nem pagas). As imagens de demonstração têm rostos conhecidos.
const expected:[string,number][]=[['/assets/burger-demo.png',1],['/assets/card.png',1],['/assets/adventure.png',1],['/assets/gameplay.png',2],['/assets/podcast.png',2]];

test('detecção local encontra os rostos das imagens de demonstração, em coordenadas da cena',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(async(list:string[])=>{
  const mod=await import('/src/lib/faces.ts');const out:Record<string,{boxes:{x:number;y:number;width:number;height:number}[];ellipses:{cx:number;cy:number;rx:number;ry:number}[]}>={};
  for(const src of list){const boxes=await mod.detectFaces(src);out[src]={boxes,ellipses:boxes.map(mod.faceProtection)}}
  return out;
 },expected.map(e=>e[0]));
 for(const [src,count] of expected){
  const r=result[src];expect(r.boxes,src).toHaveLength(count);
  for(const b of r.boxes){expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(1281);expect(b.y+b.height).toBeLessThanOrEqual(721)}
  // A proteção deve cobrir a caixa inteira do rosto, com folga para cabelo e queixo.
  r.ellipses.forEach((e,i)=>{const b=r.boxes[i];expect(e.rx*2).toBeGreaterThan(b.width);expect(e.ry*2).toBeGreaterThan(b.height)});
 }
});
