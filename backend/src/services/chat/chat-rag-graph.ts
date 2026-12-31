import { Annotation, END, START, StateGraph } from '@langchain/langgraph'
import type { ChatAgentMode } from './chat-rag'

export type ChatHistory = Array<{ role: 'model' | 'user'; parts: Array<{ text: string }> }>

type RagGraphInput = {
  mode: ChatAgentMode
  userId: string
  prompt: string
  history: ChatHistory
  systemPrompt: string
  profileContext: string
}

type RagGraphHandlers = {
  retrieveExercises: (prompt: string) => Promise<string>
  retrievePlannerData: (userId: string) => Promise<string>
  retrieveProgressData: (userId: string) => Promise<string>
  retrieveGuide: (prompt: string) => Promise<string> | string
  generate: (input: RagGraphInput & { retrievedContext: string }) => Promise<string>
}

const ChatRagState = Annotation.Root({
  mode: Annotation<ChatAgentMode>(),
  userId: Annotation<string>(),
  prompt: Annotation<string>(),
  history: Annotation<ChatHistory>(),
  systemPrompt: Annotation<string>(),
  profileContext: Annotation<string>(),
  retrievedContext: Annotation<string>(),
  reply: Annotation<string>(),
})

export async function runChatRagGraph(input: RagGraphInput, handlers: RagGraphHandlers) {
  const graph = new StateGraph(ChatRagState)
    .addNode('route', async () => ({}))
    .addNode('retrieveExercises', async (state) => ({ retrievedContext: await handlers.retrieveExercises(state.prompt) }))
    .addNode('retrievePlannerData', async (state) => ({ retrievedContext: await handlers.retrievePlannerData(state.userId) }))
    .addNode('retrieveProgressData', async (state) => ({ retrievedContext: await handlers.retrieveProgressData(state.userId) }))
    .addNode('retrieveGuide', async (state) => ({ retrievedContext: await handlers.retrieveGuide(state.prompt) }))
    .addNode('generate', async (state) => ({
      reply: await handlers.generate({
        mode: state.mode,
        userId: state.userId,
        prompt: state.prompt,
        history: state.history,
        systemPrompt: state.systemPrompt,
        profileContext: state.profileContext,
        retrievedContext: state.retrievedContext,
      }),
    }))
    .addEdge(START, 'route')
    .addConditionalEdges('route', (state) => state.mode, {
      exercise: 'retrieveExercises',
      planner: 'retrievePlannerData',
      progress: 'retrieveProgressData',
      guide: 'retrieveGuide',
    })
    .addEdge('retrieveExercises', 'generate')
    .addEdge('retrievePlannerData', 'generate')
    .addEdge('retrieveProgressData', 'generate')
    .addEdge('retrieveGuide', 'generate')
    .addEdge('generate', END)
    .compile()

  return graph.invoke(input)
}
