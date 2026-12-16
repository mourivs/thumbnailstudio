// Mantém a variável --p (quanto do trilho fica coral) em todo <input type="range"> da página,
// inclusive os que não usam o componente Slider.
const fill=(el:HTMLInputElement)=>{const min=+el.min||0,max=el.max===''?100:+el.max,v=+el.value;el.style.setProperty('--p',(max>min?((v-min)/(max-min))*100:0)+'%')};
const sweep=(root:ParentNode)=>root.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(fill);
export function installRangeFill(){
 if(typeof document==='undefined')return;
 document.addEventListener('input',e=>{const t=e.target;if(t instanceof HTMLInputElement&&t.type==='range')fill(t)},true);
 let queued=false;
 new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sweep(document)})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['value','min','max']});
 sweep(document);
}
