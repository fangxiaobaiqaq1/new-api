/*
ChatGPT2API pool quota live panel for the home page.
Polls public health JSON every 5 minutes.
*/
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Col, Row, Spin, Typography } from '@douyinfe/semi-ui';
import { IconRefresh } from '@douyinfe/semi-icons';

const { Text, Title } = Typography;

const DEFAULT_HEALTH_URL = 'https://gpt.fangxiaobai.store/health?format=json';
const REFRESH_MS = 5 * 60 * 1000;

function formatTime(ts) {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString();
  } catch (e) {
    return '-';
  }
}

function StatCard(props) {
  const label = props.label;
  const value = props.value;
  const tone = props.tone;
  let toneClass = 'text-semi-color-text-0';
  if (tone === 'green') toneClass = 'text-green-500';
  else if (tone === 'yellow') toneClass = 'text-yellow-500';
  else if (tone === 'red') toneClass = 'text-red-500';
  else if (tone === 'blue') toneClass = 'text-blue-500';

  return (
    <Card
      bodyStyle={{ padding: '16px' }}
      className='!rounded-2xl border border-semi-color-border shadow-sm'
    >
      <div className='text-xs text-semi-color-text-2 mb-2'>{label}</div>
      <div className={`text-2xl md:text-3xl font-bold tabular-nums ${toneClass}`}>
        {value}
      </div>
    </Card>
  );
}

export default function Chat2ApiQuotaPanel(props) {
  const healthUrl = (props && props.healthUrl) || DEFAULT_HEALTH_URL;
  const refreshMs = (props && props.refreshMs) || REFRESH_MS;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(healthUrl, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      const json = await res.json();
      setData(json);
      setUpdatedAt(Date.now());
    } catch (e) {
      setError((e && e.message) || String(e));
    } finally {
      setLoading(false);
    }
  }, [healthUrl]);

  useEffect(() => {
    load();
    const timer = setInterval(load, refreshMs);
    return () => clearInterval(timer);
  }, [load, refreshMs]);

  const accounts = (data && data.accounts) || {};
  const healthy = !!(data && (data.healthy === true || data.status === 'ok'));
  const byType = accounts.by_type || {};

  return (
    <div className='w-full max-w-5xl mx-auto mt-10 md:mt-14 px-2'>
      <Card
        className='!rounded-3xl border border-semi-color-border shadow-md overflow-hidden'
        bodyStyle={{ padding: '20px 20px 16px' }}
        title={
          <div className='flex items-center justify-between gap-3 flex-wrap'>
            <div className='flex items-center gap-3 min-w-0'>
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  healthy
                    ? 'bg-green-500 shadow-[0_0_8px_#22c55e88]'
                    : 'bg-red-500'
                }`}
              />
              <div className='min-w-0'>
                <Title heading={5} className='!mb-0'>
                  ChatGPT2API Pool
                </Title>
                <Text type='tertiary' size='small'>
                  Auto refresh every 5 minutes
                </Text>
              </div>
            </div>
            <div className='flex items-center gap-2'>
              <Text type='tertiary' size='small'>
                Updated {formatTime(updatedAt)}
              </Text>
              <Button
                icon={<IconRefresh />}
                theme='borderless'
                type='tertiary'
                loading={loading}
                onClick={load}
              >
                Refresh
              </Button>
            </div>
          </div>
        }
      >
        {loading && !data ? (
          <div className='flex justify-center py-10'>
            <Spin size='large' />
          </div>
        ) : error && !data ? (
          <div className='py-8 text-center'>
            <Text type='danger'>
              Load failed: {error}
            </Text>
            <div className='mt-3'>
              <Button onClick={load}>Retry</Button>
            </div>
          </div>
        ) : (
          <>
            {error ? (
              <div className='mb-3'>
                <Text type='warning' size='small'>
                  Last refresh failed: {error}
                </Text>
              </div>
            ) : null}
            <Row gutter={[12, 12]}>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Status'
                  value={healthy ? 'OK' : 'Down'}
                  tone={healthy ? 'green' : 'red'}
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Active accounts'
                  value={accounts.active != null ? accounts.active : '-'}
                  tone='blue'
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Remaining quota'
                  value={
                    accounts.total_quota != null ? accounts.total_quota : '-'
                  }
                  tone='green'
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Unlimited'
                  value={accounts.unlimited_quota_count || 0}
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Limited'
                  value={accounts.limited || 0}
                  tone={(accounts.limited || 0) > 0 ? 'yellow' : undefined}
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Abnormal'
                  value={accounts.abnormal || 0}
                  tone={(accounts.abnormal || 0) > 0 ? 'red' : undefined}
                />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard label='Disabled' value={accounts.disabled || 0} />
              </Col>
              <Col xs={12} sm={8} md={6}>
                <StatCard
                  label='Success / Fail'
                  value={`${accounts.total_success || 0}/${accounts.total_fail || 0}`}
                />
              </Col>
            </Row>

            {Object.keys(byType).length > 0 ? (
              <div className='mt-4'>
                <Text type='tertiary' size='small' className='mb-2 block'>
                  Account types
                </Text>
                <div className='flex flex-wrap gap-2'>
                  {Object.entries(byType).map(function (entry) {
                    const type = entry[0];
                    const count = entry[1];
                    return (
                      <span
                        key={type}
                        className='px-3 py-1 rounded-full text-sm border border-semi-color-border bg-semi-color-fill-0'
                      >
                        {type}: <b>{count}</b>
                      </span>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className='mt-4 flex flex-wrap items-center justify-between gap-2'>
              <Text type='tertiary' size='small'>
                Current {accounts.total != null ? accounts.total : '-'} · Total
                in pool{' '}
                {accounts.cumulative_total != null
                  ? accounts.cumulative_total
                  : '-'}{' '}
                · v{(data && data.version) || '-'}
              </Text>
              <Text type='tertiary' size='small' className='font-mono'>
                /health?format=json
              </Text>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
