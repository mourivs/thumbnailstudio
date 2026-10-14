import {useId,useState,type ReactNode} from 'react';
import {ArrowLeft,ArrowRight,Hand,MapPin,RotateCcw,Smile,Sparkles,Users,Info} from 'lucide-react';
import {actions,emptyScene,expressions,extras,FIELD_MAX,framings,holdings,moods,places,type Choice,type SceneOptions} from '../../lib/scene';
import {tabKeys} from '../ui/Tabs';

const peopleOptions=[{n:0,label:'Ninguém'},{n:1,label:'1 pessoa'},{n:2,label:'2 pessoas'},{n:3,label:'3 pessoas'},{n:4,label:'4 ou mais'}];

function Group({title,hint,options,value,onChange,placeholder}:{title:string;hint?:string;options:Choice[];value:string;onChange:(v:string)=>void;placeholder:string}){
 const id=useId(),custom=options.some(o=>o.label===value)?'':value;
 return <div className="scene-group" role="group" aria-labelledby={id}>
  <h4 id={id}>{title}{hint&&<small>{hint}</small>}</h4>
  <div className="scene-chips">{options.map(o=><button key={o.label} type="button" className={'chip scene-chip'+(value===o.label?' active':'')} aria-pressed={value===o.label} onClick={()=>onChange(value===o.label?'':o.label)}>{o.label}</button>)}</div>
  <label className="scene-other"><span>Ou escreva o seu</span><input value={custom} maxLength={FIELD_MAX} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>
 </div>;
}

export function SceneBuilder({scene,onChange,photos}:{scene:SceneOptions;onChange:(next:SceneOptions)=>void;photos:number}){
 const [step,setStep]=useState(0),base=useId();
 const set=<K extends keyof SceneOptions>(key:K,value:SceneOptions[K])=>onChange({...scene,[key]:value});
 const hasPeople=scene.people>0;
 const steps:{label:string;icon:typeof Users;done:boolean}[]=[
  {label:'Quem aparece',icon:Users,done:scene.people!==1||Boolean(scene.who)},
  {label:'O que faz',icon:Hand,done:Boolean(scene.action||scene.holding)},
  {label:'Que cara faz',icon:Smile,done:Boolean(scene.expression||scene.framing)},
  {label:'Onde e clima',icon:MapPin,done:Boolean(scene.place||scene.mood)},
  {label:'Enfeites',icon:Sparkles,done:scene.extras.length>0||Boolean(scene.avoid)},
 ];
 const pristine=JSON.stringify(scene)===JSON.stringify(emptyScene());
 const toggleExtra=(label:string)=>set('extras',scene.extras.includes(label)?scene.extras.filter(x=>x!==label):[...scene.extras,label]);
 const missingPhotos=hasPeople&&photos<scene.people;

 const panels:ReactNode[]=[
  <div key="people">
   <h4 className="scene-question">Quantas pessoas aparecem na thumbnail?</h4>
   <div className="scene-people" role="group" aria-label="Quantidade de pessoas">{peopleOptions.map(o=><button key={o.n} type="button" className={'scene-count'+(scene.people===o.n?' active':'')} aria-pressed={scene.people===o.n} onClick={()=>set('people',o.n)}>
    <span aria-hidden="true">{o.n===0?'–':o.n===4?'4+':o.n}</span>{o.label}</button>)}</div>
   {scene.people>1&&<label className="scene-other wide"><span>Quem são elas? <small>(opcional)</small></span><input value={scene.who} maxLength={FIELD_MAX} placeholder="Ex.: eu e meu irmão" onChange={e=>set('who',e.target.value)}/></label>}
   {hasPeople&&<p className={'scene-note'+(missingPhotos?' warn':'')}><Info size={14}/>{missingPhotos
    ?`Você escolheu ${scene.people} ${scene.people===1?'pessoa':'pessoas'} e enviou ${photos} ${photos===1?'foto':'fotos'} de pessoas. Quem estiver sem foto será inventado pela IA e não vai parecer com ninguém de verdade.`
    :'Para o rosto ficar parecido, envie uma foto de cada pessoa em “Fotos”, ao lado.'}</p>}
  </div>,
  <div key="action" className="scene-two">
   {hasPeople&&<Group title="O que a pessoa está fazendo?" options={actions} value={scene.action} onChange={v=>set('action',v)} placeholder="Ex.: abrindo uma caixa"/>}
   <Group title={hasPeople?'O que tem na mão ou em destaque?':'O que aparece em destaque?'} options={holdings} value={scene.holding} onChange={v=>set('holding',v)} placeholder="Ex.: uma bola de futebol"/>
  </div>,
  <div key="face" className="scene-two">
   {hasPeople&&<Group title="Que cara a pessoa faz?" options={expressions} value={scene.expression} onChange={v=>set('expression',v)} placeholder="Ex.: espanto"/>}
   <Group title="Até onde a câmera chega?" options={framings} value={scene.framing} onChange={v=>set('framing',v)} placeholder="Ex.: de lado"/>
  </div>,
  <div key="place" className="scene-two">
   <Group title="Onde isso acontece?" options={places} value={scene.place} onChange={v=>set('place',v)} placeholder="Ex.: em uma praia"/>
   <Group title="Qual é o clima?" options={moods} value={scene.mood} onChange={v=>set('mood',v)} placeholder="Ex.: engraçado"/>
  </div>,
  <div key="extras">
   <h4 className="scene-question">Quer algum enfeite? <small>pode escolher vários</small></h4>
   <div className="scene-chips">{extras.map(o=>{const on=scene.extras.includes(o.label);return <button key={o.label} type="button" className={'chip scene-chip'+(on?' active':'')} aria-pressed={on} onClick={()=>toggleExtra(o.label)}>{o.label}</button>})}</div>
   <label className="scene-other wide"><span>O que você NÃO quer ver? <small>(opcional)</small></span><input value={scene.avoid} maxLength={FIELD_MAX} placeholder="Ex.: sem armas, sem sangue" onChange={e=>set('avoid',e.target.value)}/></label>
  </div>,
 ];

 return <section className="scene-builder" aria-labelledby={base+'-title'}>
  <div className="scene-head">
   <div><h3 id={base+'-title'}>Monte a cena <small>opcional</small></h3>
    <p>Toque nas opções. Se não souber, pode pular: a IA escolhe por você.</p></div>
   {!pristine&&<button type="button" className="text-button" onClick={()=>{onChange(emptyScene());setStep(0)}}><RotateCcw size={13}/>Limpar escolhas</button>}
  </div>

  <div className="scene-steps" role="tablist" aria-label="Etapas da cena" onKeyDown={tabKeys}>
   {steps.map((s,i)=><button key={s.label} type="button" role="tab" id={base+'-tab-'+i} aria-selected={step===i} aria-controls={base+'-panel'} tabIndex={step===i?0:-1}
    className={'scene-step'+(step===i?' active':'')+(s.done?' done':'')} onClick={()=>setStep(i)}><s.icon size={16}/><span>{s.label}</span></button>)}
  </div>

  <div className="scene-panel" role="tabpanel" id={base+'-panel'} aria-labelledby={base+'-tab-'+step}>{panels[step]}</div>

  <div className="scene-nav">
   <button type="button" className="text-button" disabled={step===0} onClick={()=>setStep(s=>s-1)}><ArrowLeft size={14}/>Pergunta anterior</button>
   <span className="scene-progress">Pergunta {step+1} de {steps.length}</span>
   <button type="button" className="outline-button" disabled={step===steps.length-1} onClick={()=>setStep(s=>s+1)}>Próxima pergunta<ArrowRight size={14}/></button>
  </div>

  <p className="scene-footnote" aria-live="polite">As escolhas aparecem na prévia ao lado e só vão para a IA quando você confirmar “Gerar com IA”. Nada é gerado ou cobrado ao escolher.</p>
 </section>;
}

