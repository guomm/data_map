import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import { App } from './main';

type ApiFieldFixture = {
  id: number;
  field_name: string;
  field_type: string;
  nullable: boolean;
  comment: string;
  business_definition: string;
};

const defaultApiTables = [
  {
    id: 1,
    platform: 'Doris',
    database_name: 'ads',
    table_name: 'user_profile',
    table_comment: '用户画像宽表',
    business_definition: '面向增长和运营分析的用户画像宽表，按用户维度聚合基础属性、活跃、交易和偏好标签。',
    owner_id: 1,
    owner_name: '李青',
    storage_lifecycle_days: 395,
    hot_days: 30,
    cold_days: 365,
    external_updated_at: '2026-06-13 09:20',
    synced_at: '2026-06-13 09:25',
    created_at: '2026-06-12 16:30',
    updated_at: '2026-06-13 17:20'
  },
  {
    id: 2,
    platform: 'Hive',
    database_name: 'dwd',
    table_name: 'event_log',
    table_comment: '埋点事件明细层',
    business_definition: '埋点事件明细层，保留原始事件上下文，供行为分析和下游宽表加工使用。',
    owner_id: 2,
    owner_name: '王岚',
    storage_lifecycle_days: 187,
    hot_days: 7,
    cold_days: 180,
    external_updated_at: '2026-06-13 08:10',
    synced_at: '2026-06-13 08:12',
    created_at: '2026-06-11 11:15',
    updated_at: '2026-06-13 17:25'
  },
  {
    id: 3,
    platform: 'Doris',
    database_name: 'ads',
    table_name: 'order_stats',
    table_comment: '订单主题统计表',
    business_definition: '订单主题统计表，按日期、渠道和商品类目沉淀核心交易指标。',
    owner_id: 3,
    owner_name: '陈越',
    storage_lifecycle_days: 790,
    hot_days: 60,
    cold_days: 730,
    external_updated_at: '2026-06-12 23:40',
    synced_at: '2026-06-12 23:50',
    created_at: '2026-06-10 14:00',
    updated_at: '2026-06-13 16:50'
  }
];

const defaultApiFields: Record<string, ApiFieldFixture[]> = {
  '1': [
    { id: 11, field_name: 'user_id', field_type: 'BIGINT', nullable: false, comment: '用户ID', business_definition: '用户业务主键' },
    { id: 12, field_name: 'active_days_30d', field_type: 'INT', nullable: true, comment: '30日活跃天数', business_definition: '近30天发生有效行为的自然日数量' }
  ],
  '2': [
    { id: 21, field_name: 'event_name', field_type: 'STRING', nullable: true, comment: '事件名', business_definition: '埋点事件唯一标识' },
    { id: 22, field_name: 'event_time', field_type: 'TIMESTAMP', nullable: true, comment: '事件时间', business_definition: '客户端事件发生时间' }
  ],
  '3': [
    { id: 31, field_name: 'dt', field_type: 'DATE', nullable: false, comment: '统计日期', business_definition: '订单指标归属日期' },
    { id: 32, field_name: 'pay_amount', field_type: 'DECIMAL(18,2)', nullable: true, comment: '支付金额', business_definition: '成功支付订单的实付金额汇总' }
  ]
};

const defaultApiJobs = [
  { id: 1, job_name: 'Doris 元数据同步', job_type: 'sync_metadata', trigger_source: 'system_schedule', status: 'succeeded', updated_at: '2026-06-13 10:00', created_by: 'system', locked_by: null },
  { id: 2, job_name: '建表执行', job_type: 'execute_create_table', trigger_source: 'user_request', status: 'running', updated_at: '2026-06-13 10:05', created_by: '王岚', locked_by: 'worker-1' },
  { id: 3, job_name: '血缘解析', job_type: 'parse_lineage', trigger_source: 'system_schedule', status: 'pending', updated_at: '2026-06-13 10:10', created_by: 'system', locked_by: null }
];

const defaultApiSchedules = [
  {
    id: 1,
    name: 'Doris 元数据同步',
    job_type: 'sync_metadata',
    trigger_type: 'interval',
    interval_seconds: 21600,
    cron_expr: null,
    enabled: true,
    next_run_at: '2026-06-13T16:00:00',
    last_run_at: '2026-06-13T10:00:00',
    created_by: 'system'
  },
  {
    id: 2,
    name: '血缘解析',
    job_type: 'parse_lineage',
    trigger_type: 'interval',
    interval_seconds: 86400,
    cron_expr: null,
    enabled: true,
    next_run_at: '2026-06-14T02:00:00',
    last_run_at: null,
    created_by: 'system'
  }
];

const defaultApiSources = [
  { id: 1, name: '用户生产 MySQL', platform: 'mysql', host: '10.20.1.15', port: 3306, username: 'readonly_user', database_pattern: 'user_prod', owner_name: '李青' },
  { id: 2, name: '画像 Doris 集群', platform: 'doris', host: '10.30.2.21', port: 9030, username: 'doris_reader', database_pattern: 'ads', owner_name: '陈越' },
  { id: 3, name: '离线 Hive 集群', platform: 'hive', host: '10.40.3.31', port: 10000, username: 'hive_reader', database_pattern: 'dwd', owner_name: '王岚' }
];

const defaultApiUsers = [
  { id: 1, username: 'liqing', display_name: '李青', role: 'user' },
  { id: 2, username: 'wanglan', display_name: '王岚', role: 'user' },
  { id: 99, username: 'admin', display_name: '平台管理员', role: 'admin' }
];

const defaultApiRequests = [
  {
    id: 51,
    platform: 'doris',
    database_name: 'ads',
    table_name: 'pending_user',
    table_comment: '待审批用户表',
    applicant_id: 1,
    applicant_name: '李青',
    created_at: '2026-06-13T11:10:00',
    reviewed_at: null as string | null,
    status: 'submitted',
    execution_status: 'not_started'
  }
];

function mockApi(fixtures: {
  tables?: typeof defaultApiTables;
  fields?: Record<string, ApiFieldFixture[]>;
  jobs?: typeof defaultApiJobs;
  schedules?: typeof defaultApiSchedules;
  sources?: typeof defaultApiSources;
  requests?: typeof defaultApiRequests;
  users?: typeof defaultApiUsers;
  failTableRequestPost?: boolean;
} = {}) {
  const tables = fixtures.tables ?? defaultApiTables;
  const fields = fixtures.fields ?? defaultApiFields;
  const jobs = fixtures.jobs ?? defaultApiJobs;
  const schedules = fixtures.schedules ?? defaultApiSchedules;
  const sources = fixtures.sources ?? defaultApiSources;
  const requests = fixtures.requests ?? defaultApiRequests;
  const users = fixtures.users ?? defaultApiUsers;

  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const path = url.startsWith('http') ? new URL(url).pathname : url;
    if (path === '/auth/login' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      if (body.username === 'admin' && body.password === 'admin123') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ id: 99, username: 'admin', display_name: '平台管理员', role: 'admin' })
        };
      }
      if (body.username === 'liqing' && body.password === 'demo') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ id: 1, username: 'liqing', display_name: '李青', role: 'user' })
        };
      }
      return { ok: false, status: 401, json: async () => ({ detail: '用户名或密码错误' }) };
    }
    if (path === '/auth/change-password' && init?.method === 'POST') {
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    }
    if (path === '/auth/users') {
      return { ok: true, status: 200, json: async () => users };
    }
    if (path.match(/^\/auth\/users\/\d+\/role$/) && init?.method === 'PATCH') {
      const userId = Number(path.match(/^\/auth\/users\/(\d+)\/role$/)![1]);
      const body = JSON.parse(String(init?.body));
      const targetUser = users.find(item => item.id === userId);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ...(targetUser ?? { id: userId, username: `user${userId}`, display_name: `用户 ${userId}` }),
          role: body.role
        })
      };
    }
    if (path.match(/^\/table-requests\/\d+\/approve$/) && init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ...requests[0],
          status: 'approved',
          execution_status: 'pending',
          approver_id: body.approver_id,
          reviewed_at: '2026-06-13T11:30:00'
        })
      };
    }
    if (path === '/table-requests' && init?.method === 'POST') {
      if (fixtures.failTableRequestPost) {
        throw new TypeError('Failed to fetch');
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 88,
          platform: 'doris',
          database_name: 'ads',
          table_name: 'demo_user',
          applicant_id: 1,
          applicant_name: '李青',
          created_at: '2026-06-13T12:00:00',
          reviewed_at: null,
          status: 'submitted',
          execution_status: 'not_started'
        })
      };
    }
    const json = path === '/tables'
      ? tables
      : path.match(/^\/tables\/(\d+)\/fields$/)
        ? fields[path.match(/^\/tables\/(\d+)\/fields$/)![1]] ?? []
        : path.match(/^\/lineage\/tables\/(\d+)$/)
          ? { table_id: Number(path.match(/^\/lineage\/tables\/(\d+)$/)![1]), upstream: [], downstream: [] }
          : path === '/background-jobs'
            ? jobs
            : path === '/job-schedules'
              ? schedules
              : path.match(/^\/job-schedules\/\d+\/run-now$/) && init?.method === 'POST'
                ? { job_id: 99 }
                : path === '/data-sources'
                  ? sources
                  : path === '/table-requests'
                    ? requests
                    : null;

    if (json === null) {
      return { ok: false, status: 404, json: async () => ({ detail: 'not found' }) };
    }
    return { ok: true, status: 200, json: async () => json };
  }));
}

beforeEach(() => {
  mockApi();
  window.localStorage.setItem('data-map-current-user', JSON.stringify({ id: 99, username: 'admin', display_name: '平台管理员', role: 'admin' }));
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe('Data map workspace interactions', () => {
  it('logs in before showing the workspace', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '数据地图' })).toBeInTheDocument();
    expect(screen.getByLabelText('数据地图 logo')).toBeInTheDocument();
    expect(screen.getByText('数据地图')).toBeInTheDocument();
    expect(screen.queryByText('管理员登录后可审批建表申请并投递后台执行任务')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '主导航' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '登录' }));
    expect(screen.getByRole('alert')).toHaveTextContent('用户名不能为空');
    expect(screen.getByRole('alert')).toHaveTextContent('密码不能为空');

    await user.type(screen.getByLabelText('用户名'), 'admin');
    await user.type(screen.getByLabelText('密码'), 'admin123');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await screen.findByRole('navigation', { name: '主导航' });
    expect(screen.getByText('欢迎您，admin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '新建表申请' })).not.toBeInTheDocument();
    expect(screen.queryByText('平台管理员')).not.toBeInTheDocument();
  });

  it('allows ordinary users to log in with a limited sidebar and read-only approval center', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('用户名'), 'liqing');
    await user.type(screen.getByLabelText('密码'), 'demo');
    await user.click(screen.getByRole('button', { name: '登录' }));

    const nav = await screen.findByRole('navigation', { name: '主导航' });
    expect(within(nav).getByRole('button', { name: '表检索' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: '建表申请' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: '审批中心' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: '数据源配置' })).toBeInTheDocument();
    expect(within(nav).queryByRole('button', { name: '后台任务' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('button', { name: '权限配置' })).not.toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: '审批中心' }));
    expect(screen.getByRole('cell', { name: 'pending_user' })).toBeInTheDocument();
    expect(screen.getByText('普通用户仅可查看申请记录，审批操作需管理员处理。')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '审批通过' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '驳回' })).not.toBeInTheDocument();
  });

  it('does not request admin-only job APIs for ordinary users', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('用户名'), 'liqing');
    await user.type(screen.getByLabelText('密码'), 'demo');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await screen.findByRole('navigation', { name: '主导航' });
    const requestedPaths = vi.mocked(globalThis.fetch).mock.calls.map(([url]) => String(url));
    expect(requestedPaths).not.toContain('/background-jobs');
    expect(requestedPaths).not.toContain('/job-schedules');
  });

  it('sends current user headers when loading admin-only job APIs', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: '数据资产工作台' });

    const jobCall = vi.mocked(globalThis.fetch).mock.calls.find(([url]) => url === '/background-jobs');
    expect(jobCall).toBeDefined();
    expect((jobCall?.[1]?.headers as Record<string, string>)['X-User-Id']).toBe('99');
  });

  it('shows all users in permission configuration and updates role from a selector', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = await screen.findByRole('navigation', { name: '主导航' });
    await user.click(within(nav).getByRole('button', { name: '权限配置' }));

    expect(screen.getByRole('heading', { level: 1, name: '权限配置' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'liqing' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '李青' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'admin' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '所有页面查看和操作权限' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: '表检索、建表申请、审批中心查看、数据源配置' })).toHaveLength(2);
    expect(screen.getByLabelText('调整 liqing 权限')).toHaveValue('user');
    expect(screen.getByLabelText('调整 liqing 权限')).toHaveClass('permission-role-select');
    expect(screen.getByLabelText('调整 liqing 权限')).toHaveClass('compact-filter-control');

    await user.selectOptions(screen.getByLabelText('调整 liqing 权限'), 'admin');

    expect(screen.getByLabelText('调整 liqing 权限')).toHaveValue('admin');
    const patchCall = vi.mocked(globalThis.fetch).mock.calls.find(([url, init]) => url === '/auth/users/1/role' && init?.method === 'PATCH');
    expect(patchCall).toBeDefined();
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({ role: 'admin' });
  });

  it('opens the user menu from the welcome text and changes password on profile page', async () => {
    const user = userEvent.setup();
    render(<App />);

    const welcome = await screen.findByRole('button', { name: '欢迎您，admin' });
    await user.hover(welcome);
    await user.click(screen.getByRole('button', { name: '个人信息' }));

    expect(screen.getByRole('heading', { level: 1, name: '个人信息' })).toBeInTheDocument();
    expect(screen.getByText('账号')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();

    await user.type(screen.getByLabelText('原密码'), 'admin123');
    await user.type(screen.getByLabelText('新密码'), 'newAdmin123');
    await user.type(screen.getByLabelText('确认新密码'), 'newAdmin123');
    await user.click(screen.getByRole('button', { name: '保存密码' }));

    await screen.findByText('密码已更新');
    const passwordCall = vi.mocked(globalThis.fetch).mock.calls.find(([url, init]) => url === '/auth/change-password' && init?.method === 'POST');
    expect(passwordCall).toBeDefined();
    expect(JSON.parse(String(passwordCall?.[1]?.body))).toMatchObject({
      user_id: 99,
      old_password: 'admin123',
      new_password: 'newAdmin123'
    });
  });

  it('logs out from the user menu and returns to login page', async () => {
    const user = userEvent.setup();
    render(<App />);

    const welcome = await screen.findByRole('button', { name: '欢迎您，admin' });
    await user.hover(welcome);
    await user.click(screen.getByRole('button', { name: '退出登录' }));

    expect(window.localStorage.getItem('data-map-current-user')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: '数据地图' })).toBeInTheDocument();
  });

  it('approves a table request with the logged-in admin account', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: '数据资产工作台' });

    await user.click(screen.getByRole('button', { name: '审批中心' }));
    expect(screen.getByRole('cell', { name: 'pending_user' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '审批通过' }));

    await screen.findByText('审批已通过');
    const approveCall = vi.mocked(globalThis.fetch).mock.calls.find(([url, init]) => url === '/table-requests/51/approve' && init?.method === 'POST');
    expect(approveCall).toBeDefined();
    expect(JSON.parse(String(approveCall?.[1]?.body))).toMatchObject({ approver_id: 99 });
  });

  it('shows approval request submit metadata and filters by submit user', async () => {
    mockApi({
      requests: [
        defaultApiRequests[0],
        {
          ...defaultApiRequests[0],
          id: 52,
          table_name: 'pending_order',
          applicant_id: 2,
          applicant_name: '王岚',
          created_at: '2026-06-13T12:20:00',
          reviewed_at: '2026-06-13T12:35:00',
          status: 'approved'
        }
      ]
    });
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: '审批中心' }));
    expect(screen.getByRole('columnheader', { name: '提交用户' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '提交时间' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '审批时间' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '李青' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '2026-06-13 11:10' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '2026-06-13 12:35' })).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('提交用户'), '王岚');
    expect(screen.getByRole('cell', { name: 'pending_order' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'pending_user' })).not.toBeInTheDocument();
  });

  it('renders table search rows from the backend API instead of local fixtures', async () => {
    mockApi({
      tables: [
        {
          ...defaultApiTables[0],
          id: 91,
          database_name: 'api_ads',
          table_name: 'api_user_profile',
          owner_name: '接口负责人',
          table_comment: '接口返回的表'
        }
      ],
      fields: {
        '91': [
          { id: 9101, field_name: 'api_field', field_type: 'BIGINT', nullable: false, comment: '接口字段', business_definition: '接口字段口径' }
        ]
      }
    });

    render(<App />);

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/tables', expect.objectContaining({ headers: expect.objectContaining({ 'X-User-Id': '99' }) })));
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith('/tables/91/fields', expect.objectContaining({ headers: expect.objectContaining({ 'X-User-Id': '99' }) })));
    await screen.findByRole('button', { name: '收录表1' });
    expect(await screen.findByRole('cell', { name: 'api_user_profile' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '接口负责人' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'user_profile' })).not.toBeInTheDocument();
    expect(globalThis.fetch).toHaveBeenCalledWith('/tables', expect.objectContaining({ headers: expect.objectContaining({ 'X-User-Id': '99' }) }));
  });

  it('switches workspace content from the sidebar menu', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));

    expect(screen.getByRole('heading', { level: 1, name: '建表申请' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excel 上传' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'MySQL 表生成' })).toBeInTheDocument();
  });

  it('does not show standalone lineage in the sidebar', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(nav).queryByRole('button', { name: '表级血缘' })).not.toBeInTheDocument();
  });

  it('updates table detail when clicking a table row', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('row', { name: /Hive dwd event_log 王岚 2026-06-13 08:12 187 天 埋点事件明细层/ }));

    expect(screen.getByRole('heading', { level: 1, name: 'dwd.event_log' })).toBeInTheDocument();
    expect(screen.getByText('字段信息')).toBeInTheDocument();
    expect(screen.getByText('event_name')).toBeInTheDocument();
    expect(screen.getByText('血缘信息')).toBeInTheDocument();
    const tableInfo = screen.getByLabelText('表元信息');
    expect(tableInfo).toHaveClass('metadata-info-grid');
    expect(within(tableInfo).getByText('表名')).toHaveClass('metadata-info-label');
    expect(within(tableInfo).getByText('表名')).toHaveClass('metadata-info-label-readable');
    expect(within(tableInfo).getByText('event_log')).toHaveClass('metadata-info-value-readable');
    expect(within(tableInfo).getByText('event_log')).toBeInTheDocument();
    expect(within(tableInfo).getByText('2026-06-13 08:12')).toBeInTheDocument();
    expect(within(tableInfo).getByText('2026-06-13 08:10')).toBeInTheDocument();
    expect(within(tableInfo).getByText('2026-06-13 17:25')).toBeInTheDocument();
    expect(within(tableInfo).getByText('187 天')).toBeInTheDocument();
    expect(within(tableInfo).getByText('7 天')).toBeInTheDocument();
    expect(within(tableInfo).getByText('180 天')).toBeInTheDocument();
    expect(within(tableInfo).getByText('埋点事件明细层，保留原始事件上下文，供行为分析和下游宽表加工使用。')).toBeInTheDocument();
    expect(screen.getByLabelText('血缘层级')).toHaveValue('1');
    expect(screen.getByRole('button', { name: '上游 5 级' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '返回表检索' })).toBeInTheDocument();
  });

  it('filters tables by table name field name and owner from a compact search bar', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByPlaceholderText('搜索表名、字段名、负责人');
    const toolbar = screen.getByLabelText('表检索筛选');
    const searchBox = screen.getByLabelText('表检索搜索框');
    expect(search).toBeInTheDocument();
    expect(document.querySelector('.app-shell')).toHaveClass('content-fields-readable');
    expect(searchBox).toHaveClass('search-field-combo');
    expect(search.closest('.search-control')).toHaveClass('search-field-input', 'content-field-control');
    expect(within(searchBox).getByRole('button', { name: '搜索表' })).toHaveClass('search-field-button');
    expect(toolbar).toHaveClass('table-filter-toolbar');
    expect(screen.getByLabelText('平台筛选').closest('.filter-select')).toHaveClass('compact-filter-select');
    expect(screen.getByLabelText('负责人筛选').closest('.filter-select')).toHaveClass('compact-filter-select');
    expect(within(toolbar).queryByText('平台')).not.toBeInTheDocument();
    expect(within(toolbar).queryByText('负责人')).not.toBeInTheDocument();

    await user.type(search, 'pay_amount');
    expect(screen.getByRole('cell', { name: 'order_stats' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'user_profile' })).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, '王岚');
    expect(screen.getByRole('cell', { name: 'event_log' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'order_stats' })).not.toBeInTheDocument();
  });

  it('filters tables by platform and owner selectors', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText('平台筛选'), 'hive');

    expect(screen.getByRole('cell', { name: 'event_log' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'user_profile' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('平台筛选'), 'all');
    await user.selectOptions(screen.getByLabelText('负责人筛选'), '陈越');

    expect(screen.getByRole('cell', { name: 'order_stats' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'event_log' })).not.toBeInTheDocument();
  });

  it('shows an empty table state when filters have no matching table', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('搜索表名、字段名、负责人'), 'order');
    await user.selectOptions(screen.getByLabelText('平台筛选'), 'hive');

    expect(screen.getByText('没有匹配的数据表')).toBeInTheDocument();
    expect(screen.queryByText('ads.user_profile')).not.toBeInTheDocument();
  });

  it('shows only the data table module on search page with metadata columns', () => {
    render(<App />);

    expect(screen.getByLabelText('数据表模块')).toBeInTheDocument();
    expect(screen.getByLabelText('数据表模块')).toHaveClass('content-field-surface');
    expect(screen.queryByLabelText('表详情面板')).not.toBeInTheDocument();
    expect(screen.queryByText('表简介')).not.toBeInTheDocument();
    const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
    expect(headers).toEqual(['平台', '库名', '表名', '负责人', '最近同步时间', '存储周期', '表 comment']);
    expect(screen.queryByRole('tab', { name: '任务' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: '血缘' })).not.toBeInTheDocument();
  });

  it('shows manual table request fields', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    const fieldPanel = screen.getByLabelText('字段信息配置区');

    expect(document.querySelector('.app-shell')).toHaveClass('input-descriptions-readable');
    expect(screen.getAllByRole('button', { name: '手动配置' })[0]).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 3, name: '表基础信息配置' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '字段信息配置' })).toBeInTheDocument();
    expect(screen.getByLabelText('目标平台')).toBeInTheDocument();
    expect(screen.getByLabelText('库名')).toBeInTheDocument();
    expect(screen.getByLabelText('表名')).toBeInTheDocument();
    expect(screen.getByLabelText('字段名')).toBeInTheDocument();
    expect(screen.getByLabelText('字段类型')).toBeInTheDocument();
    expect(screen.getByLabelText('字段类型').tagName).toBe('SELECT');
    expect(screen.getByLabelText('字段类型')).toHaveClass('field-type-control');
    expect(screen.getByRole('option', { name: 'VARCHAR(64)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'TEXT' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'BOOL' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'TIMESTAMP' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'STRING' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('字段口径')).toBeInTheDocument();
    expect(screen.getByLabelText('建表申请操作')).toHaveClass('request-submit-actions');
    expect(within(screen.getByLabelText('建表申请操作')).getByRole('button', { name: '提交申请' })).toBeInTheDocument();
    expect(within(fieldPanel).getByRole('button', { name: '建表 SQL' })).toBeInTheDocument();
    expect(within(fieldPanel).getByRole('button', { name: '手动配置' })).toHaveClass('active');
    expect(fieldPanel).toHaveClass('sub-panel');
    expect(screen.getByLabelText('字段口径')).toHaveClass('compact-field-control');

    await user.click(screen.getByRole('button', { name: '添加字段' }));
    expect(screen.getAllByLabelText('字段名')).toHaveLength(2);

    await user.click(within(fieldPanel).getByRole('button', { name: '建表 SQL' }));
    expect(screen.getByLabelText('建表 SQL')).toBeInTheDocument();
    expect(screen.getByLabelText('建表 SQL').closest('.form-grid')).toBeInTheDocument();
  });

  it('changes manual field type options by target platform', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    await user.selectOptions(screen.getByLabelText('目标平台'), 'hive');

    expect(screen.getByRole('option', { name: 'STRING' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'TIMESTAMP' })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'VARCHAR(64)' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('字段类型'), 'STRING');
    expect(screen.getByLabelText('字段类型')).toHaveValue('STRING');
  });

  it('validates manual table request before submit and allows empty field business definition', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    await user.click(within(screen.getByLabelText('建表申请操作')).getByRole('button', { name: '提交申请' }));

    expect(screen.getByRole('alert')).toHaveTextContent('库名不能为空');
    expect(screen.getByRole('alert')).toHaveTextContent('表名不能为空');
    expect(screen.getByRole('alert')).toHaveTextContent('字段名不能为空');
    expect(screen.getByRole('alert')).toHaveTextContent('字段类型不能为空');
    expect(screen.getByRole('alert')).toHaveTextContent('字段 comment 不能为空');

    await user.type(screen.getByLabelText('库名'), 'ads');
    await user.type(screen.getByLabelText('表名'), 'demo_user');
    await user.type(screen.getByLabelText('字段名'), 'user_id');
    await user.selectOptions(screen.getByLabelText('字段类型'), 'BIGINT');
    await user.type(screen.getByLabelText('字段 comment'), '用户ID');
    await user.click(within(screen.getByLabelText('建表申请操作')).getByRole('button', { name: '提交申请' }));

    await screen.findByText('建表申请已提交');
    const postCall = vi.mocked(globalThis.fetch).mock.calls.find(([url, init]) => url === '/table-requests' && init?.method === 'POST');
    expect(postCall).toBeDefined();
    const body = JSON.parse(String(postCall?.[1]?.body));
    expect(body).toMatchObject({
      platform: 'doris',
      database_name: 'ads',
      table_name: 'demo_user',
      applicant_id: 99,
      fields: [
        {
          field_name: 'user_id',
          field_type: 'BIGINT',
          comment: '用户ID',
          business_definition: ''
        }
      ]
    });
  });

  it('shows a clear backend availability message when table request submit cannot reach the API', async () => {
    mockApi({ failTableRequestPost: true });
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    await user.type(screen.getByLabelText('库名'), 'ads');
    await user.type(screen.getByLabelText('表名'), 'demo_user');
    await user.type(screen.getByLabelText('字段名'), 'user_id');
    await user.selectOptions(screen.getByLabelText('字段类型'), 'BIGINT');
    await user.type(screen.getByLabelText('字段 comment'), '用户ID');
    await user.click(within(screen.getByLabelText('建表申请操作')).getByRole('button', { name: '提交申请' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('后端服务不可用');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Failed to fetch');
  });

  it('parses create table SQL into manual field rows', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    const fieldPanel = screen.getByLabelText('字段信息配置区');
    await user.click(within(fieldPanel).getByRole('button', { name: '建表 SQL' }));
    await user.type(
      within(fieldPanel).getByLabelText('建表 SQL'),
      "CREATE TABLE ads.demo_user (user_id BIGINT COMMENT '用户ID', user_name VARCHAR(64) COMMENT '用户名')"
    );
    await user.click(within(fieldPanel).getByRole('button', { name: '解析字段' }));

    expect(within(fieldPanel).getByRole('button', { name: '手动配置' })).toHaveClass('active');
    expect(screen.getAllByLabelText('字段名')[0]).toHaveValue('user_id');
    expect(screen.getAllByLabelText('字段类型')[1]).toHaveValue('VARCHAR(64)');
    expect(screen.getAllByLabelText('字段 comment')[1]).toHaveValue('用户名');
  });

  it('switches table request tabs to different content', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '建表申请' }));
    await user.click(screen.getByRole('button', { name: 'Excel 上传' }));
    expect(screen.getByLabelText('字段模板')).toBeInTheDocument();
    expect(screen.getByLabelText('建表申请操作')).toBeInTheDocument();
    expect(screen.queryByLabelText('源 MySQL 表')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'MySQL 表生成' }));
    expect(screen.getByLabelText('源 MySQL 表')).toBeInTheDocument();
    expect(within(screen.getByLabelText('建表申请操作')).getByRole('button', { name: '提交申请' })).toBeInTheDocument();
    expect(screen.queryByLabelText('字段模板')).not.toBeInTheDocument();
  });

  it('filters background jobs by name status and time range', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '后台任务' }));
    expect(screen.getByRole('button', { name: '任务记录' })).toHaveClass('active');
    expect(screen.getByPlaceholderText('任务名').closest('.search-control')).toBeInTheDocument();
    expect(screen.getByLabelText('任务执行状态')).toHaveClass('compact-filter-control');
    await user.type(screen.getByPlaceholderText('任务名'), '建表');
    await user.selectOptions(screen.getByLabelText('任务执行状态'), 'running');
    const timeRange = screen.getByLabelText('任务执行时间范围');
    expect(timeRange).toHaveClass('time-range-control');
    expect(screen.getByLabelText('开始时间')).toHaveAttribute('type', 'datetime-local');
    expect(screen.getByLabelText('结束时间')).toHaveAttribute('type', 'datetime-local');
    fireEvent.change(screen.getByLabelText('开始时间'), { target: { value: '2026-06-13T10:00' } });
    fireEvent.change(screen.getByLabelText('结束时间'), { target: { value: '2026-06-13T10:10' } });

    const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
    expect(headers).toEqual(['任务名', '任务类型', '触发来源', '任务执行状态', '提交人', '开始时间', '结束时间', '耗时']);

    expect(screen.getByRole('cell', { name: '建表执行' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Doris 元数据同步' })).not.toBeInTheDocument();
  });

  it('shows schedule configuration in background jobs module', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '后台任务' }));
    await user.click(screen.getByRole('button', { name: '定时任务配置' }));

    const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
    expect(headers).toEqual(['任务名称', '任务类型', '周期配置', '启用状态', '上次执行时间', '下次执行时间', '配置人', '操作']);
    expect(screen.getByRole('cell', { name: 'Doris 元数据同步' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '每 21600 秒' })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: '立即执行' })[0]);
    expect(await screen.findByRole('status')).toHaveTextContent('已投递任务 #99');
  });

  it('opens datasource search by default and navigates to connection detail', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '数据源配置' }));

    expect(screen.getByRole('heading', { level: 2, name: '数据源配置' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '数据源检索' })).toHaveClass('active');
    expect(screen.getByLabelText('连接类型检索')).toBeInTheDocument();
    expect(screen.getByLabelText('连接类型检索')).toHaveClass('compact-filter-control');
    expect(screen.getByPlaceholderText('搜索 IP / 连接名称').closest('.search-control')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('IP')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('连接名称')).not.toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('搜索 IP / 连接名称'), '10.20');
    expect(screen.getByRole('cell', { name: '10.20.1.15' })).toBeInTheDocument();

    await user.click(screen.getByRole('row', { name: '用户生产 MySQL MYSQL 10.20.1.15 李青' }));
    expect(screen.getByRole('heading', { level: 2, name: '用户生产 MySQL' })).toBeInTheDocument();
    expect(screen.getByText('连接详情')).toBeInTheDocument();
    expect(screen.getByLabelText('返回层')).toHaveClass('page-back-bar');
    expect(screen.getByLabelText('数据源详情内容').previousElementSibling).toHaveAttribute('aria-label', '返回层');
    expect(screen.getByLabelText('数据源详情内容')).toHaveClass('datasource-detail-view');
    expect(screen.getByLabelText('数据源详情内容')).not.toHaveClass('sub-panel');
    expect(screen.getByLabelText('数据源详情内容')).not.toHaveClass('datasource-detail-panel');
    expect(screen.getByRole('button', { name: '返回数据源检索' })).toBeInTheDocument();
    expect(screen.getByLabelText('详情连接名称')).toHaveValue('用户生产 MySQL');
    expect(screen.getByLabelText('详情连接类型')).toHaveValue('mysql');
    expect(screen.getByLabelText('详情主机地址')).toHaveValue('10.20.1.15');
    expect(screen.getByLabelText('详情端口')).toHaveValue('3306');
    expect(screen.getByLabelText('详情用户名')).toHaveValue('readonly_user');
    expect(screen.queryByLabelText('详情同步范围')).not.toBeInTheDocument();
    expect(screen.getByLabelText('数据源详情表单')).toHaveClass('single-column-form');
    expect(screen.getByLabelText('数据源详情表单')).toHaveClass('datasource-config-form');
    expect(screen.getByLabelText('数据源详情操作')).toHaveClass('module-bottom-actions');
    expect(screen.getByLabelText('数据源详情操作')).toHaveClass('left-actions');
    expect(within(screen.getByLabelText('数据源详情操作')).getByRole('button', { name: '保存配置' })).toBeInTheDocument();
    expect(within(screen.getByLabelText('数据源详情操作')).getByRole('button', { name: '测试连接' })).toBeInTheDocument();
  });

  it('configures one selected source type', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '数据源配置' }));

    await user.click(screen.getByRole('button', { name: '数据源配置表单' }));
    expect(screen.getByLabelText('数据源配置表单内容')).toHaveClass('single-column-form');
    expect(screen.getByLabelText('连接类型')).toBeInTheDocument();
    expect(screen.getByLabelText('MySQL 主机')).toBeInTheDocument();
    expect(screen.queryByLabelText('HiveServer2 地址')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('连接类型'), 'hive');
    expect(screen.getByLabelText('HiveServer2 地址')).toBeInTheDocument();
    expect(screen.getByLabelText('数据源配置操作')).toHaveClass('module-bottom-actions');
    expect(screen.getByLabelText('数据源配置操作')).toHaveClass('left-actions');
    expect(within(screen.getByLabelText('数据源配置操作')).getByRole('button', { name: '测试连接' })).toBeInTheDocument();
  });
});
