import {useEffect,useId,useState} from 'react';
import {Info,RotateCcw,Plus,User,Users,UserX} from 'lucide-react';
import {actions,emptyScene,expressions,extras,FIELD_MAX,framings,holdings,moods,places,type Choice,type SceneOptions} from '../../lib/scene';

const peopleOptions=[{n:0,label:'Ninguém'},{n:1,label:'1 pessoa'},{n:2,label:'2 pessoas'},{n:3,label:'3 pessoas'},{n:4,label:'4 ou mais'}];
type Single='action'|'holding'|'expression'|'framing'|'place'|'mood';
type Slot=Single|'extras';

// Cada campo da cena é um "espaço" numa frase. Tocar abre só as opções dele, e escolher já avança.
const slots:{id:Slot;label:string;ask:string;options:Choice[];placeholder:string;needsPeople?:boolean}[]=[
 {id:'action',label:'O que faz',ask:'O que a pessoa está fazendo?',options:actions,placeholder:'Ex.: abrindo uma caixa',needsPeople:true},
 {id:'holding',label:'Em destaque',ask:'O que tem na mão ou em destaque?',options:holdings,placeholder:'Ex.: uma bola de futebol'},
 {id:'expression',label:'Que cara faz',ask:'Que cara a pessoa faz?',options:expressions,placeholder:'Ex.: espanto',needsPeople:true},
 {id:'place',label:'Onde',ask:'Onde isso acontece?',options:places,placeholder:'Ex.: em uma praia'},
 {id:'mood',label:'Clima',ask:'Qual é o clima?',options:moods,placeholder:'Ex.: engraçado'},
 {id:'framing',label:'Enquadramento',ask:'Até onde a câmera chega?',options:framings,placeholder:'Ex.: de lado'},
 {id:'extras',label:'Enfeites',ask:'Quer algum enfeite? Pode escolher vários.',options:extras,placeholder:''},
];

export function SceneBuilder({scene,onChange,photos}:{scene:SceneOptions;onChange:(next:SceneOptions)=>void;photos:number}){
 const base=useId();
 const [open,setOpen]=useState<Slot|null>(null);
 const set=<K extends keyof SceneOptions>(key:K,value:SceneOptions[K])=>onChange({...scene,[key]:value});
 const hasPeople=scene.people>0;
 const visible=slots.filter(s=>hasPeople||!s.needsPeople);
 const pristine=JSON.stringify(scene)===JSON.stringify(emptyScene());
 const missingPhotos=hasPeople&&photos<scene.people;
 const valueOf=(s:Slot)=>s==='extras'?scene.extras.join(', '):scene[s];
 const active=visible.find(s=>s.id===open)??null;
 const filled=visible.filter(s=>valueOf(s.id)).length;
 const next=(from:Slot)=>{const i=visible.findIndex(s=>s.id===from);setOpen(visible[i+1]?.id??null)};
 const choose=(s:Slot,label:string)=>{
  if(s==='extras'){set('extras',scene.extras.includes(label)?scene.extras.filter(x=>x!==label):[...scene.extras,label]);return}
  const already=scene[s]===label;set(s,already?'':label);if(!already)next(s);
 };

 const [more,setMore]=useState(()=>Boolean(scene.framing||scene.extras.length||scene.avoid));
 // O aviso de foto só aparece depois que a pessoa mexe na cena; antes disso, é só uma dica neutra.
 useEffect(()=>{if(open==='framing'||open==='extras')setMore(true)},[open]);
 const engaged=scene.people!==1||filled>0;
 const token=(id:Slot,empty:string)=>{const s=visible.find(v=>v.id===id);if(!s)return null;const v=valueOf(id);
  return <button type="button" className={'scene-token'+(v?' filled':'')+(open===id?' open':'')} aria-label={s.label+': '+(v||'escolher')} aria-expanded={open===id} aria-controls={base+'-options'} onClick={()=>setOpen(o=>o===id?null:id)}>{v||empty}</button>};

 return <section className="scene-builder scene-v2 scene-v3" aria-labelledby={base+'-title'}>
  <div className="scene-head">
   <div><h3 id={base+'-title'}>Detalhes da cena <small>opcional</small></h3><p>Complete a frase tocando nas partes destacadas. O que ficar em branco, a IA decide.</p></div>
   {!pristine&&<button type="button" className="text-button" onClick={()=>{onChange(emptyScene());setOpen(null);setMore(false)}}><RotateCcw size={13}/>Limpar escolhas</button>}
  </div>

  <div className="scene-who"><span className="scene-who-label">Quem aparece</span>
   <div className="scene-people" role="group" aria-label="Quantidade de pessoas">{peopleOptions.map(o=><button key={o.n} type="button" className={'scene-count'+(scene.people===o.n?' active':'')} aria-pressed={scene.people===o.n} onClick={()=>set('people',o.n)}>
    {o.n===0?<UserX size={15} aria-hidden="true"/>:o.n===1?<User size={15} aria-hidden="true"/>:<Users size={15} aria-hidden="true"/>}{o.label}</button>)}</div></div>
  {scene.people>1&&<label className="scene-other wide"><span>Quem são elas? <small>(opcional)</small></span><input value={scene.who} maxLength={FIELD_MAX} placeholder="Ex.: eu e meu irmão" onChange={e=>set('who',e.target.value)}/></label>}

  <p className="scene-sentence" role="group" aria-label="Frase da cena">
   {hasPeople?<>{scene.people===1?'Uma pessoa':scene.people===4?'Quatro ou mais pessoas':scene.people===2?'Duas pessoas':'Três pessoas'} {token('action','fazendo o quê?')}, com {token('holding','algo na mão?')} e cara de {token('expression','qual emoção?')}</>
   :<>Sem pessoas. Em destaque: {token('holding','o quê?')}</>}
   , {token('place','onde?')}, num clima {token('mood','qual?')}.
  </p>
  {more?<p className="scene-sentence scene-sentence-more" role="group" aria-label="Mais detalhes da cena">Câmera: {token('framing','qual enquadramento?')} · Enfeites: {token('extras','algum?')}</p>
  :<button type="button" className="text-button scene-more" onClick={()=>setMore(true)}><Plus size={13}/>Mais detalhes: enquadramento e enfeites</button>}

  {hasPeople&&(missingPhotos&&engaged?<p className="scene-note warn"><Info size={14}/>{`Você escolheu ${scene.people} ${scene.people===1?'pessoa':'pessoas'} e enviou ${photos} ${photos===1?'foto':'fotos'} de pessoas. Quem estiver sem foto será inventado pela IA e não vai parecer com ninguém de verdade.`}</p>
   :missingPhotos?<p className="scene-note"><Info size={14}/>Quer que o rosto fique parecido com o seu? Envie uma foto em “Fotos”.</p>:null)}

  <div id={base+'-options'} className="scene-options" aria-live="polite">
   {active?<>
    <h4 className="scene-question">{active.ask==='O que a pessoa está fazendo?'&&!hasPeople?'O que aparece em destaque?':active.ask}</h4>
    <div className="scene-chips">{active.options.map(o=>{const on=active.id==='extras'?scene.extras.includes(o.label):scene[active.id as Single]===o.label;return <button key={o.label} type="button" className={'chip scene-chip'+(on?' active':'')} aria-pressed={on} onClick={()=>choose(active.id,o.label)}>{o.label}</button>})}</div>
    {active.id!=='extras'&&<label className="scene-other"><span>Ou escreva o seu</span><input value={active.options.some(o=>o.label===scene[active.id as Single])?'':scene[active.id as Single]} maxLength={FIELD_MAX} placeholder={active.placeholder} onChange={e=>set(active.id as Single,e.target.value)}/></label>}
    {active.id==='extras'&&<label className="scene-other wide"><span>O que você NÃO quer ver? <small>(opcional)</small></span><input value={scene.avoid} maxLength={FIELD_MAX} placeholder="Ex.: sem armas, sem sangue" onChange={e=>set('avoid',e.target.value)}/></label>}
   </>:<p className="scene-hint">{filled===0?'Toque numa parte destacada da frase para ver as opções.':filled+' de '+visible.length+' partes escolhidas. Toque numa para mudar.'}</p>}
  </div>

  <p className="scene-footnote" aria-live="polite">As escolhas aparecem na prévia ao lado e só vão para a IA quando você confirmar “Gerar com IA”. Nada é gerado ou cobrado ao escolher.</p>
 </section>;
}
