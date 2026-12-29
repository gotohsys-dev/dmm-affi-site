<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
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

	const tierOptions: { value: DifficultyTier; label: string; desc: string }[] = [
		{
			value: 'grade_3',
			label: '3級（入門・ランキング上位 1,000位）',
			desc: '超人気作品から出題される入門レベルです。'
		},
		{
			value: 'grade_2',
			label: '2級（標準・ランキング上位 3,000位）',
			desc: '定番から中堅まで幅広く出題される標準レベルです。'
		},
		{
			value: 'grade_1',
			label: '1級（上級・ランキング上位 5,000位）',
			desc: '深い知識が問われる上級者向けレベルです。'
		},
		{
			value: 'special',
			label: '特級（マニア・全対象作品）',
			desc: '全対象作品からランダムに出題される最高難度です。'
		}
	];

	onMount(async () => {
		stats = await getExamStats();
	});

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
	<div class="rounded-2xl border border-gray-700 bg-gray-800/80 p-6 shadow-xl sm:p-8">
		<div class="mb-6 text-center">
			<span
				class="inline-block rounded-full bg-pink-600/20 px-3 py-1 text-xs font-semibold text-pink-300"
			>
				50問・5択チャレンジ（65点以上で合格）
			</span>
			<h1 class="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
				女優検定
			</h1>
			<p class="mt-2 text-sm text-gray-300">
				モザイク加工されたパッケージ画像から出演女優を当てる50問の検定です。
			</p>
		</div>

		{#if stats?.is_mock}
			<div
				class="mb-6 rounded-lg border border-amber-500/40 bg-amber-900/30 px-4 py-3 text-xs text-amber-200"
			>
				現在バックエンドAPI未接続のため、デモモード（モックデータ）で動作します。
			</div>
		{/if}

		<!-- ルール・注意事項 -->
		<section class="mb-6 rounded-xl bg-gray-900/70 p-4 text-sm text-gray-300">
			<h2 class="mb-2 font-bold text-white">出題ルール・注意事項</h2>
			<ul class="list-disc space-y-1 pl-5">
				<li>単体出演作のみから全50問を出題します（同一セッション内で女優の重複はありません）。</li>
				<li>各問5択から1名を選択してください。回答確定後に正解と商品ページリンクが表示されます。</li>
				<li>100点満点換算で<strong>65点以上</strong>で合格となります。</li>
			</ul>
		</section>

		<!-- 全体統計プレビュー -->
		{#if stats}
			<section class="mb-6 grid grid-cols-3 gap-3 text-center">
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">平均スコア</div>
					<div class="mt-1 text-xl font-bold text-pink-400">
						{stats.mean.toFixed(1)} <span class="text-xs font-normal text-gray-400">/ 25</span>
					</div>
				</div>
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">標準偏差 (SD)</div>
					<div class="mt-1 text-xl font-bold text-blue-400">{stats.std_dev.toFixed(1)}</div>
				</div>
				<div class="rounded-xl bg-gray-900/70 p-3">
					<div class="text-xs text-gray-400">完走者数</div>
					<div class="mt-1 text-xl font-bold text-emerald-400">
						{stats.total_completions.toLocaleString()}
					</div>
				</div>
			</section>
		{/if}

		<!-- 難易度選択 -->
		<section class="mb-8">
			<h2 class="mb-3 text-sm font-bold text-gray-200">出題プール（難易度）を選択</h2>
			<div class="space-y-2.5">
				{#each tierOptions as opt}
					<label
						class="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition {difficultyTier ===
						opt.value
							? 'border-pink-500 bg-pink-950/30'
							: 'border-gray-700 bg-gray-900/50 hover:border-gray-500'}"
					>
						<input
							type="radio"
							name="difficulty"
							value={opt.value}
							bind:group={difficultyTier}
							class="mt-1 text-pink-500 focus:ring-pink-500"
						/>
						<div>
							<div class="font-semibold text-white">{opt.label}</div>
							<div class="text-xs text-gray-400">{opt.desc}</div>
						</div>
					</label>
				{/each}
			</div>
		</section>

		{#if errorMessage}
			<div class="mb-4 rounded-lg bg-red-900/50 p-3 text-sm text-red-200">{errorMessage}</div>
		{/if}

		<button
			type="button"
			on:click={startExam}
			disabled={isStarting}
			class="w-full rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 py-4 text-lg font-bold text-white shadow-lg transition hover:from-pink-500 hover:to-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
		>
			{isStarting ? '検定を準備中...' : '検定を始める（全50問）'}
		</button>
	</div>
</main>
