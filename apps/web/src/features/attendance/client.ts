/**
 * Client-safe Public API for the Attendance Domain.
 * Use this entry point from Client Components so server services/DB modules
 * are never bundled into browser chunks.
 */
export { StaffSelfCheckInCard } from "./components/staff-self-checkin-card";
export type { StaffSelfCheckInCardProps } from "./components/staff-self-checkin-card";

