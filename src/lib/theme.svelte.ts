export const theme = $state({ dark: false });

export function initTheme() {
	theme.dark = document.documentElement.classList.contains('dark');
}

export function toggleTheme() {
	theme.dark = !theme.dark;
	document.documentElement.classList.toggle('dark', theme.dark);
	try {
		localStorage.setItem('theme', theme.dark ? 'dark' : 'light');
	} catch {}
}
