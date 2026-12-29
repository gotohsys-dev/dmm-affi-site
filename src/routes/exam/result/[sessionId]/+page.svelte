<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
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
		const examUrl = `${window.location.origin}/exam`;
		const text = `【女優検定】${passLabel}！\n得点: ${score100}点 / 100点 (${result.score}/${result.total}問)\n偏差値: ${result.deviation_score.toFixed(1)}\n認定ランク: ${result.rank}\n\nあなたも挑戦してみよう！`;
		const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(examUrl)}`;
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
		<!-- スコア・偏差値・ランク -->
		<section class="mb-8 rounded-2xl border border-gray-700 bg-gray-800/80 p-6 text-center shadow-xl sm:p-8">
			<div class="text-sm font-semibold text-pink-400">検定結果</div>
			<div class="mt-3">
				<span
					class="inline-block rounded-full px-5 py-1.5 text-lg font-extrabold {isPassed
						? 'bg-emerald-600 text-white'
						: 'bg-red-600/80 text-white'}"
				>
					{isPassed ? '🎉 合格（65点以上）' : '不合格（合格ライン: 65点）'}
				</span>
			</div>
			<div class="mt-3 text-5xl font-extrabold text-white">
				{score100} <span class="text-2xl font-normal text-gray-400">点 / 100点</span>
			</div>
			<div class="mt-1 text-sm text-gray-400">
				（正答数: {result.score} / {result.total} 問）
			</div>
			<div class="mt-4 flex flex-wrap justify-center gap-4">
				<div class="rounded-xl bg-gray-900/80 px-5 py-3">
					<div class="text-xs text-gray-400">偏差値</div>
					<div class="text-2xl font-bold text-amber-400">{result.deviation_score.toFixed(1)}</div>
				</div>
				<div class="rounded-xl bg-gray-900/80 px-5 py-3">
					<div class="text-xs text-gray-400">認定ランク</div>
					<div class="text-2xl font-bold text-emerald-400">{result.rank}</div>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap justify-center gap-3">
				<button
					type="button"
					on:click={shareOnX}
					class="rounded-xl bg-sky-500 px-5 py-3 font-bold text-white transition hover:bg-sky-400"
				>
					Xで結果をシェア
				</button>
				<button
					type="button"
					on:click={shareOnLine}
					class="rounded-xl bg-[#06C755] px-5 py-3 font-bold text-white transition hover:bg-[#05b34c]"
				>
					LINEでシェア
				</button>
				<a
					href="/exam"
					class="rounded-xl border border-gray-600 bg-gray-700 px-5 py-3 font-bold text-white transition hover:bg-gray-600"
				>
					もう一度挑戦する
				</a>
			</div>
		</section>

		{#if isPassed}
			<!-- デジタル合格証 -->
			<section
				class="mb-8 rounded-sm border-4 border-double border-amber-500 bg-[#fdfcf8] p-6 text-center text-gray-900 shadow-2xl sm:p-10"
				style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
			>
				<div class="text-xs font-semibold tracking-widest text-amber-700">
					DIGITAL CERTIFICATE OF PASSING
				</div>
				<h2 class="mt-2 text-2xl font-extrabold tracking-widest text-gray-950 sm:text-3xl">
					合 格 証 書
				</h2>
				<div class="mx-auto my-4 h-0.5 w-24 bg-amber-600"></div>
				<p class="text-sm leading-relaxed text-gray-800">
					あなたは令和8年度 女優検定試験において<br />
					下記の通り優秀な成績を収められたことを証します。
				</p>
				<div class="my-6 inline-block border border-amber-600/50 bg-amber-50/70 px-8 py-4">
					<div class="text-xs text-gray-600">認定ランク / 得点</div>
					<div class="mt-1 text-2xl font-extrabold text-gray-950">
						{result.rank}　（{score100}点 / 100点）
					</div>
					<div class="mt-1 text-xs text-gray-600">偏差値：{result.deviation_score.toFixed(1)}</div>
				</div>
				<div class="mt-2 flex items-center justify-between text-xs text-gray-500">
					<span>証書番号：{result.session_id.slice(0, 8).toUpperCase()}</span>
					<span>毎日エロガチャ 女優検定委員会 印</span>
				</div>
			</section>
		{/if}

		<!-- 全体統計・ヒストグラム -->
		<section class="mb-8 rounded-2xl border border-gray-700 bg-gray-800/80 p-6 shadow-xl">
			<h2 class="mb-4 text-lg font-bold text-white">全体スコア分布（ピンクがあなたの位置）</h2>
			<div class="mb-5 grid grid-cols-3 gap-3 text-center">
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">平均点</div>
					<div class="text-lg font-bold text-white">{result.stats.mean.toFixed(1)}</div>
				</div>
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">標準偏差 (SD)</div>
					<div class="text-lg font-bold text-white">{result.stats.std_dev.toFixed(1)}</div>
				</div>
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">完走者数</div>
					<div class="text-lg font-bold text-white">
						{result.stats.total_completions.toLocaleString()}
					</div>
				</div>
			</div>
			<div class="h-64 w-full">
				<canvas bind:this={chartCanvas}></canvas>
			</div>
		</section>

		<!-- 復習一覧 -->
		<section class="rounded-2xl border border-gray-700 bg-gray-800/80 p-6 shadow-xl">
			<h2 class="mb-4 text-lg font-bold text-white">25問 復習一覧</h2>
			<div class="grid gap-4 sm:grid-cols-2">
				{#each result.review as item}
					<div
						class="flex gap-3 rounded-xl border p-3 {item.is_correct
							? 'border-emerald-500/30 bg-gray-900/60'
							: 'border-red-500/30 bg-gray-900/60'}"
					>
						<img
							src={item.masked_image_url}
							alt={`Q${item.index}`}
							class="h-20 w-28 shrink-0 rounded-lg bg-gray-800 object-cover"
						/>
						<div class="min-w-0 flex-1 text-xs">
							<div class="flex items-center justify-between">
								<span class="font-bold text-gray-300">Q{item.index}</span>
								<span class={item.is_correct ? 'text-emerald-400' : 'text-red-400'}>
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
