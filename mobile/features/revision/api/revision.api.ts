import * as Sharing from 'expo-sharing';
import client from '@core/api/client';
import * as FileSystem from 'expo-file-system/legacy';

export type RevisionData = {
  studentName: string;
  date: string;
  books: {
    id: number;
    title: string;
    topics: {
      id: number;
      title: string;
      pages: { html: string }[];
    }[];
  }[];
};

const REVISION_NOTES_ENDPOINT = '/revision-notes';

export async function fetchRevisionNotes(filters?: { bookIds?: number[]; topicIds?: number[] }): Promise<RevisionData> {
  const sp = new URLSearchParams();
  if (filters?.bookIds && filters.bookIds.length > 0) {
    sp.append("bookIds", filters.bookIds.join(","));
  }
  if (filters?.topicIds && filters.topicIds.length > 0) {
    sp.append("topicIds", filters.topicIds.join(","));
  }

  const queryString = sp.toString();
  const endpoint = `${REVISION_NOTES_ENDPOINT}${queryString ? `?${queryString}` : ""}`;

  try {
    const { getToken } = await import('@core/services/storage.service');
    const token = await getToken();

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await client.get(endpoint, { headers });
    console.info('[revision.api DEBUG] Response FULL:', { status: response.status, data: response.data, headers: response.headers });
    console.info('[revision.api DEBUG] success:', !!response.data?.success, 'has structure:', !!response.data?.data?.structure);
    const { data } = response;
    
    if (!data || !data.success || !data.data?.structure) {
      throw new Error("No data found");
    }

    const structure = data.data.structure;

    console.info('[revision.api] Raw structure:', JSON.stringify(structure.books?.[0]));

    // Define API response types
    interface ApiPage {
      html?: unknown;
      content_html?: string;
      content_json?: unknown;
    }
    interface ApiTopic {
      id?: number;
      topicId?: number;
      title?: string;
      topicTitle?: string;
      pages?: ApiPage[];
    }
    interface ApiBook {
      id?: number;
      bookId?: number;
      title?: string;
      bookTitle?: string;
      topics?: ApiTopic[];
    }

    return {
      studentName: structure.studentName ?? '',
      date: structure.date ?? '',
      books: (structure.books as ApiBook[] | undefined)?.map((book) => ({
        id: book?.id ?? book?.bookId ?? 0,
        title: book?.title ?? book?.bookTitle ?? 'Untitled',
        topics: (book?.topics)?.map((topic) => ({
          id: topic?.id ?? topic?.topicId ?? 0,
          title: topic?.title ?? topic?.topicTitle ?? 'Untitled',
          pages: (topic?.pages)?.map((p) => {
            // Ensure html is always a string
            let htmlString = '';
            if (typeof p?.html === 'string') {
              htmlString = p.html;
            } else if (typeof p?.html === 'object' && p?.html !== null) {
              htmlString = JSON.stringify(p.html);
            } else if (p?.content_html) {
              htmlString = p.content_html;
            } else if (p?.content_json) {
              htmlString = typeof p.content_json === 'string' ? p.content_json : JSON.stringify(p.content_json);
            }
            return {
              html: htmlString || '',
            };
          }) ?? [],
        })) ?? [],
      })) ?? [],
    };
  } catch (err: unknown) {
    const error = err as { response?: { status?: number; data?: { error?: string } }; message?: string };
    console.error('[revision.api fetch] Status:', error.response?.status, 'Data:', error.response?.data, 'Message:', error.message);
    const message = error.response?.data?.error || error.message || "Failed to fetch revision notes";
    throw new Error(message);
  }
}

export async function downloadRevisionPdf(filters?: { bookIds?: number[]; topicIds?: number[] }) {
  const sp = new URLSearchParams();
  if (filters?.bookIds && filters.bookIds.length > 0) {
    sp.append("bookIds", filters.bookIds.join(","));
  }
  if (filters?.topicIds && filters.topicIds.length > 0) {
    sp.append("topicIds", filters.topicIds.join(","));
  }

  const queryString = sp.toString();
  const endpoint = `/revision-note-pdf${queryString ? `?${queryString}` : ""}`;

  try {
    const { getToken } = await import('@core/services/storage.service');
    const token = await getToken();
    const headers: Record<string, string> = {
  'x-client-key': 'demo-mobile-key',
};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const fileUri = FileSystem.documentDirectory + 'revision-notes.pdf';

    console.info('[revision.api] PDF download:', endpoint, 'token:', !!token ? 'present' : 'missing');
    const { uri, status } = await FileSystem.downloadAsync(
      client.defaults.baseURL! + endpoint,
      fileUri,
      { headers }
    );
    console.info('[revision.api] PDF status:', status);
    if (status !== 200) {
      throw new Error(`Download failed with status: ${status}`);
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    }

    return uri;
  } catch (err: unknown) {
    const error = err as { response?: { status?: number; statusText?: string; data?: unknown }; message?: string };
    console.error('[revision.api PDF] Status:', status, 'Full error:', error.response?.status, error.response?.statusText, error.response?.data, error.message);
    throw err;
  }
}
