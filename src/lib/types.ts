export type Settings = {
  property_name: string;
  staff_phone: string;
  breakfast_hours: string;
  show_prices: boolean;
  /** Digits only, e.g. 919812345678. Empty hides the "next stay" card. */
  booking_whatsapp: string;
  book_direct_note: string;
  /** https link for reviews. Empty hides the review card. */
  review_url: string;
};

export type Room = {
  number: number;
  name: string;
  wifi_ssid: string;
  wifi_password: string;
  accepting_requests: boolean;
};

export type MenuItem = {
  id: string;
  category: string;
  name: string;
  description: string;
  price: number | null;
  veg: boolean;
  available?: boolean;
  sort?: number;
};

export type RequestKind = "call_staff" | "towels" | "cleaning" | "water" | "bedding" | "other";
export type RequestStatus = "new" | "in_progress" | "done" | "cancelled";
export type OrderStatus = "new" | "preparing" | "delivered" | "cancelled";

export type ServiceRequest = {
  id: string;
  room_number?: number;
  kind: RequestKind;
  message: string;
  /** Hindi translation of the guest's message, for staff; empty until translated. */
  message_hi?: string;
  status: RequestStatus;
  created_at: string;
};

export type OrderLine = { item_id: string; name: string; qty: number; price: number | null };

export type BreakfastOrder = {
  id: string;
  room_number?: number;
  items: OrderLine[];
  total: number | null;
  note?: string;
  /** Hindi translation of the guest's note, for staff; empty until translated. */
  note_hi?: string;
  deliver_at: string;
  status: OrderStatus;
  created_at: string;
};

export type GuestRoomData = {
  room: Room;
  settings: Settings;
  menu: MenuItem[];
  requests: ServiceRequest[];
  orders: BreakfastOrder[];
};

export type StaffBoardData = {
  rooms: Pick<Room, "number" | "name" | "accepting_requests">[];
  requests: ServiceRequest[];
  orders: BreakfastOrder[];
};

export type StaffSetupData = {
  settings: Settings;
  rooms: Room[];
  menu: (MenuItem & { available: boolean; sort: number })[];
};
