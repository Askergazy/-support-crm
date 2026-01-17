export type IssueCategory = 'first_line' | 'second_line' | 'iiko_error';
export type TicketStatus = 'new' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type SortOrder = 'asc' | 'desc';

export interface DailyError {
  date: string;
  error_count: number;
}

export interface Note {
  id: string;
  ticket_id: string;
  author: string;
  content: string;
  created_at: string;
}

export interface Ticket {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  fail_reason: string;
  solution: string;
  category: IssueCategory;
  status: TicketStatus;
  priority: Priority;
  error_count: number;
  total_errors: number;
  daily_errors: DailyError[];
  first_occurred: string;
  last_occurred: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  notes?: Note[];
}

export interface Statistics {
  total_tickets: number;
  new_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  by_category: Record<string, number>;
  by_priority: Record<string, number>;
}

export interface FilterParams {
  category?: IssueCategory;
  status?: TicketStatus;
  priority?: Priority;
  date_from?: string;
  date_to?: string;
  restaurant?: string;
  fail_reason?: string;
  search?: string;
  sort_by?: string;
  sort_order?: SortOrder;
}
