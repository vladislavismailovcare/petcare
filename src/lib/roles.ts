export type Role = "owner" | "moderator" | "shelter";
export const ROLE_LABEL: Record<string, string> = { owner: "Владелец платформы", moderator: "Модератор", shelter: "Приют" };
export const isStaff = (r: string) => r === "owner" || r === "moderator";
