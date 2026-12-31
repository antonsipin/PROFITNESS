import { Injectable, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { CallToolResultSchema, type CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import { SEED_EXERCISES } from '../../constants'
import { BACKEND_TEXT } from '../../text.constants'
import { PrismaService } from '../infrastructure/prisma.service'
import { rankExercises, retrieveAppKnowledge } from './chat-rag'

const MCP_TOOLS = {
  exerciseSearch: 'search_exercises',
  plannerContext: 'get_planner_context',
  progressContext: 'get_progress_context',
  appHelp: 'search_app_help',
} as const

@Injectable()
export class ProfFitnessMcpService implements OnModuleInit, OnModuleDestroy {
  private readonly server = new McpServer({ name: 'profitness-tools', version: '1.0.0' })
  private readonly client = new Client({ name: 'profitness-langgraph', version: '1.0.0' })

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    this.server.registerTool(MCP_TOOLS.exerciseSearch, {
      title: BACKEND_TEXT.mcpExerciseTitle,
      description: BACKEND_TEXT.mcpExerciseDescription,
      inputSchema: { query: z.string().trim().min(1).max(4000) },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    }, async ({ query }) => {
      const stored = await this.prisma.exercise.findMany({
        take: 250,
        select: { name: true, muscleGroup: true, duration: true, calories: true },
        orderBy: { name: 'asc' },
      }).catch(() => [])
      const results = rankExercises(query, stored.length ? stored : SEED_EXERCISES).map((exercise) => ({
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        durationMinutes: exercise.duration,
        calories: exercise.calories,
      }))
      return { content: [{ type: 'text', text: JSON.stringify(results) }] }
    })

    this.server.registerTool(MCP_TOOLS.plannerContext, {
      title: BACKEND_TEXT.mcpPlannerTitle,
      description: BACKEND_TEXT.mcpPlannerDescription,
      inputSchema: { userId: z.string().min(1).max(128) },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    }, async ({ userId }) => {
      const [workouts, weights] = await Promise.all([
        this.prisma.workout.findMany({ where: { userId, completedAt: { not: null } }, orderBy: { completedAt: 'desc' }, take: 20, select: { title: true, duration: true, completedAt: true } }),
        this.prisma.weightEntry.findMany({ where: { userId }, orderBy: { recordedAt: 'desc' }, take: 8, select: { weight: true, recordedAt: true } }),
      ])
      return { content: [{ type: 'text', text: JSON.stringify({ workouts, weights }) }] }
    })

    this.server.registerTool(MCP_TOOLS.progressContext, {
      title: BACKEND_TEXT.mcpProgressTitle,
      description: BACKEND_TEXT.mcpProgressDescription,
      inputSchema: { userId: z.string().min(1).max(128) },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    }, async ({ userId }) => {
      const [totalWorkouts, workouts, weights] = await Promise.all([
        this.prisma.workout.count({ where: { userId, completedAt: { not: null } } }),
        this.prisma.workout.findMany({ where: { userId, completedAt: { not: null } }, orderBy: { completedAt: 'desc' }, take: 20, select: { title: true, duration: true, completedAt: true } }),
        this.prisma.weightEntry.findMany({ where: { userId }, orderBy: { recordedAt: 'desc' }, take: 8, select: { weight: true, recordedAt: true } }),
      ])
      return { content: [{ type: 'text', text: JSON.stringify({ totalWorkouts, workouts, weights }) }] }
    })

    this.server.registerTool(MCP_TOOLS.appHelp, {
      title: BACKEND_TEXT.mcpAppHelpTitle,
      description: BACKEND_TEXT.mcpAppHelpDescription,
      inputSchema: { query: z.string().trim().min(1).max(4000) },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    }, async ({ query }) => ({
      content: [{ type: 'text', text: JSON.stringify(retrieveAppKnowledge(query)) }],
    }))

    const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair()
    await Promise.all([this.server.connect(serverTransport), this.client.connect(clientTransport)])
  }

  async onModuleDestroy() {
    await Promise.all([this.client.close(), this.server.close()])
  }

  async callTool(name: typeof MCP_TOOLS[keyof typeof MCP_TOOLS], args: Record<string, string>) {
    try {
      const result = await this.client.callTool({ name, arguments: args }, CallToolResultSchema) as CallToolResult
      if (result.isError) throw new Error(BACKEND_TEXT.mcpToolFailed)
      const text = result.content.filter((item) => item.type === 'text').map((item) => item.text).join('\n')
      if (!text) throw new Error(BACKEND_TEXT.mcpToolFailed)
      return text
    } catch {
      throw new ServiceUnavailableException(BACKEND_TEXT.mcpUnavailable)
    }
  }
}
