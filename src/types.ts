export interface WaterIntake {
  id: string;
  userId: string;
  userName: string;
  amount: number; // in ml
  type: string; // 'water' | 'coffee' | 'tea' | 'soda' | 'juice' | 'custom'
  timestamp: string; // ISO string
  notes?: string;
}

export interface UserProgress {
  userId: string;
  userName: string;
  avatarUrl?: string; // or emoji
  dailyTarget: number; // in ml
  currentIntake: number; // in ml
  streakDays: number;
  lastActive: string; // ISO string
}

export interface CircleGroup {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: string;
  members: { [userId: string]: UserProgress };
  intakes: WaterIntake[];
  activities: CircleActivity[];
}

export interface CircleActivity {
  id: string;
  type: 'log' | 'cheer' | 'nudge' | 'join';
  userId: string;
  userName: string;
  targetUserId?: string;
  targetUserName?: string;
  content: string;
  timestamp: string;
}

export interface AIMeasureResponse {
  amount: number; // estimated ml, 0 if unable
  beverageName: string;
  confidence: 'high' | 'medium' | 'low';
  explanation: string;
  hydrationFactor: number; // e.g. 1.0 for water, 0.9 for tea, 0.8 for soda
}
