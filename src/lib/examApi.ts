import { PUBLIC_API_BASE } from '$env/static/public';

export type DifficultyTier = 'grade_3' | 'grade_2' | 'grade_1' | 'special' | 'top_5000' | 'top_10000' | 'all';

export interface ExamChoice {
	id: string;
	name: string;
}

export interface ExamQuestion {
	index: number;
	question_id: string;
	masked_image_url: string;
	affiliate_url?: string;
	choices: ExamChoice[];
}

export interface CreateExamResponse {
	session_id: string;
	total_questions: number;
	questions: ExamQuestion[];
	is_mock?: boolean;
}

export interface SubmitAnswerResponse {
	is_correct: boolean;
	correct_actress_id: string;
	correct_actress_name: string;
	affiliate_url: string;
	answered_count: number;
}

export interface ExamStats {
	mean: number;
	std_dev: number;
	total_completions: number;
	histogram: Record<string, number>;
}

export interface ExamReviewItem {
	index: number;
	question_id: string;
	masked_image_url: string;
	affiliate_url: string;
	user_choice_id: string;
	user_choice_name: string;
	correct_actress_id: string;
	correct_actress_name: string;
	is_correct: boolean;
}

export interface ExamResultResponse {
	session_id: string;
	score: number;
	total: number;
	deviation_score: number;
	rank: string;
	stats: ExamStats;
	review: ExamReviewItem[];
	is_mock?: boolean;
}

// --- モック用データ・ヘルパー（バックエンド未実装時のフォールバック） ---
const MOCK_ACTRESSES: ExamChoice[] = [
	{ id: 'act_01', name: '三上悠亜' },
	{ id: 'act_02', name: '河北彩伽' },
	{ id: 'act_03', name: '石川澪' },
	{ id: 'act_04', name: '瀬戸環奈' },
	{ id: 'act_05', name: '涼森れむ' },
	{ id: 'act_06', name: '八掛うみ' },
	{ id: 'act_07', name: '本郷愛' },
	{ id: 'act_08', name: '桜空もも' },
	{ id: 'act_09', name: '伊藤舞雪' },
	{ id: 'act_10', name: '小宵こなん' },
	{ id: 'act_11', name: '新ありな' },
	{ id: 'act_12', name: '楓ふうあ' },
	{ id: 'act_13', name: '七ツ森りり' },
	{ id: 'act_14', name: 'miru' },
	{ id: 'act_15', name: '山手梨愛' },
	{ id: 'act_16', name: '葵つかさ' },
	{ id: 'act_17', name: '架乃ゆら' },
	{ id: 'act_18', name: '小島みなみ' },
	{ id: 'act_19', name: 'うんぱい' },
	{ id: 'act_20', name: '明日花キララ' },
	{ id: 'act_21', name: '深田えいみ' },
	{ id: 'act_22', name: '相沢みなみ' },
	{ id: 'act_23', name: '桃乃木かな' },
	{ id: 'act_24', name: '橋本ありな' },
	{ id: 'act_25', name: '天使もえ' },
	{ id: 'act_26', name: '波多野結衣' },
	{ id: 'act_27', name: '大槻ひびき' },
	{ id: 'act_28', name: '松本いちか' },
	{ id: 'act_29', name: '倉本すみれ' },
	{ id: 'act_30', name: '森日向子' }
];

const DEFAULT_MOCK_STATS: ExamStats = {
	mean: 14.2,
	std_dev: 4.1,
	total_completions: 1280,
	histogram: {
		'0-5': 35,
		'6-10': 195,
		'11-15': 520,
		'16-20': 410,
		'21-25': 120
	}
};

interface MockSessionState {
	session_id: string;
	questions: ExamQuestion[];
	correctMap: Record<string, { id: string; name: string; affiliate_url: string }>;
	answers: Record<string, string>;
}

function getMockStorageKey(sessionId: string): string {
	return `mock_exam_session_${sessionId}`;
}

function shuffle<T>(arr: T[]): T[] {
	const copy = [...arr];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

function createMockImageSvg(index: number): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
		<defs>
			<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0%" stop-color="#1f2937"/>
				<stop offset="100%" stop-color="#111827"/>
			</linearGradient>
		</defs>
		<rect width="600" height="400" fill="url(#g)"/>
		<rect x="40" y="30" width="520" height="70" rx="8" fill="#374151" opacity="0.85"/>
		<text x="300" y="72" text-anchor="middle" fill="#9ca3af" font-size="22" font-family="sans-serif">モザイク加工済みパッケージ (Q${index})</text>
		<circle cx="300" cy="220" r="85" fill="#4b5563"/>
		<rect x="180" y="325" width="240" height="36" rx="6" fill="#374151"/>
		<text x="300" y="349" text-anchor="middle" fill="#d1d5db" font-size="14" font-family="sans-serif">DEMO MODE (API未接続)</text>
	</svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createMockSession(): CreateExamResponse {
	const sessionId = `mock-${crypto.randomUUID()}`;
	const selectedActresses = shuffle(MOCK_ACTRESSES).slice(0, 25);
	const questions: ExamQuestion[] = [];
	const correctMap: Record<string, { id: string; name: string; affiliate_url: string }> = {};

	selectedActresses.forEach((correct, idx) => {
		const questionId = `q_${idx + 1}`;
		const dummies = shuffle(MOCK_ACTRESSES.filter((a) => a.id !== correct.id)).slice(0, 4);
		const choices = shuffle([correct, ...dummies]);

		questions.push({
			index: idx + 1,
			question_id: questionId,
			masked_image_url: createMockImageSvg(idx + 1),
			choices
		});

		correctMap[questionId] = {
			id: correct.id,
			name: correct.name,
			affiliate_url: 'https://www.dmm.co.jp/digital/videoa/'
		};
	});

	const state: MockSessionState = {
		session_id: sessionId,
		questions,
		correctMap,
		answers: {}
	};

	if (typeof sessionStorage !== 'undefined') {
		sessionStorage.setItem(getMockStorageKey(sessionId), JSON.stringify(state));
	}

	return {
		session_id: sessionId,
		total_questions: 25,
		questions,
		is_mock: true
	};
}

export function calculateRank(score: number, total: number = 25): string {
	const score100 = total > 0 ? Math.round((score / total) * 100) : 0;
	if (score100 >= 90) return 'SS級';
	if (score100 >= 80) return 'S級';
	if (score100 >= 65) return 'A級';
	if (score100 >= 50) return 'B級';
	if (score100 >= 30) return 'C級';
	return 'D級';
}

// --- API クライアント ---
export async function getExamStats(difficultyTier?: DifficultyTier): Promise<ExamStats & { is_mock?: boolean }> {
	try {
		const qs = difficultyTier ? `?difficulty_tier=${encodeURIComponent(difficultyTier)}` : '';
		const res = await fetch(`${PUBLIC_API_BASE}/stats/${qs}`);
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		return await res.json();
	} catch {
		return { ...DEFAULT_MOCK_STATS, is_mock: true };
	}
}

export async function createExamSession(
	difficultyTier: DifficultyTier = 'top_5000'
): Promise<CreateExamResponse> {
	try {
		const res = await fetch(`${PUBLIC_API_BASE}/exams/`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ difficulty_tier: difficultyTier })
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const data: CreateExamResponse = await res.json();
		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.setItem(`exam_session_${data.session_id}`, JSON.stringify(data));
		}
		return data;
	} catch {
		const mock = createMockSession();
		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.setItem(`exam_session_${mock.session_id}`, JSON.stringify(mock));
		}
		return mock;
	}
}

export function getCachedExamSession(sessionId: string): CreateExamResponse | null {
	if (typeof sessionStorage === 'undefined') return null;
	const raw = sessionStorage.getItem(`exam_session_${sessionId}`);
	if (!raw) return null;
	try {
		return JSON.parse(raw) as CreateExamResponse;
	} catch {
		return null;
	}
}

export async function submitExamAnswer(
	sessionId: string,
	questionId: string,
	actressId: string
): Promise<SubmitAnswerResponse> {
	if (!sessionId.startsWith('mock-')) {
		const res = await fetch(`${PUBLIC_API_BASE}/exams/${sessionId}/answer/`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ question_id: questionId, actress_id: actressId })
		});
		if (!res.ok) throw new Error(`回答送信に失敗しました (${res.status})`);
		return await res.json();
	}

	const raw = sessionStorage.getItem(getMockStorageKey(sessionId));
	if (!raw) throw new Error('モックセッションが見つかりません');
	const state: MockSessionState = JSON.parse(raw);
	state.answers[questionId] = actressId;
	sessionStorage.setItem(getMockStorageKey(sessionId), JSON.stringify(state));

	const correct = state.correctMap[questionId];
	return {
		is_correct: correct.id === actressId,
		correct_actress_id: correct.id,
		correct_actress_name: correct.name,
		affiliate_url: correct.affiliate_url,
		answered_count: Object.keys(state.answers).length
	};
}

export async function finishExamSession(sessionId: string): Promise<ExamResultResponse> {
	if (!sessionId.startsWith('mock-')) {
		const res = await fetch(`${PUBLIC_API_BASE}/exams/${sessionId}/finish/`, {
			method: 'POST'
		});
		if (!res.ok) throw new Error(`結果確定に失敗しました (${res.status})`);
		return await res.json();
	}

	const raw = sessionStorage.getItem(getMockStorageKey(sessionId));
	if (!raw) throw new Error('モックセッションが見つかりません');
	const state: MockSessionState = JSON.parse(raw);

	let score = 0;
	const review: ExamReviewItem[] = state.questions.map((q) => {
		const userChoiceId = state.answers[q.question_id] ?? '';
		const userChoiceName = q.choices.find((c) => c.id === userChoiceId)?.name ?? '未回答';
		const correct = state.correctMap[q.question_id];
		const isCorrect = userChoiceId === correct.id;
		if (isCorrect) score += 1;

		return {
			index: q.index,
			question_id: q.question_id,
			masked_image_url: q.masked_image_url,
			affiliate_url: correct.affiliate_url,
			user_choice_id: userChoiceId,
			user_choice_name: userChoiceName,
			correct_actress_id: correct.id,
			correct_actress_name: correct.name,
			is_correct: isCorrect
		};
	});

	const { mean, std_dev } = DEFAULT_MOCK_STATS;
	const deviation_score =
		std_dev === 0 ? 50 : Math.round((50 + (10 * (score - mean)) / std_dev) * 10) / 10;

	const result: ExamResultResponse = {
		session_id: sessionId,
		score,
		total: state.questions.length,
		deviation_score,
		rank: calculateRank(score),
		stats: DEFAULT_MOCK_STATS,
		review,
		is_mock: true
	};

	sessionStorage.setItem(`mock_exam_result_${sessionId}`, JSON.stringify(result));
	return result;
}

export async function getExamResult(sessionId: string): Promise<ExamResultResponse> {
	if (!sessionId.startsWith('mock-')) {
		const res = await fetch(`${PUBLIC_API_BASE}/exams/${sessionId}/result/`);
		if (!res.ok) throw new Error(`結果取得に失敗しました (${res.status})`);
		return await res.json();
	}

	const raw = sessionStorage.getItem(`mock_exam_result_${sessionId}`);
	if (!raw) throw new Error('モック結果が見つかりません');
	return JSON.parse(raw) as ExamResultResponse;
}
