'use client';
import {useState} from 'react';
import {quickDeadline,QuickDeadline} from '../lib/productivity';
export default function QuickDates({onChange}:{onChange:(date:string)=>void}){const [error,setError]=useState('');return <div className="quick-dates" role="group" aria-label="期限のクイック設定">{([['today','今日'],['tomorrow','明日'],['sunday','今週末'],['monday','来週']] as [QuickDeadline,string][]).map(([id,label])=><button type="button" key={id} title={id==='sunday'?'直近の日曜日（今日が日曜日なら今日）':id==='monday'?'翌週の月曜日（日本時間）':'日本時間で設定'} onClick={()=>{try{onChange(quickDeadline(id));setError('')}catch(e){setError(e instanceof Error?e.message:'日付を設定できませんでした。')}}}>{label}</button>)}<small>日本時間 · 今週末＝日曜 / 来週＝翌月曜</small>{error&&<p role="alert">{error}</p>}</div>}
