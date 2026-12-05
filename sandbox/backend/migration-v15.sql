-- 餐饮直营帝国 · twin 云存档历史版本表（后端一期 v1.5，BACKEND-DESIGN §7.1）
-- 在 Supabase 项目的 SQL Editor 中整段执行一次即可。
-- 只新增一张表，不改 public.game_saves、不动手游的任何行与策略。
-- 客户端顺序约定：上传覆盖前先 insert 本表归档旧行，再 upsert game_saves（顺序不可反）。

create table if not exists public.game_save_history (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  slot_key    text not null,               -- 原槽位：twin-main / twin-slot-1 / twin-slot-2 / twin-slot-3
  payload     jsonb not null,              -- 被覆盖前的整行 payload（packed 包装原样，含 rev/device/stats）
  digest      text,                        -- 原行摘要（与 game_saves.digest 同算法）
  game_day    integer,                     -- 原行游戏天数
  saved_at    timestamptz,                 -- 原版本存档时刻（包装层 savedAt）
  archived_at timestamptz not null default now()
);

create index if not exists game_save_history_user_slot_archived_idx
  on public.game_save_history (user_id, slot_key, archived_at desc);

alter table public.game_save_history enable row level security;

-- 每位玩家只能读写自己的历史版本（与 game_saves 现行 4 条策略同口径）
create policy "read own save history"
  on public.game_save_history for select
  using (auth.uid() = user_id);

create policy "insert own save history"
  on public.game_save_history for insert
  with check (auth.uid() = user_id);

create policy "update own save history"
  on public.game_save_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "delete own save history"
  on public.game_save_history for delete
  using (auth.uid() = user_id);
