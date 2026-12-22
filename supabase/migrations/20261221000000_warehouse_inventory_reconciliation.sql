-- Warehouse inventory imports: order-scoped source locations, atomic reconcile and
-- opt-in allocation-scoped search/packing. No customer data is stored in this migration.
create table if not exists public.order_warehouse_items (
  order_id uuid not null references public.orders(id) on delete cascade,
  items_db_id uuid not null references public.items_db(id) on delete restrict,
  storeroom text not null,
  default_bin text not null,
  source_qty integer not null check (source_qty >= 0),
  source_description text not null default '',
  source_remarks text not null default '',
  updated_at timestamptz not null default now(),
  primary key (order_id, items_db_id, storeroom, default_bin),
  check (btrim(storeroom) <> '' and btrim(default_bin) <> '')
);
alter table public.order_warehouse_items enable row level security;
revoke all on public.order_warehouse_items from public, anon, authenticated;
grant select on public.order_warehouse_items to authenticated;
grant all on public.order_warehouse_items to service_role;
-- Staff/packer catalogue access follows the existing items_db and allocations policies.
create policy warehouse_items_read on public.order_warehouse_items
  for select to authenticated using ((select public.is_staff_or_packer()));
grant insert, update, delete on public.order_warehouse_items to authenticated;
create policy warehouse_items_admin_write on public.order_warehouse_items
  for all to authenticated
  using ((select public.get_user_role()) in ('admin','director','executive','project_lead'))
  with check ((select public.get_user_role()) in ('admin','director','executive','project_lead'));
create index if not exists order_warehouse_items_bin_idx
  on public.order_warehouse_items(order_id, default_bin);

create or replace function public.reconcile_warehouse_inventory(p_order_id uuid, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  v_client uuid; v_dest uuid; v_item uuid; v_alloc uuid;
  v_expected numeric; v_packed numeric; v_matches integer;
  v_source record; v_new_items int := 0; v_added int := 0;
  v_changed int := 0; v_same int := 0; v_total int := 0;
begin
  if current_user not in ('postgres','service_role','supabase_admin')
     and public.get_user_role() not in ('admin','director','executive','project_lead') then
    raise exception 'Not authorized to reconcile warehouse inventory' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array'
     or jsonb_array_length(p_rows) not between 1 and 10000 then
    raise exception 'Expected 1–10000 warehouse rows';
  end if;
  select client_id into v_client from public.orders where id=p_order_id for update;
  if v_client is null then raise exception 'Order not found'; end if;
  select id into v_dest from public.destinations where code='UNASSIGNED' and active;
  if v_dest is null then raise exception 'Active UNASSIGNED destination not found'; end if;

  -- Validate the entire input before making any changes. Never silently coerce malformed quantities.
  if exists (select 1 from jsonb_to_recordset(p_rows)
      as r(item_num text,description text,storeroom text,default_bin text,qty numeric,remarks text)
    where nullif(btrim(r.item_num),'') is null or nullif(btrim(r.storeroom),'') is null
      or nullif(btrim(r.default_bin),'') is null or r.qty is null or r.qty < 0
      or r.qty <> floor(r.qty) or r.qty > 2147483647) then
    raise exception 'Invalid item, storeroom, bin or quantity';
  end if;
  if exists (select 1 from jsonb_to_recordset(p_rows)
      as r(item_num text,storeroom text,default_bin text)
    group by upper(btrim(r.item_num)),upper(btrim(r.storeroom)),upper(btrim(r.default_bin))
    having count(*) > 1) then
    raise exception 'Duplicate item/storeroom/bin in file; resolve before importing';
  end if;

  for v_source in select upper(btrim(r.item_num)) as item_num,
      sum(r.qty)::integer as qty,
      coalesce(max(nullif(btrim(r.description),'')),'') as description
    from jsonb_to_recordset(p_rows) as r(item_num text,description text,qty numeric)
    group by 1 order by 1
  loop
    select count(*) into v_matches from public.items_db
      where client_id=v_client and upper(btrim(item_num))=v_source.item_num;
    if v_matches > 1 then raise exception 'Ambiguous catalog item %',v_source.item_num; end if;
    select id into v_item from public.items_db
      where client_id=v_client and upper(btrim(item_num))=v_source.item_num;
    if v_item is null then
      insert into public.items_db(client_id,item_num,description,expected_qty,packed_qty)
      values(v_client,v_source.item_num,nullif(v_source.description,''),0,0)
      on conflict(client_id,item_num) do nothing returning id into v_item;
      if v_item is null then
        select id into v_item from public.items_db where client_id=v_client and item_num=v_source.item_num;
      else v_new_items := v_new_items + 1; end if;
    end if;

    -- Do not silently reassign known-destination items or replace work on another order.
    if exists (select 1 from public.order_item_allocation
      where order_id=p_order_id and items_db_id=v_item and destination_id<>v_dest) then
      raise exception 'Item % already has a destination allocation; reconcile it separately',v_source.item_num;
    end if;
    select id,expected_qty,packed_qty into v_alloc,v_expected,v_packed
      from public.order_item_allocation
      where order_id=p_order_id and items_db_id=v_item and destination_id=v_dest for update;
    if v_source.qty < coalesce(v_packed,0) then
      raise exception 'Item % quantity % is below packed quantity %',v_source.item_num,v_source.qty,v_packed;
    end if;
    if v_alloc is null then
      insert into public.order_item_allocation(order_id,items_db_id,destination_id,expected_qty,packed_qty,is_standard_box)
        values(p_order_id,v_item,v_dest,v_source.qty,0,false);
      v_added:=v_added+1;
    elsif v_expected is distinct from v_source.qty then
      update public.order_item_allocation set expected_qty=v_source.qty,updated_at=now() where id=v_alloc;
      v_changed:=v_changed+1;
    else v_same:=v_same+1;
    end if;
    -- The global catalog balance is a roll-up across projects. Apply only the delta.
    update public.items_db
      set expected_qty=expected_qty + (v_source.qty-coalesce(v_expected,0)),
          description=case when nullif(btrim(description),'') is null then nullif(v_source.description,'') else description end,
          updated_at=now()
      where id=v_item and (v_source.qty<>coalesce(v_expected,0)
        or (nullif(btrim(description),'') is null and v_source.description<>''));
    -- Replace locations only for THIS order/item; omissions from the file stay intact.
    delete from public.order_warehouse_items where order_id=p_order_id and items_db_id=v_item
      and not exists (select 1 from jsonb_to_recordset(p_rows) as r(item_num text,storeroom text,default_bin text)
        where upper(btrim(r.item_num))=v_source.item_num
          and upper(btrim(r.storeroom))=order_warehouse_items.storeroom
          and upper(btrim(r.default_bin))=order_warehouse_items.default_bin);
    insert into public.order_warehouse_items(order_id,items_db_id,storeroom,default_bin,source_qty,source_description,source_remarks)
      select p_order_id,v_item,upper(btrim(r.storeroom)),upper(btrim(r.default_bin)),
        r.qty::integer,coalesce(btrim(r.description),''),coalesce(btrim(r.remarks),'')
      from jsonb_to_recordset(p_rows)
        as r(item_num text,description text,storeroom text,default_bin text,qty numeric,remarks text)
      where upper(btrim(r.item_num))=v_source.item_num
      on conflict(order_id,items_db_id,storeroom,default_bin) do update
        set source_qty=excluded.source_qty,source_description=excluded.source_description,
            source_remarks=excluded.source_remarks,updated_at=now()
        where (order_warehouse_items.source_qty,order_warehouse_items.source_description,order_warehouse_items.source_remarks)
          is distinct from (excluded.source_qty,excluded.source_description,excluded.source_remarks);
    v_total:=v_total+v_source.qty;
  end loop;
  return jsonb_build_object('new_items',v_new_items,'added_allocations',v_added,
    'changed_allocations',v_changed,'unchanged_allocations',v_same,'total_qty',v_total,
    'source_rows',jsonb_array_length(p_rows));
end;
$$;
revoke all on function public.reconcile_warehouse_inventory(uuid,jsonb) from public,anon;
grant execute on function public.reconcile_warehouse_inventory(uuid,jsonb) to authenticated,service_role;

-- Managed orders use their own allocations instead of a client's global categories.
-- Return null for legacy orders, so existing mobile workflows remain unchanged.
create or replace function public.search_warehouse_order_catalog(
  p_order_id uuid, p_client_id uuid, p_query text default '', p_mode text default 'search',
  p_destination text default 'UNASSIGNED', p_standard_box boolean default null
)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $$
declare v_query text:=upper(btrim(coalesce(p_query,''))); v_dest text:=upper(coalesce(nullif(btrim(p_destination),''),'UNASSIGNED'));
  v_result jsonb;
begin
  if not exists(select 1 from public.orders where id=p_order_id and client_id=p_client_id) then
    raise exception 'Order/client mismatch' using errcode='42501';
  end if;
  if not exists(select 1 from public.order_warehouse_items where order_id=p_order_id) then return null; end if;
  if p_mode not in ('search','item','bin') then raise exception 'Invalid search mode'; end if;
  select coalesce(jsonb_agg(z.item order by z.item_num,z.id),'[]'::jsonb) into v_result
  from (
    select i.id,i.item_num,to_jsonb(i) || jsonb_build_object(
      'inventory_scope','order','expected_qty',a.expected_qty,'packed_qty',a.packed_qty,
      'description',coalesce(nullif(loc.description,''),i.description),
      'storage_label',loc.storage_label,'storage_locations',coalesce(loc.locations,'[]'::jsonb),
      'allocation_destination',d.code,
      'pkg_category',case when pc.id is not null then jsonb_build_object('id',pc.id,'label',pc.label) else null end,
      'maintenance_package_categories',case when pc.id is not null then jsonb_build_object('id',pc.id,'label',pc.label) else null end
    ) item
    from public.order_item_allocation a
    join public.items_db i on i.id=a.items_db_id and i.client_id=p_client_id
    join public.destinations d on d.id=a.destination_id
    left join public.pkg_category pc on pc.id=i.category_id
    left join lateral (
      select max(nullif(w.source_description,'')) description,
        string_agg(w.storeroom||' / '||w.default_bin,', ' order by w.storeroom,w.default_bin) storage_label,
        jsonb_agg(jsonb_build_object('storeroom',w.storeroom,'default_bin',w.default_bin,'qty',w.source_qty)
                  order by w.storeroom,w.default_bin) locations,
        bool_or(upper(w.default_bin)=v_query) exact_bin
      from public.order_warehouse_items w where w.order_id=a.order_id and w.items_db_id=i.id
    ) loc on true
    where a.order_id=p_order_id and d.code=v_dest
      and (p_standard_box is null or a.is_standard_box=p_standard_box
        -- An UNASSIGNED warehouse plan has no standard-box classification yet.
        -- Do not hide that pool merely because a packer opened a standard box.
        or (v_dest='UNASSIGNED' and p_standard_box=true and not exists(
          select 1 from public.order_item_allocation sa where sa.order_id=p_order_id
            and sa.destination_id=d.id and sa.is_standard_box)))
      and (
        (p_mode='item' and upper(btrim(i.item_num))=v_query)
        or (p_mode='bin' and coalesce(loc.exact_bin,false))
        or (p_mode='search' and (v_query='' or strpos(upper(coalesce(i.item_num,'')),v_query)>0
          or strpos(upper(coalesce(i.reference,'')),v_query)>0
          or strpos(upper(coalesce(loc.description,i.description,'')),v_query)>0
          or strpos(upper(coalesce(loc.storage_label,'')),v_query)>0))
      )
  ) z;
  return v_result;
end;
$$;
revoke all on function public.search_warehouse_order_catalog(uuid,uuid,text,text,text,boolean) from public,anon;
grant execute on function public.search_warehouse_order_catalog(uuid,uuid,text,text,text,boolean) to authenticated,service_role;

-- A row lock on the destination allocation serializes competing confirmations.
-- Only warehouse-managed orders are affected; legacy flows keep their previous behavior.
create or replace function public.guard_warehouse_packing_quota()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare v_order uuid; v_dest uuid; v_old_order uuid; v_old_dest uuid; v_expected numeric; v_packed numeric; v_self numeric:=0;
begin
  if not NEW.is_confirmed then return NEW; end if;
  select ov.order_id,d.id into v_order,v_dest from public.order_pkg_instance pi
    join public.order_pkg_overview ov on ov.id=pi.order_pkg_overview_id
    left join public.destinations d on d.code=upper(coalesce(nullif(btrim(pi.destination),''),'UNASSIGNED'))
    where pi.id=NEW.pkg_instance_id;
  if not exists(select 1 from public.order_warehouse_items where order_id=v_order) then return NEW; end if;
  if NEW.quantity is null or NEW.quantity<=0 or NEW.quantity<>floor(NEW.quantity) then
    raise exception 'Confirmed warehouse packing quantity must be a positive integer';
  end if;
  if v_dest is null then raise exception 'Unknown box destination'; end if;
  if TG_OP='UPDATE' then
    if OLD.is_confirmed and OLD.maintenance_db_id is not distinct from NEW.maintenance_db_id then
      select ov.order_id,d.id into v_old_order,v_old_dest from public.order_pkg_instance pi
        join public.order_pkg_overview ov on ov.id=pi.order_pkg_overview_id
        left join public.destinations d on d.code=upper(coalesce(nullif(btrim(pi.destination),''),'UNASSIGNED'))
        where pi.id=OLD.pkg_instance_id;
      if v_old_order=v_order and v_old_dest=v_dest then v_self:=coalesce(OLD.quantity,0); end if;
    end if;
  end if;
  select expected_qty,packed_qty into v_expected,v_packed
    from public.order_item_allocation where order_id=v_order and items_db_id=NEW.maintenance_db_id
      and destination_id=v_dest for update;
  if not found then raise exception 'Item is not allocated to this order and destination'; end if;
  if coalesce(v_packed,0)-v_self+NEW.quantity>v_expected then
    raise exception 'Packing quota exceeded. Remaining: %',greatest(0,v_expected-coalesce(v_packed,0)+v_self);
  end if;
  return NEW;
end;
$$;
revoke all on function public.guard_warehouse_packing_quota() from public,anon,authenticated;
create trigger guard_warehouse_packing_quota before insert or update on public.pkd_item
  for each row execute function public.guard_warehouse_packing_quota();
-- Keep allocations consistent even when edited from the existing dashboard.
create or replace function public.guard_warehouse_allocation_qty()
returns trigger language plpgsql security invoker set search_path=''
as $$
begin
  if exists(select 1 from public.order_warehouse_items where order_id=NEW.order_id)
     and (NEW.expected_qty<NEW.packed_qty or NEW.expected_qty<0 or NEW.expected_qty<>floor(NEW.expected_qty)) then
    raise exception 'Allocation quantity must be a whole number and not below packed quantity';
  end if;
  return NEW;
end;
$$;
revoke all on function public.guard_warehouse_allocation_qty() from public,anon,authenticated;
create trigger guard_warehouse_allocation_qty before insert or update on public.order_item_allocation
  for each row execute function public.guard_warehouse_allocation_qty();

-- Prevent moving a packed managed box into an unallocated destination.
create or replace function public.guard_warehouse_box_destination()
returns trigger language plpgsql security invoker set search_path=''
as $$
begin
  if upper(coalesce(nullif(btrim(OLD.destination),''),'UNASSIGNED')) <>
     upper(coalesce(nullif(btrim(NEW.destination),''),'UNASSIGNED'))
     and exists(select 1 from public.order_pkg_overview ov join public.order_warehouse_items w on w.order_id=ov.order_id
       where ov.id=NEW.order_pkg_overview_id)
     and exists(select 1 from public.pkd_item p where p.pkg_instance_id=NEW.id and p.is_confirmed) then
    raise exception 'Reconcile allocation and unpack the managed box before changing its destination';
  end if;
  return NEW;
end;
$$;
revoke all on function public.guard_warehouse_box_destination() from public,anon,authenticated;
create trigger guard_warehouse_box_destination before update of destination on public.order_pkg_instance
  for each row execute function public.guard_warehouse_box_destination();

-- All quantity changes for managed orders are serialized on the allocation, then
-- applied to pkd_item and the global packed rollup in the same transaction.
-- NULL means the order is legacy and the old client workflow should run.
create or replace function public.mutate_warehouse_packed_item(
  p_operation text, p_instance_id uuid default null, p_item_id uuid default null,
  p_row_id uuid default null, p_qty numeric default null
)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare
  v_instance uuid:=p_instance_id; v_item uuid:=p_item_id;
  v_order uuid; v_dest uuid; v_expected numeric; v_packed numeric; v_count int;
  v_row public.pkd_item%rowtype;
  v_old numeric:=0; v_new numeric; v_confirmed boolean; v_delta numeric;
begin
  if p_operation not in ('add','confirm','set','remove') then raise exception 'Invalid packing operation'; end if;
  if p_operation<>'add' then
    select * into v_row from public.pkd_item where id=p_row_id;
    if not found then return null; end if;
    v_instance:=v_row.pkg_instance_id; v_item:=v_row.maintenance_db_id;
  end if;
  select ov.order_id,d.id into v_order,v_dest from public.order_pkg_instance pi
    join public.order_pkg_overview ov on ov.id=pi.order_pkg_overview_id
    left join public.destinations d on d.code=upper(coalesce(nullif(btrim(pi.destination),''),'UNASSIGNED'))
    where pi.id=v_instance;
  if not exists(select 1 from public.order_warehouse_items where order_id=v_order) then return null; end if;
  select expected_qty,packed_qty into v_expected,v_packed
    from public.order_item_allocation where order_id=v_order and items_db_id=v_item
      and destination_id=v_dest for update;
  if not found then raise exception 'Item is not allocated to this order and destination'; end if;
  if p_operation='add' then
    select count(*) into v_count from public.pkd_item where pkg_instance_id=v_instance and maintenance_db_id=v_item;
    if v_count>1 then raise exception 'Duplicate box item rows; reconcile before packing'; end if;
    select * into v_row from public.pkd_item where pkg_instance_id=v_instance and maintenance_db_id=v_item for update;
  else
    select * into v_row from public.pkd_item where id=p_row_id for update;
    if not found or v_row.pkg_instance_id<>v_instance or v_row.maintenance_db_id is distinct from v_item then
      raise exception 'Box item changed; refresh and retry';
    end if;
  end if;
  if coalesce(v_row.is_confirmed,false) then v_old:=coalesce(v_row.quantity,0); end if;
  if p_operation='remove' then
    delete from public.media where pkd_item_id=v_row.id;
    delete from public.pkd_item where id=v_row.id;
    update public.items_db set packed_qty=greatest(0,coalesce(packed_qty,0)-v_old),updated_at=now() where id=v_item;
    return jsonb_build_object('success',true);
  end if;
  if p_operation='add' then v_new:=coalesce(v_row.quantity,0)+p_qty; v_confirmed:=true;
  elsif p_operation='confirm' then v_new:=coalesce(p_qty,v_row.quantity,1); v_confirmed:=true;
  else v_new:=p_qty; v_confirmed:=v_row.is_confirmed; end if;
  if v_new is null or v_new<=0 or v_new<>floor(v_new) or
     (p_operation='add' and (p_qty is null or p_qty<=0 or p_qty<>floor(p_qty))) then
    raise exception 'Packing quantity must be a positive integer';
  end if;
  if coalesce(v_packed,0)-v_old+v_new>v_expected then
    raise exception 'Packing quota exceeded. Remaining: %',greatest(0,v_expected-coalesce(v_packed,0)+v_old);
  end if;
  if v_row.id is null then
    insert into public.pkd_item(maintenance_db_id,pkg_instance_id,quantity,is_confirmed)
      values(v_item,v_instance,v_new,v_confirmed) returning * into v_row;
  else
    update public.pkd_item set quantity=v_new,is_confirmed=v_confirmed where id=v_row.id returning * into v_row;
  end if;
  v_delta:=(case when v_confirmed then v_new else 0 end)-v_old;
  if v_delta<>0 then
    update public.items_db set packed_qty=greatest(0,coalesce(packed_qty,0)+v_delta),updated_at=now() where id=v_item;
  end if;
  return to_jsonb(v_row);
end;
$$;
revoke all on function public.mutate_warehouse_packed_item(text,uuid,uuid,uuid,numeric) from public,anon;
grant execute on function public.mutate_warehouse_packed_item(text,uuid,uuid,uuid,numeric) to authenticated,service_role;
