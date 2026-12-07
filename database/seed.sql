-- UniManage University Management System
-- Default course fee structures
-- Run after importing schema.sql
-- Contains no personal student or faculty records

BEGIN;

INSERT INTO public.fee (
    course,
    semester1,
    semester2,
    semester3,
    semester4,
    semester5,
    semester6,
    semester7,
    semester8
)
VALUES
    ('B.Tech', 52000, 52000, 52000, 52000, 52000, 52000, 52000, 52000),
    ('BA',     22000, 22000, 22000, 22000, 22000, 22000, 0, 0),
    ('BBA',    30000, 30000, 30000, 30000, 30000, 30000, 0, 0),
    ('BCA',    32000, 32000, 32000, 32000, 32000, 32000, 0, 0),
    ('Bsc',    28000, 28000, 28000, 28000, 28000, 28000, 0, 0),
    ('MA',     24000, 24000, 24000, 24000, 0, 0, 0, 0),
    ('MBA',    60000, 60000, 60000, 60000, 0, 0, 0, 0),
    ('MCA',    40000, 40000, 40000, 40000, 0, 0, 0, 0),
    ('MCom',   25000, 25000, 25000, 25000, 0, 0, 0, 0),
    ('Msc',    35000, 35000, 35000, 35000, 0, 0, 0, 0)
ON CONFLICT (course) DO NOTHING;

COMMIT;