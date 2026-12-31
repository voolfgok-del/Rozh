-- Приклад таблиць (PostgreSQL)
create table bills (id serial primary key, title text, card text, holder text);
create table items (id serial primary key, bill_id int references bills on delete cascade, name text, sum numeric(12,2) not null);
create table people (id serial primary key, bill_id int references bills on delete cascade, name text, amt numeric(12,2), paid boolean default false);
create table photos (id serial primary key, bill_id int references bills on delete cascade, url text not null);
