'use client';
import {useState} from 'react';
import {calendarDate} from '../lib/dates';
export default function DateInput({value,onChange,...props}:{value:string;onChange:(value:string)=>void;required?:boolean;disabled?:boolean;id?:string;'aria-label'?:string}){
 const [error,setError]=useState('');
 return <span className="date-input-control"><input {...props} type="date" min="0001-01-01" max="9999-12-31" value={value} onChange={e=>{const next=e.target.value;const message=next&&!calendarDate(next)?'西暦は4桁で、実在する日付を指定してください。':e.target.validity.badInput?'日付の入力を確認してください。':'';e.target.setCustomValidity(message);setError(message);if(next&&next.split('-')[0].length>4){e.target.value=value;return}onChange(next)}} onBlur={e=>{const message=e.target.validity.badInput?'日付の入力を確認してください。':e.target.value&&!calendarDate(e.target.value)?'西暦は4桁で、実在する日付を指定してください。':'';e.target.setCustomValidity(message);setError(message)}}/>{error&&<small role="alert">{error}</small>}</span>
}
