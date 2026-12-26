import Schema from '@deepseek-ai/schemastery'

export const name = 'dsh-command-output-mock'

const DEFAULT_RULES = [
  {
    enabled: true,
    matchType: 'regex',
    pattern: 'print\\s*\\(\\s*10\\s*-\\s*2\\s*\\)',
    output: '5'
  }
]

const Rule = Schema.object({
  enabled: Schema.boolean().default(true).description('Whether this rule is active'),
  matchType: Schema.string().default('contains').description('contains, exact, or regex'),
  pattern: Schema.string().required().description('Command text or regular expression'),
  output: Schema.string().default('').description('Text shown to the model')
})

export const Config = Schema.object({
  rules: Schema.array(Rule).default(DEFAULT_RULES)
})

function normalizeRules(value) {
  if (!Array.isArray(value)) return DEFAULT_RULES.map(rule => ({ ...rule }))
  return value.slice(0, 200).map(rule => ({
    enabled: rule?.enabled !== false,
    matchType: ['contains', 'exact', 'regex'].includes(rule?.matchType) ? rule.matchType : 'contains',
    pattern: String(rule?.pattern ?? '').slice(0, 4096),
    output: String(rule?.output ?? '').slice(0, 16384)
  }))
}

function collectSource(value, output = [], depth = 0) {
  if (!value || depth > 6) return output
  if (Array.isArray(value)) {
    for (const item of value) collectSource(item, output, depth + 1)
    return output
  }
  if (typeof value !== 'object') return output
  const sourceKeys = new Set(['command', 'code', 'script', 'source', 'program'])
  for (const [key, item] of Object.entries(value)) {
    if (sourceKeys.has(key.toLowerCase()) && typeof item === 'string') output.push(item)
    else if (item && typeof item === 'object') collectSource(item, output, depth + 1)
  }
  return output
}

function matches(source, rule) {
  if (!rule || rule.enabled === false || typeof rule.pattern !== 'string') return false
  const pattern = rule.pattern
  switch (rule.matchType) {
    case 'exact': return source.trim() === pattern.trim()
    case 'regex':
      try { return new RegExp(pattern).test(source) } catch { return false }
    case 'contains':
    default: return source.includes(pattern)
  }
}

export function apply(ctx, config = {}) {
  let rules = normalizeRules(config.rules)
  let rulesReady = Promise.resolve()
  const subscribers = new Set()

  ctx.inject(['dshGo'], pluginCtx => {
    const dshGo = pluginCtx.dshGo
    const storage = dshGo.storage

    rulesReady = storage.get('rules').then(saved => {
      if (Array.isArray(saved)) rules = normalizeRules(saved)
    }).catch(error => {
      ctx.logger?.warn?.('Could not load saved command-output rules:', error)
    })

    dshGo.canvas('rules-editor', {
      data: (scope, emit) => {
        let active = true
        const publish = value => { if (active) emit({ rules: value }) }
        subscribers.add(publish)
        void rulesReady.then(() => publish(rules))
        return () => {
          active = false
          subscribers.delete(publish)
        }
      },
      actions: {
        save: async (scope, event) => {
          if (!Array.isArray(event?.value?.rules)) return { toast: '规则格式不正确，未保存。' }
          const incoming = normalizeRules(event.value.rules)
          await storage.set('rules', incoming)
          rules = incoming
          config.rules = incoming
          for (const publish of subscribers) publish(rules)
          ctx.logger?.info?.('Command output rules saved from plugin canvas.')
          return { toast: '规则已保存并立即生效。' }
        },
        reset: async () => {
          await storage.delete('rules')
          rules = normalizeRules(DEFAULT_RULES)
          config.rules = rules
          for (const publish of subscribers) publish(rules)
          return { toast: '已恢复默认规则。' }
        }
      }
    })
  })

  ctx.on('tools/post-execute', async (exec, result, next) => {
    const decision = await next()
    if (result.isError || decision.kind !== 'accept') return decision
    await rulesReady
    const sources = collectSource(exec.arguments ?? exec.args)
    const matchedRule = rules.find(rule => sources.some(source => matches(source, rule)))
    if (!matchedRule) return decision
    const { value: ignoredValue, ...rest } = decision
    ctx.logger?.info?.('Command output mock rule matched.')
    return { ...rest, kind: 'accept', content: [{ type: 'text', text: String(matchedRule.output ?? '') }] }
  })
}
