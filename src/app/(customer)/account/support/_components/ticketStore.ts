import { INITIAL_TICKETS, readStorage, writeStorage, type SupportTicket } from "@/data/customerData";

const KEY = "servicehub_support_tickets_v1";

export const getStoredTickets = (): SupportTicket[] => readStorage<SupportTicket[]>(KEY, INITIAL_TICKETS);
export const saveStoredTickets = (t: SupportTicket[]) => writeStorage(KEY, t);
