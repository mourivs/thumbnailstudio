import type {ReactNode} from 'react';
// Bandeiras simplificadas em SVG: emojis de bandeira não aparecem no Windows (viram "BR", "US").
// Decorativas: o nome do país está sempre ao lado, por isso aria-hidden.
const flags:Record<string,ReactNode>={
 BR:<><rect width="30" height="20" fill="#009c3b"/><path d="M3 10 15 2.2 27 10 15 17.8z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path d="M10.6 9.1q4.6-1.3 8.8 1.4" stroke="#fff" strokeWidth=".9" fill="none"/></>,
 PT:<><rect width="30" height="20" fill="#f00"/><rect width="12" height="20" fill="#060"/><circle cx="12" cy="10" r="3.6" fill="#ffcc00"/><rect x="10.6" y="8.3" width="2.8" height="3.4" rx=".6" fill="#f00" stroke="#fff" strokeWidth=".6"/></>,
 US:<><rect width="30" height="20" fill="#fff"/>{[0,2,4,6,8,10,12].map(i=><rect key={i} y={i*20/13} width="30" height={20/13} fill="#b22234"/>)}<rect width="13" height={140/13} fill="#3c3b6e"/>{[2,5,8].flatMap(y=>[2.2,5,7.8,10.6].map(x=><circle key={x+'-'+y} cx={x} cy={y+.4} r=".7" fill="#fff"/>))}</>,
 UK:<><rect width="30" height="20" fill="#012169"/><path d="M0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4"/><path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="1.4"/><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.4"/></>,
 MX:<><rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#006847"/><rect x="20" width="10" height="20" fill="#ce1126"/><circle cx="15" cy="10" r="2.4" fill="#8c6239"/></>,
 ES:<><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></>,
 AR:<><rect width="30" height="20" fill="#74acdf"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><circle cx="15" cy="10" r="2.2" fill="#f6b40e"/></>,
 CO:<><rect width="30" height="20" fill="#ce1126"/><rect width="30" height="15" fill="#003893"/><rect width="30" height="10" fill="#fcd116"/></>,
};

export function Flag({code}:{code:string}){
 const f=flags[code];
 if(!f)return <span className="wel-cc" aria-hidden="true">{code}</span>;
 return <svg className="wel-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">{f}</svg>;
}
