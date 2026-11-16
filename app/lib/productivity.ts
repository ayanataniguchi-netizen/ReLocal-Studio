import {hasFacilityUI,projectFacilities,selectFacility} from './facilities';
import type {Task} from './workspace';
import type {State} from './operations';
import {calendarDate} from './dates';
export const PRODUCTIVITY_SAFETY_KEY='studio-before-daily-work-v1';
export type ChecklistItem={id:string;text:string;done:boolean};
export type Waiting={enabled:boolean;reason:string;replyDate:string};
export type QuickDeadline='today'|'tomorrow'|'sunday'|'monday';
// Read the calendar date in JST, then do calendar arithmetic in UTC (no client timezone drift).
export function quickDeadline(kind:QuickDeadline,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const iso=['year','month','day'].map(k=>parts.find(p=>p.type===k)!.value).join('-');const d=new Date(iso+'T00:00:00Z');const day=d.getUTCDay();
 const delta=kind==='today'?0:kind==='tomorrow'?1:kind==='sunday'?(7-day)%7:day===0?1:8-day;
 d.setUTCDate(d.getUTCDate()+delta);const value=d.toISOString().slice(0,10);if(!calendarDate(value))throw Error('設定できる日付の範囲を超えています。');return value;
}
export function waitingLate(t:Task,today:string){return !!t.waiting?.enabled&&!!t.waiting.replyDate&&t.waiting.replyDate<today&&t.status!=='完了'}
export function dependencyError(task:Task,tasks:Task[]){
 const rows=new Map(tasks.map(t=>[t.id,t]));rows.set(task.id,task);const ids=task.prerequisiteIds||[];
 if(new Set(ids).size!==ids.length)return '前提タスクが重複しています。';if(ids.some(id=>!rows.has(id)))return '前提タスクが見つかりません。';
 const done=new Set<string>(),visiting=new Set<string>();
 function visit(id:string):boolean{if(visiting.has(id))return true;if(done.has(id))return false;visiting.add(id);for(const next of rows.get(id)?.prerequisiteIds||[])if(visit(next))return true;visiting.delete(id);done.add(id);return false}
 return visit(task.id)?'前提タスクの関連が循環します。別のタスクを選択してください。':'';
}
export function blockedPrerequisites(t:Task,tasks:Task[]){return (t.prerequisiteIds||[]).map(id=>tasks.find(x=>x.id===id)).filter((x):x is Task=>!!x).filter(x=>{if(x.deletedAt)return true;const children=tasks.filter(c=>c.parent===x.id&&!c.deletedAt);return children.length?!children.every(c=>c.status==='完了'):x.status!=='完了'})}
export function productivityError(t:Task){
 if(t.waiting&&(typeof t.waiting.enabled!=='boolean'||typeof t.waiting.reason!=='string'||t.waiting.reason.length>2000||typeof t.waiting.replyDate!=='string'||!!t.waiting.replyDate&&!calendarDate(t.waiting.replyDate)))return '待機理由・回答予定日を確認してください。';
 if(t.prerequisiteIds!==undefined&&(!Array.isArray(t.prerequisiteIds)||!t.prerequisiteIds.every(id=>typeof id==='string')))return '前提タスクを確認してください。';
 if(t.checklist!==undefined&&(!Array.isArray(t.checklist)||t.checklist.length>200||new Set(t.checklist.map(i=>i?.id)).size!==t.checklist.length||!t.checklist.every(i=>i&&typeof i.id==='string'&&!!i.id&&typeof i.text==='string'&&!!i.text.trim()&&i.text.length<=200&&typeof i.done==='boolean')))return 'チェックリストは空欄を避け、各200文字・200項目以内で入力してください。';return '';
}
export function validateProductivity(s:State){for(const r of s.recurrences||[])for(const t of [r.template,...r.subtasks]){const error=productivityError(t);if(error)throw Error(error)}for(const template of s.templates||[])for(const item of template.items){if(item.checklist!==undefined&&(!Array.isArray(item.checklist)||item.checklist.length>200||!item.checklist.every(i=>i&&typeof i.text==='string'&&!!i.text.trim()&&i.text.length<=200)))throw Error('テンプレートのチェックリストを確認できません。');}for(const t of s.tasks){const error=productivityError(t);if(error)throw Error(error);if((t.prerequisiteIds||[]).some(id=>!s.tasks.some(x=>x.id===id)))throw Error('前提タスクの関連先が不足しています。')}
 const visited=new Set<string>(),stack=new Set<string>(),rows=new Map(s.tasks.map(t=>[t.id,t]));function visit(id:string){if(stack.has(id))throw Error('前提タスクの関連が循環しています。');if(visited.has(id))return;stack.add(id);for(const p of rows.get(id)?.prerequisiteIds||[])visit(p);stack.delete(id);visited.add(id)}for(const t of s.tasks){if(new Set(t.prerequisiteIds||[]).size!==(t.prerequisiteIds||[]).length)throw Error('前提タスクが重複しています。');visit(t.id)}
}
export function reorderChecklist(items:ChecklistItem[],from:string,to:string,after=false){if(from===to||!items.some(x=>x.id===from)||!items.some(x=>x.id===to))return items;const rows=[...items];const item=rows.splice(rows.findIndex(i=>i.id===from),1)[0];rows.splice(rows.findIndex(i=>i.id===to)+(after?1:0),0,item);return rows}
const normalized=(v:string)=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export type BatchSpec={names:string;project:string;ownerId:string;due:string;dueTime:string;priority:string;facilityIds?:string[]};
export function batchPreview(s:State,spec:BatchSpec){const names:string[]=[],duplicates:string[]=[],existing:string[]=[];const seen=new Set<string>();for(const raw of spec.names.split(/\r?\n/)){const name=raw.trim();if(!name)continue;const key=normalized(name);if(seen.has(key)){duplicates.push(name);continue}seen.add(key);if(s.tasks.some(t=>!t.parent&&t.project===spec.project&&normalized(t.name)===key)){existing.push(name);continue}names.push(name)}return {names,duplicates,existing}}
export function batchError(s:State,spec:BatchSpec){if(spec.facilityIds!==undefined&&(!Array.isArray(spec.facilityIds)||new Set(spec.facilityIds).size!==spec.facilityIds.length||spec.facilityIds.some(id=>typeof id!=='string'||!hasFacilityUI(s,spec.project)||!projectFacilities(s,spec.project).some(f=>f.id===id))))return '対象施設を選び直してください。';if(spec.names.split(/\r?\n/).filter(x=>x.trim()).length>500)return '一度に登録できるのは500行までです。';if(spec.names.split(/\r?\n/).some(n=>n.trim().length>150))return 'タスク名は各150文字以内で入力してください。';if(spec.project&&!s.projects.some(p=>p.id===spec.project&&!p.deletedAt&&!p.archivedAt&&s.businesses.some(b=>b.id===p.businessId&&!b.deletedAt)))return '有効な事業・案件を選択してください。';if(spec.ownerId&&!s.members.some(m=>m.id===spec.ownerId&&m.active))return '有効な担当者を選択してください。';if(spec.due&&!calendarDate(spec.due)||spec.dueTime&&(!spec.due||!/^([01]\d|2[0-3]):[0-5]\d$/.test(spec.dueTime)))return '期限の日付・時刻を確認してください。';if(!['','緊急','高','中','低'].includes(spec.priority))return '優先度を選択してください。';return ''}
export function registerBatch(s:State,spec:BatchSpec,token:string,now=new Date().toISOString()):State{if(s.registrationTokens?.includes(token))return s;const error=batchError(s,spec);if(error)throw Error(error);const {names}=batchPreview(s,spec);if(!names.length)throw Error('新しく登録するタスクがありません。');const owner=s.members.find(m=>m.id===spec.ownerId);const tasks=names.map((name,i):Task=>({id:crypto.randomUUID(),name,project:spec.project,parent:'',memo:'',start:'',due:spec.due,dueTime:spec.dueTime,owner:owner?.name||'',ownerId:owner?.id||'',collaborators:[],collaboratorIds:[],priority:spec.priority,status:'未着手',source:'user',createdAt:now,completedAt:null,manualOrder:Date.parse(now)+i})).map(t=>(spec.facilityIds||[]).reduce((task,id)=>selectFacility(task,s.facilities!.find(f=>f.id===id)!,true),t));return {...s,tasks:[...s.tasks,...tasks],registrationTokens:[...(s.registrationTokens||[]),token].slice(-200)}}
export function matchesWorkFilter(t:Task,tasks:Task[],mode:string|undefined,today:string){if(mode==='waiting')return !!t.waiting?.enabled;if(mode==='reply-overdue')return waitingLate(t,today);if(mode==='dependency')return blockedPrerequisites(t,tasks).length>0;if(mode==='ready')return !t.waiting?.enabled&&!blockedPrerequisites(t,tasks).length;return true}
