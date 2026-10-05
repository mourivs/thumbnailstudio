import type {KeyboardEvent} from 'react';
export function tabKeys(e:KeyboardEvent<HTMLElement>){
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 const tabs=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]'));
 const current=tabs.indexOf(document.activeElement as HTMLButtonElement);
 const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
 e.preventDefault();tabs[next]?.focus();tabs[next]?.click();
}
