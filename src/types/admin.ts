export interface AdminUser {
  id: number;
  telegram_id: string | number;
  first_name?: string;
  last_name?: string;
  username?: string;
  is_premium?: boolean;
  premium_until?: string | null;
  daily_minutes_left?: number;
  is_banned?: boolean;
  total_talk_seconds?: number;
  created_at?: string;
  last_seen_at?: string;
}

export interface AdminSession {
  id: number;
  user1_id: number;
  user2_id: number;
  user1_name?: string;
  user2_name?: string;
  duration_seconds: number;
  status: 'active' | 'ended';
  started_at: string;
  ended_at?: string;
}

export interface AdminStats {
  totalUsers: number;
  premiumUsers: number;
  activeToday: number;
  totalSessions: number;
  totalTalkMinutes: number;
  pendingReportsCount: number;
  pendingReviewsCount: number;
}

export interface AdminSettings {
  daily_free_minutes: number;
  prime_time_hour: number;
  ielts_free_trial?: number;
  ielts_premium_daily_limit?: number;
  cefr_free_trial?: number;
  cefr_premium_daily_limit?: number;
}

export interface AdminReview {
  id: number;
  user_id: number;
  user_name?: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface AdminReport {
  id: number;
  reporter_id: number;
  reported_id: number;
  reporter_name?: string;
  reported_name?: string;
  session_id?: number;
  reason: string;
  status: 'pending' | 'dismissed' | 'actioned';
  created_at: string;
}
