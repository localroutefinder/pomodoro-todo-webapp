# Pomodoro Todo Webapp

뽀모도로 타이머와 투두리스트를 한 화면에서 관리하는 개인 생산성 웹앱입니다.  
아날로그 다이얼 타이머와 카드형 투두 보드로 오늘의 집중 흐름을 설계할 수 있습니다.

**Live repo:** [github.com/localroutefinder/pomodoro-todo-webapp](https://github.com/localroutefinder/pomodoro-todo-webapp)

## 미리보기 (모바일)

| Pomodoro Timer | Todo Board |
| --- | --- |
| ![모바일 아날로그 타이머](./docs/screenshots/mobile-pomodoro.png) | ![모바일 카드형 투두](./docs/screenshots/mobile-todo.png) |

## 주요 기능

- **아날로그 집중 타이머** — 기계식 타이머 느낌의 다이얼 UI, 집중 / 짧은 휴식 / 긴 휴식 전환
- **카드형 투두 보드** — Quick capture로 할 일 추가, 우선순위·프로젝트·예상 뽀모도로 관리
- **현재 집중 작업 연결** — 선택한 카드 하나와 타이머 자동 연동
- **세션 회고** — 집중 종료 후 완료 / 부분 진행 / 중단 기록 및 메모
- **통계 대시보드** — 오늘 집중 시간, 완료 할 일, 주간 뽀모도로, 프로젝트별 집중 요약
- **로컬 저장** — `localStorage` 기반, 새로고침 후 타이머 상태 복구
- **집중 모드** — 타이머 중심의 단순 화면 전환

## 기술 스택

- HTML / CSS / JavaScript (Vanilla, ES Modules)
- 브라우저 `localStorage`
- 별도 빌드 도구 없음

## 로컬 실행

프로젝트 루트에서 정적 서버를 띄운 뒤 브라우저로 접속합니다.

```bash
# Node.js가 있는 경우
npx serve .

# 또는 Python 3
python -m http.server 4173
```

브라우저에서 `http://localhost:4173` (또는 serve가 안내하는 주소)로 열면 됩니다.  
`index.html`을 파일로 직접 열면 ES Module 로딩 제한으로 동작하지 않을 수 있습니다.

## 프로젝트 구조

```text
.
├── index.html              # 앱 진입점
├── pomodoro-todo-web-spec.md  # 상세 개발설명서
├── styles/
│   ├── reset.css
│   ├── main.css            # 레이아웃, 테마 토큰
│   └── components.css      # 타이머, 투두 카드, 모달
└── scripts/
    ├── app.js              # 앱 초기화, 이벤트, 타이머 흐름
    ├── storage.js          # localStorage
    ├── timer.js            # 타이머 상태 계산
    ├── tasks.js            # 할 일 CRUD
    ├── stats.js            # 통계 집계
    └── ui.js               # DOM 렌더링
```

## 사용 방법

1. **할 일 추가** — 투두 보드의 Quick capture에 제목과 옵션을 입력합니다.
2. **집중 작업 지정** — 카드에서 `집중 작업 지정`을 눌러 현재 작업을 하나 선택합니다.
3. **타이머 시작** — 아날로그 타이머 패널에서 `시작`을 누릅니다.
4. **세션 기록** — 집중 시간이 끝나면 회고 모달에서 결과를 저장합니다.
5. **설정** — 집중/휴식 시간, 자동 시작, 브라우저 알림을 `타이머 설정`에서 조정합니다.

## 참고

- UI/기능 기획 참고: [Focus To-Do (App Store)](https://apps.apple.com/kr/app/focus-to-do-%EB%BD%80%EB%AA%A8%EB%8F%84%EB%A1%9C-%EA%B8%B0%EB%B2%95-%EC%9E%91%EC%97%85-%EA%B4%80%EB%A6%AC/id966057213)
- 상세 스펙: [pomodoro-todo-web-spec.md](./pomodoro-todo-web-spec.md)

## 라이선스

이 프로젝트는 학습 및 개인 사용 목적으로 제작되었습니다.
