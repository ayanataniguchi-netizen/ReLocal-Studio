'use client';
import {MoreHorizontal,Star,ArrowRight,Copy,Trash2} from 'lucide-react';
import {Task} from '../lib/workspace';
export default function TaskMenu({task,onMove,onDuplicate,onDelete,onFavorite}:{task:Task;onMove:(t:Task)=>void;onDuplicate:(t:Task)=>void;onDelete:(t:Task)=>void;onFavorite:(t:Task)=>void}){
 function run(e:React.MouseEvent<HTMLButtonElement>,fn:()=>void){e.currentTarget.closest('details')?.removeAttribute('open');fn()}
 return <details className="task-menu"><summary aria-label={task.name+'のタスク操作'}><MoreHorizontal size={15}/></summary><div><button onClick={e=>run(e,()=>onFavorite(task))}><Star size={12}/>{task.favorite?'お気に入り解除':'お気に入り登録'}</button><button onClick={e=>run(e,()=>onMove(task))}><ArrowRight size={12}/>移動</button><button onClick={e=>run(e,()=>onDuplicate(task))}><Copy size={12}/>複製</button><button onClick={e=>run(e,()=>onDelete(task))}><Trash2 size={12}/>削除</button></div></details>
}
