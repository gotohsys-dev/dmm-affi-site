<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { Chart, registerables } from 'chart.js';
	import {
		createExamSession,
		getExamStats,
		type DifficultyTier,
		type ExamStats
	} from '$lib/examApi';

	let difficultyTier: DifficultyTier = 'grade_3';
	let stats: (ExamStats & { is_mock?: boolean }) | null = null;
	let isStarting = false;
	let errorMessage = '';
	let chartCanvas: HTMLCanvasElement;
	let chartInstance: Chart | null = null;

	Chart.register(...registerables);

	async function renderChart(histogram: Record<string, number>) {
		await tick();
		if (!chartCanvas) return;
		if (chartInstance) {
			chartInstance.destroy();
		}
		const labels = Object.keys(histogram);
		const values = Object.values(histogram);
		chartInstance = new Chart(chartCanvas, {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{
						label: '受験者数',
						data: values,
						backgroundColor: 'rgba(156, 163, 175, 0.7)',
						borderRadius: 4
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: { display: false }
				},
				scales: {
					x: { ticks: { color: '#9ca3af' }, grid: { display: false } },
					y: { ticks: { color: '#9ca3af', precision: 0 }, grid: { color: 'rgba(75,85,99,0.3)' } }
				}
			}
		});
	}

	onDestroy(() => {
		chartInstance?.destroy();
	});

	const tierOptions: { value: DifficultyTier; label: string; desc: string }[] = [
		{
			value: 'grade_3',
			label: '3級（ランキング上位 1,000位以内）',
			desc: '人気作品を中心に出題される入門・基礎レベルです。'
		},
		{
			value: 'grade_2',
			label: '2級（ランキング上位 2,000位以内）',
			desc: '定番から中堅まで幅広く出題される標準レベルです。'
		},
		{
			value: 'grade_1',
			label: '1級（ランキング上位 3,000位以内）',
			desc: '深い知識が問われる上級者向けレベルです。'
		},
		{
			value: 'special',
			label: '特級（ランキング上位 5,000位以内）',
			desc: '5,000位以内の作品から出題される最高難度です。'
		}
	];

	let mounted = false;
	onMount(async () => {
		mounted = true;
		stats = await getExamStats(difficultyTier);
		if (stats?.histogram) {
			await renderChart(stats.histogram);
		}
	});

	$: if (mounted && difficultyTier) {
		getExamStats(difficultyTier).then(async (res) => {
			stats = res;
			if (res?.histogram) {
				await renderChart(res.histogram);
			}
		});
	}

	async function startExam() {
		if (isStarting) return;
		isStarting = true;
		errorMessage = '';
		try {
			const session = await createExamSession(difficultyTier);
			await goto(`/exam/${session.session_id}`);
		} catch (e) {
			errorMessage = e instanceof Error ? e.message : '検定の開始に失敗しました。';
			isStarting = false;
		}
	}
</script>

<svelte:head>
	<title>女優検定 | 毎日エロガチャ</title>
</svelte:head>

<main class="container mx-auto max-w-3xl px-4 py-10">
	<!-- 試験用紙風コンテナ -->
	<div
		class="rounded-sm border-2 border-gray-800 bg-[#fdfcf8] p-6 text-gray-900 shadow-2xl sm:p-10"
		style="font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif;"
	>
		<!-- ヘッダー -->
		<div class="mb-6 border-b-2 border-gray-800 pb-4 text-center">
			<div class="text-xs font-semibold tracking-widest text-gray-600">
				オンライン多肢選択式検定
			</div>
			<h1 class="mt-2 text-3xl font-extrabold tracking-wide text-gray-950 sm:text-4xl">
				セクシー女優検定試験
			</h1>
			<p class="mt-2 text-sm text-gray-700">
				文字領域を加工したパッケージ画像から出演女優を特定する多肢選択式（ア〜オ）検定
			</p>
		</div>

		{#if stats?.is_mock}
			<div
				class="mb-6 border border-amber-600 bg-amber-50 px-4 py-3 text-xs text-amber-900"
				style="font-family: sans-serif;"
			>
				現在バックエンドAPI未接続のため、デモモード（モックデータ）で動作します。
			</div>
		{/if}

		<!-- 受験上の注意 -->
		<section class="mb-6 border border-gray-400 bg-white p-4 text-sm text-gray-800">
			<h2 class="mb-2 border-b border-gray-300 pb-1 font-bold text-gray-950">
				受験上の注意
			</h2>
			<ul class="list-disc space-y-1 pl-5 leading-relaxed">
				<li>出題は単体出演作のみから最大50問（同一セッション内で女優の重複なし）です。</li>
				<li>各問の選択肢（ア〜オ）から最も適切な女優を1名選択してください。</li>
				<li>100点満点換算で <strong>65点以上</strong> で合格となり、デジタル合格証が発行されます。</li>
			</ul>
		</section>

		<!-- 全体統計プレビュー -->
		{#if stats}
			<section class="mb-6" style="font-family: sans-serif;">
				<div class="grid grid-cols-3 gap-3 text-center">
					<div class="border border-gray-300 bg-white p-3">
						<div class="text-xs text-gray-500">平均正答数</div>
						<div class="mt-1 text-xl font-bold text-gray-900">
							{stats.mean.toFixed(1)} <span class="text-xs font-normal text-gray-500">問</span>
						</div>
					</div>
					<div class="border border-gray-300 bg-white p-3">
						<div class="text-xs text-gray-500">標準偏差 (SD)</div>
						<div class="mt-1 text-xl font-bold text-gray-900">{stats.std_dev.toFixed(1)}</div>
					</div>
					<div class="border border-gray-300 bg-white p-3">
						<div class="text-xs text-gray-500">受験完了者数</div>
						<div class="mt-1 text-xl font-bold text-gray-900">
							{stats.total_completions.toLocaleString()}
						</div>
					</div>
				</div>
				<div class="mt-3 h-48 w-full border border-gray-300 bg-gray-900 p-2">
					<canvas bind:this={chartCanvas}></canvas>
				</div>
			</section>
		{/if}

		<!-- 級（難易度）選択 -->
		<section class="mb-8" style="font-family: sans-serif;">
			<h2 class="mb-3 text-sm font-bold text-gray-900">受験級を選択してください</h2>
			<div class="space-y-2.5">
				{#each tierOptions as opt}
					<label
						class="flex cursor-pointer items-start gap-3 rounded-sm border p-3.5 transition {difficultyTier ===
						opt.value
							? 'border-gray-900 bg-gray-100'
							: 'border-gray-300 bg-white hover:border-gray-600'}"
					>
						<input
							type="radio"
							name="difficulty"
							value={opt.value}
							bind:group={difficultyTier}
							class="mt-1 text-gray-900 focus:ring-gray-900"
						/>
						<div>
							<div class="font-bold text-gray-900">{opt.label}</div>
							<div class="text-xs text-gray-600">{opt.desc}</div>
						</div>
					</label>
				{/each}
			</div>
		</section>

		{#if errorMessage}
			<div class="mb-4 border border-red-400 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div>
		{/if}

		<button
			type="button"
			on:click={startExam}
			disabled={isStarting}
			class="w-full rounded-sm border-2 border-gray-900 bg-gray-900 py-4 text-lg font-bold text-white shadow transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
			style="font-family: sans-serif;"
		>
			{isStarting ? '問題用紙を準備中...' : '試験を開始する'}
		</button>
	</div>
</main>
