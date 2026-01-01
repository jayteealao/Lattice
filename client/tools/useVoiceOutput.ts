import { useCallback, useEffect, useRef, useState } from 'react'

interface VoiceOutputOptions {
	enabled?: boolean
	lang?: string
	rate?: number
	pitch?: number
	volume?: number
}

export function useVoiceOutput({
	enabled = false,
	lang = 'en-US',
	rate = 1,
	pitch = 1,
	volume = 1,
}: VoiceOutputOptions = {}) {
	const [isSpeaking, setIsSpeaking] = useState(false)
	const [isSupported, setIsSupported] = useState(false)
	const [isEnabled, setIsEnabled] = useState(enabled)
	const synthRef = useRef<SpeechSynthesis | null>(null)
	const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

	useEffect(() => {
		if (typeof window !== 'undefined' && window.speechSynthesis) {
			synthRef.current = window.speechSynthesis
			setIsSupported(true)
		} else {
			setIsSupported(false)
			console.warn('Speech Synthesis API not supported in this browser')
		}

		return () => {
			if (synthRef.current) {
				synthRef.current.cancel()
			}
		}
	}, [])

	const speak = useCallback(
		(text: string) => {
			if (!synthRef.current || !isEnabled || !text.trim()) return

			// Cancel any ongoing speech
			synthRef.current.cancel()

			const utterance = new SpeechSynthesisUtterance(text)
			utterance.lang = lang
			utterance.rate = rate
			utterance.pitch = pitch
			utterance.volume = volume

			utterance.onstart = () => {
				setIsSpeaking(true)
			}

			utterance.onend = () => {
				setIsSpeaking(false)
				currentUtteranceRef.current = null
			}

			utterance.onerror = (event) => {
				console.error('Speech synthesis error:', event)
				setIsSpeaking(false)
				currentUtteranceRef.current = null
			}

			currentUtteranceRef.current = utterance
			synthRef.current.speak(utterance)
		},
		[lang, rate, pitch, volume, isEnabled]
	)

	const stop = useCallback(() => {
		if (synthRef.current) {
			synthRef.current.cancel()
			setIsSpeaking(false)
			currentUtteranceRef.current = null
		}
	}, [])

	const pause = useCallback(() => {
		if (synthRef.current && isSpeaking) {
			synthRef.current.pause()
		}
	}, [isSpeaking])

	const resume = useCallback(() => {
		if (synthRef.current) {
			synthRef.current.resume()
		}
	}, [])

	const toggleEnabled = useCallback(() => {
		setIsEnabled((prev) => !prev)
	}, [])

	return {
		speak,
		stop,
		pause,
		resume,
		isSpeaking,
		isSupported,
		isEnabled,
		setIsEnabled,
		toggleEnabled,
	}
}
