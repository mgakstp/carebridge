# CareBridge Technical Documentation 🛠️

이 문서는 CareBridge 플랫폼의 기술 아키텍처, 사용된 기술 스택 및 API 엔드포인트에 대한 기술적인 명세를 포함합니다.

---

## 🏗️ 아키텍처 개요 (Architecture Overview)

CareBridge는 **Next.js 15 (App Router)**를 기반으로 구축된 풀스택 웹 애플리케이션입니다. 
- **Frontend**: React 서버 컴포넌트와 클라이언트 컴포넌트를 혼합하여 성능을 최적화했습니다.
- **Backend (API)**: Next.js API Routes를 통해 서버 로직을 처리하며, Supabase를 직접 호출하거나 AI 모델과 통신합니다.
- **Database**: Supabase(PostgreSQL)를 사용하여 사용자, 환자, 체크인 기록 등의 데이터를 영속화합니다.
- **AI Layer**: Zai API(GLM-4 모델)를 연동하여 환자 건강 상태 요약 및 맞춤형 운동 추천 로직을 수행합니다.

---

## 💻 기술 스택 (Tech Stack)

### Core
- **Framework**: [Next.js 15](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Database/Auth**: [Supabase](https://supabase.com/) & [NextAuth.js](https://next-auth.js.org/)

### State & Data
- **Global State**: [Zustand](https://zustand-demo.pmnd.rs/)
- **Data Fetching**: [TanStack Query v5](https://tanstack.com/query/latest)
- **Form Management**: [React Hook Form](https://react-hook-form.com/) & [Zod](https://zod.dev/)
- **Date Utilities**: [date-fns](https://date-fns.org/)

### Utilities
- **AI Integration**: Custom Zai API Wrapper (OpenAI compatible)
- **Export**: [jsPDF](https://rawgit.com/MrRio/jsPDF/master/docs/index.html) & [html2canvas](https://html2canvas.hertzen.com/)

---

## 📡 API Reference

모든 API 엔드포인트는 `/api` 프리픽스를 사용하며, 인증된 세션(NextAuth)을 필요로 합니다.

### 👥 Patients / Profiles
- `GET /api/patients`: 현재 사용자가 관리하는 모든 환자 목록 조회.
- `POST /api/patients`: 새로운 환자 프로필 등록.
- `PUT /api/patients`: 특정 환자 프로필 업데이트 (닉네임, 근력운동 가능여부 등).

### ✏️ Health Check-ins
- `GET /api/checkins`: 환자의 과거 체크인 이력 리스트 조회 (필터링 지원).
- `POST /api/checkins`: 오늘의 컨디션, 통증, 증상 기록 저장.

### 🏃 AI Recommendations
- `GET /api/exercises/today`: 최근 체크인 데이터를 분석하여 오늘의 맞춤형 운동 목록 반환.

### 💜 Caregiver Support
- `GET /api/caregiver/mood`: 보호자의 기분 및 스트레스 기록 이력 조회.
- `POST /api/caregiver/mood`: 오늘의 보호자 기분 상태 저장.

### 📅 Records & Schedules
- `GET /api/records/schedules`: 환자의 진료/검사 일정 조회.
- `POST /api/records/schedules`: 새로운 일정 등록.
- `PATCH /api/records/schedules/[id]`: 일정 완료 여부 업데이트.
- `GET /api/records/medlogs`: 복약 기록 조회.
- `POST /api/records/meallogs`: 식사량 및 식욕 상태 기록.

### 📄 Summary Packets
- `GET /api/packets`: 생성된 요약 패킷 목록 조회.
- `POST /api/packets`: 특정 기간의 데이터를 AI로 요약하여 의료진 상담용 패킷 생성.
- `DELETE /api/packets/[id]`: 특정 패킷 삭제.

---

## ⚙️ 주요 환경 변수 (Env Variables)

- `DATABASE_URL`: Supabase 연결 문자열
- `NEXTAUTH_SECRET`: 세션 암호화 보안 키
- `ZAI_API_KEY`: AI 추천 모델 연동 API 키
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase 클라이언트 URL

---

CareBridge는 확장성과 유지보수성을 고려하여 모듈화된 폴더 구조를 유지하고 있으며, 타입 안정성을 위해 엄격한 TypeScript 규칙을 적용하고 있습니다.
