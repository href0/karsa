-- The storage of ../ARCHITECTURE.md in the SQL of SQLite. Dates are text, so their form is checked here.
create table if not exists customers (
  id text primary key not null
);
create table if not exists orders (
  id          integer primary key,
  customer_id text    references customers (id),
  status      text    not null check (status in ('DRAFT', 'PROCESSING', 'SHIPPED')),
  payment     text    not null check (payment in ('UNPAID', 'CREDIT', 'PAID')),
  total       integer not null check (typeof(total) = 'integer' and total between 0 and 1000000000),
  change      integer not null check (typeof(change) = 'integer' and change between 0 and 1000000000),
  due_date    text    check (due_date is date(due_date)),
  check ((status = 'DRAFT') = (payment = 'UNPAID')),
  check ((payment = 'CREDIT') = (due_date is not null)),
  check (payment = 'PAID' or change = 0),
  check (payment <> 'CREDIT' or customer_id is not null)
);
create table if not exists payments (
  order_id    integer primary key references orders (id),
  received    integer not null check (typeof(received) = 'integer' and received between 0 and 1000000000),
  recorded_by text    not null,
  recorded_at text    not null
);
