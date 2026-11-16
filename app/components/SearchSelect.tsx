'use client';
import {useId, useState} from 'react';
import {Search, Check, ChevronDown} from 'lucide-react';
type Option = {value:string;label:string;detail?:string};
export default function SearchSelect({label,value,options,onChange,placeholder='入力して検索…',disabled=false,hint,noMatchText='一致する候補がありません',emptyChoice}:{label:string;value:string;options:Option[];onChange:(value:string)=>void;placeholder?:string;disabled?:boolean;hint?:string;noMatchText?:string;emptyChoice?:Option}) {
  const id=useId();const [open,setOpen]=useState(false);const [query,setQuery]=useState('');const [cursor,setCursor]=useState(0);
  const filtered=options.filter(o=>`${o.label} ${o.detail||''}`.normalize('NFKC').toLowerCase().replace(/\s/g,'').includes(query.normalize('NFKC').toLowerCase().replace(/\s/g,'')));
  const matches=filtered.length||!emptyChoice?filtered:[emptyChoice];
  const selected=options.find(o=>o.value===value);
  function choose(option:Option){onChange(option.value);setOpen(false);setQuery('');setCursor(0)}
  return <div className={'search-field '+(disabled?'disabled':'')} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setQuery('')}}}>
    <label htmlFor={id}>{label}</label><div className="search-select-input"><Search size={15}/><input id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id+'-options'} aria-activedescendant={open&&matches[cursor]?id+'-option-'+cursor:undefined} aria-describedby={hint?id+'-hint':undefined} disabled={disabled} value={open?query:selected?.label||''} placeholder={open?placeholder:selected?.label||placeholder} onFocus={()=>{setOpen(true);setQuery('');setCursor(0)}} onChange={e=>{setQuery(e.target.value);setOpen(true);setCursor(0)}} onClick={()=>setOpen(true)} onKeyDown={e=>{if(e.key==='Enter'&&e.nativeEvent.isComposing){e.preventDefault();return}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);setQuery('')}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);setCursor(c=>matches.length?(c+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length:0)}if(e.key==='Enter'&&open){e.preventDefault();if(matches[cursor])choose(matches[cursor])}}}/><ChevronDown size={14}/></div>
    {hint&&<small id={id+'-hint'} className="field-help">{hint}</small>}
    {open&&!disabled&&<ul className="select-results" id={id+'-options'} role="listbox" aria-label={label}>{!filtered.length&&<li role="presentation" className="no-match">{noMatchText}</li>}{matches.map((o,i)=><li role="option" aria-selected={value===o.value} id={id+'-option-'+i} key={o.value} className={cursor===i?'highlighted':''} onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setCursor(i)} onClick={()=>choose(o)}><span>{o.label}{o.detail&&<small>{o.detail}</small>}</span>{value===o.value&&<Check size={14}/>}</li>)}</ul>}
  </div>;
}
