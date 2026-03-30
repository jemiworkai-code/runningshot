# RunSnap 설정 & 실행 가이드

## 1. Supabase 프로젝트 생성

1. https://supabase.com 접속 → 로그인
2. "New project" 클릭 → 이름/비밀번호 입력 후 생성 (약 1분 소요)

---

## 2. 데이터베이스 테이블 생성

Supabase 대시보드 → **SQL Editor** 클릭 → 아래 SQL 붙여넣고 **Run** 클릭:

```sql
-- 러닝 기록 테이블
create table runs (
  id uuid default gen_random_uuid() primary key,
  date date not null,
  distance_km numeric(6,2) not null,
  duration_seconds integer not null,
  calories integer,
  memo text,
  photo_url text,
  created_at timestamp with time zone default now()
);

-- 누구나 읽기/쓰기 가능 (로그인 없는 MVP용)
alter table runs enable row level security;

create policy "Anyone can read runs"
  on runs for select using (true);

create policy "Anyone can insert runs"
  on runs for insert with check (true);

create policy "Anyone can update runs"
  on runs for update using (true);

create policy "Anyone can delete runs"
  on runs for delete using (true);
```

---

## 3. Storage 버킷 생성

Supabase 대시보드 → **Storage** → **New bucket** 클릭:
- 이름: `run-photos`
- Public bucket: ✅ 체크 (공개)
- 생성 후 **Policies** 탭 → "Allow public access" 활성화

또는 SQL Editor에서:

```sql
insert into storage.buckets (id, name, public)
values ('run-photos', 'run-photos', true);

create policy "Public read access"
  on storage.objects for select
  using (bucket_id = 'run-photos');

create policy "Public upload access"
  on storage.objects for insert
  with check (bucket_id = 'run-photos');

create policy "Public update access"
  on storage.objects for update
  using (bucket_id = 'run-photos');
```

---

## 4. 환경변수 설정

Supabase 대시보드 → **Project Settings** → **API** 에서:
- **Project URL** 복사
- **anon public** 키 복사

프로젝트 폴더에서 `.env.local` 파일 생성:

```bash
# .env.local.example 을 복사해서 .env.local 만들기
cp .env.local.example .env.local
```

`.env.local` 파일 열어서 값 채우기:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXV...
```

---

## 5. 로컬 실행

```bash
# 의존성 설치 (처음 한 번만)
npm install

# 개발 서버 실행
npm run dev
```

브라우저에서 http://localhost:3000 접속

---

## 6. Vercel 배포

### 방법 A: GitHub 연동 (권장)

1. GitHub에 저장소 생성 후 코드 올리기
2. https://vercel.com 로그인 → **Add New Project**
3. GitHub 저장소 선택
4. **Environment Variables** 에 아래 2개 추가:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. **Deploy** 클릭 → 완료!

### 방법 B: Vercel CLI

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
vercel

# 환경변수 추가
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY

# 재배포
vercel --prod
```

---

## 화면 구성

| 화면 | URL | 설명 |
|------|-----|------|
| 홈 (목록) | `/` | 러닝 기록 목록 + 총계 |
| 기록 작성 | `/runs/new` | 날짜/거리/시간 등 입력 |
| 기록 상세 | `/runs/[id]` | 상세 보기 + 사진 업로드 |
| 인증 카드 | `/runs/[id]/card` | 사진+기록 합성 + 다운로드 |

---

## 자주 발생하는 오류

### "Supabase 환경변수가 설정되지 않았습니다"
→ `.env.local` 파일이 있는지, 값이 올바른지 확인

### 사진 업로드 실패
→ Supabase Storage에서 `run-photos` 버킷이 public으로 생성되었는지 확인
→ Storage Policies에서 업로드 권한이 있는지 확인

### 데이터가 안 보임
→ SQL Editor에서 `select * from runs;` 실행해서 데이터 확인
→ Row Level Security 정책이 제대로 생성됐는지 확인
