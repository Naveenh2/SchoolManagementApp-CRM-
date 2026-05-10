"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import timeGridPlugin from "@fullcalendar/timegrid";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDay, faClock, faExclamationCircle, faCheckCircle } from "@fortawesome/free-solid-svg-icons";
import {
  AlertCircle,
  CalendarDays,
  CircleCheck,
  Clock,
  type LucideIcon,
} from "lucide-react";

import EventHoverCard, { type CalendarHoverEvent } from "./EventHoverCard";
import RescheduleModal from "./RescheduleModal";

type CalendarApiRevision = {
  id: number;
  topic_id: number;
  last_revision_at: string;
  next_revision_at: string;
  postponed_counter: number;
  topic: { id: number; title: string; chapter_id: number };
};

type CalendarEventInput = {
  id: string;
  title: string;
  start: Date;
  extendedProps: {
    type: string;
    topicId: number;
    chapterId: number;
    revision_id: number;
    postponed_counter: number;
  };
};

function buildCalendarEvents(data: CalendarApiRevision[]): CalendarEventInput[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return data.flatMap((rev): CalendarEventInput[] => {
    const lastDate = new Date(rev.last_revision_at);
    lastDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(rev.next_revision_at);
    nextDate.setHours(0, 0, 0, 0);

    const out: CalendarEventInput[] = [];

    out.push({
      id: `${rev.id}-completed`,
      title: rev.topic.title,
      start: lastDate,
      extendedProps: {
        type: "completed",
        topicId: rev.topic_id,
        chapterId: rev.topic.chapter_id,
        revision_id: rev.id,
        postponed_counter: rev.postponed_counter,
      },
    });

    const isTodayInWindow = today.getTime() === nextDate.getTime();
    const isSameAsLast = today.getTime() === lastDate.getTime();

    if (isTodayInWindow && !isSameAsLast) {
      out.push({
        id: `${rev.id}-today`,
        title: rev.topic.title,
        start: today,
        extendedProps: {
          type: "today",
          topicId: rev.topic_id,
          chapterId: rev.topic.chapter_id,
          revision_id: rev.id,
          postponed_counter: rev.postponed_counter,
        },
      });
    }

    if (nextDate < today) {
      out.push({
        id: `${rev.id}-overdue`,
        title: `${rev.topic.title} (Overdue since ${nextDate.toLocaleDateString()})`,
        start: today,
        extendedProps: {
          type: "overdue",
          topicId: rev.topic_id,
          chapterId: rev.topic.chapter_id,
          revision_id: rev.id,
          postponed_counter: rev.postponed_counter,
        },
      });
    } else if (nextDate.getTime() !== today.getTime()) {
      out.push({
        id: `${rev.id}-upcoming`,
        title: rev.topic.title,
        start: nextDate,
        extendedProps: {
          type: "upcoming",
          topicId: rev.topic_id,
          chapterId: rev.topic.chapter_id,
          revision_id: rev.id,
          postponed_counter: rev.postponed_counter,
        },
      });
    }

    return out;
  });
}

export default function RevisionCalendar() {
  const router = useRouter();

  const [events, setEvents] = useState<CalendarEventInput[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRevisionId, setSelectedRevisionId] = useState<number | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<CalendarHoverEvent | null>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const loadEvents = async () => {
    const res = await fetch("/api/calendar-revisions", { cache: "no-store" });
    const data = (await res.json()) as CalendarApiRevision[] | { error?: string };
    if (!Array.isArray(data)) {
      setEvents([]);
      return;
    }
    setEvents(buildCalendarEvents(data));
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/calendar-revisions", { cache: "no-store" });
        const raw = await res.json();
        if (cancelled) return;
        if (!Array.isArray(raw)) {
          setEvents([]);
          return;
        }
        setEvents(buildCalendarEvents(raw as CalendarApiRevision[]));
      } catch {
        if (!cancelled) setEvents([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const getStyles = (type: string) => {
    switch (type) {
      case "completed":
        return "bg-green-500 text-white";
      case "today":
        return "bg-yellow-400 text-white";
      case "overdue":
        return "bg-red-500 text-white";
      default:
        return "bg-blue-500 text-white";
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "completed":
        return faCheckCircle;
      case "today":
        return faCalendarDay;
      case "overdue":
        return faExclamationCircle;
      default:
        return faClock;
    }
  };

  const getIconComponent = (type: string): LucideIcon => {
    switch (type) {
      case "completed":
        return CircleCheck;
      case "today":
        return CalendarDays;
      case "overdue":
        return AlertCircle;
      default:
        return Clock;
    }
  };

  return (
    <div className="p-6"><div className="flex gap-6 mb-4 text-sm"><span className="flex items-center gap-2"><span className="w-3 h-3 bg-green-500 rounded-full"></span>
          Completed
        </span><span className="flex items-center gap-2"><span className="w-3 h-3 bg-blue-500 rounded-full"></span>
          Upcoming
        </span><span className="flex items-center gap-2"><span className="w-3 h-3 bg-yellow-400 rounded-full"></span>
          Due Today
        </span><span className="flex items-center gap-2"><span className="w-3 h-3 bg-red-500 rounded-full"></span>
          Overdue
        </span></div>
        <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={events}
        dayMaxEvents={1}
        fixedWeekCount={true}
        height="auto"
        contentHeight="100%"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
        }}
        eventContent={(eventInfo: CalendarEventContentArg) => {
          const eventId = eventInfo.event.id;
          const title = eventInfo.event.title;
          const type = eventInfo.event.extendedProps.type as string;
          const topicId = eventInfo.event.extendedProps.topicId as number;
          const chapterId = eventInfo.event.extendedProps.chapterId as number;
          const revision_id = eventInfo.event.extendedProps.revision_id as number;
          const postponed_counter = eventInfo.event.extendedProps.postponed_counter as number;
          const EventTypeIcon = getIconComponent(type);

          return (
            <div
              onClick={(e) => {
                e.stopPropagation();

                const rect = (e.target as HTMLElement).getBoundingClientRect();

                setPosition({
                  x: rect.left,
                  y: rect.bottom + 5,
                });

                const start = eventInfo.event.start;
                setSelectedEvent({
                  id: eventId,
                  title,
                  type,
                  topicId,
                  chapterId,
                  revision_id,
                  postponed_counter,
                  date: start instanceof Date ? start : start ? new Date(start) : null,
                });
              }}
              className={`w-full truncate cursor-pointer rounded-lg px-2 py-[2px] ${getStyles(type)}`}
            ><div className="text-xs flex items-center gap-2"><FontAwesomeIcon icon={getIcon(type)} /><EventTypeIcon className="size-3 shrink-0" aria-hidden /><span>{title}</span></div></div>
          );
      
        }}
      /><EventHoverCard
        event={selectedEvent}
        position={position}
        onClose={() => setSelectedEvent(null)}
        router={router}
        setModalOpen={setModalOpen}
        setSelectedRevisionId={setSelectedRevisionId}
      /><RescheduleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        revisionId={selectedRevisionId}
        postponedCount={selectedEvent?.postponed_counter ?? 0}
        originalDate={selectedEvent?.date}
        onSuccess={async () => {
          await loadEvents();
          setSelectedEvent(null);
        }}
      /></div>
  );
}

type CalendarEventContentArg = {
  event: {
    id: string;
    title: string;
    start: Date | string | null;
    extendedProps: {
      type?: string;
      topicId?: number;
      chapterId?: number;
      revision_id?: number;
      postponed_counter?: number;
    };
  };
};
