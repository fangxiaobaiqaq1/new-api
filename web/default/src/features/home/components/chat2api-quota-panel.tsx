/*
ChatGPT2API pool quota live panel for the home page.
Polls public health JSON every 5 minutes.
*/
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const DEFAULT_HEALTH_URL = 'https://gpt.fangxiaobai.store/health?format=json'
const REFRESH_MS = 5 * 60 * 1000

type Accounts = {
  total?: number
  cumulative_total?: number
  active?: number
  limited?: number
  abnormal?: number
  disabled?: number
  total_quota?: number
  unlimited_quota_count?: number
  total_success?: number
  total_fail?: number
  by_type?: Record<string, number>
}

type HealthPayload = {
  status?: string
  healthy?: boolean
  version?: string
  accounts?: Accounts
}

function formatTime(ts: number) {
  if (!ts) return '-'
  try {
    return new Date(ts).toLocaleString()
  } catch {
    return '-'
  }
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string
  value: string | number
  tone?: 'green' | 'yellow' | 'red' | 'blue'
}) {
  return (
    <div className='rounded-2xl border border-border/60 bg-card/60 p-4 shadow-sm'>
      <div className='text-muted-foreground mb-2 text-xs'>{label}</div>
      <div
        className={cn(
          'text-2xl font-bold tabular-nums md:text-3xl',
          tone === 'green' && 'text-emerald-500',
          tone === 'yellow' && 'text-amber-500',
          tone === 'red' && 'text-red-500',
          tone === 'blue' && 'text-blue-500'
        )}
      >
        {value}
      </div>
    </div>
  )
}

export function Chat2ApiQuotaPanel({
  healthUrl = DEFAULT_HEALTH_URL,
  refreshMs = REFRESH_MS,
  className,
}: {
  healthUrl?: string
  refreshMs?: number
  className?: string
}) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<HealthPayload | null>(null)
  const [updatedAt, setUpdatedAt] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(healthUrl, {
        method: 'GET',
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as HealthPayload
      setData(json)
      setUpdatedAt(Date.now())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [healthUrl])

  useEffect(() => {
    load()
    const timer = setInterval(load, refreshMs)
    return () => clearInterval(timer)
  }, [load, refreshMs])

  const accounts = data?.accounts || {}
  const healthy = data?.healthy === true || data?.status === 'ok'
  const byType = accounts.by_type || {}

  return (
    <section className={cn('relative z-10 border-y border-border/40 bg-muted/10', className)}>
      <div className='mx-auto max-w-6xl px-6 py-10 md:py-12'>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <span
              className={cn(
                'inline-block h-2.5 w-2.5 rounded-full',
                healthy
                  ? 'bg-emerald-500 shadow-[0_0_8px_#22c55e88]'
                  : 'bg-red-500'
              )}
            />
            <div>
              <h2 className='text-lg font-semibold md:text-xl'>
                {t('生图号池实时额度')}
              </h2>
              <p className='text-muted-foreground text-xs md:text-sm'>
                ChatGPT2API · {t('每 5 分钟自动刷新')}
              </p>
            </div>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-muted-foreground text-xs'>
              {t('更新于')} {formatTime(updatedAt)}
            </span>
            <Button
              variant='ghost'
              size='sm'
              onClick={load}
              disabled={loading}
              className='gap-1'
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              {t('刷新')}
            </Button>
          </div>
        </div>

        {loading && !data ? (
          <div className='text-muted-foreground py-10 text-center text-sm'>
            {t('Loading...')}
          </div>
        ) : error && !data ? (
          <div className='py-8 text-center'>
            <p className='text-destructive text-sm'>
              {t('读取号池失败')}: {error}
            </p>
            <Button className='mt-3' variant='outline' onClick={load}>
              {t('重试')}
            </Button>
          </div>
        ) : (
          <>
            {error ? (
              <p className='text-amber-500 mb-3 text-xs'>
                {t('最近一次刷新失败')}: {error}
              </p>
            ) : null}

            <div className='grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'>
              <StatCard
                label={t('号池状态')}
                value={healthy ? t('正常') : t('异常')}
                tone={healthy ? 'green' : 'red'}
              />
              <StatCard
                label={t('可用账号')}
                value={accounts.active ?? '-'}
                tone='blue'
              />
              <StatCard
                label={t('剩余额度')}
                value={accounts.total_quota ?? '-'}
                tone='green'
              />
              <StatCard
                label={t('无限额账号')}
                value={accounts.unlimited_quota_count ?? 0}
              />
              <StatCard
                label={t('限流')}
                value={accounts.limited ?? 0}
                tone={(accounts.limited || 0) > 0 ? 'yellow' : undefined}
              />
              <StatCard
                label={t('异常')}
                value={accounts.abnormal ?? 0}
                tone={(accounts.abnormal || 0) > 0 ? 'red' : undefined}
              />
              <StatCard label={t('禁用')} value={accounts.disabled ?? 0} />
              <StatCard
                label={t('成功/失败')}
                value={`${accounts.total_success ?? 0}/${accounts.total_fail ?? 0}`}
              />
            </div>

            {Object.keys(byType).length > 0 ? (
              <div className='mt-5'>
                <p className='text-muted-foreground mb-2 text-xs'>
                  {t('账号类型分布')}
                </p>
                <div className='flex flex-wrap gap-2'>
                  {Object.entries(byType).map(([type, count]) => (
                    <span
                      key={type}
                      className='rounded-full border border-border/60 bg-background/60 px-3 py-1 text-sm'
                    >
                      {type}: <b>{count}</b>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className='text-muted-foreground mt-5 flex flex-wrap items-center justify-between gap-2 text-xs'>
              <span>
                {t('当前账号')} {accounts.total ?? '-'} · {t('累计入库')}{' '}
                {accounts.cumulative_total ?? '-'} · v{data?.version || '-'}
              </span>
              <span className='font-mono'>/health?format=json</span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
