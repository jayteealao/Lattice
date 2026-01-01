export function MicIcon({ active = false }: { active?: boolean }) {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			style={{ color: active ? '#3b82f6' : 'currentColor' }}
		>
			<path
				d="M12 1a4 4 0 0 1 4 4v7a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4z"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				fill={active ? 'currentColor' : 'none'}
			/>
			<path
				d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	)
}
