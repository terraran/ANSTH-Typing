// School backend: Google Apps Script + Google Sheets (wraps src/api.js).
// Every call sends exactly what the screens used to send to Apps Script directly.
import { SCRIPT_URL } from '../config';
import { apiGetHomework, apiGetStudentStats, apiGetWeeklyBoard, apiGetWeeklyPast, apiIdLogin, apiMarkTipsSeen, apiPublic, apiRequest,
  apiSaveMatch, apiSubmitHomework, apiSubmitWeekly, apiTitleRunners, describeApiError, saveSession as apiSaveSession } from '../api';

// true = players sign in and results are saved (false = offline: everything stays on this device)
export const enabled = !!SCRIPT_URL;

export const describeError = describeApiError;

// Signed-in Google account → { classCode, studentName, character, tipsSeen }
export const lookup = () => apiRequest('lookupByEmail');

export const saveSession = apiSaveSession;

export const saveProgress = ({ classCode, studentName, key, stars, cleared }) =>
  apiRequest('saveProgress', { code: classCode, student: studentName, key, stars, cleared });

export const saveCharacter = (classCode, studentName, cfg) =>
  apiRequest('saveCharacter', { code: classCode, student: studentName, character: JSON.stringify(cfg) });

// Dress-up shop (Apps Script Shop.gs). The server works out every gem itself.
// → { gems, owned: ['hairColor:gold', …], notices: [{ kind: 'backpay', amount, stars, rush } | { kind: 'weekly', amount, place, room }] }
//   (gems for the stars earned before the shop opened are paid on the first call)
// saveSession / submitWeeklyTest / saveMatch replies then carry gems: { earned, lines: [{ kind, amount, … }], gems }
export const getWallet = ({ classCode, studentName }) => apiRequest('getWallet', { code: classCode, student: studentName });
// → { gems, owned } · throws NOT_ENOUGH | NOT_FOR_SALE | OWNED
export const buyItem = ({ classCode, studentName, item }) => apiRequest('buyItem', { code: classCode, student: studentName, item });
// Snow festival (Apps Script Event.gs): a finished reindeer race → gems + the reward on the first win ·
// open a gift-calendar box. Both answer { gems, owned, earned, first?, event: { won, opened, keys } }.
export const eventWin = ({ classCode, studentName, opp, won, secs, chars }) =>
  apiRequest('eventWin', { code: classCode, student: studentName, opp, won, secs, chars });
export const openGift = ({ classCode, studentName, day }) => apiRequest('openGift', { code: classCode, student: studentName, day });
// "💬 บอก Mr.AT" → Feedback sheet (Apps Script sendFeedback: 3 a day per student) · error LIMIT when the day's 3 are used
export const sendFeedback = ({ classCode, studentName, kind, text, page, screen }) =>
  apiRequest('sendFeedback', { code: classCode, student: studentName, kind, text, page, screen });

export const getStats = apiGetStudentStats;
export const markTipsSeen = apiMarkTipsSeen;
export const saveMatch = apiSaveMatch;

export const weeklyBoard = apiGetWeeklyBoard;
export const weeklyPast = apiGetWeeklyPast;
export const submitWeekly = apiSubmitWeekly;

export const getHomework = apiGetHomework;
export const submitHomework = apiSubmitHomework;

export const titleRunners = apiTitleRunners;

// Student ID sign-in (young students without their Google password) — any room in the Roster, any time.
// → { token, exp, classCode, displayName, email } · throws ID_NOT_FOUND | ID_BUSY
export async function idLogin(studentId) {
  const d = await apiIdLogin(studentId);
  if (d?.error) throw new Error(d.error);
  return d;
}

// Teacher room (Battle Royale, Shop.gs raceKey): a teacher types the secret word when making the room →
// its races pay the teacher-room gems. Throws WRONG_KEY | KEY_BUSY | NO_KEY | BAD_ROOM.
export async function raceKey(room, key) {
  const d = await apiPublic('raceKey', { room, key });
  if (d?.error) throw new Error(d.error);
  return true;
}
// → true when the room was made with the teacher's secret word (the 💎 sign in the lobby)
export const raceRoom = room => apiPublic('raceRoom', { room }).then(d => !!d?.teacher).catch(() => false);

// ── Teacher page (teacher2.html) — the same Apps Script actions teacher.html uses ──
// → { classes: ['Y603', …], limited? }  Admins (TEACHER_EMAILS) get every room; teachers in the
// Sheet's Teachers tab get only their rooms (limited: true) — Apps Script refuses the other rooms
// in every teacher action. Throws 'Unauthorized' for anyone else.
export const teacherClasses = () => apiRequest('getClasses');
// → { students: [{ name, totalSessions, avgCpm, avgAcc, bestCpm, lastActive,
//                  sessions: [{ date, exercise, cpm, wpm, accuracy, errors, chars, duration }] }] }
export const classData = classCode => apiRequest('getClassData', { classCode });
// → { unlocks: [{ classCode, studentName ('' = whole class), stage }], classes: { code: [names] } }
export const getUnlocks = () => apiRequest('getUnlocks');
// stage 0 = remove the unlock; studentName '' = whole class. Replies with getUnlocks' shape.
export const setUnlock = (classCode, studentName, stage) => apiRequest('setUnlock', { classCode, studentName, stage });
// Show Mr.AT's tips again to a whole class → { reset: n }
export const resetTips = classCode => apiRequest('resetTips', { target: classCode });

// Homework → { homework: [{ hwId, classCode, studentName ('' = whole class), title, mode ('stage'|'exercise'), stage,
//   lessonId, exerciseTitle, minStars, dueDate 'yyyy-MM-dd', total, passed, tried }], classes: { code: [names] }, today }
export const homeworkList = () => apiRequest('getHomeworkList');
// → { students: [{ name, status ('none'|'tried'|'late'|'passed'), best, wpm, acc, attempts, passedAt, lastAt }] }
export const homeworkResults = hwId => apiRequest('getHomeworkResults', { hwId });
// New: { classCode, studentName, mode, stage, lessonId, exerciseTitle, title, minStars, dueDate } · edit: { hwId, minStars, dueDate }
// Both reply with homeworkList's shape.
export const setHomework = values => apiRequest('setHomework', values);
export const deleteHomework = hwId => apiRequest('deleteHomework', { hwId });

// Weekly tests → { tests: [{ testId, grade, weekStart, lessonId, exerciseTitle, stage, showHints, done, total }],
//   grades: [{ grade, students }], currentWeek 'yyyy-MM-dd' (Monday) }
export const weeklyTests = () => apiRequest('getWeeklyTests');
// → { ranking: [{ rank, name, displayName, room, score, max, kpm, wpm, accuracy, attempts, lastAt }], notDone: [{ room, names }] }
export const weeklyResults = testId => apiRequest('getWeeklyResults', { testId });
// { grade, weekStart, lessonId, exerciseTitle, showHints '1'|'0', stage } — replaces that grade's test for the week
export const setWeeklyTest = values => apiRequest('setWeeklyTest', values);
export const deleteWeeklyTest = testId => apiRequest('deleteWeeklyTest', { testId });
