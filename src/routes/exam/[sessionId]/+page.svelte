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
	let isZoomed = false;

	const kanaLabels = ['ア', 'イ', 'ウ', 'エ', 'オ'];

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

<svelte:window on:keydown={(e) => e.key === 'Escape' && isZoomed && (isZoomed = false)} />

<svelte:head>
	<title>問{currentIndex + 1} ({currentIndex + 1}/{totalQuestions}) | 女優検定</title>
</svelte:head>

<main class="container mx-auto max-w-3xl px-4 py-8">
	{#if errorMessage && !session}
		<div class="rounded-lg border-2 border-red-400 bg-white p-6 text-center text-gray-900 shadow">
			<p class="mb-4 text-red-600 font-semibold">{errorMessage}</p>
			<a
				href="/exam"
				class="inline-block rounded border border-gray-800 bg-gray-900 px-5 py-2.5 font-semibold text-white hover:bg-gray-700"
			>
				検定トップへ戻る
			</a>
		</div>
	{:else if session && currentQuestion}
		<!-- 試験用紙風コンテナ（基本情報技術者試験イメージ） -->
		<div
			class="rounded-sm border-2 border-gray-800 bg-[#fdfcf8] p-6 text-gray-900 shadow-2xl sm:p-10"
			style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
		>
			<!-- 試験ヘッダー -->
			<div class="mb-6 border-b-2 border-gray-800 pb-3">
				<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
					<span>セクシー女優検定試験</span>
					<span>解答進捗：{currentIndex + 1} / {totalQuestions} 問（{progressPercent}%）</span>
				</div>
				<div class="mt-2 h-1.5 w-full bg-gray-200">
					<div
						class="h-full bg-gray-800 transition-all duration-300"
						style="width: {progressPercent}%"
					></div>
				</div>
			</div>

			<!-- 問題文 -->
			<div class="mb-6">
				<p class="text-base font-bold leading-relaxed text-gray-900 sm:text-lg">
					<span class="mr-2 inline-block border border-gray-800 bg-gray-900 px-2 py-0.5 text-sm text-white">
						問 {currentIndex + 1}
					</span>
					次のパッケージ画像（文字領域加工済）に単独で出演している女優として、最も適切なものをア〜オの中から一つ選べ。
				</p>
			</div>

			<!-- モザイク画像（試験用紙の図表枠・クリックで拡大） -->
			<div class="mb-8 border border-gray-400 bg-white p-3">
				<button
					type="button"
					on:click={() => (isZoomed = true)}
					class="group relative block w-full cursor-zoom-in focus:outline-none"
					title="クリックして拡大"
				>
					<img
						src={currentQuestion.masked_image_url}
						alt={`問${currentIndex + 1} 図`}
						class="mx-auto max-h-80 w-full object-contain transition group-hover:opacity-90"
					/>
					<span
						class="mt-2 inline-block rounded border border-gray-300 bg-gray-100 px-2.5 py-0.5 text-xs text-gray-700"
					>
						🔍 クリックして拡大表示
					</span>
				</button>
				<div class="mt-1 text-center text-xs text-gray-500">図 {currentIndex + 1}　対象作品パッケージ</div>
				{#if currentQuestion.affiliate_url}
					<div class="mt-2 text-center">
						<button
							type="button"
							on:click={() => {
								if (
									confirm(
										'商品ページへ移動すると、現在の試験が中断（リセット）されますがよろしいですか？'
									)
								) {
									window.open(currentQuestion.affiliate_url, '_blank', 'noopener,noreferrer');
									goto('/exam');
								}
							}}
							class="inline-block rounded border border-amber-600/60 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
						>
							この作品をチェックする ↗
						</button>
					</div>
				{/if}
			</div>

			<!-- 5択ボタン（ア〜オ マークシート風） -->
			<div class="space-y-3" style="font-family: sans-serif;">
				{#each currentQuestion.choices as choice, i}
					{@const isSelected = selectedActressId === choice.id}
					{@const isCorrectChoice = answerResult?.correct_actress_id === choice.id}
					<button
						type="button"
						disabled={Boolean(answerResult) || isSubmitting}
						on:click={() => handleSelectChoice(choice.id)}
						class="flex w-full items-center gap-3 rounded-sm border px-4 py-3 text-left transition {answerResult
							? isCorrectChoice
								? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-bold'
								: isSelected
									? 'border-red-600 bg-red-50 text-red-900'
									: 'border-gray-300 bg-gray-50 text-gray-400'
							: isSelected
								? 'border-gray-900 bg-gray-200 text-gray-900 font-bold'
								: 'border-gray-400 bg-white text-gray-900 hover:border-gray-900 hover:bg-gray-100'}"
					>
						<span
							class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold {answerResult
								? isCorrectChoice
									? 'border-emerald-700 bg-emerald-700 text-white'
									: isSelected
										? 'border-red-600 bg-red-600 text-white'
										: 'border-gray-300 text-gray-400'
								: isSelected
									? 'border-gray-900 bg-gray-900 text-white'
									: 'border-gray-700 text-gray-800'}"
						>
							{kanaLabels[i] ?? i + 1}
						</span>
						<span class="text-base">{choice.name}</span>
					</button>
				{/each}
			</div>

			{#if errorMessage}
				<div class="mt-4 border border-red-400 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div>
			{/if}

			<!-- 回答確定後の正誤バナー＆商品リンク（回答前は非表示） -->
			{#if answerResult}
				<div
					class="mt-6 border-2 p-4 {answerResult.is_correct
						? 'border-emerald-700 bg-emerald-50'
						: 'border-red-600 bg-red-50'}"
					style="font-family: sans-serif;"
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="text-lg font-bold {answerResult.is_correct ? 'text-emerald-800' : 'text-red-800'}">
							{answerResult.is_correct ? '⭕ 正解' : '❌ 不正解'}
						</div>
						<div class="text-sm text-gray-800">
							正解：<span class="font-bold text-gray-950">{answerResult.correct_actress_name}</span>
						</div>
					</div>

					<div class="mt-4 flex flex-col gap-3 sm:flex-row">
						<a
							href={answerResult.affiliate_url}
							target="_blank"
							rel="noopener noreferrer nofollow"
							class="flex-1 rounded-sm border border-amber-700 bg-amber-100 px-4 py-2.5 text-center text-sm font-bold text-amber-950 transition hover:bg-amber-200"
						>
							正解を確認する（商品ページへ）↗
						</a>
						<button
							type="button"
							on:click={handleNext}
							disabled={isFinishing}
							class="flex-1 rounded-sm bg-gray-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-gray-700 disabled:opacity-50"
						>
							{#if isFinishing}
								採点中...
							{:else if currentIndex + 1 < totalQuestions}
								次の問題へ →
							{:else}
								採点結果を見る →
							{/if}
						</button>
					</div>
				</div>
			{/if}
		</div>
	{:else}
		<div class="py-16 text-center text-gray-400">問題用紙を準備中...</div>
	{/if}

	{#if isZoomed && currentQuestion}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
			on:click={() => (isZoomed = false)}
			role="button"
			tabindex="0"
			on:keydown={(e) => e.key === 'Escape' && (isZoomed = false)}
		>
			<div class="relative max-h-[92vh] max-w-4xl">
				<img
					src={currentQuestion.masked_image_url}
					alt={`問${currentIndex + 1} 拡大図`}
					class="max-h-[88vh] w-auto rounded bg-white object-contain shadow-2xl"
				/>
				<div class="mt-2 text-center text-xs text-gray-300">クリックまたは Esc で閉じる</div>
			</div>
		</div>
	{/if}
</main>
