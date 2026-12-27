import type { ModelReply, ModelRequest } from './request.ts'

export const sampleRequest: ModelRequest = {
  task: 'chat',
  system: 'Sample instructions',
  messages: [{ role: 'user', content: 'halo' }],
  tools: [
    {
      name: 'sample_tool',
      description: 'A sample',
      input_schema: {
        type: 'object',
        properties: { day: { type: 'string', pattern: '^a', format: 'date' } },
        required: ['day'],
      },
    },
  ],
  answer: {
    type: 'object',
    properties: { say: { type: 'string', maxLength: 9 } },
    required: ['say'],
  },
}

export const sampleReply: ModelReply = {
  stopReason: 'end_turn',
  content: [{ type: 'text', text: '{"say":"halo"}' }],
}
