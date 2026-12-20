import {isMac} from '../../lib/userPrefs';

/*
 * Teclado de referência (ABNT2 simplificado): as teclas usadas pelos atalhos acendem.
 * `lit` acende forte (ação em foco ou sendo gravada); `used` marca todas as teclas que algum atalho usa.
 */
type K={id:string;label:string;w?:number};
const k=(id:string,label=id,w?:number):K=>({id,label,w});
const rows:K[][]=[
 [k('Esc'),...'1234567890'.split('').map(c=>k(c)),k('-'),k('='),k('Backspace','⌫',1.6)],
 [k('Tab','Tab',1.5),...'QWERTYUIOP'.split('').map(c=>k(c)),k('['),k(']'),k('Delete','Del',1.1)],
 [k('Caps','Caps',1.8),...'ASDFGHJKLÇ'.split('').map(c=>k(c)),k('Enter','Enter',1.8)],
 [k('Shift','Shift',2.3),...'ZXCVBNM'.split('').map(c=>k(c)),k(','),k('.'),k(';'),k('ArrowUp','↑'),k('Shift2','Shift',1.3)],
 [k('Mod',isMac?'⌘':'Ctrl',1.5),k('Alt','Alt',1.3),k('Space','',6.1),k('Alt2','Alt',1.3),k('ArrowLeft','←'),k('ArrowDown','↓'),k('ArrowRight','→')],
];
export const keysOf=(combo:string)=>combo.split('+').flatMap(p=>p==='Shift'?['Shift','Shift2']:p==='Alt'?['Alt','Alt2']:[p]);

export function Keyboard({used,lit}:{used:Set<string>;lit:Set<string>}){
 return <div className="kb" aria-hidden="true">
  {rows.map((r,i)=><div key={i} className="kb-row">{r.map(key=>
   <span key={key.id} className={'kb-key'+(used.has(key.id)?' used':'')+(lit.has(key.id)?' lit':'')} style={{'--w':key.w??1} as React.CSSProperties}><b>{key.label}</b></span>)}</div>)}
 </div>;
}
