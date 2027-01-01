import React,{useEffect,useRef} from 'react';
import Icon from '../Icon';
export default function Dialog({title,subtitle,onClose,busy,children,wide=false,className=''}){
  const ref=useRef(null); const closeRef=useRef(onClose); const busyRef=useRef(busy); closeRef.current=onClose;busyRef.current=busy;
  useEffect(()=>{const dialog=ref.current;const before=document.activeElement;dialog.showModal();const cancel=e=>{e.preventDefault();if(!busyRef.current)closeRef.current();};dialog.addEventListener('cancel',cancel);return()=>{dialog.removeEventListener('cancel',cancel);dialog.close();before?.focus();};},[]);
  return <dialog ref={ref} className={`${wide?'dialog wide':'dialog'} ${className}`} aria-labelledby="dialog-title"><header className="dialog-header"><div><p className="eyebrow">KARİYER YOLCULUĞUN</p><h2 id="dialog-title">{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-btn" aria-label="Pencereyi kapat" onClick={onClose} disabled={busy}><Icon name="close"/></button></header>{children}</dialog>;
}
