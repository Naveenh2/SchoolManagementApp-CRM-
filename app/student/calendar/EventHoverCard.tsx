"use client";

import type { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClock,
  faExclamationCircle,
  faCalendarDay,
  faCheckCircle,
} from "@fortawesome/free-solid-svg-icons";

export type CalendarHoverEvent = {
  id: string;
  title: string;
  type: string;
  topicId: number;
  chapterId: number;
  revision_id: number;
  postponed_counter: number;
  date: Date | null;
};

interface Props {
  event: CalendarHoverEvent | null;
  position: { x: number; y: number };
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
  setModalOpen: (val: boolean) => void;
  setSelectedRevisionId: (id: number) => void;
}

export default function EventHoverCard({
  event,
  position,
  onClose,
  router,
  setModalOpen,
  setSelectedRevisionId,
}: Props) {
  if (!event) return null;

  const getIcon = () => {
    switch (event.type) {
      case "completed":
        return faCheckCircle
      case "today":
        return faCalendarDay
      case "overdue":
        return faExclamationCircle
      default:
        return faClock
    }
  }

  const CARD_WIDTH = 256 // adjust if your card width changes
  const isClient = typeof window !== "undefined"

  const adjustedX = isClient &&
    position.x + CARD_WIDTH > window.innerWidth
    ? position.x - CARD_WIDTH   // shift left
    : position.x

  const adjustedY = isClient &&
    position.y + 200 > window.innerHeight
    ? position.y        // shift up (optional)
    : position.y

  const isLimitReached = (event.postponed_counter ?? 0) >= 3

  return (
    <div
      className="fixed z-[9999] w-64 bg-white rounded-lg shadow-xl p-4 border border-gray-100"
      style={{
        top: adjustedY, 
        left: adjustedX,
      }}
    >
      <div className="space-y-3">

        {/* TITLE */}
        <div className="font-semibold relative pr-6">
          {event.title}
          <button
            className="absolute right-0 top-0 text-gray-400 hover:text-gray-600 p-1"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {/* STATUS & RESCHEDULE COUNT */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <FontAwesomeIcon icon={getIcon()} className="w-3" />
            <span>
              {event.type === "today" && "Due Today"}
              {event.type === "overdue" && "Overdue"}
              {event.type === "upcoming" && "Upcoming"}
              {event.type === "completed" && "Completed"}
            </span>
          </div>
          
          {event.type !== "completed" && (
             <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
               Reschedules: <span className={isLimitReached ? "text-red-500" : "text-blue-500"}>{event.postponed_counter ?? 0}/3</span>
             </div>
          )}
        </div>

        {/* ACTION ROW */}
        <div className="flex items-center justify-between gap-2 pt-1">

          {/* Left: open topic */}
          <span
            className="text-xs text-blue-600 cursor-pointer hover:underline font-medium"
            onClick={() =>
              router.push(`/student/learn/learning/${event.topicId}`)
            }
          >
            Open Topic
          </span>

          {/* Right: reschedule */}
          {event.type !== "completed" && (
            <button
              disabled={isLimitReached}
              className={`text-xs px-3 py-1 rounded-md whitespace-nowrap transition-colors ${
                isLimitReached 
                ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                : "bg-gray-800 hover:bg-black text-white"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                if (isLimitReached) return;
                setSelectedRevisionId(event.revision_id);
                setModalOpen(true);
                onClose(); // Close this hover card
              }}
            >
              {isLimitReached ? "Limit Reached" : "Reschedule"}
            </button>
          )}

        </div>
      </div>
    </div>
  )
}
