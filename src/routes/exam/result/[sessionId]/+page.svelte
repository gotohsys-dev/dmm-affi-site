<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { PUBLIC_API_BASE } from '$env/static/public';
	import { page } from '$app/stores';
	import Chart from 'chart.js/auto';
	import { getExamResult, type ExamResultResponse } from '$lib/examApi';

	let result: ExamResultResponse | null = null;
	let errorMessage = '';
	let chartCanvas: HTMLCanvasElement | null = null;
	let chartInstance: Chart | null = null;

	onMount(async () => {
		const sessionId = $page.params.sessionId ?? '';
		try {
			result = await getExamResult(sessionId);
			await tick();
			renderHistogram();
		} catch (e) {
			errorMessage = e instanceof Error ? e.message : '結果の取得に失敗しました。';
		}
	});

	onDestroy(() => {
		chartInstance?.destroy();
	});

	function getBucketForScore(score: number, labels: string[]): string {
		for (const label of labels) {
			if (label === String(score)) return label;
			const [minStr, maxStr] = label.split('-');
			const min = Number(minStr);
			const max = Number(maxStr);
			if (!Number.isNaN(min) && !Number.isNaN(max) && score >= min && score <= max) {
				return label;
			}
		}
		return '';
	}

	function renderHistogram() {
		if (!result || !chartCanvas) return;
		chartInstance?.destroy();

		const labels = Object.keys(result.stats.histogram);
		const values = Object.values(result.stats.histogram);
		const userBucket = getBucketForScore(result.score, labels);

		chartInstance = new Chart(chartCanvas, {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{
						label: '受験者数',
						data: values,
						backgroundColor: labels.map((l) =>
							l === userBucket ? 'rgba(236, 72, 153, 0.85)' : 'rgba(75, 85, 99, 0.65)'
						),
						borderColor: labels.map((l) =>
							l === userBucket ? 'rgba(244, 114, 182, 1)' : 'rgba(107, 114, 128, 1)'
						),
						borderWidth: 1,
						borderRadius: 6
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: { display: false },
					tooltip: {
						callbacks: {
							afterLabel: (ctx) => (ctx.label === userBucket ? '← あなたの位置' : '')
						}
					}
				},
				scales: {
					x: {
						ticks: { color: '#d1d5db' },
						grid: { display: false }
					},
					y: {
						ticks: { color: '#9ca3af' },
						grid: { color: 'rgba(75, 85, 99, 0.3)' }
					}
				}
			}
		});
	}

	function shareOnX() {
		if (!result) return;
		const score100 = Math.round((result.score / result.total) * 100);
		const passLabel = score100 >= 65 ? '合格' : '不合格';
		const tierMap: Record<string, string> = { grade_3: '3級', grade_2: '2級', grade_1: '1級', special: '特級' };
		const tierLabel = tierMap[(result as any).difficulty_tier] || '';
		const resultUrl = window.location.href;
		const text = `【女優検定${tierLabel ? ' ' + tierLabel : ''}】${passLabel}！\n得点: ${score100}点 / 100点 (${result.score}/${result.total}問)\n偏差値: ${result.deviation_score.toFixed(1)}\n認定ランク: ${result.rank}\n\nあなたも挑戦してみよう！`;
		const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(resultUrl)}`;
		window.open(intentUrl, '_blank', 'noopener,noreferrer');
	}

	function shareOnLine() {
		if (!result) return;
		const score100 = Math.round((result.score / result.total) * 100);
		const passLabel = score100 >= 65 ? '合格' : '不合格';
		const examUrl = `${window.location.origin}/exam`;
		const text = `【女優検定】${passLabel}！ 得点: ${score100}点/100点 (偏差値: ${result.deviation_score.toFixed(1)} / ${result.rank})`;
		const lineUrl = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(examUrl)}&text=${encodeURIComponent(text)}`;
		window.open(lineUrl, '_blank', 'noopener,noreferrer');
	}
</script>

<svelte:head>
	<title>検定結果 | 女優検定</title>
	<meta name="twitter:card" content="summary_large_image" />
	<meta property="og:title" content="セクシー女優検定 結果通知書" />
	<meta property="og:image" content={`${PUBLIC_API_BASE}/exams/${$page.params.sessionId}/ogp.png`} />
</svelte:head>

<main class="container mx-auto max-w-4xl px-4 py-10">
	{#if errorMessage}
		<div class="rounded-2xl border border-red-500/40 bg-gray-800 p-6 text-center">
			<p class="mb-4 text-red-300">{errorMessage}</p>
			<a
				href="/exam"
				class="inline-block rounded-lg bg-pink-600 px-5 py-2.5 font-semibold text-white hover:bg-pink-500"
			>
				検定トップへ戻る
			</a>
		</div>
	{:else if result}
		{@const score100 = Math.round((result.score / result.total) * 100)}
		{@const isPassed = score100 >= 65}
		{@const tierMapMain: Record<string, string> = { grade_3: '3級', grade_2: '2級', grade_1: '1級', special: '特級' }}
		{@const tierLabelMain = tierMapMain[(result as any).difficulty_tier] || ''}
		<!-- スコア・偏差値・ランク（ペーパー試験風） -->
		<section
			class="mb-8 border-2 border-gray-900 bg-[#fdfcf8] p-6 text-center text-gray-900 shadow-lg sm:p-8"
			style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
		>
			<div class="text-xs font-bold tracking-[0.2em] text-gray-600">EXAMINATION RESULT</div>
			<h1 class="mt-1 text-2xl font-extrabold tracking-widest text-gray-950">検 定 結 果 通 知 書</h1>
			{#if tierLabelMain}
				<div class="mt-2 inline-block border border-gray-700 bg-white px-3 py-0.5 text-sm font-bold tracking-wider text-gray-900">
					セクシー女優検定 {tierLabelMain}
				</div>
			{/if}
			<div class="mx-auto my-3 h-0.5 w-24 bg-gray-900"></div>
			<div class="mt-3">
				<span
					class="inline-block border-2 px-5 py-1 text-base font-extrabold tracking-widest {isPassed
						? 'border-emerald-700 bg-emerald-50 text-emerald-800'
						: 'border-red-700 bg-red-50 text-red-800'}"
				>
					{isPassed ? '合 格（65点以上）' : '不 合 格（合格ライン: 65点）'}
				</span>
			</div>
			<div class="mt-4 text-5xl font-extrabold text-gray-950">
				{score100} <span class="text-xl font-normal text-gray-600">点 / 100点</span>
			</div>
			<div class="mt-1 text-sm text-gray-600">
				（正答数: {result.score} / {result.total} 問）
			</div>
			<div class="mt-5 flex flex-wrap justify-center gap-4">
				<div class="border border-gray-400 bg-white px-6 py-3">
					<div class="text-xs text-gray-600">偏差値</div>
					<div class="text-2xl font-bold text-gray-950">{result.deviation_score.toFixed(1)}</div>
				</div>
				<div class="border border-gray-400 bg-white px-6 py-3">
					<div class="text-xs text-gray-600">認定ランク</div>
					<div class="text-2xl font-bold text-gray-950">{result.rank}</div>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap justify-center gap-3 font-sans">
				<button
					type="button"
					on:click={shareOnX}
					class="border border-gray-900 bg-gray-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gray-700"
				>
					Xで結果をシェア
				</button>
				<button
					type="button"
					on:click={shareOnLine}
					class="border border-[#06C755] bg-[#06C755] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#05b34c]"
				>
					LINEでシェア
				</button>
				<a
					href="/exam"
					class="border border-gray-900 bg-white px-5 py-2.5 text-sm font-bold text-gray-900 transition hover:bg-gray-100"
				>
					もう一度挑戦する
				</a>
			</div>
		</section>

		{#if isPassed}
			{@const tierMap: Record<string, string> = { grade_3: '3級', grade_2: '2級', grade_1: '1級', special: '特級' }}
			{@const tierLabel = tierMap[(result as any).difficulty_tier] || ''}
			{@const certDate =
				(result as any).completed_at ||
				`${new Date().getFullYear()}年${new Date().getMonth() + 1}月${new Date().getDate()}日`}
			<!-- デジタル合格証 -->
			<section
				class="relative mb-8 overflow-hidden rounded-sm border-[6px] border-double border-amber-600 bg-gradient-to-b from-[#fdfbf4] to-[#f8f3e3] p-6 text-center text-gray-900 shadow-2xl sm:p-10"
				style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
			>
				<div class="pointer-events-none absolute inset-2 border border-amber-500/40"></div>
				<div class="relative z-10">
					<div class="text-xs font-semibold tracking-[0.25em] text-amber-800">
						CERTIFICATE OF ACHIEVEMENT
					</div>
					<h2 class="mt-2 text-3xl font-extrabold tracking-[0.35em] text-gray-950 sm:text-4xl">
						合 格 証 書
					</h2>
					<div class="mx-auto my-4 h-0.5 w-32 bg-gradient-to-r from-transparent via-amber-700 to-transparent"></div>
					{#if tierLabel}
						<div class="mb-3 inline-block border-y border-amber-700/40 px-4 py-1 text-base font-bold tracking-widest text-amber-900">
							セクシー女優検定 {tierLabel}
						</div>
					{/if}
					<p class="text-sm leading-loose text-gray-800 sm:text-base">
						あなたは{tierLabel ? `セクシー女優検定（${tierLabel}）` : 'セクシー女優検定試験'}において<br />
						下記の通り優秀な成績を収められたことを証します。
					</p>
					<div class="my-6 inline-block rounded-sm border-2 border-amber-700/40 bg-white/80 px-8 py-4 shadow-inner">
						<div class="text-xs tracking-widest text-gray-600">認定ランク / 得点</div>
						<div class="mt-1 text-2xl font-extrabold text-gray-950 sm:text-3xl">
							{result.rank}　<span class="text-xl font-bold text-amber-900">（{score100}点 / 100点）</span>
						</div>
						<div class="mt-1 text-xs text-gray-600">偏差値：{result.deviation_score.toFixed(1)}</div>
					</div>
					<div class="mt-4 flex flex-col items-center justify-between gap-4 border-t border-amber-700/20 pt-4 text-xs text-gray-700 sm:flex-row">
						<div class="text-left">
							<div>合格年月日：{certDate}</div>
							<div class="mt-0.5 text-gray-500">証書番号：{result.session_id.slice(0, 8).toUpperCase()}</div>
						</div>
						<div class="flex items-center gap-3">
							<span class="text-sm font-bold tracking-wider text-gray-900">毎日エロガチャ 女優検定委員会</span>
							<div
								class="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-red-700/85 bg-red-50/30 text-[10px] font-extrabold leading-tight tracking-tighter text-red-700/90 shadow-sm"
								style="transform: rotate(-3deg);"
							>
								女優<br />検定<br />之印
							</div>
						</div>
					</div>
				</div>
			</section>
		{/if}

		<!-- 全体統計・ヒストグラム -->
		<section
			class="mb-8 border-2 border-gray-900 bg-[#fdfcf8] p-6 text-gray-900 shadow-lg"
			style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
		>
			<h2 class="mb-4 border-b border-gray-300 pb-2 text-lg font-bold text-gray-950">
				全体スコア分布（ピンクがあなたの位置）
			</h2>
			<div class="mb-5 grid grid-cols-3 gap-3 text-center">
				<div class="border border-gray-300 bg-white p-3">
					<div class="text-xs text-gray-600">平均点</div>
					<div class="text-lg font-bold text-gray-950">{result.stats.mean.toFixed(1)}</div>
				</div>
				<div class="border border-gray-300 bg-white p-3">
					<div class="text-xs text-gray-600">標準偏差 (SD)</div>
					<div class="text-lg font-bold text-gray-950">{result.stats.std_dev.toFixed(1)}</div>
				</div>
				<div class="border border-gray-300 bg-white p-3">
					<div class="text-xs text-gray-600">完走者数</div>
					<div class="text-lg font-bold text-gray-950">
						{result.stats.total_completions.toLocaleString()}
					</div>
				</div>
			</div>
			<div class="h-64 w-full bg-gray-900/95 p-2">
				<canvas bind:this={chartCanvas}></canvas>
			</div>
		</section>

		<!-- 復習一覧 -->
		<section
			class="border-2 border-gray-900 bg-[#fdfcf8] p-6 text-gray-900 shadow-lg"
			style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
		>
			<h2 class="mb-4 border-b border-gray-300 pb-2 text-lg font-bold text-gray-950">25問 復習一覧</h2>
			<div class="grid gap-4 sm:grid-cols-2">
				{#each result.review as item}
					<div
						class="flex gap-3 border p-3 {item.is_correct
							? 'border-emerald-700/40 bg-white'
							: 'border-red-700/40 bg-white'}"
					>
						<a
							href={item.affiliate_url}
							target="_blank"
							rel="noopener noreferrer nofollow"
							class="shrink-0 transition hover:opacity-80"
						>
							<img
								src={item.masked_image_url}
								alt={`Q${item.index}`}
								class="h-20 w-28 border border-gray-300 bg-gray-100 object-cover"
							/>
						</a>
						<div class="min-w-0 flex-1 text-xs">
							<div class="flex items-center justify-between">
								<span class="font-bold text-gray-900">問{item.index}</span>
								<span class={item.is_correct ? 'font-bold text-emerald-700' : 'font-bold text-red-700'}>
									{item.is_correct ? '⭕ 正解' : '❌ 不正解'}
								</span>
							</div>
							<div class="mt-1 truncate text-gray-400">あなたの回答: {item.user_choice_name}</div>
							<div class="truncate font-semibold text-white">正解: {item.correct_actress_name}</div>
							<a
								href={item.affiliate_url}
								target="_blank"
								rel="noopener noreferrer nofollow"
								class="mt-2 inline-block text-amber-300 hover:underline"
							>
								商品ページを見る ↗
							</a>
						</div>
					</div>
				{/each}
			</div>
		</section>
	{:else}
		<div class="py-16 text-center text-gray-400">結果を読み込み中...</div>
	{/if}
</main>
