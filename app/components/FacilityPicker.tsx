'use client';
import {State} from '../lib/operations';
import {Task} from '../lib/workspace';
import {hasFacilityUI,projectFacilities,activeFacilityWork,selectFacility} from '../lib/facilities';
export default function FacilityPicker({state,task,onChange}:{state:State;task:Task;onChange:(task:Task)=>void}){if(!hasFacilityUI(state,task.project))return null;const rows=activeFacilityWork(state,task);return <fieldset className="facility-picker task-facility-picker"><legend>対象施設（複数選択・任意）</legend><div>{projectFacilities(state,task.project).map(f=><label key={f.id} className={rows.some(w=>w.facilityId===f.id)?'selected':''}><input type="checkbox" aria-label={'対象施設：'+f.name} checked={rows.some(w=>w.facilityId===f.id)} onChange={e=>onChange(selectFacility(task,f,e.target.checked))}/>{f.name}</label>)}</div><small>未選択なら共通タスクです。選択を解除しても記録を保管し、再選択で元に戻せます。</small></fieldset>}
