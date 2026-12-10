import type { Event } from "../events/types/event.types";

export const demoMapCenter: [number, number] = [41.39, 2.215];

export function isDemoMapEvent(event: Event) {
  return event.id.startsWith("demo-map-");
}

export function createDemoMapEvents(isSpanish: boolean): Event[] {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  start.setHours(18, 30, 0, 0);
  const next = new Date(start);
  next.setDate(next.getDate() + 1);

  const common = {
    description: null,
    visibility: "public",
    status: "active",
    endDate: null,
    createdBy: "",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  } as const;
  const prefix = isSpanish ? "[Ejemplo]" : "[Demo]";

  return [
    {
      ...common,
      id: "demo-map-barceloneta",
      title: `${prefix} 2v2 · Barceloneta`,
      type: "match",
      mode: "casual",
      locationName: "Barceloneta, Barcelona",
      latitude: 41.3784,
      longitude: 2.1925,
      startDate: start.toISOString(),
      maxParticipants: 4,
      participantCount: 3,
    },
    {
      ...common,
      id: "demo-map-bogatell",
      title: `${prefix} Open Play · Bogatell`,
      type: "open_play",
      mode: null,
      locationName: "Platja del Bogatell, Barcelona",
      latitude: 41.3942,
      longitude: 2.2074,
      startDate: next.toISOString(),
      maxParticipants: 12,
      participantCount: 7,
    },
  ];
}
