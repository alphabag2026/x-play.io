# XPlayBot Platform - TODO

## Phase 3: DB 스키마 설계 & 초기화
- [x] DB 스키마 설계 (13개 테이블: users, botUsers, botProducts, exchangeOrders, arbitrageOrders, rewardDistributions, contractAddresses, dailyReports, auditLogs, systemSettings, exchangeConfigs, redemptionReviews, adminSessions)
- [x] Drizzle 마이그레이션 실행
- [x] 관리자 계정 초기 설정

## Phase 4: 공개 사이트 (프론트엔드)
- [x] 전체 테마 설정 (다크 테마, 빨간색 강조색, 사이버펑크 스타일)
- [x] 네비게이션 헤더 (로고, 메뉴, 지갑 연결 버튼)
- [x] 히어로 섹션 (Lightning Network 타이틀, CTA)
- [x] 봇 제품 카드 섹션 (Sprint Bot, Velocity Bot)
- [x] 통계 섹션 (총 사용자, 총 거래량, 수익률)
- [x] FAQ 섹션 (아코디언 형식)
- [x] 반응형 디자인 (모바일/태블릿/데스크탑)

## Phase 5: 백오피스 레이아웃 & 대시보드
- [x] 백오피스 레이아웃 (사이드바 네비게이션)
- [x] 관리자 로그인 페이지 (ID/PW + 2FA)
- [x] 대시보드 홈 (주요 KPI 카드)
- [x] 대시보드 차트 (사용자 통계, 주문 통계, 수익 통계)

## Phase 6: 백오피스 핵심 관리 기능
- [x] 사용자 목록 (검색, 필터, 페이지네이션)
- [x] 사용자 트리 (계층 구조 시각화)
- [x] 환전 주문 목록 (조회, 필터, 상태 관리)
- [x] 차익거래 주문 목록
- [x] 주문 환매 심사 (승인/거부)

## Phase 7: 백오피스 확장 기능
- [x] 로봇 제품 관리 (Sprint Bot, Velocity Bot 설정)
- [x] 계약 주소 관리
- [x] 차익거래 주소 관리
- [x] 일일 보고서 (날짜별 통계)
- [x] 감사 로그 (작업 이력)
- [x] 환전 설정 (환율 구성)
- [x] 시스템 파라미터 설정

## Phase 8: 보안 & 최적화
- [x] adminProcedure 역할 기반 접근 제어
- [x] 감사 로그 자동 기록
- [x] 지갑 주소 마스킹
- [x] Vitest 단위 테스트 작성 (10/10 통과)

## 추가 기능 (향후)
- [ ] 실제 TOTP 2FA 검증 (speakeasy 라이브러리)
- [ ] 비밀번호 bcrypt 해시
- [ ] 텔레그램 봇 연동
- [ ] 다국어 지원 (한국어, 영어, 중국어, 베트남어)
- [ ] 실시간 알림 (WebSocket)
- [ ] 데이터 내보내기 (CSV, Excel)
- [ ] 모바일 앱 (React Native)

## 다음 단계 (진행 중)

### Phase 9: 실제 TOTP 2FA + bcrypt 비밀번호 해시
- [x] speakeasy 패키지 설치 및 TOTP 검증 구현
- [x] bcrypt 비밀번호 해시 구현
- [x] 관리자 계정 생성/비밀번호 변경 API
- [x] 2FA QR코드 생성 및 등록 플로우

### Phase 10: 텔레그램 봇 연동
- [x] 텔레그램 봇 모듈 구현 (토큰 설정 시 활성화)
- [x] 사용자 가입/거래 알림 발송 함수
- [x] 관리자 알림 (신규 주문, 환급 요청)
- [ ] 봇 명령어 처리 (/start, /status, /balance) - 향후

### Phase 11: 실시간 대시보드 (WebSocket)
- [x] Socket.io 서버 설정
- [x] 실시간 통계 브로드캐스트
- [x] 대시보드 실시간 업데이트 UI (Live 인디케이터, 실시간 피드)
- [x] 실시간 주문/사용자/환급 이벤트 피드

## 버그 수정

- [x] 사이드 메뉴 클릭 시 Manus OAuth 페이지로 이동하는 버그 수정 (wouter Link → 해시 네비게이션)

## 다국어 지원 (i18n)

- [x] i18n 컨텍스트 및 훅 구현 (useTranslation)
- [x] 한국어(ko) 번역 파일 생성
- [x] 중국어 간체(zh) 번역 파일 생성
- [x] 일본어(ja) 번역 파일 생성
- [x] 영어(en) 번역 파일 생성 (기본값)
- [x] AdminLayout 사이드바 메뉴 다국어 적용
- [x] 대시보드 페이지 다국어 적용
- [x] 모든 백오피스 페이지 다국어 적용
- [x] 언어 전환 드롭다운 UI (국기 아이콘 포함)
- [x] 선택 언어 localStorage 저장 및 복원

## 버그 수정 (2차)

- [x] 로그인 후 몇 초 뒤 Manus OAuth 화면으로 자동 리다이렉트되는 버그 수정 (모든 admin 라우터를 X-Admin-Token 기반 customAdminProcedure로 변경, main.tsx에서 /admin 경로 OAuth 리다이렉트 제외)

## 버그 수정 (3차)

- [x] 공개 사이트 네비게이션 Admin 버튼 클릭 불가 버그 수정 (href="/admin/login" → href="#/admin/login" 해시 라우팅으로 수정)

## 버그 수정 (4차)

- [x] Admin 버튼 클릭 무반응 버그 수정 (href="#/admin/login" 앵커 방식 → wouter useLocation navigate("/admin/login") 방식으로 변경)

## 공개 사이트 다국어 지원

- [x] 공개 사이트(Home.tsx) 전용 번역 데이터 작성 (한국어/영어/중국어/일본어)
- [x] Home.tsx 전체 텍스트 i18n 적용
- [x] 네비게이션 바 언어 전환 드롭다운 추가 (국기 아이콘 포함)
- [x] 선택 언어 localStorage 저장 (백오피스와 공유)

## 버그 수정 (5차)

- [x] 네비게이션 메뉴(제품/특징/FAQ/가이드) 클릭 불가 버그 수정 (href 앵커 → scrollIntoView 방식으로 변경)
- [x] 지갑 연결 버튼 클릭 불가 버그 수정 (onClick toast 추가)

## Web3 지갑 연결 기능

- [x] wagmi + viem + WalletConnect 라이브러리 설치
- [x] WalletConnect ProjectID 시크릿 등록
- [x] Web3 프로바이더 설정 (wagmi config - 다중 체인 지원)
- [x] 지갑 연결 모달 구현 (MetaMask, WalletConnect, TokenPocket, Binance, Trust Wallet, OKX Wallet, Gate Wallet)
- [x] 네비게이션 지갑 연결 버튼 연동 (연결 상태 표시: 주소 축약형)
- [x] 지갑 연결 해제 기능
- [x] 연결된 지갑 주소 및 체인 정보 표시

## 지갑 사용자 등록/로그인 및 봇 구독 시스템

- [x] DB 스키마 - botUsers 테이블 (walletNonce, nickname 컨럼 추가)
- [ ] DB 스키마 - botSubscriptions 테이블 (userId, productId, amount, startAt, endAt, status)
- [ ] DB 스키마 - earningsHistory 테이블 (userId, subscriptionId, amount, date, type)
- [x] tRPC - 지갑 주소로 로그인/등록 API (getNonce, verifySignature)
- [x] tRPC - 봇 구독 신청 API (wallet.subscribe)
- [x] tRPC - 내 구독 목록 조회 API (wallet.getMySubscriptions)
- [x] tRPC - 수익 내역 조회 API (wallet.getMyEarnings)
- [x] 프론트엔드 - 지갑 연결 후 사용자 대시보드 페이지 (/dashboard)
- [x] 프론트엔드 - 봇 구독 UI (제품 선택 → 금액 입력 → 구독 확인)
- [x] 프론트엔드 - 수익 내역 및 통계 표시
- [x] WalletConnect Project ID 실제 값 등록 (8e60834d7504244b19529022a064fdee)
- [x] 봇 제품 시드 데이터 등록 (Sprint Bot 0.5%/일, Velocity Bot 0.8%/일, Turbo Bot 1.2%/일)

## 리디자인 및 XPlay 브랜딩

- [x] XPlay 로고 CDN 업로드 및 네비게이션/파비콘 적용
-- [x] AI봇 수익 → XPlay 게임(미래예측/비트코인 해시 등) 수익 구조 강조 문구 추가
- [x] 게임 + AI 테마 디자인 섹션 추가 (게임 카드, 파티클 효과 등)
- [x] 대시보드 추청인 초대 링크 복사 버튼 구현 (복사+텔레그램 공유 지원)

## 레퍼런스 사이트 100% 기능 동등성 구현

### 앱 사이트 누락 기능
- [ ] 주문 기록 페이지 (Order Record) - 내 봇 구독 주문 목록
- [ ] 수익 기록 페이지 (Revenue Record) - 수익 내역 상세
- [ ] 수익 주소 설정 (Revenue Address) - 수익 받을 지갑 주소 설정
- [ ] 봇 제품 슬라이더 UI - 실제 앱처럼 카드 슬라이더 (Matrix Contract Bot)
- [ ] FAQ 별도 페이지 (/faq)
- [ ] Blog 페이지 (/blog)
- [x] 지갑 연결 후 자동으로 대시보드로 이동 (WalletConnectModal에 이미 구현됨)

### 백오피스 누락 기능
- [x] 대시보드 차트 3종 실제 DB 데이터 연동 (7일 사용자/주문/거래량 차트)
- [x] 사용자 등급(level 0~8) 편집 UI
- [x] 사용자 태그 편집 UI
- [x] 원금 회수 여부(isReturned) 토글 UI
- [x] 발급 일시 중지(isPausedReward) 토글 UI
- [x] 사용자 상세 모달 (주문/수익 내역, 편집 기능)
- [x] 사용자 필터 (등급/태그/원금회수 여부)
- [x] 발급 임계값(threshold) 편집 UI
- [ ] 구글 2FA 인증 (TOTP QR코드 기반)
- [x] 일일 ROI 자동 발급 크론잡 (daily earnings distribution)

## 트레이딩 봇 선택 UI 개선
- [x] 봇 카드 "시작하기" 클릭 시 오른쪽 슬라이드 패널로 봇 상세 + 구독 폼 열기
- [x] 패널에 봇 상세 정보 (ROI, 사이클, 투자 범위, 특징) 표시
- [x] 패널에 금액 입력 + 구독 확인 폼 포함
- [x] 모바일 대응 (전체 화면 슬라이드)

## 사용자 대시보드 오른쪽 슬라이드 패널 리디자인
- [x] 왼쪽: 메뉴 카드 그리드 (봇 구독, 커뮤니티, 산하 매출, 나의 수익, 주문 기록, 지갑 설정)
- [x] 오른쪽: 메뉴 카드 클릭 시 큰 슬라이드 패널로 상세 내용 열기
- [x] 모바일: 전체 화면 슬라이드 패널 (w-full)
- [x] 각 패널별 콘텐츠 구현 (봇 구독, 커뮤니티, 산하 매출, 나의 수익, 주문 기록, 지갑 설정)

## USDT 결제 연동
- [x] 봇 구독 시 입금 주소 표시 (관리자가 설정한 수금 주소)
- [x] 트랜잭션 해시(txHash) 입력 필드 추가
- [x] 주문 상태 플로우: pending → txHash 제출 → active (관리자 승인)
- [x] 서버: subscribe API - 주문 pending 상태로 생성
- [x] 서버: submitPayment API 추가 (txHash 제출 + 중복 검사)
- [x] 서버: 관리자 approvePayment/rejectPayment API 추가
- [x] 서버: getPaymentInfo API (deposit_address, network, notice)
- [x] 서버: updatePaymentSettings API (관리자 입금 주소 설정)
- [x] 프론트: 4단계 결제 UI (제품 선택 → 입금 안내 → txHash 입력 → 완료)
- [x] 프론트: 단계 인디케이터 + 뒤로가기 버튼
- [x] 관리자 백오피스: 결제 승인 관리 페이지 UI

## 관리자 결제 승인 + QR코드 + 텔레그램 알림
- [x] 백오피스 결제 승인 관리 페이지 (대기 중 결제 목록, 승인/거절 버튼, txHash 확인, 입금 설정 관리)
- [x] 입금 주소 QR코드 생성 (qrcode.react 라이브러리, 결제 패널에 QR 표시)
- [x] 결제 승인 시 텔레그램 알림 발송 (notifyPaymentApproved)
- [x] 결제 거절 시 텔레그램 알림 발송 (notifyPaymentRejected)

## 일일 ROI 크론잡 + 커뮤니티 트리 + CSV 내보내기
- [x] 서버: 일일 ROI 자동 발급 크론잡 (매일 00:00 UTC, 활성 주문 대상 수익 계산·배분)
- [x] 서버: rewardDistributions 테이블에 일일 수익 기록 자동 생성
- [x] 서버: 추천인 보너스 자동 계산 (레벨별 비율 적용)
- [x] 백오피스: 크론잡 실행 로그 및 수동 실행 버튼 + 대시보드 UI
- [x] 프론트: 커뮤니티 트리 시각화 (2단계 산하 팀원, 펼치기/접기 UI)
- [x] 서버: 커뮤니티 트리 데이터 API (getCommunityTree - 2단계 재귀 조회)
- [x] 백오피스: 사용자/주문/수익 목록 CSV 다운로드 버튼 + UI
- [x] 서버: CSV 내보내기 API (exportUsers, exportOrders, exportRewards)

## 발급 임계값 + 실시간 알림 + 대시보드 기간 필터
- [x] 백오피스: 사용자별 발급 임계값(threshold) 편집 UI (AdminUsers 상세 모달)
- [x] 서버: setThreshold API 추가
- [x] 발급 일시중지(isPausedReward) 토글 UI 추가
- [x] 실시간 수익 알림: 크론잡 실행 시 텔레그램 알림 발송 (notifyRewardDistributed)
- [x] 실시간 수익 알림: 인앱 토스트 알림 (Socket.io broadcastRewardDistributed)
- [x] 크론잡 완료 시 관리자 알림 (broadcastCronJobComplete)
- [x] 대시보드 기간 필터: 7일/30일/90일 버튼 선택
- [x] 서버: getChartData API에 days 파라미터 추가

## 구글 2FA + 봇 슬라이더 + 수익 차트
- [x] 구글 2FA 인증 완성 - TOTP 등록/검증 + 로그인 시 강제 적용
- [x] 2FA 설정 페이지 (QR코드 표시, 비밀키 백업, 활성화/비활성화)
- [x] 로그인 시 2FA 활성화된 계정은 TOTP 코드 검증 필수
- [x] 홈페이지 봇 카드 슬라이더 (좌우 스와이프, 모바일 UX 개선)
- [x] 사용자 대시보드 수익 차트 (일별/주별 수익 추이 라인차트)
- [x] 서버: 수익 히스토리 API (일별 그룹핑, getEarningsTrend)

## 2FA 리셋 + 누적 수익 차트 + 터보 봇 뱃지 애니메이션
- [x] 백오피스: 관리자가 사용자의 2FA를 초기화(리셋)할 수 있는 버튼 추가
- [x] 서버: admin.resetTotp API 추가 (totpEnabled=false, totpSecret=null)
- [x] 사용자 대시보드 수익 차트에 누적 총 수익 라인 추가
- [x] 서버: getEarningsTrend API에 cumulative 필드 추가
- [x] 홈페이지 봇 카드 터보 봇 신규 뱃지 애니메이션 (pulse/glow 효과)

## 2FA 백업 코드 + CSV 내보내기 + 실시간 수익률
- [x] DB: users 테이블에 backupCodes 칼럼 추가 (JSON 배열)
- [x] 서버: 2FA 설정 시 백업 코드 10개 생성 API (enableTotp + generateBackupCodes)
- [x] 서버: 백업 코드로 2FA 인증 대체 API (verifyBackupCode)
- [x] 서버: 백업 코드 재발급 API (regenerateBackupCodes)
- [x] UI: 2FA 설정 완료 시 백업 코드 표시 + 다운로드/복사 기능 (BackupCodesDisplay)
- [x] 서버: 수익 데이터 CSV 내보내기 API (getEarningsCSV)
- [x] UI: 수익 차트 패널에 CSV 다운로드 버튼 추가
- [x] UI: 홈페이지 봇 카드에 실시간 ROI 동적 표시 (LIVE 뱃지 + DB 연동)

## 구독 만료 알림 + 포트폴리오 차트 + 수익률 일괄 조정
- [x] 서버: 구독 만료 체크 크론잡 (3일/1일 전 만료 대상 조회)
- [x] 서버: 텔레그램 만료 알림 발송 (notifySubscriptionExpiring)
- [x] 서버: 인앱 알림 테이블 + API (notifications 테이블, getNotifications, markNotificationsRead)
- [x] UI: 대시보드 알림 벨 아이콘 + 알림 목록 패널 (읽음/안읽음 표시, 모두 읽음)
- [x] 서버: 포트폴리오 데이터 API (봇별 투자 비중 집계, getPortfolio)
- [x] UI: 사용자 대시보드 포트폴리오 도넛 차트 (Recharts PieChart + 범례)
- [x] 서버: 봇 수익률 일괄 조정 API (admin.bulkUpdateRoi + 활성 주문 동기화)
- [x] UI: 백오피스 봇 수익률 일괄 조정 다이얼로그 (배율 적용 + 개별 조정 + 미리보기)

## 자동 갱신 + 수익률 히트맵 + 레벨별 구독 한도
- [x] 서버: 봇 구독 자동 갱신 크론잡 (만료 시 잔여 수익으로 재구독)
- [x] DB: botUsers 테이블에 autoRenew 플래그 추가
- [x] 서버: 자동 갱신 로직 (잔여 수익 >= 최소 구독 금액 시 자동 재구독)
- [x] UI: 대시보드 자동 갱신 설정 토글 (ON/OFF 스위치)
- [x] 서버: 관리자 수익률 히트맵 데이터 API (getRoiHeatmap - 봇별/일별 ROI)
- [x] UI: 백오피스 대시보드 수익률 히트맵 (색상 그라데이션 매트릭스)
- [x] 서버: 레벨별 구독 한도 설정 API + 구독 시 검증 로직 (getMyLevelLimit, updateLevelLimit)
- [x] DB: levelLimits 테이블 (level, maxInvestment, maxSubscriptions) + 기본 데이터 6개 레벨
- [x] UI: 백오피스 레벨별 한도 설정 테이블 (AdminBotProducts 하단)
- [x] UI: 대시보드 지갑 설정에 레벨 한도 정보 + 투자 사용률 진행률 바 표시

## 레벨 자동 승급 + 원금 환급 + 수익 예측 차트
- [x] 서버: 레벨 자동 승급 크론잡 (팀 매출/추천인 수 기준 레벨 업그레이드)
- [x] 서버: 레벨 승급 조건 정의 (6단계 Lv.0~5, 팀 매출 + 추천인 수 기준)
- [x] 서버: 승급 시 텔레그램 + 인앱 알림 발송 (승급만 가능, 강등 불가)
- [x] UI: 대시보드 레벨 승급 진행률 표시 (getLevelProgress API)
- [x] DB: refundRequests 테이블 (orderId, userId, amount, status, reason, reviewNote, txHash)
- [x] 서버: 원금 환급 신청 API (requestRefund - 완료 주문만 가능, 중복 방지)
- [x] 서버: 관리자 환급 승인/거절 API (reviewRefund + 메모 + txHash)
- [x] UI: 사용자 대시보드 환급 신청 패널 (완료 주문 선택 + 사유 입력 + 신청 내역)
- [x] UI: 백오피스 환급 심사 페이지 (AdminRefundReview - 대기/승인/거절 필터)
- [x] 서버: 수익 예측 API (getRevenueForecast - 활성 주문 기반 + 누적 수익 + 봇별 요약)
- [x] UI: 관리자 대시보드 수익 예측 차트 (RevenueForecastSection - 7/30일 + 요약 4개 카드)

## 자동 USDT 송금 + 레벨별 보너스 + 봇별 파이차트
- [x] 서버: 환급 승인 시 자동 USDT 송금 모듈 (Polygon USDT ERC-20, usdtTransfer.ts, ethers.js)
- [x] 서버: transferUSDT + getTransferStatus 함수 구현
- [x] 서버: reviewRefund API에 autoSend 옵션 추가 + txHash 자동 기록
- [x] 서버: 송금 실패 시 fallback 처리 (상태 롤백 + 관리자 알림)
- [x] UI: 백오피스 환급 심사에서 자동 송금 체크박스 + 송금 상태 표시 + Polygonscan 링크
- [x] DB: levelLimits에 referralBonusRate 컨럼 추가 + 기본 데이터 설정 (Lv.0:3% ~ Lv.5:15%)
- [x] 서버: 크론잡 보너스 배분 로직을 DB 기반 동적 비율로 변경 (levelLimits.referralBonusRate)
- [x] 서버: updateLevelLimit API에 referralBonusRate 필드 추가
- [x] UI: 백오피스 레벨 한도 테이블에 추천 보너스 비율(%) 컨럼 추가
- [x] 서버: 수익 예측 API에 botSummary 데이터 포함 (봇별 투자액, 일 수익, 주문 수)
- [x] UI: 관리자 대시보드 봇별 투자 비중 + 일 예상 수익 도넛 파이차트 (RechartsPieChart) + 요약 테이블

## 프라이빗 키 암호화 + 알림 푸시 설정 + 실시간 모니터링
- [x] 서버: AES-256 암호화/복호화 유틸리티 모듈 (encryption.ts)
- [x] DB: systemSettings에 암호화된 프라이빗 키 저장 (encrypted_payout_private_key)
- [x] 서버: 프라이빗 키 설정/조회/삭제 API (secureConfig 라우터)
- [x] 서버: usdtTransfer.ts에서 DB 암호화 키 사용하도록 변경 (setPrivateKeyFromDb + 런타임 캐시)
- [x] UI: 백오피스 보안 설정에 프라이빗 키 등록/변경/삭제 폼 추가 (PrivateKeyManagement)
- [x] DB: notification_preferences 테이블 생성 (채널별 + 유형별 ON/OFF)
- [x] 서버: 알림 설정 조회/변경 API (wallet.getNotificationSettings, wallet.updateNotificationSettings)
- [x] 서버: 알림 발송 시 사용자별 설정 체크 로직 추가
- [x] UI: 사용자 대시보드 알림 설정 패널 (NotificationPreferencesPanel 컴포넌트)
- [x] 서버: 실시간 수익 누적 계산 (fetchLiveEarnings - 활성 주문 기반 초당 수익률)
- [x] 서버: Socket.io 실시간 수익 브로드캐스트 (earnings:live, 3초 간격)
- [x] UI: 관리자 대시보드 라이브 카운터 (requestAnimationFrame 기반 실시간 수익 누적 애니메이션)

## 실시간 모니터 봇별 수익 세분화
- [x] 서버: fetchLiveEarnings에 봇 상품별 수익 데이터 (botBreakdown) 추가
- [x] 클라이언트: LiveEarnings 타입에 botBreakdown + BotEarningsBreakdown 필드 추가
- [x] UI: AdminDashboard 라이브 모니터에 봇별 수익 카드 (6색 그라데이션 + share% + per-sec rate)
- [x] 테스트: 봇별 수익 계산 로직 검증 (7개 테스트 케이스 - 그룹핑/수익/share%/avgRoi/정렬/unknown/per-sec)

## 지갑 연결 바이패스 - 데모 모드
- [x] UserDashboard에서 지갑 미연결 시에도 데모 데이터로 전체 UI 표시 (/#/demo 경로)
- [x] 모든 펼침 패널(bot-subscribe, community, team-revenue, my-earnings, order-history, wallet-settings, refund, level-progress) 내용 확인 완료
- [x] 서버 API에서 DEMO_MODE 토큰으로 12개 API 가상 데이터 반환 처리 완료

## 지갑 연결하기 → 대시보드 바로 이동
- [x] 홈페이지 "지갑 연결" 버튼 클릭 시 대시보드(데모 모드)로 바로 이동
- [x] 대시보드에서 모든 실행 메뉴를 바로 확인할 수 있도록 처리 (AI봇시작/봇카드/가이드CTA 모두 /demo로 연결)

## 대시보드 디자인 대폭 개선
- [x] Sheet 패널 상단에 X 닫기 버튼 추가 (탭하면 원래 대시보드로 돌아감)
- [x] 대시보드 공간감 있는 레이아웃 (앱처럼 여백/패딩 개선)
- [x] 대시보드에 멋있는 이미지/아이콘 배치 (행성, 봇 캐릭터 등)
- [x] 움직이는 애니메이션 추가 (펄스, 글로우, 파티클 - 시스템 살아있는 느낌)
- [x] 봇 클릭 시 트레이딩 터미널 화면 구현:
  - [x] 행성 아이콘 가로 스크롤 (5개 행성)
  - [x] 실시간 로그 출력 ([INFO], [STATUS] 메시지 자동 타이핑)
  - [x] 트레이딩 결과 표시 (Net profit, Fees, Gross Profit, ROI, Exec Size)
  - [x] Tx Hash 표시 (마스킹된 해시 + bscscan 링크)
  - [x] Operation ID 표시
  - [x] 하단 컨트롤 바 (알림, 타이머, 위치, 일시정지 아이콘)

## 관리자 데모 로그인 단순화
- [x] 관리자 로그인 페이지에 "데모 로그인" 버튼 추가 (비밀번호/2FA 없이 바로 접속)
- [x] 서버: 데모 로그인 API 추가 (admin.demoLogin - 고정 데모 토큰 발급)
- [x] 데모 모드에서 관리자 페이지 전체 접근 가능

## 미구현 기능 전체 구현
- [x] DB: botSubscriptions → exchangeOrders 테이블로 이미 처리 (별도 테이블 불필요)
- [x] DB: earningsHistory → rewardDistributions 테이블로 이미 처리 (별도 테이블 불필요)
- [x] 주문 기록 독립 페이지 (/orders) - 내 봇 구독 주문 목록
- [x] 수익 기록 독립 페이지 (/earnings) - 수익 내역 상세
- [x] 수익 주소 설정 독립 페이지 (/revenue-address) - 수익 받을 지갑 주소 설정
- [x] Blog 페이지 (/blog) - 블로그 글 목록 + 상세
- [x] FAQ 별도 페이지 (/faq) - 전체 FAQ 아코디언
- [x] 텔레그램 봇 명령어 처리 (/start, /status, /balance, /orders, /help)
- [x] 지갑 연결 후 자동으로 대시보드로 이동 (WalletConnectModal에 이미 구현됨)
- [x] 네비게이션에 Blog, FAQ 메뉴 링크 추가

## 동적 배경 디자인 업그레이드
- [x] 히어로 섹션 배경에 동적 파티클/그라데이션 애니메이션 추가 (Canvas 기반 파티클 시스템)
- [x] 봇 구독 Sheet 패널 배경에 동적 효과 추가 (DynamicSheetBackground - 9개 패널 전체)
- [x] 전체 페이지 배경에 살아있는 느낌의 미세 애니메이션 (float-slow, energy-pulse, drift-horizontal)

## 대시보드 UI 개선 - 프로필 제거 + 트레이딩 터미널 메인 통합
- [x] Demo User 프로필 카드 영역 제거
- [x] 트레이딩 터미널(행성+로그)을 대시보드 메인에 바로 표시 (봇 미구매 유저도 볼 수 있도록)
- [x] 봇 카드 클릭 없이도 터미널이 항상 보이도록 변경

## 버그 수정
- [x] 관리자 결제 승인 페이지(payment-approval) TypeError: .filter is not a function 에러 수정 (SuperJSON 래핑 처리)

## 관리자 페이지 3대 개선
- [x] SuperJSON 래핑 전수 검사: 모든 관리자 페이지에서 result?.data 패턴 찾아 수정 (8곳 전체 완료)
- [x] 데모 시드 데이터: 차트/통계가 비어 보이지 않도록 실제와 유사한 데모 데이터 추가
- [x] 데모 모드 읽기 전용: 생성/수정/삭제 기능 비활성화 (데이터 변경 방지)
- [x] 서버: customAdminProcedure에 데모 토큰 mutation 자동 차단 (FORBIDDEN 에러)
- [x] 서버: 20+ API에 데모 시드 데이터 추가 (대시보드/차트/사용자/주문/환급/설정/계약/감사로그 등)
- [x] UI: 모든 관리자 페이지 mutation 버튼 disabled={isDemo} 처리
- [x] 테스트: demo-mode.test.ts 14개 테스트 케이스 통과 (시드 데이터 + mutation 차단 로직)

## OmniLink AI 스타일 트레이딩 모니터 업그레이드

- [x] KPI Dashboard 섹션: AUM / 24H Income / ALPHA / Risk Level 4개 카드
- [x] 가격 티커 바: BTC/ETH/BNB/SOL 실시간 가격 스크롤 (OmniLink 상단 티커 스타일)
- [x] AI Trade Flow 섹션: 실시간 스크롤 거래 피드 (Hash/Amount/Yield/Rate 컬럼)
- [x] Dashboard 섹션: Liquidity Pool 통계 + Multi-chain Asset Pie + Yield Curve 차트
- [x] Home.tsx에 TradingMonitorSection 컴포넌트 추가 (HeroSection 바로 아래)

## OmniLink AI 모바일 앱 스타일 재구성

- [x] TradingMonitorSection: 라이트 그린 테마(배경 #f0f9f0, 강조 #00c851)로 변경
- [x] AI 거래 흐름: OmniLink 카드 스타일 (왼쪽 초록 세로선 + 해시/금액/수익률 3열 레이아웃)
- [x] 상단 공지 배너: 초록 배경 마퀴 텍스트 (OmniLink 스타일) + LIVE 배지
- [x] 하단 탭 네비게이션: 홈/채팅/주문/거래신호/내정보 5개 탭 (모바일 고정 하단)
- [x] 상단 헤더: XPlay 로고 + 지갑연결 버튼(초록) + 햄버거 메뉴
- [x] LIVE 배지 + BTC/ETH/BNB/SOL 등 8개 코인 실시간 가격 마퀴 스크롤 (2초 업데이트)
- [x] AI 거래 신호 탭: BUY/SELL 신호 + 신뢰도 % 실시간 업데이트 (5초)
- [x] 내 정보 탭: 지갑 연결 + 메뉴 구조

## XP 토큰 + KPI 대시보드 업그레이드

- [x] KPI 대시보드 카드: 다크 스타일(#1a1a2e 배경) - AUM→XP 토큰 총량 / 24H INCOME / ALPHA / RISK LEVEL
- [x] XUSD 티커: 가격 티커 바에 XUSD/USDT 추가
- [x] XP 토큰 가격 실시간 표시 + 상승폭(%) 표시
- [x] XP 토큰 라인 차트: 메인화면에 7일/30일 가격 차트 표시 (recharts)
- [x] 차트 클릭 → 거래 모달: Buy/Sell XP 수량 입력 + 예상 금액 계산

## 내 정보 탭 OmniLink AI 스타일 재구성

- [x] AUM 카드 삭제 (KPI 대시보드에서 제거)
- [x] 내 정보 탭: VIP 0 배너 (다크 배경 + 로봇 아이콘)
- [x] 내 정보 탭: 출금 가능 AUSDT 카드 (초록 그라디언트) + 오늘 수익/총 수익
- [x] 내 정보 탭: 즉시 교환 버튼 → AUSD→USDT 교환 모달 (금액 입력 + 수수료)
- [x] 내 정보 탭: OMNI 카드 + 리워드 지갑 카드 (2열 레이아웃)
- [x] 내 정보 탭: 누적 수익 USDT 카드 (틸 배경 + USDT 로고)
- [x] 내 정보 탭: 친구 연결 (초대 코드 입력 + 연결 버튼)
- [x] 내 정보 탭: OMNI 스테이킹 / OTC 거래 / 출금 내역 / 교환 내역 / AI 거래 내역 메뉴
- [x] 내 정보 탭: 직접 추천/팀 규모/실적/개인 실적/팀 총 실적/소구역 실적 통계 그리드
- [x] 내 정보 탭: 직접/간접 사용자 목록 탭
- [x] 거래 모달: 메타마스크/TokenPocket/TrustWallet 지갑 연결 버튼 + 연결 후 잔액 표시
- [x] XP 차트 툴팁: 마우스 오버 시 정확한 가격 + 거래량 표시

## XUSD 변경 + XPlay 다크 테마 색상 통일

- [x] AUSD → XUSD 전체 텍스트 변경 (TradingMonitorSection 내 모든 AUSD 표기)
- [x] 초록 그라디언트 카드 → XPlay 다크 테마 색상 (보라/청록/딥블루 계열)
- [x] 즉시 교환 버튼 초록색 → XPlay 기본 primary 색상
- [x] 교환 모달 초록 버튼 → XPlay primary 색상
- [x] OMNI 카드/리워드 지갑/누적 수익 카드 색상 → XPlay 다크 테마 통일
- [x] 하단 탭 활성 색상 → XPlay primary 색상
- [x] LIVE 배지 초록 → XPlay 강조 색상

## OMNI→XP 교체 + 수익 구조 + XPlay 다크 테마

- [x] OMNI 카드 → XP 카드로 교체 (내 정보 탭)
- [x] OMNI 스테이킹 → XP 스테이킹으로 교체 (메뉴)
- [x] AUSD → XUSD 전체 텍스트 교체 (카드, 모달, 레이블)
- [x] 수익 구조 UI: 출금 가능 XUSD 카드(50%) + 누적 수익 USDT 카드(50%) 설명 추가
- [x] XUSD 설명: "매일 수익의 50%가 XUSD 토큰으로 지급됩니다" 안내 문구
- [x] 교환 모달: AUSD → XUSD로 변경
- [x] 전체 초록색(#00c851) → XPlay primary(oklch 0.55 0.22 25) 교체
- [x] 배경: 흰색/연초록 → XPlay 딥다크(#0a0b14) 교체
- [x] 카드 배경: 초록 그라디언트 → XPlay 다크 패널 + primary/accent 악센트
- [x] 하단 탭 활성 색상 → XPlay primary
- [x] LIVE 배지 → XPlay primary 색상
- [x] 거래 신호 BUY 버튼 초록 → XPlay primary

## 신규 기능 (2026-05-18)
- [x] OTC 체결 알림 토스트 (부분/완전 체결 시 sonner 토스트 표시)
- [x] 채굴기 현황 대시보드 (내 정보 탭 - 활성 채굴기 목록, 누적 XP, 일일 예상 채굴량)
- [x] USDT 수동 지급 워크플로우 (관리자 지급 완료 처리 버튼, 사용자 수령 주소 표시)

## 채굴기 비활성화 관리 (2026-05-18)
- [x] 서버: 관리자용 setMachineStatus API (active/inactive 전환)
- [x] 서버: 관리자용 getMachines API (전체 채굴기 목록 + 사용자 정보)
- [x] UI: 관리자 채굴기 목록 페이지 (AdminMachines) - 비활성화/재활성화 버튼
- [x] 사이드바 메뉴에 채굴기 관리 항목 추가

## AI 거래 흐름 상세 패널 (2026-05-18)
- [x] AI 거래 상세 패널 컴포넌트 (신호 궭ac거, 진입/익절/손절, AI 대화)
- [x] TradingMonitorSection 거래 카드 클릭 이벤트 연결

## 거래신호/AI대화/공유 기능 (2026-05-20)
- [x] 거래신호 탭 BUY/SELL 카드 클릭 시 TradeDetailPanel 연결
- [x] AI 대화 탭 실제 LLM 연동 (tRPC + invokeLLM)
- [x] 상세 패널 텔레그램/카카오톡 공유 버튼 추가

## 신규 기능 + 백오피스 테스트 (2026-05-20)
- [x] AI 대화 스트리밍 (LLM 응답 타이핑 효과)
- [x] 신호 즐겨찾기 기능 (DB 저장 + 필터)
- [x] 신호 히스토리 페이지 (/signals/history)
- [x] 백오피스 전체 운영 테스트 (Vitest 24개 + 전체 175개 테스트 모두 통과)

## OTC 주문 등록 + USDT 수령 주소 연결 (2026-05-20)
- [x] OTC 지정가 주문 등록 폼 (호가창 탭에서 매수/매도 직접 등록)
- [x] USDT 수령 주소 등록 버튼 연결 (수익 내역 USDT 수동 탭)

## 백오피스 연동 테스트 (2026-05-20)
- [x] signal_favorites 테이블 누락 확인 및 생성
- [x] DB 25개 테이블 전체 존재 확인
- [x] 핵심 테이블 구조 검증 (admin_rewards, mining_machines, otc_orders)
- [x] Vitest 백오피스 통합 테스트 131개 통과

## 중복 컴포넌트 통합 및 전체 흐름 정리 (2026-05-21)
- [x] InlineTradingTerminal → CompactTradeMonitor로 교체 (UserDashboard 트레이딩 모니터 섹션)
- [x] BotTradingTerminal 오버레이 → CompactTradeMonitor 기반 바텀시트로 교체
- [x] 중복 파일 삭제: BotTradingTerminal.tsx, InlineTradingTerminal.tsx
- [x] TypeScript 오류 없음 확인
- [x] 전체 테스트 282개 통과

## TradeDetailPanel 경로/실행정보/정보 섹션 추가 (2026-05-21)
- [x] generateTrade 함수에 buyExchange/sellExchange/buyPrice/sellPrice/spread/volume/totalProfit/fees/taskId/chain 필드 추가
- [x] TradeDetailPanel: 경로(Route) 섹션 - 매수 거래소 → 매도 거래소 시각화
- [x] TradeDetailPanel: 실행 정보(Execution Info) 섹션 - 매수가/매도가/스프레드/규모/총이익/수수료
- [x] TradeDetailPanel: 정보(Info) 섹션 - 작업ID/체인

## 두 URL 통합 및 백오피스 운영 (2026-05-21)
- [x] Home(/) + UserDashboard(#/demo) 통합: / 경로를 TradingMonitorSection 중심 단일 앱으로 통합 (두 페이지 간 자연스러운 연결 강화)
- [x] AdminDashboard에 AI 거래 모니터 섹션 추가 (CompactTradeMonitor)
- [x] CompactTradeMonitor 토큰/체인별 필터 기능 추가 (8개 토큰 + 5개 체인 필터, 체인 색상 배지)
- [x] 봇 오버레이 헤더에 봇 전용 통계 표시 (총 거래 수 / 누적 수익률 / 운영 기간)
- [x] TradeDetailPanel Tx Hash → 체인 탐색기 링크 연결 (Polygonscan/BSCScan/Etherscan/Arbiscan/Optimistic.etherscan)

## USDT 자동 출금 + XUSD 포인트 자동 충전 (2026-05-21)
- [x] DB 스키마: botUsers에 xusdPoints 필드 추가 (XUSD 포인트 잔액)
- [x] DB 스키마: rewardDistributions에 autoTransferStatus/autoTxHash/transferError 필드 추가 및 마이그레이션 실행
- [x] 크론잡 ROI 배분: 봇 상품 currency 기준으로 USDT vs XUSD 분기 처리
- [x] 크론잡 USDT 경로: receiveAddress 있을 시 transferUSDT 자동 전송 → autoTxHash 기록 / 실패 시 transferError 기록
- [x] 크론잡 XUSD 경로: dailyEarning → xusdPoints 누적 충전 (bot_users.xusdPoints += 금액)
- [x] 백오피스 수익 내역(AdminEarnings): 자동 전송 컨럼 추가 (자동 전송/전송 실패/포인트 충전 배지 + Polygonscan 링크)
- [x] TypeScript 오류 0, 테스트 282개 전부 통과

## 미구현 6가지 항목 개발 (2026-05-21)
- [x] AdminEarnings: 자동 출금 실패(failed) 항목에 "재전송" 버튼 추가 + 서버 retryTransfer 프로시저
- [x] AdminDashboard: 페이아웃 지갑 BNB/USDT 잔액 실시간 모니터링 위젯 (30초 자동 갱신)
- [x] UserDashboard: XUSD 포인트 잔액 표시 + 포인트로 봇 구독 결제 옵션
- [x] 봇 오버레이: 봇 카드 클릭 시 해당 봇 currency 기준 토큰 자동 필터 설정
- [x] 홈(/): TradingMonitorSection 필터 토큰 8개로 확장 (XP/XUSD/WETH/USDC/WBTC/BNB/MATIC/IDL)
- [x] 크론잡: 페이아웃 지갑 BNB/USDT 잔액 부족 시 텔레그램 관리자 경고 발송

## 초대코드 / 추천코드 시스템 (2026-05-21)
- [x] 서버: wallet.getMyInviteInfo 프로시저 (내 초대코드 + 추천인 정보 + 팀 통계)
- [x] 서버: wallet.connectReferral 프로시저 (코드 입력 → 추천인 연결, 중복/자기코드 방지)
- [x] TradingMonitorSection: 친구 연결 섹션 완전 리뉴얼 (내 초대코드 표시/복사, 추천인 연결 상태)
- [x] TradingMonitorSection: 공유 문구 모달 (텔레그램/카카오톡/일반 3가지 템플릿)
- [x] TradingMonitorSection: 초대 링크 복사 버튼 (ref= 파라미터 포함)
- [x] 테스트: invite-referral.test.ts 20개 테스트 작성 (20/20 통과)
- [x] 전체 테스트: 302개 전부 통과 (TypeScript 오류 0)

## 초대코드 다음 단계 3가지 (2026-05-21)
- [x] URL ?ref= 쿼리스트링 지원 (해시 + 쿼리스트링 둘 다 인식)
- [x] 초대 통계 대시보드 월별 보너스 막대 차트 시각화 (recharts)
- [x] 친구 지갑 연결/봇 구독 시 텔레그램 알림 발송

## 초대코드 다음 단계 3가지 - 2차 (2026-05-21)
- [x] DB: referralChangeRequests 테이블 + botUsers.inviteLinkClicks 필드
- [x] 서버: wallet.requestReferralChange, wallet.getMyReferralChangeStatus, admin.getReferralChangeRequests, admin.approveReferralChange, admin.rejectReferralChange
- [x] 서버: wallet.trackInviteClick (클릭 카운터 업데이트)
- [x] 유저 UI: 친구 연결 섹션에 "추천인 변경 요청" 버튼 + 상태 표시
- [x] 관리자 UI: 추천인 변경 요청 목록 + 승인/거절 페이지 (AdminReferralRequests.tsx)
- [x] 크론잡: 추천 보너스 자동 지급 (기존 cronjob.ts에 구현 확인 - referral type rewardDistributions)
- [x] 초대 링크 클릭 수 표시 (초대 통계 대시보드 + 유저 UI)

## 레퍼럴 + KYC + 돌림판 보상 시스템 (2026-06-02)
- [x] DB 스키마: kyc_profiles 테이블 추가 (walletAddress, fullName, phoneNumber, kakaoId, telegramId, passportUrl, status, passportBonusGranted)
- [x] DB 스키마: spin_tickets 테이블 추가 (walletAddress, source, usedAt, reward, rewardAmount, rewardType)
- [x] DB 마이그레이션 SQL 실행
- [x] 서버: KYC 제출 API (submitKyc) - 여권 이미지 S3 업로드 포함
- [x] 서버: KYC 상태 조회 API (getMyKyc)
- [x] 서버: 회원가입 시 초대자에게 돌림판 1회 자동 지급 (기존 connectReferral 연동)
- [x] 서버: KYC 인증 완료 시 추가 돌림판 지급 API
- [x] 서버: 돌림판 스핀 API (spinWheel) - 확률 기반 보상 지급 (XUSD/USDT/채굴기/추가스핀)
- [x] 서버: 내 스핀 티켓/보상 내역 조회 API
- [x] 서버: 관리자 KYC 심사 API (approveKyc, rejectKyc) - 여권 추가 시 채굴기 10U 보너스 지급
- [x] UI: KYC 인증 페이지 (/kyc) - 전화번호, 이름, 카카오ID, 텔레그램ID 필수 + 여권 선택 업로드
- [x] UI: KYC 상태 배지 (미인증/심사중/인증완료) 표시 (대시보드 + 네비게이션)
- [x] UI: 돌림판 게임 페이지 (/spin) - 애니메이션 돌림판, 보상 내역, 티켓 수 표시
- [x] UI: 관리자 KYC 심사 페이지 - 제출 목록, 여권 이미지 확인, 승인/거절
- [x] 홈페이지에 KYC 혜택 배너 섹션 추가 (14개 언어)
