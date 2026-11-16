'use client';
import SearchSelect from './SearchSelect';
export type PlaceProject={id:string;name:string;businessId?:string};
export default function RegistrationPlace({businesses,projects,businessId,project,onBusiness,onProject,disabled=false}:{businesses:{id:string;name:string}[];projects:PlaceProject[];businessId:string;project:string;onBusiness:(id:string)=>void;onProject:(id:string)=>void;disabled?:boolean}){
 return <div className="registration-place"><SearchSelect label="事業" value={businessId} options={businesses.map(b=>({value:b.id,label:b.name}))} onChange={onBusiness} disabled={disabled} placeholder="最初に事業を選択…"/><SearchSelect label="案件" value={project} options={projects.filter(p=>p.businessId===businessId).map(p=>({value:p.id,label:p.name}))} onChange={onProject} disabled={disabled||!businessId} placeholder={businessId?'案件名を入力して検索…':'事業を選ぶと案件を選択できます'}/></div>
}
