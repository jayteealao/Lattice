import { FormEventHandler, useState, useEffect } from 'react'
import { Editor, useValue } from 'tldraw'
import { AGENT_MODEL_DEFINITIONS, AgentModelName } from '../../worker/models'
import { TldrawAgent } from '../agent/TldrawAgent'
import { useVoiceInput } from '../tools/useVoiceInput'
import { useVoiceOutput } from '../tools/useVoiceOutput'
import { ContextItemTag } from './ContextItemTag'
import { AtIcon } from './icons/AtIcon'
import { BrainIcon } from './icons/BrainIcon'
import { ChevronDownIcon } from './icons/ChevronDownIcon'
import { MicIcon } from './icons/MicIcon'
import { SpeakerIcon } from './icons/SpeakerIcon'
import { SelectionTag } from './SelectionTag'

export function ChatInput({
	agent,
	handleSubmit,
	inputRef,
}: {
	agent: TldrawAgent
	handleSubmit: FormEventHandler<HTMLFormElement>
	inputRef: React.RefObject<HTMLTextAreaElement | null>
}) {
	const { editor } = agent
	const [inputValue, setInputValue] = useState('')
	const isGenerating = useValue('isGenerating', () => agent.isGenerating(), [agent])

	// Voice input
	const voiceInput = useVoiceInput({
		onResult: (transcript) => {
			setInputValue(transcript)
		},
		onError: (error) => {
			console.error('Voice input error:', error)
		},
	})

	// Voice output
	const voiceOutput = useVoiceOutput({ enabled: false })

	// Speak agent messages when they complete
	useEffect(() => {
		const chatHistory = agent.$chatHistory.get()
		if (chatHistory.length > 0 && voiceOutput.isEnabled) {
			const lastItem = chatHistory[chatHistory.length - 1]
			if (lastItem.type === 'response') {
				const lastAction = lastItem.actions[lastItem.actions.length - 1]
				if (lastAction && lastAction._type === 'message' && 'complete' in lastAction && lastAction.complete) {
					voiceOutput.speak(lastAction.message || '')
				}
			}
		}
	}, [agent.$chatHistory, voiceOutput])

	const isContextToolActive = useValue(
		'isContextToolActive',
		() => {
			const tool = editor.getCurrentTool()
			return tool.id === 'target-shape' || tool.id === 'target-area'
		},
		[editor]
	)

	const selectedShapes = useValue('selectedShapes', () => editor.getSelectedShapes(), [editor])
	const contextItems = useValue(agent.$contextItems)
	const modelName = useValue(agent.$modelName)

	return (
		<div className="chat-input">
			<form
				onSubmit={(e) => {
					e.preventDefault()
					setInputValue('')
					handleSubmit(e)
				}}
			>
				<div className="prompt-tags">
					<div className={'chat-context-select ' + (isContextToolActive ? 'active' : '')}>
						<div className="chat-context-select-label">
							<AtIcon /> Add Context
						</div>
						<select
							id="chat-context-select"
							value=" "
							onChange={(e) => {
								const action = ADD_CONTEXT_ACTIONS.find((action) => action.name === e.target.value)
								if (action) action.onSelect(editor)
							}}
						>
							{ADD_CONTEXT_ACTIONS.map((action) => {
								return (
									<option key={action.name} value={action.name}>
										{action.name}
									</option>
								)
							})}
						</select>
					</div>
					{selectedShapes.length > 0 && <SelectionTag onClick={() => editor.selectNone()} />}
					{contextItems.map((item, i) => (
						<ContextItemTag
							editor={editor}
							onClick={() => agent.removeFromContext(item)}
							key={'context-item-' + i}
							item={item}
						/>
					))}
				</div>

				<textarea
					ref={inputRef}
					name="input"
					autoComplete="off"
					placeholder="Ask, learn, brainstorm, draw"
					value={inputValue}
					onInput={(e) => setInputValue(e.currentTarget.value)}
					onKeyDown={(e) => {
						if (e.key === 'Enter' && !e.shiftKey) {
							e.preventDefault()
							//idk about this but it works oops -max
							const form = e.currentTarget.closest('form')
							if (form) {
								const submitEvent = new Event('submit', { bubbles: true, cancelable: true })
								form.dispatchEvent(submitEvent)
							}
						}
					}}
				/>
				<span className="chat-actions">
					<div className="chat-actions-left">
						<div className="chat-model-select">
							<div className="chat-model-select-label">
								<BrainIcon /> {modelName}
							</div>
							<select
								value={modelName}
								onChange={(e) => agent.$modelName.set(e.target.value as AgentModelName)}
							>
								{Object.values(AGENT_MODEL_DEFINITIONS).map((model) => (
									<option key={model.name} value={model.name}>
										{model.name}
									</option>
								))}
							</select>
							<ChevronDownIcon />
						</div>
						{voiceInput.isSupported && (
							<button
								type="button"
								className={'voice-button' + (voiceInput.isListening ? ' active' : '')}
								onClick={voiceInput.toggleListening}
								title={voiceInput.isListening ? 'Stop listening' : 'Start voice input'}
								style={{ marginLeft: '8px', padding: '4px 8px', cursor: 'pointer' }}
							>
								<MicIcon active={voiceInput.isListening} />
							</button>
						)}
						{voiceOutput.isSupported && (
							<button
								type="button"
								className={'voice-button' + (voiceOutput.isEnabled ? ' active' : '')}
								onClick={voiceOutput.toggleEnabled}
								title={voiceOutput.isEnabled ? 'Disable voice output' : 'Enable voice output'}
								style={{ marginLeft: '4px', padding: '4px 8px', cursor: 'pointer' }}
							>
								<SpeakerIcon active={voiceOutput.isEnabled} />
							</button>
						)}
					</div>
					<button className="chat-input-submit" disabled={inputValue === '' && !isGenerating}>
						{isGenerating && inputValue === '' ? '◼' : '⬆'}
					</button>
				</span>
			</form>
		</div>
	)
}

const ADD_CONTEXT_ACTIONS = [
	{
		name: 'Pick Shapes',
		onSelect: (editor: Editor) => {
			editor.setCurrentTool('target-shape')
			editor.focus()
		},
	},
	{
		name: 'Pick Area',
		onSelect: (editor: Editor) => {
			editor.setCurrentTool('target-area')
			editor.focus()
		},
	},
	{
		name: ' ',
		onSelect: (editor: Editor) => {
			const currentTool = editor.getCurrentTool()
			if (currentTool.id === 'target-area' || currentTool.id === 'target-shape') {
				editor.setCurrentTool('select')
			}
		},
	},
]
