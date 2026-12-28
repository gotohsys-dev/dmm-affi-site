<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import {
		finishExamSession,
		getCachedExamSession,
		submitExamAnswer,
		type CreateExamResponse,
		type SubmitAnswerResponse
	} from '$lib/examApi';

	let sessionId = '';
	let session: CreateExamResponse | null = null;
	let currentIndex = 0;
	let selectedActressId: string | null = null;
	let answerResult: SubmitAnswerResponse | null = null;
	let isSubmitting = false;
	let isFinishing = false;
	let errorMessage = '';

	onMount(() => {
		sessionId = $page.params.sessionId ?? '';
		const cached = getCachedExamSession(sessionId);
		if (!cached) {
			errorMessage = '検定セッションが見つかりません。トップ画面からやり直してください。';
			return;
		}
		session = cached;
	});

	$: currentQuestion = session ? session.questions[currentIndex] : null;
	$: totalQuestions = session ? session.total_questions : 25;
	$: progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

	async function handleSelectChoice(actressId: string) {
		if (!currentQuestion || answerResult || isSubmitting) return;
		selectedActressId = actressId;
		isSubmitting = true;
		errorMessage = '';

		try {
			answerResult = await submitExamAnswer(sessionId, currentQuestion.question_id, actressId);
		} catch (e) {
			errorMessage = e instanceof Error ? e.message : '回答の送信に失敗しました。';
			selectedActressId = null;
		} finally {
			isSubmitting = false;
		}
	}

	async function handleNext() {
		if (!session || !answerResult) return;
		if (currentIndex + 1 < totalQuestions) {
			currentIndex += 1;
			selectedActressId = null;
			answerResult = null;
			return;
		}

		isFinishing = true;
		errorMessage = '';
		try {
			await finishExamSession(sessionId);
			await goto(`/exam/result/${sessionId}`);
		} catch (e) {
			errorMessage = e instanceof Error ? e.message : '結果の確定に失敗しました。';
			isFinishing = false;
		}
	}
</script>

<svelte:head>
	<title>出題中 ({currentIndex + 1}/{totalQuestions}) | 女優検定</title>
</svelte:head>

<main class="container mx-auto max-w-2xl px-4 py-8">
	{#if errorMessage && !session}
		<div class="rounded-2xl border border-red-500/40 bg-gray-800 p-6 text-center">
			<p class="mb-4 text-red-300">{errorMessage}</p>
			<a
				href="/exam"
				class="inline-block rounded-lg bg-pink-600 px-5 py-2.5 font-semibold text-white hover:bg-pink-500"
			>
				検定トップへ戻る
			</a>
		</div>
	{:else if session && currentQuestion}
		<div class="rounded-2xl border border-gray-700 bg-gray-800/80 p-5 shadow-xl sm:p-7">
			<!-- 進捗バー -->
			<div class="mb-5">
				<div class="mb-1.5 flex items-center justify-between text-sm">
					<span class="font-bold text-pink-400">問題 {currentIndex + 1} / {totalQuestions}</span>
					<span class="text-xs text-gray-400">{progressPercent}%</span>
				</div>
				<div class="h-2.5 w-full overflow-hidden rounded-full bg-gray-700">
					<div
						class="h-full rounded-full bg-gradient-to-r from-pink-500 to-rose-500 transition-all duration-300"
						style="width: {progressPercent}%"
					></div>
				</div>
			</div>

			<!-- モザイク画像 -->
			<div class="mb-6 overflow-hidden rounded-xl bg-gray-900">
				<img
					src={currentQuestion.masked_image_url}
					alt={`問題 ${currentIndex + 1} のモザイク画像`}
					class="mx-auto max-h-80 w-full object-contain"
				/>
			</div>

			<!-- 5択ボタン -->
			<div class="space-y-2.5">
				{#each currentQuestion.choices as choice}
					{@const isSelected = selectedActressId === choice.id}
					{@const isCorrectChoice = answerResult?.correct_actress_id === choice.id}
					<button
						type="button"
						disabled={Boolean(answerResult) || isSubmitting}
						on:click={() => handleSelectChoice(choice.id)}
						class="w-full rounded-xl border px-4 py-3.5 text-left font-semibold transition {answerResult
							? isCorrectChoice
								? 'border-emerald-500 bg-emerald-900/40 text-emerald-200'
								: isSelected
									? 'border-red-500 bg-red-900/40 text-red-200'
									: 'border-gray-700 bg-gray-900/40 text-gray-400'
							: isSelected
								? 'border-pink-500 bg-pink-900/40 text-white'
								: 'border-gray-700 bg-gray-900/70 text-white hover:border-pink-400 hover:bg-gray-700/70'}"
					>
						{choice.name}
					</button>
				{/each}
			</div>

			{#if errorMessage}
				<div class="mt-4 rounded-lg bg-red-900/50 p-3 text-sm text-red-200">{errorMessage}</div>
			{/if}

			<!-- 回答確定後の正誤バナー＆商品リンク（回答前は非表示） -->
			{#if answerResult}
				<div
					class="mt-6 rounded-xl border p-4 {answerResult.is_correct
						? 'border-emerald-500/50 bg-emerald-950/40'
						: 'border-red-500/50 bg-red-950/40'}"
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="text-lg font-bold {answerResult.is_correct ? 'text-emerald-300' : 'text-red-300'}">
							{answerResult.is_correct ? '⭕ 正解！' : '❌ 不正解...'}
						</div>
						<div class="text-sm text-gray-200">
							正解: <span class="font-bold text-white">{answerResult.correct_actress_name}</span>
						</div>
					</div>

					<div class="mt-4 flex flex-col gap-3 sm:flex-row">
						<a
							href={answerResult.affiliate_url}
							target="_blank"
							rel="noopener noreferrer nofollow"
							class="flex-1 rounded-lg border border-amber-500/50 bg-amber-600/20 px-4 py-2.5 text-center text-sm font-semibold text-amber-200 transition hover:bg-amber-600/30"
						>
							正解を確認する（商品ページへ）↗
						</a>
						<button
							type="button"
							on:click={handleNext}
							disabled={isFinishing}
							class="flex-1 rounded-lg bg-pink-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-pink-500 disabled:opacity-50"
						>
							{#if isFinishing}
								集計中...
							{:else if currentIndex + 1 < totalQuestions}
								次の問題へ →
							{:else}
								結果を見る →
							{/if}
						</button>
					</div>
				</div>
			{/if}
		</div>
	{:else}
		<div class="py-16 text-center text-gray-400">読み込み中...</div>
	{/if}
</main>
