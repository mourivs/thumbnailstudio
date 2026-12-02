import type {KeyboardEvent} from 'react';
export function tabKeys(e:KeyboardEvent<HTMLElement>){
 const vertical=e.currentTarget.getAttribute('aria-orientation')==='vertical';
 const back=vertical?'ArrowUp':'ArrowLeft',forward=vertical?'ArrowDown':'ArrowRight';
 if(![back,forward,'Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
 const tabs=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]:not(:disabled)')).filter(t=>t.closest('[role=tablist]')===e.currentTarget);
 const current=tabs.indexOf(document.activeElement as HTMLButtonElement);
 if(current<0||!tabs.length)return;
 const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(current+(e.key===forward?1:-1)+tabs.length)%tabs.length;
 e.preventDefault();tabs[next]?.focus();tabs[next]?.click();
}

// Grupos de botões com semântica de rádio: uma parada de Tab e escolha por setas.
export function radioKeys(e:KeyboardEvent<HTMLElement>){
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
 const options=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]:not(:disabled)'));
 const current=options.indexOf(document.activeElement as HTMLButtonElement);
 if(current<0||!options.length)return;
 const next=e.key==='Home'?0:e.key==='End'?options.length-1:(current+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+options.length)%options.length;
 e.preventDefault();options[next].focus();options[next].click();
}
