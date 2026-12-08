export function festivalNotificationRoute(eventId: string, isFestival: boolean) {
  return isFestival
    ? { to: "/festivals/$eventId", params: { eventId } } as const
    : { to: "/events/$eventId", params: { eventId } } as const;
}
