export enum CoupleStage {
  request = 1, // 요청 상태
  confirm = 2, // 서로 승인됨
  expired = 3, // 만료
  hold = 4, // 보류
  dismiss = 5, // 보류 후 종료
}
