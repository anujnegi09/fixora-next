export const bookingStatuses = [
  "requested",
  "accepted",
  "en_route",
  "in_progress",
  "completed",
  "declined",
  "expired",
  "cancelled",
] as const;

export type BookingStatus = (typeof bookingStatuses)[number];

export const bookingRoles = ["customer", "provider", "system", "admin"] as const;

export type BookingRole = (typeof bookingRoles)[number];

export const bookingActions = [
  "accept",
  "decline",
  "expire",
  "start",
  "arrive",
  "complete",
  "cancel",
] as const;

export type BookingAction = (typeof bookingActions)[number];

export type Booking = {
  id: string;
  status: BookingStatus;
};

type Transition = {
  to: BookingStatus;
  roles: readonly BookingRole[];
};

export const bookingTransitions: Record<
  BookingStatus,
  Partial<Record<BookingAction, Transition>>
> = {
  requested: {
    accept: { to: "accepted", roles: ["provider"] },
    decline: { to: "declined", roles: ["provider"] },
    expire: { to: "expired", roles: ["system"] },
    cancel: { to: "cancelled", roles: ["customer", "provider"] },
  },
  accepted: {
    start: { to: "en_route", roles: ["provider"] },
    cancel: { to: "cancelled", roles: ["customer", "provider"] },
  },
  en_route: {
    arrive: { to: "in_progress", roles: ["provider"] },
    cancel: { to: "cancelled", roles: ["customer", "provider"] },
  },
  in_progress: {
    complete: { to: "completed", roles: ["provider"] },
  },
  completed: {},
  declined: {},
  expired: {},
  cancelled: {},
};

export class BookingTransitionError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_ACTION" | "ROLE_NOT_ALLOWED" | "INVALID_STATUS",
  ) {
    super(message);
    this.name = "BookingTransitionError";
  }
}

export function canTransition(
  status: BookingStatus,
  action: BookingAction,
  role: BookingRole,
): boolean {
  const transition = bookingTransitions[status][action];

  return transition !== undefined && transition.roles.includes(role);
}

export function transitionBooking(
  booking: Booking,
  action: BookingAction,
  role: BookingRole,
): Booking {
  const transition = bookingTransitions[booking.status][action];

  if (!transition) {
    throw new BookingTransitionError(
      `Action '${action}' is not allowed while booking '${booking.status}'.`,
      "INVALID_ACTION",
    );
  }

  if (!transition.roles.includes(role)) {
    throw new BookingTransitionError(
      `Role '${role}' cannot perform '${action}' on a '${booking.status}' booking.`,
      "ROLE_NOT_ALLOWED",
    );
  }

  return { ...booking, status: transition.to };
}

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return bookingTransitions[status] && Object.keys(bookingTransitions[status]).length === 0;
}
