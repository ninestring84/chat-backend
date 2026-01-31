export enum ChatStatus {
  ACTIVE = 1,
  CLOSED = 2,
}

export enum ChatEvent {
  SEND_MESSAGE = 1,
  READ_MESSAGE = 2,
  DELETE_ROOM = 3,
  TYPING = 4,
  TYPING_STOP = 5,

  PING = 100,
}

export enum ChatMessageType {
  text = 1,
  // image = 2,
  // video = 3,
  // file = 4,
  // location = 5,
}

export const ChatEvaluationKeyword = [
  {
    id: 1,
    label: 'consideration',
    isPositive: true,
  },
  {
    id: 2,
    label: 'comfort',
    isPositive: true,
  },
  {
    id: 3,
    label: 'taste',
    isPositive: true,
  },
  {
    id: 4,
    label: 'kindness',
    isPositive: true,
  },
  {
    id: 5,
    label: 'smooth_conversation',
    isPositive: true,
  },
  {
    id: 6,
    label: 'active',
    isPositive: true,
  },
  {
    id: 7,
    label: 'lead_the_conversation',
    isPositive: true,
  },
  {
    id: 8,
    label: 'positive',
    isPositive: true,
  },
  {
    id: 9,
    label: 'empathize',
    isPositive: true,
  },
  {
    id: 10,
    label: 'listening',
    isPositive: true,
  },
  {
    id: 11,
    label: 'sweetness',
    isPositive: true,
  },
  {
    id: 12,
    label: 'manners',
    isPositive: true,
  },
  {
    id: 13,
    label: 'Humorous',
    isPositive: true,
  },
  {
    id: 14,
    label: 'lost_conversation',
    isPositive: false,
  },
  {
    id: 15,
    label: 'critical',
    isPositive: false,
  },
  {
    id: 16,
    label: 'passive',
    isPositive: false,
  },
  {
    id: 17,
    label: 'inability_to_empathize',
    isPositive: false,
  },
  {
    id: 18,
    label: 'burdening',
    isPositive: false,
  },
  {
    id: 19,
    label: 'inactive',
    isPositive: false,
  },
  {
    id: 20,
    label: 'boredom',
    isPositive: false,
  },
  {
    id: 21,
    label: 'emotional_exhaustion',
    isPositive: false,
  },
  {
    id: 22,
    label: 'no_questions',
    isPositive: false,
  },
  {
    id: 23,
    label: 'exclusive_conversation',
    isPositive: false,
  },
  {
    id: 24,
    label: 'difficult_to_communicate',
    isPositive: false,
  },
] as const;
