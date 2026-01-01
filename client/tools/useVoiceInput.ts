import { useCallback, useEffect, useRef, useState } from 'react'

interface VoiceInputOptions {
	onResult: (transcript: string) => void
	onError?: (error: Error) => void
	lang?: string
	continuous?: boolean
}

export function useVoiceInput({ onResult, onError, lang = 'en-US', continuous = false }: VoiceInputOptions) {
	const [isListening, setIsListening] = useState(false)
	const [isSupported, setIsSupported] = useState(false)
	const recognitionRef = useRef<SpeechRecognition | null>(null)

	useEffect(() => {
		// Check if Speech Recognition is supported
		const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition

		if (SpeechRecognition) {
			setIsSupported(true)
			const recognition = new SpeechRecognition()
			recognition.lang = lang
			recognition.continuous = continuous
			recognition.interimResults = true
			recognition.maxAlternatives = 1

			let finalTranscript = ''

			recognition.onstart = () => {
				setIsListening(true)
				finalTranscript = ''
			}

			recognition.onresult = (event) => {
				let interimTranscript = ''

				for (let i = event.resultIndex; i < event.results.length; i++) {
					const transcript = event.results[i][0].transcript
					if (event.results[i].isFinal) {
						finalTranscript += transcript + ' '
					} else {
						interimTranscript += transcript
					}
				}

				// For continuous mode, call onResult with interim results
				if (continuous && interimTranscript) {
					onResult(interimTranscript)
				}
			}

			recognition.onend = () => {
				setIsListening(false)
				if (finalTranscript.trim()) {
					onResult(finalTranscript.trim())
				}
			}

			recognition.onerror = (event) => {
				setIsListening(false)
				const error = new Error(`Speech recognition error: ${event.error}`)
				if (onError) {
					onError(error)
				} else {
					console.error(error)
				}
			}

			recognitionRef.current = recognition
		} else {
			setIsSupported(false)
			console.warn('Speech Recognition API not supported in this browser')
		}

		return () => {
			if (recognitionRef.current) {
				recognitionRef.current.stop()
			}
		}
	}, [lang, continuous, onResult, onError])

	const startListening = useCallback(() => {
		if (recognitionRef.current && !isListening) {
			try {
				recognitionRef.current.start()
			} catch (error) {
				console.error('Error starting speech recognition:', error)
			}
		}
	}, [isListening])

	const stopListening = useCallback(() => {
		if (recognitionRef.current && isListening) {
			recognitionRef.current.stop()
		}
	}, [isListening])

	const toggleListening = useCallback(() => {
		if (isListening) {
			stopListening()
		} else {
			startListening()
		}
	}, [isListening, startListening, stopListening])

	return {
		isListening,
		isSupported,
		startListening,
		stopListening,
		toggleListening,
	}
}
