create table settings(key text primary key, value text not null);
create table users(id serial primary key, phone text unique not null, name text not null, pass_hash text not null, role text not null default 'staff' check(role in('owner','manager','staff')), status text not null default 'active' check(status in('active','blocked')), created_at timestamptz not null default now());
create table sessions(token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null, created_at timestamptz not null default now());
create table owners(id serial primary key, name text not null, phone text not null default '', note text not null default '', active boolean not null default true, created_at timestamptz not null default now());
create table drivers(id serial primary key, name text not null, phone text not null, cnic text not null default '', licence text not null default '', licence_expiry text, daily_wage int not null default 0 check(daily_wage>=0), active boolean not null default true, created_at timestamptz not null default now());
create table vehicles(
  id serial primary key, reg_no text unique not null, make text not null, model text not null, year int, color text not null default '', category text not null default 'car',
  transmission text not null default 'manual', fuel text not null default 'petrol', seats int, chassis text not null default '', engine_no text not null default '',
  daily_rate int not null check(daily_rate>0), weekly_rate int, monthly_rate int, driver_rate int not null default 0, km_limit int not null default 0, extra_km_rate int not null default 0,
  odometer int not null default 0, service_at int, token_until text, insurance_until text, tracker text not null default '', note text not null default '',
  owner_id int references owners, owner_pct int not null default 0 check(owner_pct between 0 and 100), active boolean not null default true, created_at timestamptz not null default now());
create table vehicle_blocks(id serial primary key, vehicle_id int not null references vehicles, start_at timestamptz not null, end_at timestamptz not null, reason text not null, check(end_at>start_at));
create table customers(
  id serial primary key, name text not null, phone text not null, phone2 text not null default '', cnic text not null default '', address text not null default '', licence text not null default '', licence_expiry text,
  ref_name text not null default '', ref_phone text not null default '', note text not null default '', blocked boolean not null default false, block_reason text not null default '', created_at timestamptz not null default now());
create unique index on customers(cnic) where cnic<>'';
create index on customers(phone);
create table bookings(
  id serial primary key, client_key text unique not null, vehicle_id int not null references vehicles, customer_id int not null references customers, driver_id int references drivers, with_driver boolean not null default false,
  start_at timestamptz not null, end_at timestamptz not null, out_at timestamptz, returned_at timestamptz, pickup text not null default '', dropoff text not null default '', destination text not null default '',
  days int not null, daily_rate int not null, rent int not null check(rent>=0), driver_total int not null default 0, driver_wage int not null default 0, discount int not null default 0 check(discount>=0), km_limit int not null default 0, extra_km_rate int not null default 0,
  deposit_due int not null default 0, odo_out int, odo_in int, fuel_out int, fuel_in int, items_out text not null default '', note_out text not null default '', note_in text not null default '', note text not null default '',
  owner_id int references owners, owner_pct int not null default 0, status text not null default 'booked' check(status in('booked','out','returned','cancelled')), cancel_reason text, created_by int references users, created_at timestamptz not null default now(), check(end_at>start_at));
create index on bookings(vehicle_id,start_at);
create index on bookings(status,end_at);
create index on bookings(customer_id);
create table charges(id serial primary key, booking_id int not null references bookings, kind text not null check(kind in('late','extra_km','fuel','damage','toll','fine','cancel','other')), amount int not null check(amount>0), note text not null default '', void_reason text, created_by int references users, created_at timestamptz not null default now());
create index on charges(booking_id);
create table payments(id serial primary key, client_key text unique not null, booking_id int not null references bookings, kind text not null check(kind in('payment','refund','deposit_in','deposit_out','deposit_use')), amount int not null check(amount>0), method text not null, note text not null default '', void_reason text, created_by int references users, created_at timestamptz not null default now());
create index on payments(booking_id);
create index on payments(created_at);
create table expenses(id serial primary key, client_key text unique not null, category text not null check(category in('fuel','service','repair','tyre','token','insurance','wash','challan','office','salary','other','driver_pay','owner_pay')), amount int not null check(amount>0), method text not null default 'cash', vehicle_id int references vehicles, driver_id int references drivers, owner_id int references owners, owner_bears boolean not null default false, note text not null default '', void_reason text, created_by int references users, created_at timestamptz not null default now(), check(category<>'driver_pay' or driver_id is not null), check(category<>'owner_pay' or owner_id is not null));
create index on expenses(created_at);
create table docs(id serial primary key, ref_type text not null check(ref_type in('customer','vehicle','driver','booking','business')), ref_id int not null, kind text not null, file text not null, mime text not null, created_by int references users, created_at timestamptz not null default now());
create index on docs(ref_type,ref_id);
create table audit_log(id serial primary key, user_id int references users, action text not null, target text not null default '', detail text not null default '', created_at timestamptz not null default now());
