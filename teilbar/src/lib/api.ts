import { allocate, type Share, type Weight } from './money';
import { supabase } from './supabase';

export type Project = { id: string; name: string; currency: string; default_key_id: string | null; created_at: string };
export type Member = { id: string; project_id: string; display_name: string; user_id: string | null; role: 'owner' | 'member' };
export type SplitKey = { id: string; name: string; auto_include: boolean; weights: Weight[] };
export type Expense = {
  id: string;
  kind: 'expense' | 'transfer';
  title: string;
  amount_cents: number;
  payer_member_id: string;
  spent_on: string;
  split_key_id: string | null;
  shares: Share[];
};
export type ProjectData = { project: Project; members: Member[]; keys: SplitKey[]; expenses: Expense[]; me: Member | null };

function check<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data as T;
}

export async function listProjects(): Promise<(Project & { memberCount: number })[]> {
  const rows = check(
    await supabase.from('projects').select('id, name, currency, default_key_id, created_at, members(count)').order('created_at', { ascending: false }),
  ) as (Project & { members: { count: number }[] })[];
  return rows.map(({ members, ...p }) => ({ ...p, memberCount: members[0]?.count ?? 0 }));
}

export async function loadProject(projectId: string, userId: string): Promise<ProjectData> {
  const [project, members, keys, expenses] = await Promise.all([
    supabase.from('projects').select('id, name, currency, default_key_id, created_at').eq('id', projectId).single(),
    supabase.from('members').select('id, project_id, display_name, user_id, role').eq('project_id', projectId).order('created_at'),
    supabase.from('split_keys').select('id, name, auto_include, split_key_weights(member_id, weight)').eq('project_id', projectId).order('created_at'),
    supabase
      .from('expenses')
      .select('id, kind, title, amount_cents, payer_member_id, spent_on, split_key_id, expense_shares(member_id, amount_cents)')
      .eq('project_id', projectId)
      .order('spent_on', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);
  const m = check(members) as Member[];
  type KeyRow = { id: string; name: string; auto_include: boolean; split_key_weights: { member_id: string; weight: number | string }[] };
  type ExpRow = Omit<Expense, 'shares'> & { amount_cents: number | string; expense_shares: { member_id: string; amount_cents: number | string }[] };
  return {
    project: check(project) as Project,
    members: m,
    me: m.find((x) => x.user_id === userId) ?? null,
    keys: (check(keys) as KeyRow[]).map((k) => ({
      id: k.id,
      name: k.name,
      auto_include: k.auto_include,
      weights: k.split_key_weights.map((w) => ({ memberId: w.member_id, weight: Number(w.weight) })),
    })),
    expenses: (check(expenses) as ExpRow[]).map(({ expense_shares, ...e }) => ({
      ...e,
      amount_cents: Number(e.amount_cents), // bigint kommt als Zahl oder Text
      shares: expense_shares.map((s) => ({ memberId: s.member_id, amountCents: Number(s.amount_cents) })),
    })),
  };
}

export async function createProject(name: string, currency: string, myName: string): Promise<string> {
  return check(await supabase.rpc('create_project', { p_name: name, p_currency: currency, p_my_name: myName })) as string;
}

export async function renameProject(projectId: string, name: string, currency: string) {
  check(await supabase.from('projects').update({ name: name.trim(), currency }).eq('id', projectId));
}

export async function deleteProject(projectId: string) {
  check(await supabase.from('projects').delete().eq('id', projectId));
}

export async function addPlaceholder(projectId: string, name: string) {
  check(await supabase.from('members').insert({ project_id: projectId, display_name: name.trim() }));
}

export async function renameMember(memberId: string, name: string) {
  check(await supabase.from('members').update({ display_name: name.trim() }).eq('id', memberId));
}

export async function deleteMember(memberId: string) {
  check(await supabase.from('members').delete().eq('id', memberId));
}

export async function leaveProject(projectId: string) {
  check(await supabase.rpc('leave_project', { p_project: projectId }));
}

export async function saveSplitKey(
  projectId: string,
  keyId: string | null,
  name: string,
  autoInclude: boolean,
  weights: Weight[],
  makeDefault: boolean,
): Promise<string> {
  return check(
    await supabase.rpc('save_split_key', {
      p_project: projectId,
      p_key: keyId,
      p_name: name,
      p_auto_include: autoInclude,
      p_weights: weights.map((w) => ({ member_id: w.memberId, weight: w.weight })),
      p_make_default: makeDefault,
    }),
  ) as string;
}

export async function deleteSplitKey(keyId: string) {
  check(await supabase.from('split_keys').delete().eq('id', keyId));
}

export type ExpenseInput = {
  id: string | null;
  kind: 'expense' | 'transfer';
  title: string;
  amountCents: number;
  payerId: string;
  spentOn: string;
  splitKeyId: string | null;
  weights: Weight[];
};

export async function saveExpense(projectId: string, e: ExpenseInput): Promise<string> {
  const shares = allocate(e.amountCents, e.weights);
  return check(
    await supabase.rpc('save_expense', {
      p_project: projectId,
      p_expense: e.id,
      p_kind: e.kind,
      p_title: e.title,
      p_amount_cents: e.amountCents,
      p_payer: e.payerId,
      p_spent_on: e.spentOn,
      p_split_key: e.splitKeyId,
      p_shares: shares.map((s) => ({ member_id: s.memberId, amount_cents: s.amountCents })),
    }),
  ) as string;
}

export async function deleteExpense(expenseId: string) {
  check(await supabase.from('expenses').delete().eq('id', expenseId));
}

export async function createInvite(projectId: string, memberId: string | null): Promise<string> {
  return check(await supabase.rpc('create_invite', { p_project: projectId, p_member: memberId })) as string;
}

export type InvitePreview = { project_name: string; member_name: string | null; valid: boolean };
export async function previewInvite(code: string): Promise<InvitePreview | null> {
  const rows = check(await supabase.rpc('invite_preview', { p_code: code })) as InvitePreview[];
  return rows[0] ?? null;
}

export async function acceptInvite(code: string, displayName: string): Promise<string> {
  return check(await supabase.rpc('accept_invite', { p_code: code, p_display_name: displayName })) as string;
}

export async function getMyName(userId: string): Promise<string> {
  const { data } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle();
  return (data?.display_name as string | undefined) ?? '';
}

export async function setMyName(userId: string, name: string) {
  check(await supabase.from('profiles').upsert({ id: userId, display_name: name.trim() }));
}
