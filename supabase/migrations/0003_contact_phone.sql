-- Contact에 전화번호 추가 (2026-12-16)
-- SQL Editor에서 실행. 여러 번 실행해도 안전하다. 기존 설정값은 그대로 둔다.
alter table public.settings add column if not exists contact_phone text not null default '';
