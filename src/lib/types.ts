export type MemberType = "MNA" | "MPA";

export interface Citizen {
  userId: number;
  fullName: string;
  cnicLast4: string;
  role: string;
  loggedInAt: string;
}

export interface RepresentativePublic {
  rep_id: number;
  term_id: number;
  full_name: string;
  gender: string;
  birth_year: number | null;
  party_name: string;
  party_abbreviation: string;
  constituency_code: string;
  constituency_name: string;
  seat_type: string;
  district_name: string;
  province_name: string;
  assembly_type: "NA" | "PA";
  assembly_name: string;
  member_type: MemberType;
  election_year: number;
  start_date: string;
  end_date: string | null;
  term_status: string;
}

export interface PartySeats {
  party_name: string;
  abbreviation: string;
  seats: number;
}

export interface ProjectFunds {
  constituency_code: string;
  constituency_name: string;
  province_name: string;
  member_type: MemberType;
  projects: number;
  allocated: number;
  utilized: number;
  utilization_percent: number | null;
}

export interface AttendanceSummary {
  full_name: string;
  sittings_recorded: number;
  present_count: number;
  attendance_percent: number;
}

export interface IssuePublic {
  issue_id: number;
  constituency_code: string;
  representative: string;
  category: string;
  title: string;
  description: string | null;
  submitted_on: string;
  issue_status: "Open" | "Acknowledged" | "Resolved" | "Rejected";
  responses: number;
}

export interface ProjectRow {
  project_id: number;
  term_id: number;
  title: string;
  sector: string;
  budget_amount: number;
  amount_utilized: number;
  funding_source: string;
  start_date: string;
  planned_end_date: string;
  actual_end_date: string | null;
  project_status: "Planned" | "Ongoing" | "Completed" | "Stalled";
}

export interface ProjectQuery {
  query_code: string;
  sort_order: number;
  title: string;
  concept: string;
  explanation: string;
  sql_text: string;
}

export type Row = Record<string, unknown>;
