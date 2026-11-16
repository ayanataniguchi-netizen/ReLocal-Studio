'use client';
import {useEffect,useRef} from 'react';
import {X,AlertTriangle} from 'lucide-react';
export default function ConfirmDialog({title,children,onClose,onConfirm,confirmLabel,danger=false}:{title:string;children:React.ReactNode;onClose:()=>void;onConfirm:()=>void;confirmLabel:string;danger?:boolean}){
 const box=useRef<HTMLElement>(null);const cancel=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const prev=document.activeElement as HTMLElement|null;cancel.current?.focus();return ()=>prev?.focus()},[]);
 return <div className="modal-backdrop"><section ref={box} role="dialog" aria-modal="true" aria-labelledby="confirm-heading" className="confirm-dialog" onKeyDown={e=>{if(e.key==='Escape')onClose();if(e.key==='Tab'){const buttons=[...box.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0]?.focus()}}}}><div className="confirm-title"><span className={danger?'danger-icon':'info-icon'}><AlertTriangle size={20}/></span><button aria-label="閉じる" onClick={onClose}><X size={18}/></button></div><h2 id="confirm-heading">{title}</h2><div className="confirm-content">{children}</div><div className="confirm-actions"><button className="secondary" ref={cancel} onClick={onClose}>キャンセル</button><button className={danger?'danger':'primary'} onClick={onConfirm}>{confirmLabel}</button></div></section></div>
}
