import {facilityTaskError} from './facilities';
import type {FacilityWork} from './facilities';
import {dependencyError,productivityError} from './productivity';
import type {ChecklistItem,Waiting} from './productivity';
import {dateError} from './dates';
import type {AuditEntry,Comment,DriveLink,RepeatConfig} from './studio';
export type Task = {
  id: string; name: string; memo: string; project: string; parent: string;
  start: string; due: string; owner: string; collaborators: string[];
  priority: string; status: string;
  ownerId?: string; collaboratorIds?: string[];
  facilityWork?:FacilityWork[];waiting?:Waiting;prerequisiteIds?:string[];checklist?:ChecklistItem[];favorite?:boolean;dueTime?:string; comments?:Comment[]; history?:AuditEntry[]; links?:DriveLink[];
  repeat?:RepeatConfig|null; recurrenceId?:string; occurrenceKey?:string; scheduledDate?:string;
  createdAt?: string; completedAt?: string | null; source?: 'user'|'business-candidate'|'legacy-unknown';
  seedKey?: string; recurrenceHint?: string; manualOrder?: number; importFingerprint?: string;
  deletedAt?: string; deleteBatch?: string;
};
export type Member = { id: string; name: string; active: boolean; accountUserId: string | null;retiredSample?:boolean };
export type Workspace = { schemaVersion: 2; tasks: Task[]; members: Member[] };
export const STORAGE_KEY = 'komorebi-workspace-v2';
export const LEGACY_KEY = 'komorebi-v1';
export const initialMemberNames = ['サンプルA 担当一', 'サンプルB 担当二', 'サンプルC 担当三', 'サンプルD 担当四'];
export const defaultMembers = (): Member[] => initialMemberNames.map((name, i) => ({ id: `member-${i + 1}`, name, active: true, accountUserId: null }));
const normalizedName = (name: string) => name.normalize('NFKC').replace(/[\s\u3000]+/g, '').toLocaleLowerCase('ja');
export function memberNameError(name: string, members: Member[], exceptId?: string) {
  if (!name.trim()) return '氏名を入力してください。';
  if (name.trim().length > 80) return '氏名は80文字以内で入力してください。';
  if (members.some(m => m.id !== exceptId && normalizedName(m.name) === normalizedName(name))) return '同じ氏名のメンバーが登録されています。無効なメンバーも確認してください。';
  return '';
}
export function migrateTasks(tasks: Task[], inputMembers = defaultMembers()): Workspace {
  const members = inputMembers.map(m => ({ ...m }));
  function resolve(name: string, id?: string) {
    const existing = members.find(m => (id && m.id === id) || (!id && m.name === name));
    if (existing) return existing.id;
    // Imported names are retained even when they were not in the original fixed choices.
    const member = { id: id || `legacy-${encodeURIComponent(name)}`, name: name || '氏名未設定', active: true, accountUserId: null };
    members.push(member);
    return member.id;
  }
  const converted = tasks.map(t => ({ ...t, ownerId: t.owner || t.ownerId ? resolve(t.owner, t.ownerId) : '', collaboratorIds: t.collaborators.map((name, i) => resolve(name, t.collaboratorIds?.[i])) }));
  return { schemaVersion: 2, tasks: converted, members };
}
function validTasks(value: unknown): value is Task[] {
  return Array.isArray(value) && value.every(t => t && ['id','name','memo','project','parent','start','due','owner','priority','status'].every(k => typeof t[k] === 'string') && Array.isArray(t.collaborators) && t.collaborators.every((n: unknown) => typeof n === 'string') && (t.ownerId === undefined || typeof t.ownerId === 'string') && (t.collaboratorIds === undefined || (Array.isArray(t.collaboratorIds) && t.collaboratorIds.every((n: unknown) => typeof n === 'string'))));
}
export function readWorkspace(storage: Pick<Storage, 'getItem'>, fallbackTasks: Task[]): Workspace {
  const saved = storage.getItem(STORAGE_KEY);
  if (saved !== null) {
    const data = JSON.parse(saved);
    if (data.schemaVersion !== 2 || !validTasks(data.tasks) || !Array.isArray(data.members) || !data.members.every((m: Member) => m && typeof m.id === 'string' && typeof m.name === 'string' && typeof m.active === 'boolean' && (m.accountUserId === null || typeof m.accountUserId === 'string'))) throw new Error('保存データの形式を確認できませんでした。');
    return migrateTasks(data.tasks, data.members);
  }
  const legacy = storage.getItem(LEGACY_KEY);
  if (legacy !== null) {
    const data = JSON.parse(legacy);
    if (!validTasks(data)) throw new Error('以前の保存データを読み込めませんでした。');
    return migrateTasks(data);
  }
  return migrateTasks(fallbackTasks);
}
export function displayTasks(tasks: Task[], members: Member[]): Task[] {
  return tasks.map(t => {
    const children = tasks.filter(c => c.parent === t.id);
    return { ...t, owner: members.find(m => m.id === t.ownerId)?.name ?? t.owner,
      collaborators: t.collaborators.map((n, i) => members.find(m => m.id === t.collaboratorIds?.[i])?.name ?? n),
      status: children.length ? (children.every(c => c.status === '完了') ? '完了' : children.every(c=>c.status==='要確認')?'要確認':'進行中') : t.status };
  });
}
export function validateTask(task: Task, tasks: Task[], members: Member[], destination: string, dependencyTasks:Task[]=tasks) {
  if (!task.name.trim()) return 'タスク名を入力してください。';
  if (destination === 'project' && !task.project) return '案件を選択してください。';
  const invalidDate=dateError(task.start,task.due);if(invalidDate)return invalidDate;
  const productivity=facilityTaskError(task)||productivityError(task)||dependencyError(task,dependencyTasks);if(productivity)return productivity;
  const original = tasks.find(t => t.id === task.id);
  const member = members.find(m => m.id === task.ownerId);
  if ((task.ownerId && !member) || (member && !member.active && original?.ownerId !== task.ownerId)) return '有効な主担当者を選択してください。';
  if (task.collaboratorIds?.some(id => !members.some(m => m.id === id && (m.active || original?.collaboratorIds?.includes(id))))) return '共同担当者を選び直してください。';
  if (task.parent) {
    const parent = tasks.find(t => t.id === task.parent);
    if (!parent || parent.id === task.id || parent.parent || parent.project !== task.project || tasks.some(t => t.parent === task.id)) return '同じ登録先の上位タスクを選択してください。';
  }
  return '';
}
export function upsertTask(tasks: Task[], updated: Task) {
  const next = tasks.some(t => t.id === updated.id) ? tasks.map(t => t.id === updated.id ? updated : t) : [...tasks, updated];
  return next.map(t => t.parent === updated.id ? { ...t, project: updated.project } : t);
}
