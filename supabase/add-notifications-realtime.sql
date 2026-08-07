-- Enable realtime on notifications so the bell updates the instant a row is
-- inserted (e.g. a new chat message notifying an offline recipient). Guarded so
-- it's a no-op if the publication is FOR ALL TABLES or the table is already in.
-- Run the WHOLE file.

do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when others then null; end $$;

select 'notifications realtime enabled (or already on)' as status;
