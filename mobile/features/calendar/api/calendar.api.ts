/**
 * Calendar API Service
 * Handles all calendar-related API calls using the configured axios client
 */

import client from '@core/api/client';
import type { CalendarApiRevision, RescheduleRequest, RescheduleResponse } from '@features/calendar/types/calendar.types';

const ENDPOINTS = {
  CALENDAR_REVISIONS: '/calendar-revisions',
  RESCHEDULE: '/reschedule',
} as const;

/**
 * Fetch all calendar revisions for the current user
 * @returns Promise with array of calendar revisions
 */
export const fetchCalendarRevisions = async (): Promise<CalendarApiRevision[]> => {
  const response = await client.get<CalendarApiRevision[]>(ENDPOINTS.CALENDAR_REVISIONS, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
  return response.data;
};

/**
 * Reschedule a revision to a new date
 * @param request - Reschedule request payload
 * @returns Promise with reschedule response
 */
export const rescheduleRevision = async (
  request: RescheduleRequest
): Promise<RescheduleResponse> => {
  const response = await client.post<RescheduleResponse>(ENDPOINTS.RESCHEDULE, request);
  return response.data;
};
