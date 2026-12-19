alter table leads add column if not exists form_owns_home text not null default '';
alter table leads add column if not exists form_bill_range text not null default '';
alter table leads add column if not exists form_sun_exposure text not null default '';
alter table leads add column if not exists form_credit_range text not null default '';
alter table leads add column if not exists form_existing_solar text not null default '';
alter table leads add column if not exists qualification_answers jsonb not null default '[]'::jsonb;

update leads
set form_owns_home = case
  when is_homeowner is true then 'Yes'
  when is_homeowner is false then 'No'
  else form_owns_home
end
where form_owns_home = '';

update leads
set form_bill_range = case
  when monthly_bill is null then form_bill_range
  when monthly_bill < 100 then 'Under $100'
  when monthly_bill < 150 then '$100-150'
  when monthly_bill < 250 then '$150-250'
  when monthly_bill < 350 then '$250-350'
  else '$350+'
end
where form_bill_range = '';

update leads
set form_credit_range = case
  when credit_tier ilike '%excellent%' or credit_tier ilike '%720%' then 'Excellent (720+)'
  when credit_tier ilike '%good%' or credit_tier ilike '%680%' then 'Good (680-719)'
  when credit_tier ilike '%fair%' or credit_tier ilike '%640%' then 'Fair (640-679)'
  when credit_tier ilike '%poor%' or credit_tier ilike '%below%' or credit_tier ilike '%low%' then 'Below 640'
  when credit_tier = '' then ''
  else 'Not sure'
end
where form_credit_range = '';

update leads
set form_sun_exposure = case
  when roof_shade_fit ilike '%mostly%' or roof_shade_fit ilike '%heavy%' or roof_shade_fit ilike '%shaded%' then 'Mostly shaded'
  when roof_shade_fit ilike '%partial%' or roof_shade_fit ilike '%light shade%' or roof_shade_fit ilike '%shade%' then 'Partial shade'
  when roof_shade_fit <> '' then 'Full sun'
  else form_sun_exposure
end
where form_sun_exposure = '';

update leads
set form_existing_solar = 'No'
where form_existing_solar = '';
