import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { LabNotebookEntry } from '../types/chemistry';

// Students' reports go to the school's Supabase project (database tables "reports" and "staff", and the
// private storage bucket "report-pictures"; the access rules are in supabase/migrations).
// Anyone on the site may send a report, but cannot read any. Only a signed-in account listed in "staff"
// can read, grade or delete reports. A student gets a code with each report they send, and with it can look up
// that one report's grade and the teacher's remarks (report_grade), with no account.
// The address and the publishable key below are meant to be public.
const SUPABASE_URL = 'https://jxvmylqworpmxgotmvha.supabase.co';
const SUPABASE_KEY = 'sb_publishable_VbSFIaHYUIbCNTtpptMKew_CIfe6eMt';
const BUCKET = 'report-pictures';

type Pictures = NonNullable<LabNotebookEntry['whiteboardImages']>;

/** A report row as the teacher reads it. */
export interface InboxReport {
  id: string;
  received_at: string;
  entry: LabNotebookEntry;
  pictures: { page: string; path: string }[];
  status: 'submitted' | 'graded';
  grade_score: string | null;
  teacher_remarks: string | null;
  skill_scores: Record<string, number> | null;
}

// The library is loaded only when a report is sent or the teacher opens the inbox.
let client: Promise<SupabaseClient> | null = null;
export const getClient = () =>
  (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_KEY)));

/** The pictures' folder, the same each time one report is sent, so sending it again stores nothing twice. */
const folderFor = async (entry: LabNotebookEntry) => {
  const text = new TextEncoder().encode(`${entry.id}|${entry.studentName.trim()}`);
  const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', text))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
};

// The code's letters leave out 0, O, 1 and I, which are easy to mix up when copied by hand.
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A new random report code of 8 letters and digits (32^8, about 10^12, choices). */
export const newReportCode = () =>
  [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => CODE_LETTERS[byte & 31]).join('');

/** The code as a student reads and writes it: «ABCD-EFGH». */
export const formatReportCode = (code: string) => {
  const plain = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return plain.length > 4 ? `${plain.slice(0, 4)}-${plain.slice(4, 8)}` : plain;
};

/** Sends a report: whiteboard pictures to the bucket first, then the report itself. Throws when it fails.
 * The report's code (entry.reportCode) goes with it, for the student to look up the grade later. */
export const sendReport = async (entry: LabNotebookEntry) => {
  const supabase = await getClient();
  const { whiteboardImages, ...report } = entry;
  const folder = await folderFor(entry);
  const pictures: InboxReport['pictures'] = [];
  for (const [i, picture] of (whiteboardImages ?? []).slice(0, 8).entries()) {
    const png = picture.image.startsWith('data:image/png');
    const path = `${folder}/${i + 1}.${png ? 'png' : 'jpg'}`;
    const blob = await (await fetch(picture.image)).blob();
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: png ? 'image/png' : 'image/jpeg', upsert: false });
    // Already there from an earlier try of the same report.
    if (error && !/exists|duplicate/i.test(error.message)) throw error;
    pictures.push({ page: picture.page, path });
  }
  const { error } = await supabase.from('reports').insert({
    entry_id: entry.id,
    student_name: entry.studentName.trim(),
    title: entry.experimentTitle,
    exam_score: entry.examScore ?? null,
    entry: { ...report, status: 'submitted' },
    pictures,
    lookup_code: entry.reportCode ?? null,
  });
  // 23505: this report was already sent (a retry), so it is there. A clash of codes alone means it was not kept.
  if (error && (error.code !== '23505' || /lookup_code/.test(`${error.message} ${error.details}`))) throw error;
};

/** What a report's code shows a student: the report, and the teacher's grade once it is given. */
export interface ReportGrade {
  title: string;
  student_name: string;
  received_at: string;
  status: 'submitted' | 'graded';
  grade_score: string | null;
  teacher_remarks: string | null;
  graded_at: string | null;
}

/** Looks a report code up. Null when no report has that code; throws when the database cannot be reached. */
export const lookupGrade = async (code: string): Promise<ReportGrade | null> => {
  const { data, error } = await (await getClient()).rpc('report_grade', { code });
  if (error) throw error;
  return ((data as ReportGrade[] | null) ?? [])[0] ?? null;
};

// ---- For teachers and lab staff ----

export const getSession = async (): Promise<Session | null> => (await (await getClient()).auth.getSession()).data.session;

export const onSessionChange = async (callback: (session: Session | null) => void) => {
  const { data } = (await getClient()).auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
};

export const signIn = async (email: string, password: string) => {
  const { error } = await (await getClient()).auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
};

export const signOut = async () => {
  await (await getClient()).auth.signOut();
};

/** Whether the signed-in account is on the staff list. */
export const isStaff = async () => {
  const supabase = await getClient();
  const { data, error } = await supabase.from('staff').select('role').maybeSingle();
  if (error) throw error;
  return !!data;
};

export const listReports = async (): Promise<InboxReport[]> => {
  const { data, error } = await (await getClient())
    .from('reports')
    .select('id, received_at, entry, pictures, status, grade_score, teacher_remarks, skill_scores')
    .order('received_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as InboxReport[];
};

const asDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** The whiteboard pages of a report, as pictures that can also go into a report file. */
export const loadPictures = async (report: InboxReport): Promise<Pictures> => {
  const storage = (await getClient()).storage.from(BUCKET);
  return Promise.all(
    report.pictures.map(async (picture) => {
      const { data, error } = await storage.download(picture.path);
      if (error) throw error;
      return { page: picture.page, image: await asDataUrl(data) };
    }),
  );
};

export const saveGrade = async (id: string, grade: { gradeScore: string; teacherRemarks: string; skillScores: Record<string, number> }) => {
  const { data, error } = await (await getClient())
    .from('reports')
    .update({
      status: 'graded',
      grade_score: grade.gradeScore,
      teacher_remarks: grade.teacherRemarks,
      skill_scores: grade.skillScores,
      graded_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id');
  if (error) throw error;
  // The access rules give no error for a row they keep out of reach, only no row.
  if (!data?.length) throw new Error('not-saved');
};

/** Deletes a report and its whiteboard pictures for good. */
export const deleteReport = async (report: InboxReport) => {
  const supabase = await getClient();
  if (report.pictures.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(report.pictures.map((p) => p.path));
    if (error) throw error;
  }
  const { data, error } = await supabase.from('reports').delete().eq('id', report.id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('not-deleted');
};
