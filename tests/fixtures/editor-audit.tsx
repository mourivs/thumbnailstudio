import React,{useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Editor from '../../src/components/Editor';
import {AreaMask} from '../../src/components/AreaMask';
import {SceneCanvas} from '../../src/components/SceneCanvas';
import {ExportDialog} from '../../src/components/ExportDialog';
import {createProject,references,createShape} from '../../src/lib/model';
import {useProjectPersistence} from '../../src/lib/useProjectPersistence';
import '@fontsource/anton/latin-400.css';
import '../../src/styles.css';
import '../../src/ux-refinements.css';
import '../../src/canvas-tools.css';

const initial=createProject('Fixture privada','Auditoria',references[0],[]);
initial.id='editor-audit';
const params=new URLSearchParams(location.search),mode=params.get('mode');
if(params.has('pending'))initial.pendingEdit={instruction:'Fixture pendente',image:initial.scene.background};
if(params.has('generated'))initial.origin='generated';
if(params.has('empty')){initial.versions=[];initial.referenceId='removed-reference'}
function Harness(){
 const [project,setProject]=useState(initial),[mask,setMask]=useState<string|null>(null),[protect,setProtect]=useState<string|null>(null);
 const guard=useRef<null|(()=>Promise<void>)>(null),[open,setOpen]=useState(true);
 const [scene,setScene]=useState({...initial.scene,texts:[],shapes:[{...createShape('rect'),id:'shape',rotation:0}]});
 Object.assign(window,{audit:{setProject,project,guard,setOpen,setScene,scene,setProtect,setMask}});
 if(mode==='area')return <><AreaMask active value={mask} protect={protect} image={project.scene.background} onProtect={setProtect} onChange={(m,s,info)=>{setMask(m);Object.assign(window,{maskResult:{mask:m,share:s,info}})}}><div style={{width:640,height:360}}/></AreaMask><output data-testid="mask">{mask?'mask':'null'}</output></>;
 if(mode==='canvas')return <div style={{width:640}}><SceneCanvas scene={scene} selected="shape" onSelect={()=>{}} onTransform={(id,patch)=>{Object.assign(window,{transforms:[...((window as any).transforms??[]),patch]});setScene(s=>({...s,shapes:s.shapes.map(x=>x.id===id?{...x,...patch}:x)}))}}/></div>;
 if(mode==='export')return open?<ExportDialog scene={project.scene} title={project.title} onClose={()=>setOpen(false)} onExport={m=>Object.assign(window,{exported:m})}/>:<p>Fechado</p>;
 if(mode==='persistence')return <Persistence project={project} guard={guard}/>;
 return <Editor initial={project} saveGuard={guard} onBack={()=>{}}/>;
}
function Persistence({project,guard}:any){const {saveStatus,retrySave}=useProjectPersistence(project,guard);return <><output>{saveStatus}</output><button onClick={()=>void retrySave().catch(()=>{})}>Salvar</button></>}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Harness/></React.StrictMode>);
