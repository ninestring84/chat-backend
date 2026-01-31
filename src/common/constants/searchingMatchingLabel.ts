export enum MatchingType {
  SEND_HEART = 1,
  REPLY_HEART = 2,
}

export enum MatchingStatus {
  SENT_HEART = 1,
  MATCHED = 2,
  TIMEOUT = 3,
}

export enum smokingPreference {
  nonSmoker = 1,
  smoker = 2,
  noPreference = 3,
}

export enum SearchingGroupType {
  FREE_SEARCHING = 1,
  PAID_SEARCHING = 2,
}

export enum SearchingStatus {
  normal = 1,
  wide = 2,
  duplicate = 3,
}

export enum SearchingProfileCheckStatus {
  notOpen = 1,
  free = 2,
  paid = 3,
}
