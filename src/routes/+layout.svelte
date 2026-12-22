<script lang="ts">
	import { onMount } from 'svelte';
	import Header from '$lib/Header.svelte';
	import '../app.css';

	let showAgeModal = false;

	onMount(() => {
		const confirmed = localStorage.getItem('age_confirmed');
		if (confirmed !== 'yes' && !window.location.pathname.startsWith('/age-check')) {
			showAgeModal = true;
		}
	});

	function confirmAge() {
		localStorage.setItem('age_confirmed', 'yes');
		showAgeModal = false;
	}

	function denyAccess() {
		window.location.href = 'https://www.google.co.jp/';
	}
</script>

<svelte:head>
	<title>毎日エロガチャ</title>
</svelte:head>

<meta name="google-site-verification" content="4yiw-UxhLeEw9Ev1NyPeblxlCdODo77fSeDQkb4--O4" />

<!-- 全体背景・テキストカラーを統一 -->
<div class="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
	<Header />
	<slot />
</div>

{#if showAgeModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
		<div class="bg-gray-800 p-8 rounded-2xl shadow-lg text-center max-w-md w-full text-white">
			<h2 class="text-3xl font-bold mb-4">🔞 年齢確認</h2>
			<p class="mb-4 text-sm text-gray-300">このサイトには成人向けコンテンツが含まれています。</p>
			<p class="mb-6 text-lg font-semibold">あなたは18歳以上ですか？</p>
			<div class="flex justify-center gap-6">
				<button
					class="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-lg text-white font-bold transition"
					on:click={confirmAge}
				>
					はい
				</button>
				<button
					class="bg-gray-600 hover:bg-gray-700 px-6 py-2 rounded-lg text-white transition"
					on:click={denyAccess}
				>
					いいえ
				</button>
			</div>
		</div>
	</div>
{/if}

<footer class="mt-12 pb-6 text-center text-sm text-gray-400">
	<a href="/privacy" class="hover:underline">プライバシーポリシー</a> |
	<a href="/terms" class="hover:underline">利用規約</a> |
	<a href="/copyright" class="hover:underline">著作権</a> |
	<a href="/contact" class="hover:underline">お問い合わせ</a>
	<div class="mt-2">© 2025 毎日エロガチャ</div>
</footer>
