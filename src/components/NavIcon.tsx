export function NavIcon({kind}:{kind:'studio'|'projects'|'references'}){
 return <svg className="nav-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
 {kind==='studio'?<><path d="m9 8 11 4-5 2-2 6-4-12Z"/><path d="M5 3v2M2 8h2M4 4l1.5 1.5M9 2l-.5 2M2 12l2-.5"/></>:kind==='projects'?<><path d="M6.3 4h11.4a2 2 0 0 1 1.9 1.4L22 13v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5l2.4-7.6A2 2 0 0 1 6.3 4Z"/><path d="M2 13h20M6 16.5h4"/></>:<><path d="M12 10v3m0 0-6 3m6-3 6 3"/><circle cx="12" cy="4" r="2.2"/><path d="M8.5 10V9a3.5 3.5 0 0 1 7 0v1Z"/><circle cx="5" cy="16" r="2"/><circle cx="19" cy="16" r="2"/><path d="M1.5 23v-1a3.5 3.5 0 0 1 7 0v1Zm14 0v-1a3.5 3.5 0 0 1 7 0v1Z"/></>}
 </svg>;
}
