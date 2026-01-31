export enum MetadataKey {
  ADMIN_ROLES = 'ADMIN_ROLES',
  NO_AUTH_KEY = 'NO_AUTH_KEY',
}

export enum AdminRole {
  REPRESENTATIVE_MANAGER = 1,
  ASSISTANT_MANAGER = 2,
}

export enum AuthProvider {
  local = 1,
  apple = 2,
  line = 3,
}

export enum SignUpStage {
  auth = 1,
  // 소셜로그인의 경우 최초 버튼 클릭,
  // 이메일 로그인의 경우 이메일 인증 및 비밀번호 입력
  phoneNumber = 2, // 핸드폰 번호 인증
  immutableProfile = 3, // 이름, 성별, 생년월일
  idCard = 4, // 신분증 제출
  firstProfile = 5, // 결혼 상태, 흡연 여부, 종교
  secondProfile = 6, // 키, 직업, 직무, 거주지역(위치)
  thirdProfile = 7, // 사진, 키워드, 자기소개
  question = 8, // 답변 입력
  importantQuestion = 9, // 중요 질문 체크
  voiceRecord = 10, // 음성 녹음
}

export const AuthRule = {
  PASSWORD:
    /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d:!"#$%&'()*+,\-./:;<=>?@\\[\]₩^_`{|}~]{8,15}$/,
  AUTH_ID: /^[A-Za-z0-9]{4,12}$/,
} as const;

export enum PubSubTopic {
  SIGN_UP_EMAIL_VERIFICATION = 'SIGN_UP_EMAIL_VERIFICATION:',
  PASSWORD_EMAIL_VERIFICATION = 'PASSWORD_EMAIL_VERIFICATION:',
}

export enum VerificationKey {
  SIGN_UP_EMAIL_VERIFICATION = 'SIGN_UP_EMAIL_VERIFICATION',
  PASSWORD_EMAIL_VERIFICATION = 'PASSWORD_EMAIL_VERIFICATION',
}
