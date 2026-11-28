export type Role = "owner" | "moderator" | "shelter" | "member";
export const ROLE_LABEL: Record<string, string> = { owner: "Владелец платформы", moderator: "Модератор", shelter: "Приют", member: "Участник" };
export const isStaff = (r: string) => r === "owner" || r === "moderator";
/** Куда вести человека после входа */
export const homeFor = (r: string) => (isStaff(r) ? "/admin" : r === "shelter" ? "/cabinet" : "/me");
