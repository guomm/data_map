import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloudServerOutlined,
  FileSearchOutlined,
  TeamOutlined,
  UploadOutlined
} from '@ant-design/icons';
import { Badge, Button, ConfigProvider, Descriptions, Empty, Input, Layout, Progress, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import './styles.css';

declare global {
  interface Window {
    __DATA_MAP_ROOT__?: ReactDOM.Root;
  }
}

type DataTable = {
  key: string;
  platform: 'Doris' | 'Hive';
  database: string;
  table: string;
  tableComment: string;
  businessDefinition: string;
  owner: string;
  storageLifecycleDays: number;
  hotDays: number;
  coldDays: number;
  externalUpdatedAt: string;
  syncedAt: string;
  createdAt: string;
  updatedAt: string;
};

type DataField = {
  key: string;
  fieldName: string;
  fieldType: string;
  comment: string;
  businessDefinition: string;
};

type Job = {
  key: string;
  name: string;
  type: string;
  triggerSource: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed';
  startedAt: string;
  finishedAt: string;
  duration: string;
  configuredBy: string;
};

type JobSchedule = {
  key: string;
  name: string;
  type: string;
  cadence: string;
  enabled: boolean;
  lastRunAt: string;
  nextRunAt: string;
  createdBy: string;
};

type DataSource = {
  key: string;
  name: string;
  type: 'mysql' | 'doris' | 'hive';
  ip: string;
  port: string;
  username: string;
  database: string;
  syncScope: string;
  owner: string;
};

type WorkspaceKey = 'tables' | 'tableDetail' | 'requests' | 'approval' | 'jobs' | 'sources' | 'permissions' | 'profile';
type NavWorkspaceKey = Exclude<WorkspaceKey, 'tableDetail' | 'profile'>;
type RequestMode = 'manual' | 'excel' | 'mysql';
type FieldConfigMode = 'sql' | 'manual';
type SourcePanelMode = 'search' | 'config';
type SourceType = DataSource['type'];
type RequestField = {
  id: number;
  fieldName: string;
  fieldType: string;
  comment: string;
  businessDefinition: string;
};

type ApiTable = {
  id: number;
  platform: string;
  database_name: string;
  table_name: string;
  table_comment: string;
  business_definition: string;
  owner_id: number | null;
  owner_name?: string | null;
  storage_lifecycle_days: number | null;
  hot_days: number | null;
  cold_days: number | null;
  external_updated_at?: string | null;
  synced_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type ApiField = {
  id: number;
  field_name: string;
  field_type: string;
  nullable: boolean;
  comment: string;
  business_definition: string;
};

type ApiJob = {
  id: number;
  job_type: string;
  job_name?: string | null;
  trigger_source?: string | null;
  status: Job['status'];
  started_at?: string | null;
  finished_at?: string | null;
  duration_ms?: number | null;
  updated_at?: string | null;
  created_at?: string | null;
  created_by?: string | null;
  locked_by?: string | null;
};

type ApiJobSchedule = {
  id: number;
  name: string;
  job_type: string;
  trigger_type: string;
  cron_expr?: string | null;
  interval_seconds?: number | null;
  enabled: boolean;
  last_run_at?: string | null;
  next_run_at?: string | null;
  created_by: string;
};

type ApiDataSource = {
  id: number;
  name: string;
  platform: SourceType;
  host: string;
  port: number;
  username: string;
  database_pattern: string;
  owner_name?: string | null;
};

type TableRequestSummary = {
  id: number;
  platform: string;
  database_name: string;
  table_name: string;
  table_comment?: string;
  applicant_id?: number;
  applicant_name?: string | null;
  created_at?: string | null;
  reviewed_at?: string | null;
  status: string;
  execution_status: string;
};

type CurrentUser = {
  id: number;
  username: string;
  display_name: string;
  role: 'user' | 'owner' | 'admin';
};

type UserPermission = {
  id: number;
  username: string;
  display_name: string;
  role: 'user' | 'admin';
};

type LineageNode = {
  id?: number;
  platform?: string;
  database_name?: string;
  table_name?: string;
};

type LineageGraph = {
  table_id: number;
  upstream: LineageNode[];
  downstream: LineageNode[];
};

const navItems: { key: NavWorkspaceKey; icon: React.ReactNode; label: string; adminOnly?: boolean }[] = [
  { key: 'tables' as const, icon: <FileSearchOutlined />, label: '表检索' },
  { key: 'requests' as const, icon: <UploadOutlined />, label: '建表申请' },
  { key: 'approval' as const, icon: <CheckCircleOutlined />, label: '审批中心' },
  { key: 'jobs' as const, icon: <ClockCircleOutlined />, label: '后台任务', adminOnly: true },
  { key: 'sources' as const, icon: <CloudServerOutlined />, label: '数据源配置' },
  { key: 'permissions' as const, icon: <TeamOutlined />, label: '权限配置', adminOnly: true }
];

const tableColumns: ColumnsType<DataTable> = [
  {
    title: '平台',
    dataIndex: 'platform',
    render: (value: DataTable['platform']) => <Tag color={value === 'Doris' ? 'geekblue' : 'green'}>{value}</Tag>
  },
  { title: '库名', dataIndex: 'database' },
  { title: '表名', dataIndex: 'table', render: value => <strong>{value}</strong> },
  { title: '负责人', dataIndex: 'owner' },
  { title: '最近同步时间', dataIndex: 'syncedAt' },
  { title: '存储周期', dataIndex: 'storageLifecycleDays', render: value => `${value} 天` },
  { title: '表 comment', dataIndex: 'tableComment' }
];

const jobColumns: ColumnsType<Job> = [
  { title: '任务名', dataIndex: 'name' },
  { title: '任务类型', dataIndex: 'type' },
  { title: '触发来源', dataIndex: 'triggerSource' },
  {
    title: '任务执行状态',
    dataIndex: 'status',
    render: (value: Job['status']) => {
      const status = value === 'succeeded' ? 'success' : value === 'failed' ? 'error' : value === 'running' ? 'processing' : 'default';
      return <Badge status={status} text={value} />;
    }
  },
  { title: '提交人', dataIndex: 'configuredBy' },
  { title: '开始时间', dataIndex: 'startedAt' },
  { title: '结束时间', dataIndex: 'finishedAt' },
  { title: '耗时', dataIndex: 'duration' }
];

function buildScheduleColumns(onRunNow: (schedule: JobSchedule) => void): ColumnsType<JobSchedule> {
  return [
    { title: '任务名称', dataIndex: 'name' },
    { title: '任务类型', dataIndex: 'type' },
    { title: '周期配置', dataIndex: 'cadence' },
    { title: '启用状态', dataIndex: 'enabled', render: value => <Tag color={value ? 'green' : 'default'}>{value ? '启用' : '停用'}</Tag> },
    { title: '上次执行时间', dataIndex: 'lastRunAt' },
    { title: '下次执行时间', dataIndex: 'nextRunAt' },
    { title: '配置人', dataIndex: 'createdBy' },
    { title: '操作', dataIndex: 'key', render: (_value, schedule) => <Button size="small" onClick={() => onRunNow(schedule)}>立即执行</Button> }
  ];
}

const fieldColumns: ColumnsType<DataField> = [
  { title: '字段名', dataIndex: 'fieldName' },
  { title: '字段类型', dataIndex: 'fieldType' },
  { title: '字段 comment', dataIndex: 'comment' },
  { title: '字段口径', dataIndex: 'businessDefinition' }
];

export function App() {
  const [currentUser, setCurrentUser] = React.useState<CurrentUser | null>(() => readStoredCurrentUser());
  const [activeWorkspace, setActiveWorkspace] = React.useState<WorkspaceKey>('tables');
  const [tables, setTables] = React.useState<DataTable[]>([]);
  const [tableFields, setTableFields] = React.useState<Record<string, DataField[]>>({});
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [jobSchedules, setJobSchedules] = React.useState<JobSchedule[]>([]);
  const [dataSources, setDataSources] = React.useState<DataSource[]>([]);
  const [tableRequests, setTableRequests] = React.useState<TableRequestSummary[]>([]);
  const [users, setUsers] = React.useState<UserPermission[]>([]);
  const [loadError, setLoadError] = React.useState('');
  const [selectedTableKey, setSelectedTableKey] = React.useState<string | null>(null);
  const [searchText, setSearchText] = React.useState('');
  const [platformFilter, setPlatformFilter] = React.useState('all');
  const [ownerFilter, setOwnerFilter] = React.useState('all');
  const [requestMode, setRequestMode] = React.useState<RequestMode>('manual');

  React.useEffect(() => {
    if (!currentUser) {
      return;
    }
    const signedInUser = currentUser;
    let cancelled = false;

    async function loadWorkspaceData() {
      try {
        const [apiTables, apiJobs, apiSchedules, apiSources, apiRequests, apiUsers] = await Promise.all([
          fetchJson<ApiTable[]>('/tables'),
          signedInUser.role === 'admin' ? fetchJson<ApiJob[]>('/background-jobs') : Promise.resolve([]),
          signedInUser.role === 'admin' ? fetchJson<ApiJobSchedule[]>('/job-schedules') : Promise.resolve([]),
          fetchJson<ApiDataSource[]>('/data-sources'),
          fetchJson<TableRequestSummary[]>('/table-requests'),
          fetchJson<UserPermission[]>('/auth/users')
        ]);
        const fieldEntries = await Promise.all(
          apiTables.map(async table => [
            String(table.id),
            (await fetchJson<ApiField[]>(`/tables/${table.id}/fields`)).map(field => mapField(table.id, field))
          ] as const)
        );

        if (cancelled) {
          return;
        }

        const mappedTables = apiTables.map(mapTable);
        setTables(mappedTables);
        setTableFields(Object.fromEntries(fieldEntries));
        setJobs(apiJobs.map(mapJob));
        setJobSchedules(apiSchedules.map(mapJobSchedule));
        setDataSources(apiSources.map(mapDataSource));
        setTableRequests(apiRequests);
        setUsers(apiUsers);
        setSelectedTableKey(current => current ?? mappedTables[0]?.key ?? null);
        setLoadError('');
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : '后端数据加载失败');
        }
      }
    }

    void loadWorkspaceData();

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  React.useEffect(() => {
    if (!currentUser || activeWorkspace !== 'approval') {
      return;
    }
    let cancelled = false;
    const refreshRequests = async () => {
      try {
        const refreshed = await fetchJson<TableRequestSummary[]>('/table-requests');
        if (!cancelled) {
          setTableRequests(refreshed);
        }
      } catch {
        // Keep the currently displayed approval records when a background refresh fails.
      }
    };
    const intervalId = window.setInterval(refreshRequests, 5000);
    void refreshRequests();
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeWorkspace, currentUser]);

  const handleLogin = (user: CurrentUser) => {
    setCurrentUser(user);
    window.localStorage.setItem('data-map-current-user', JSON.stringify(user));
  };

  const handleLogout = () => {
    window.localStorage.removeItem('data-map-current-user');
    document.cookie.split(';').forEach(cookie => {
      const name = cookie.split('=')[0].trim();
      if (name) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      }
    });
    setCurrentUser(null);
  };

  const filteredTables = React.useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return tables.filter(table => {
      const fields = tableFields[table.key] ?? [];
      const matchKeyword =
        !keyword ||
        [table.table, table.owner, ...fields.map(field => field.fieldName)].some(value =>
          value.toLowerCase().includes(keyword)
        );
      const matchPlatform = platformFilter === 'all' || table.platform.toLowerCase() === platformFilter;
      const matchOwner = ownerFilter === 'all' || table.owner === ownerFilter;
      return matchKeyword && matchPlatform && matchOwner;
    });
  }, [ownerFilter, platformFilter, searchText, tableFields, tables]);

  const selectedTable =
    tables.find(table => table.key === selectedTableKey) ?? tables[0] ?? null;
  const visibleSelectedTable = filteredTables.find(table => table.key === selectedTableKey) ?? filteredTables[0];
  const allFields = Object.values(tableFields).flat();
  const fieldCoverage = allFields.length === 0
    ? 0
    : Math.round((allFields.filter(field => field.businessDefinition.trim()).length / allFields.length) * 100);
  const todayJobCount = jobs.length;
  const pendingApprovalCount = tableRequests.filter(request => request.status === 'submitted').length;
  const visibleNavItems = navItems.filter(item => !item.adminOnly || currentUser?.role === 'admin');

  if (!currentUser) {
    return (
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#2454a6',
            borderRadius: 6,
            fontFamily: 'Avenir Next, PingFang SC, Microsoft YaHei, sans-serif'
          }
        }}
      >
        <LoginPage onLogin={handleLogin} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#2454a6',
          borderRadius: 6,
          fontFamily: 'Avenir Next, PingFang SC, Microsoft YaHei, sans-serif'
        }
      }}
    >
      <Layout className="app-shell content-fields-readable input-descriptions-readable">
        <Layout.Sider className="sider" width={236}>
          <div className="brand">
            <LogoMark />
            <span>数据地图</span>
          </div>
          <nav className="side-nav" aria-label="主导航">
            {visibleNavItems.map(item => (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                className={item.key === activeNavKey(activeWorkspace) ? 'side-nav-item active' : 'side-nav-item'}
                onClick={() => setActiveWorkspace(item.key)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </Layout.Sider>
        <Layout className="main">
          <header className="topbar">
            <div>
              <h1>{activeWorkspace === 'tableDetail' && selectedTable ? `${selectedTable.database}.${selectedTable.table}` : workspaceTitle(activeWorkspace)}</h1>
              <p>{workspaceSubtitle(activeWorkspace)}</p>
            </div>
            <div className="topbar-actions">
              <UserMenu
                currentUser={currentUser}
                onProfile={() => setActiveWorkspace('profile')}
                onLogout={handleLogout}
              />
            </div>
          </header>

          {activeWorkspace === 'tables' ? (
            <>
              {loadError && <div className="load-error">{loadError}</div>}
              <section className="metrics">
                <button className="metric metric-button" onClick={() => setActiveWorkspace('tables')}>
                  <span>收录表</span>
                  <strong>{tables.length}</strong>
                </button>
                <button className="metric metric-button" onClick={() => setActiveWorkspace('tables')}>
                  <span>字段口径覆盖</span>
                  <strong>{fieldCoverage}%</strong>
                  <Progress percent={fieldCoverage} showInfo={false} />
                </button>
                <button className="metric metric-button" onClick={() => setActiveWorkspace('approval')}>
                  <span>待审批</span>
                  <strong>{pendingApprovalCount}</strong>
                </button>
                {currentUser.role === 'admin' && (
                  <button className="metric metric-button" onClick={() => setActiveWorkspace('jobs')}>
                    <span>今日任务</span>
                    <strong>{todayJobCount}</strong>
                  </button>
                )}
              </section>

              <section className="toolbar table-filter-toolbar" aria-label="表检索筛选">
                <div className="search-field-combo table-search" aria-label="表检索搜索框">
                  <Input
                    className="search-control search-field-input content-field-control"
                    placeholder="搜索表名、字段名、负责人"
                    allowClear
                    value={searchText}
                    onChange={event => setSearchText(event.target.value)}
                  />
                  <Button className="search-field-button" aria-label="搜索表" type="primary">
                    搜索
                  </Button>
                </div>
                <label className="filter-select compact-filter-select">
                  <select className="compact-filter-control" aria-label="平台筛选" value={platformFilter} onChange={event => setPlatformFilter(event.target.value)}>
                    <option value="all">全部平台</option>
                    <option value="doris">Doris</option>
                    <option value="hive">Hive</option>
                  </select>
                </label>
                <label className="filter-select compact-filter-select">
                  <select className="compact-filter-control" aria-label="负责人筛选" value={ownerFilter} onChange={event => setOwnerFilter(event.target.value)}>
                    <option value="all">全部负责人</option>
                    {[...new Set(tables.map(table => table.owner))].map(owner => (
                      <option key={owner} value={owner}>{owner}</option>
                    ))}
                  </select>
                </label>
              </section>

              <div>
                <section className="panel content-field-surface" aria-label="数据表模块">
                  <div className="panel-title">数据表</div>
                  <Table
                    columns={tableColumns}
                    dataSource={filteredTables}
                    pagination={false}
                    rowClassName={row => (visibleSelectedTable && row.key === visibleSelectedTable.key ? 'selected-row' : 'clickable-row')}
                    locale={{ emptyText: <Empty description="没有匹配的数据表" /> }}
                    onRow={record => ({
                      onClick: () => {
                        setSelectedTableKey(record.key);
                        setActiveWorkspace('tableDetail');
                      }
                    })}
                  />
                </section>
              </div>
            </>
          ) : activeWorkspace === 'tableDetail' ? (
            selectedTable ? (
              <TableDetailPage table={selectedTable} fields={tableFields[selectedTable.key] ?? []} onBack={() => setActiveWorkspace('tables')} />
            ) : (
              <section className="panel"><Empty description="没有可展示的数据表" /></section>
            )
          ) : activeWorkspace === 'profile' ? (
            <ProfilePage currentUser={currentUser} />
          ) : (
            <WorkspacePanel
              workspace={activeWorkspace}
              requestMode={requestMode}
              onRequestModeChange={setRequestMode}
              jobs={jobs}
              jobSchedules={jobSchedules}
              dataSources={dataSources}
              tableRequests={tableRequests}
              currentUser={currentUser}
              onTableRequestChange={changed => {
                setTableRequests(requests => requests.map(request => (request.id === changed.id ? changed : request)));
              }}
              users={users}
              onUserPermissionChange={changed => {
                setUsers(currentUsers => currentUsers.map(user => (user.id === changed.id ? changed : user)));
              }}
            />
          )}
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

function activeNavKey(workspace: WorkspaceKey): NavWorkspaceKey {
  return workspace === 'tableDetail' || workspace === 'profile' ? 'tables' : workspace;
}

function workspaceTitle(workspace: WorkspaceKey): string {
  const titles: Record<WorkspaceKey, string> = {
    tables: '数据资产工作台',
    tableDetail: '表详情',
    requests: '建表申请',
    approval: '审批中心',
    jobs: '后台任务',
    sources: '数据源配置',
    permissions: '权限配置',
    profile: '个人信息'
  };
  return titles[workspace];
}

function workspaceSubtitle(workspace: WorkspaceKey): string {
  const subtitles: Record<WorkspaceKey, string> = {
    tables: 'Doris / Hive 元数据检索、治理口径、审批建表和血缘维护',
    tableDetail: '查看表信息、字段口径和表级血缘关系',
    requests: '从 Excel 模板或 MySQL 表结构生成建表申请，提交后进入管理员审批',
    approval: '集中处理待审批建表申请，查看 DDL、意见和执行状态',
    jobs: '查看 MySQL background_jobs 队列的领取、重试和失败信息',
    sources: '管理 Doris、Hive、MySQL 连接和同步范围',
    permissions: '配置角色可见页面和操作范围',
    profile: '查看当前账号信息并维护登录密码'
  };
  return subtitles[workspace];
}

function LogoMark() {
  return (
    <span className="logo-mark" aria-label="数据地图 logo" role="img">
      <span className="logo-mark-grid" />
      <span className="logo-mark-route" />
    </span>
  );
}

function UserMenu({
  currentUser,
  onProfile,
  onLogout
}: {
  currentUser: CurrentUser;
  onProfile: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="user-menu" onMouseEnter={() => setOpen(true)}>
      <button
        className="welcome-user"
        type="button"
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(value => !value)}
      >
        欢迎您，{currentUser.username}
      </button>
      {open && (
        <div className="user-menu-panel">
          <button type="button" onClick={onProfile}>个人信息</button>
          <button type="button" onClick={onLogout}>退出登录</button>
        </div>
      )}
    </div>
  );
}

function WorkspacePanel({
  workspace,
  requestMode,
  onRequestModeChange,
  jobs,
  jobSchedules,
  dataSources,
  tableRequests,
  currentUser,
  onTableRequestChange,
  users,
  onUserPermissionChange
}: {
  workspace: WorkspaceKey;
  requestMode: RequestMode;
  onRequestModeChange: (mode: RequestMode) => void;
  jobs: Job[];
  jobSchedules: JobSchedule[];
  dataSources: DataSource[];
  tableRequests: TableRequestSummary[];
  currentUser: CurrentUser;
  onTableRequestChange: (request: TableRequestSummary) => void;
  users: UserPermission[];
  onUserPermissionChange: (user: UserPermission) => void;
}) {
  if (workspace === 'requests') {
    return (
      <section className="panel workspace-panel">
        <h2>建表申请</h2>
        <div className="mode-switch" aria-label="建表方式">
          <button className={requestMode === 'manual' ? 'mode-button active' : 'mode-button'} onClick={() => onRequestModeChange('manual')}>
            手动配置
          </button>
          <button className={requestMode === 'excel' ? 'mode-button active' : 'mode-button'} onClick={() => onRequestModeChange('excel')}>
            Excel 上传
          </button>
          <button className={requestMode === 'mysql' ? 'mode-button active' : 'mode-button'} onClick={() => onRequestModeChange('mysql')}>
            MySQL 表生成
          </button>
        </div>
        {requestMode === 'manual' && <ManualTableRequestForm currentUser={currentUser} />}
        {requestMode === 'excel' && <ExcelTableRequestForm />}
        {requestMode === 'mysql' && <MysqlTableRequestForm />}
      </section>
    );
  }

  if (workspace === 'jobs') {
    return <JobsPanel jobs={jobs} schedules={jobSchedules} currentUser={currentUser} />;
  }

  if (workspace === 'sources') {
    return <DataSourcePanel dataSources={dataSources} />;
  }

  if (workspace === 'approval') {
    return <ApprovalPanel tableRequests={tableRequests} currentUser={currentUser} onTableRequestChange={onTableRequestChange} />;
  }

  if (workspace === 'permissions') {
    return <PermissionsPanel users={users} onUserPermissionChange={onUserPermissionChange} />;
  }

  return (
    <section className="panel workspace-panel">
      <h2>{workspaceTitle(workspace)}</h2>
      <p className="placeholder-copy">{workspaceSubtitle(workspace)}</p>
      <Button type="primary">创建配置</Button>
    </section>
  );
}

function LoginPage({ onLogin }: { onLogin: (user: CurrentUser) => void }) {
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [errors, setErrors] = React.useState<string[]>([]);
  const [submitting, setSubmitting] = React.useState(false);

  const submitLogin = async () => {
    const nextErrors: string[] = [];
    if (!username.trim()) {
      nextErrors.push('用户名不能为空');
    }
    if (!password.trim()) {
      nextErrors.push('密码不能为空');
    }
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const user = await postJson<CurrentUser>('/auth/login', {
        username: username.trim(),
        password
      });
      onLogin(user);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : '登录失败']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div className="login-brand">
          <LogoMark />
        </div>
        <h1>数据地图</h1>
        <div className="login-form">
          <label>
            <span>用户名</span>
            <Input aria-label="用户名" placeholder="admin" value={username} onChange={event => setUsername(event.target.value)} />
          </label>
          <label>
            <span>密码</span>
            <Input.Password aria-label="密码" placeholder="admin123" value={password} onChange={event => setPassword(event.target.value)} onPressEnter={submitLogin} />
          </label>
        </div>
        {errors.length > 0 && (
          <div className="form-alert" role="alert">
            {errors.map(error => (
              <div key={error}>{error}</div>
            ))}
          </div>
        )}
        <div className="login-actions">
          <Button aria-label="登录" type="primary" loading={submitting} onClick={submitLogin}>登录</Button>
        </div>
      </section>
    </main>
  );
}

function ProfilePage({ currentUser }: { currentUser: CurrentUser }) {
  const [oldPassword, setOldPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [errors, setErrors] = React.useState<string[]>([]);
  const [message, setMessage] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const submitPassword = async () => {
    const nextErrors: string[] = [];
    if (!oldPassword.trim()) {
      nextErrors.push('原密码不能为空');
    }
    if (newPassword.length < 8) {
      nextErrors.push('新密码至少 8 位');
    }
    if (newPassword !== confirmPassword) {
      nextErrors.push('两次输入的新密码不一致');
    }
    setErrors(nextErrors);
    setMessage('');
    if (nextErrors.length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await postJson('/auth/change-password', {
        user_id: currentUser.id,
        old_password: oldPassword,
        new_password: newPassword
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('密码已更新');
    } catch (error) {
      setErrors([error instanceof Error ? error.message : '密码修改失败']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel workspace-panel profile-panel">
      <h2>个人信息</h2>
      <div className="profile-summary" aria-label="当前账号信息">
        <div>
          <span>账号</span>
          <strong>{currentUser.username}</strong>
        </div>
        <div>
          <span>姓名</span>
          <strong>{currentUser.display_name}</strong>
        </div>
        <div>
          <span>角色</span>
          <strong>{currentUser.role === 'admin' ? '管理员' : '普通用户'}</strong>
        </div>
      </div>
      <div className="single-column-form datasource-config-form profile-password-form" aria-label="修改密码表单">
        <label>
          <span>原密码</span>
          <Input.Password aria-label="原密码" value={oldPassword} onChange={event => setOldPassword(event.target.value)} />
        </label>
        <label>
          <span>新密码</span>
          <Input.Password aria-label="新密码" value={newPassword} onChange={event => setNewPassword(event.target.value)} />
        </label>
        <label>
          <span>确认新密码</span>
          <Input.Password aria-label="确认新密码" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
        </label>
      </div>
      {errors.length > 0 && (
        <div className="form-alert" role="alert">
          {errors.map(error => (
            <div key={error}>{error}</div>
          ))}
        </div>
      )}
      {message && <div className="form-success">{message}</div>}
      <div className="form-actions module-bottom-actions left-actions">
        <Button type="primary" loading={submitting} onClick={submitPassword}>保存密码</Button>
      </div>
    </section>
  );
}

function TableDetailPage({ table, fields, onBack }: { table: DataTable; fields: DataField[]; onBack: () => void }) {
  const [lineageDepth, setLineageDepth] = React.useState('1');
  const [lineage, setLineage] = React.useState<LineageGraph>({ table_id: Number(table.key), upstream: [], downstream: [] });

  React.useEffect(() => {
    let cancelled = false;

    async function loadLineage() {
      const graph = await fetchJson<LineageGraph>(`/lineage/tables/${table.key}`);
      if (!cancelled) {
        setLineage(graph);
      }
    }

    void loadLineage();

    return () => {
      cancelled = true;
    };
  }, [table.key]);

  return (
    <div className="detail-page">
      <PageBackBar label="返回表检索" onBack={onBack} />
      <section className="panel detail-header">
        <div>
          <h2>{table.database}.{table.table}</h2>
          <p>{table.businessDefinition}</p>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">表信息</div>
        <div className="metadata-info-grid" aria-label="表元信息">
          <InfoItem label="ID" value={table.key} />
          <InfoItem label="平台" value={table.platform} />
          <InfoItem label="库名" value={table.database} />
          <InfoItem label="表名" value={table.table} />
          <InfoItem label="负责人" value={table.owner} />
          <InfoItem label="存储周期" value={`${table.storageLifecycleDays} 天`} />
          <InfoItem label="热数据天数" value={`${table.hotDays} 天`} />
          <InfoItem label="冷数据天数" value={`${table.coldDays} 天`} />
          <InfoItem label="外部更新时间" value={table.externalUpdatedAt} />
          <InfoItem label="最近同步时间" value={table.syncedAt} />
          <InfoItem label="创建时间" value={table.createdAt} />
          <InfoItem label="更新时间" value={table.updatedAt} />
          <InfoItem label="表 comment" value={table.tableComment} wide />
          <InfoItem label="表口径" value={table.businessDefinition} wide />
        </div>
      </section>
      <section className="panel">
        <div className="panel-title">字段信息</div>
        <Table columns={fieldColumns} dataSource={fields} pagination={false} />
      </section>
      <section className="panel">
        <div className="panel-title">血缘信息</div>
        <div className="lineage-toolbar">
          <label>
            <span>血缘层级</span>
            <select aria-label="血缘层级" value={lineageDepth} onChange={event => setLineageDepth(event.target.value)}>
              {[1, 2, 3, 4, 5].map(depth => (
                <option key={depth} value={String(depth)}>上下 {depth} 级</option>
              ))}
            </select>
          </label>
          <button className="mode-button" onClick={() => setLineageDepth('5')}>上游 5 级</button>
          <button className="mode-button" onClick={() => setLineageDepth('5')}>下游 5 级</button>
        </div>
        <LineagePreview tableName={`${table.database}.${table.table}`} depth={Number(lineageDepth)} lineage={lineage} />
      </section>
    </div>
  );
}

function InfoItem({ label, value, wide = false }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'metadata-info-item metadata-info-item-wide' : 'metadata-info-item'}>
      <span className="metadata-info-label metadata-info-label-readable">{label}</span>
      <span className="metadata-info-value metadata-info-value-readable">{value}</span>
    </div>
  );
}

function ManualTableRequestForm({ currentUser }: { currentUser: CurrentUser }) {
  const [fieldConfigMode, setFieldConfigMode] = React.useState<FieldConfigMode>('manual');
  const [sqlText, setSqlText] = React.useState('');
  const [fieldRows, setFieldRows] = React.useState<RequestField[]>([emptyRequestField(0)]);
  const [tableForm, setTableForm] = React.useState({
    platform: 'doris',
    databaseName: '',
    tableName: '',
    tableComment: ''
  });
  const [submitErrors, setSubmitErrors] = React.useState<string[]>([]);
  const [submitMessage, setSubmitMessage] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const updateField = (id: number, patch: Partial<RequestField>) => {
    setFieldRows(rows => rows.map(row => (row.id === id ? { ...row, ...patch } : row)));
  };

  const parseSqlToFields = () => {
    const parsedFields = parseCreateTableFields(sqlText);
    if (parsedFields.length > 0) {
      setFieldRows(parsedFields);
    }
    setFieldConfigMode('manual');
  };

  const submitRequest = async () => {
    const errors = validateManualTableRequest(tableForm, fieldRows);
    setSubmitErrors(errors);
    setSubmitMessage('');
    if (errors.length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await postJson('/table-requests', {
        platform: tableForm.platform,
        database_name: tableForm.databaseName.trim(),
        table_name: tableForm.tableName.trim(),
        table_comment: tableForm.tableComment.trim(),
        applicant_id: currentUser.id,
        fields: fieldRows.map(row => ({
          field_name: row.fieldName.trim(),
          field_type: row.fieldType.trim(),
          nullable: true,
          comment: row.comment.trim(),
          business_definition: row.businessDefinition.trim()
        }))
      });
      setSubmitMessage('建表申请已提交');
    } catch (error) {
      setSubmitErrors([error instanceof Error ? error.message : '提交失败']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stacked-sections">
      <section className="sub-panel">
        <h3>表基础信息配置</h3>
        <div className="form-grid">
          <label>
            <span>目标平台</span>
            <select
              aria-label="目标平台"
              value={tableForm.platform}
              onChange={event => {
                const nextPlatform = event.target.value;
                setTableForm(current => ({ ...current, platform: nextPlatform }));
                setFieldRows(rows => rows.map(row => (
                  fieldTypeOptions(nextPlatform).includes(row.fieldType) ? row : { ...row, fieldType: '' }
                )));
              }}
            >
              <option value="doris">Doris</option>
              <option value="hive">Hive</option>
            </select>
          </label>
          <label>
            <span>库名</span>
            <input aria-label="库名" placeholder="ads" value={tableForm.databaseName} onChange={event => setTableForm(current => ({ ...current, databaseName: event.target.value }))} />
          </label>
          <label>
            <span>表名</span>
            <input aria-label="表名" placeholder="user_profile" value={tableForm.tableName} onChange={event => setTableForm(current => ({ ...current, tableName: event.target.value }))} />
          </label>
          <label>
            <span>表口径</span>
            <textarea aria-label="表口径" placeholder="描述表的业务范围、统计口径和使用场景" value={tableForm.tableComment} onChange={event => setTableForm(current => ({ ...current, tableComment: event.target.value }))} />
          </label>
        </div>
      </section>
      <section className="sub-panel" aria-label="字段信息配置区">
        <div className="sub-panel-title">
          <h3>字段信息配置</h3>
          {fieldConfigMode === 'manual' && (
            <button aria-label="添加字段" className="icon-command" onClick={() => setFieldRows(rows => [...rows, emptyRequestField(nextFieldId(rows))])} type="button">+ 添加字段</button>
          )}
        </div>
        <div className="mode-switch compact-tabs" aria-label="字段配置方式">
          <button className={fieldConfigMode === 'sql' ? 'mode-button active' : 'mode-button'} onClick={() => setFieldConfigMode('sql')} type="button">
            建表 SQL
          </button>
          <button className={fieldConfigMode === 'manual' ? 'mode-button active' : 'mode-button'} onClick={() => setFieldConfigMode('manual')} type="button">
            手动配置
          </button>
        </div>
        {fieldConfigMode === 'sql' ? (
          <div className="form-grid sql-config-grid">
            <label>
              <span>建表 SQL</span>
              <textarea
                aria-label="建表 SQL"
                value={sqlText}
                onChange={event => setSqlText(event.target.value)}
                placeholder="CREATE TABLE ads.user_profile (user_id BIGINT COMMENT '用户ID')"
              />
            </label>
            <div className="form-actions">
              <Button onClick={parseSqlToFields}>解析字段</Button>
            </div>
          </div>
        ) : (
          fieldRows.map(row => (
            <div className="field-row form-grid" key={row.id}>
              <label>
                <span>字段名</span>
                <input aria-label="字段名" placeholder="user_id" value={row.fieldName} onChange={event => updateField(row.id, { fieldName: event.target.value })} />
              </label>
              <label>
                <span>字段类型</span>
                <select className="field-type-control" aria-label="字段类型" value={row.fieldType} onChange={event => updateField(row.id, { fieldType: event.target.value })}>
                  <option value="">选择字段类型</option>
                  {fieldTypeOptions(tableForm.platform).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>字段 comment</span>
                <input aria-label="字段 comment" placeholder="用户ID" value={row.comment} onChange={event => updateField(row.id, { comment: event.target.value })} />
              </label>
              <label>
                <span>字段口径</span>
                <input aria-label="字段口径" className="compact-field-control" placeholder="字段具体含义和计算方式" value={row.businessDefinition} onChange={event => updateField(row.id, { businessDefinition: event.target.value })} />
              </label>
            </div>
          ))
        )}
      </section>
      {submitErrors.length > 0 && (
        <div className="form-alert" role="alert">
          {submitErrors.map(error => (
            <div key={error}>{error}</div>
          ))}
        </div>
      )}
      {submitMessage && <div className="form-success">{submitMessage}</div>}
      <TableRequestSubmitActions onSubmit={submitRequest} submitting={submitting} />
    </div>
  );
}

function validateManualTableRequest(
  tableForm: { platform: string; databaseName: string; tableName: string; tableComment: string },
  fieldRows: RequestField[]
): string[] {
  const errors: string[] = [];
  if (!tableForm.platform.trim()) {
    errors.push('目标平台不能为空');
  }
  if (!tableForm.databaseName.trim()) {
    errors.push('库名不能为空');
  }
  if (!tableForm.tableName.trim()) {
    errors.push('表名不能为空');
  }
  fieldRows.forEach((row, index) => {
    const prefix = fieldRows.length > 1 ? `第 ${index + 1} 个字段` : '字段';
    if (!row.fieldName.trim()) {
      errors.push(`${prefix}名不能为空`);
    }
    if (!row.fieldType.trim()) {
      errors.push(`${prefix}类型不能为空`);
    }
    if (!row.comment.trim()) {
      errors.push(`${prefix} comment 不能为空`);
    }
  });
  return errors;
}

function fieldTypeOptions(platform: string): string[] {
  if (platform === 'hive') {
    return ['BIGINT', 'INT', 'STRING', 'DECIMAL(18,2)', 'DATE', 'BOOLEAN'];
  }
  return ['BIGINT', 'INT', 'VARCHAR(64)', 'VARCHAR(255)', 'TEXT', 'BOOL', 'DECIMAL(18,2)', 'DATE', 'DATETIME'];
}

function emptyRequestField(id: number): RequestField {
  return {
    id,
    fieldName: '',
    fieldType: '',
    comment: '',
    businessDefinition: ''
  };
}

function nextFieldId(rows: RequestField[]): number {
  return rows.reduce((maxId, row) => Math.max(maxId, row.id), 0) + 1;
}

function parseCreateTableFields(sql: string): RequestField[] {
  const body = sql.match(/\(([\s\S]*)\)/)?.[1] ?? '';
  return splitSqlColumns(body)
    .map((line, index) => {
      const normalized = line.trim().replace(/,$/, '');
      const match = normalized.match(/^`?([a-zA-Z_][\w]*)`?\s+([a-zA-Z]+(?:\s*\([^)]*\))?)(?:\s+COMMENT\s+'([^']*)')?/i);
      if (!match) {
        return null;
      }
      return {
        id: index,
        fieldName: match[1],
        fieldType: match[2].replace(/\s+/g, ''),
        comment: match[3] ?? '',
        businessDefinition: match[3] ?? ''
      };
    })
    .filter((field): field is RequestField => Boolean(field));
}

function splitSqlColumns(body: string): string[] {
  const columns: string[] = [];
  let current = '';
  let depth = 0;
  let inQuote = false;

  for (const char of body) {
    if (char === "'") {
      inQuote = !inQuote;
    } else if (!inQuote && char === '(') {
      depth += 1;
    } else if (!inQuote && char === ')') {
      depth = Math.max(0, depth - 1);
    }

    if (!inQuote && depth === 0 && char === ',') {
      columns.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  if (current.trim()) {
    columns.push(current);
  }

  return columns;
}

function ExcelTableRequestForm() {
  return (
    <div className="stacked-sections">
      <div className="form-grid">
        <label>
          <span>字段模板</span>
          <input aria-label="字段模板" type="file" />
        </label>
        <label>
          <span>目标平台</span>
          <select aria-label="Excel 目标平台">
            <option>Doris</option>
            <option>Hive</option>
          </select>
        </label>
        <p className="placeholder-copy">上传模板后校验字段名、字段类型、comment 和字段口径。</p>
      </div>
      <TableRequestSubmitActions />
    </div>
  );
}

function MysqlTableRequestForm() {
  return (
    <div className="stacked-sections">
      <div className="form-grid">
        <label>
          <span>源 MySQL 表</span>
          <input aria-label="源 MySQL 表" placeholder="source_db.source_table" />
        </label>
        <label>
          <span>目标平台</span>
          <select aria-label="MySQL 目标平台">
            <option>Doris</option>
            <option>Hive</option>
          </select>
        </label>
        <p className="placeholder-copy">选择数据源并读取源表字段，生成建表申请字段清单。</p>
      </div>
      <TableRequestSubmitActions />
    </div>
  );
}

function TableRequestSubmitActions({ onSubmit, submitting = false }: { onSubmit?: () => void; submitting?: boolean }) {
  return (
    <div className="form-actions module-bottom-actions left-actions request-submit-actions" aria-label="建表申请操作">
      <Button type="primary" loading={submitting} onClick={onSubmit}>提交申请</Button>
    </div>
  );
}

function ApprovalPanel({
  tableRequests,
  currentUser,
  onTableRequestChange
}: {
  tableRequests: TableRequestSummary[];
  currentUser: CurrentUser;
  onTableRequestChange: (request: TableRequestSummary) => void;
}) {
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');
  const [submittingId, setSubmittingId] = React.useState<number | null>(null);
  const [applicantFilter, setApplicantFilter] = React.useState('');
  const isAdmin = currentUser.role === 'admin';
  const filteredRequests = React.useMemo(() => {
    const keyword = applicantFilter.trim().toLowerCase();
    if (!keyword) {
      return tableRequests;
    }
    return tableRequests.filter(request => (request.applicant_name || `用户 ${request.applicant_id ?? '-'}`).toLowerCase().includes(keyword));
  }, [applicantFilter, tableRequests]);

  const submitApproval = async (requestId: number, action: 'approve' | 'reject') => {
    setMessage('');
    setError('');
    setSubmittingId(requestId);
    try {
      const changed = await postJson<TableRequestSummary>(`/table-requests/${requestId}/${action}`, {
        approver_id: currentUser.id,
        comment: action === 'approve' ? '管理员审批通过' : '管理员驳回'
      });
      onTableRequestChange(changed);
      setMessage(action === 'approve' ? '审批已通过' : '审批已驳回');
    } catch (approvalError) {
      setError(approvalError instanceof Error ? approvalError.message : '审批操作失败');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section className="panel workspace-panel">
      <h2>审批中心</h2>
      {!isAdmin && <div className="permission-note">普通用户仅可查看申请记录，审批操作需管理员处理。</div>}
      <div className="toolbar approval-toolbar">
        <Input
          className="search-control"
          placeholder="提交用户"
          value={applicantFilter}
          onChange={event => setApplicantFilter(event.target.value)}
        />
      </div>
      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-alert" role="alert">{error}</div>}
      <Table
        columns={[
          { title: '申请ID', dataIndex: 'id' },
          { title: '提交用户', dataIndex: 'applicant_name', render: (_: unknown, record: TableRequestSummary) => record.applicant_name || `用户 ${record.applicant_id ?? '-'}` },
          { title: '提交时间', dataIndex: 'created_at', render: (value: string | null | undefined) => formatBackendDateTime(value) },
          { title: '审批时间', dataIndex: 'reviewed_at', render: (value: string | null | undefined) => formatBackendDateTime(value) },
          { title: '目标平台', dataIndex: 'platform' },
          { title: '库名', dataIndex: 'database_name' },
          { title: '表名', dataIndex: 'table_name' },
          { title: '表 comment', dataIndex: 'table_comment', render: (value: string | undefined) => value || '-' },
          { title: '审核状态', dataIndex: 'status' },
          { title: '执行状态', dataIndex: 'execution_status' },
          ...(isAdmin ? [{
            title: '操作',
            dataIndex: 'action',
            render: (_: unknown, record: TableRequestSummary) => (
              <div className="table-actions">
                <Button
                  type="primary"
                  size="small"
                  loading={submittingId === record.id}
                  disabled={record.status !== 'submitted'}
                  onClick={() => submitApproval(record.id, 'approve')}
                >
                  审批通过
                </Button>
                <Button
                  size="small"
                  disabled={record.status !== 'submitted' || submittingId === record.id}
                  onClick={() => submitApproval(record.id, 'reject')}
                >
                  驳回
                </Button>
              </div>
            )
          }] : [])
        ]}
        dataSource={filteredRequests.map(request => ({ ...request, key: String(request.id) }))}
        pagination={false}
        locale={{ emptyText: <Empty description="暂无建表申请" /> }}
      />
    </section>
  );
}

function PermissionsPanel({
  users,
  onUserPermissionChange
}: {
  users: UserPermission[];
  onUserPermissionChange: (user: UserPermission) => void;
}) {
  const [updatingUserId, setUpdatingUserId] = React.useState<number | null>(null);
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');

  const updateRole = async (userId: number, role: UserPermission['role']) => {
    setMessage('');
    setError('');
    setUpdatingUserId(userId);
    try {
      const changed = await patchJson<UserPermission>(`/auth/users/${userId}/role`, { role });
      onUserPermissionChange(changed);
      setMessage('权限已更新');
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : '权限更新失败');
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <section className="panel workspace-panel permission-panel">
      <h2>权限配置</h2>
      {message && <div className="form-success">{message}</div>}
      {error && <div className="form-alert" role="alert">{error}</div>}
      <Table
        columns={[
          { title: '用户名', dataIndex: 'username' },
          { title: '姓名', dataIndex: 'display_name' },
          { title: '当前角色', dataIndex: 'role', render: (value: UserPermission['role']) => roleLabel(value) },
          { title: '查看权限', dataIndex: 'role', render: (value: UserPermission['role']) => roleViewScope(value) },
          { title: '操作权限', dataIndex: 'role', render: (value: UserPermission['role']) => roleOperationScope(value) },
          {
            title: '权限调整',
            dataIndex: 'permissionAction',
            render: (_: unknown, record: UserPermission) => (
              <select
                aria-label={`调整 ${record.username} 权限`}
                className="permission-role-select compact-filter-control"
                value={record.role}
                disabled={updatingUserId === record.id}
                onChange={event => void updateRole(record.id, event.target.value as UserPermission['role'])}
              >
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
              </select>
            )
          }
        ]}
        dataSource={users.map(user => ({ ...user, key: String(user.id) }))}
        pagination={false}
      />
    </section>
  );
}

function roleLabel(role: UserPermission['role']): string {
  return role === 'admin' ? '管理员' : '普通用户';
}

function roleViewScope(role: UserPermission['role']): string {
  return role === 'admin' ? '所有页面查看和操作权限' : '表检索、建表申请、审批中心查看、数据源配置';
}

function roleOperationScope(role: UserPermission['role']): string {
  return role === 'admin' ? '建表审批、任务查看、数据源维护、权限配置' : '建表申请提交；审批中心仅查看，不能操作';
}

function DataSourcePanel({ dataSources }: { dataSources: DataSource[] }) {
  const [mode, setMode] = React.useState<SourcePanelMode>('search');
  const [sourceType, setSourceType] = React.useState<SourceType>('mysql');
  const [sourceKeyword, setSourceKeyword] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('all');
  const [selectedSourceKey, setSelectedSourceKey] = React.useState<string | null>(null);

  const filteredSources = React.useMemo(() => {
    const keyword = sourceKeyword.trim().toLowerCase();
    return dataSources.filter(source => {
      const matchKeyword = !keyword || source.ip.toLowerCase().includes(keyword) || source.name.toLowerCase().includes(keyword);
      const matchType = typeFilter === 'all' || source.type === typeFilter;
      return matchKeyword && matchType;
    });
  }, [sourceKeyword, typeFilter]);

  const selectedSource = dataSources.find(source => source.key === selectedSourceKey);

  return (
    <section className="panel workspace-panel">
      <h2>数据源配置</h2>
      <div className="mode-switch" aria-label="数据源页面">
        <button className={mode === 'search' && !selectedSource ? 'mode-button active' : 'mode-button'} onClick={() => { setMode('search'); setSelectedSourceKey(null); }}>数据源检索</button>
        <button aria-label="数据源配置表单" className={mode === 'config' ? 'mode-button active' : 'mode-button'} onClick={() => { setMode('config'); setSelectedSourceKey(null); }}>数据源配置</button>
      </div>
      {selectedSource ? (
        <DataSourceDetail source={selectedSource} onBack={() => setSelectedSourceKey(null)} />
      ) : mode === 'search' ? (
        <div className="stacked-sections">
          <div className="toolbar source-toolbar">
            <Input className="search-control" placeholder="搜索 IP / 连接名称" value={sourceKeyword} onChange={event => setSourceKeyword(event.target.value)} />
            <select className="compact-filter-control" aria-label="连接类型检索" value={typeFilter} onChange={event => setTypeFilter(event.target.value)}>
              <option value="all">全部连接类型</option>
              <option value="mysql">MySQL</option>
              <option value="doris">Doris</option>
              <option value="hive">Hive</option>
            </select>
          </div>
          <Table
            columns={[
              { title: '连接名称', dataIndex: 'name' },
              { title: '连接类型', dataIndex: 'type', render: value => String(value).toUpperCase() },
              { title: 'IP', dataIndex: 'ip' },
              { title: '配置人', dataIndex: 'owner' }
            ]}
            dataSource={filteredSources}
            pagination={false}
            rowClassName="clickable-row"
            onRow={record => ({
              onClick: () => setSelectedSourceKey(record.key)
            })}
          />
        </div>
      ) : (
        <div className="form-grid single-column-form datasource-config-form" aria-label="数据源配置表单内容">
          <label>
            <span>连接类型</span>
            <select aria-label="连接类型" value={sourceType} onChange={event => setSourceType(event.target.value as SourceType)}>
              <option value="mysql">MySQL</option>
              <option value="doris">Doris</option>
              <option value="hive">Hive</option>
            </select>
          </label>
          <label>
            <span>连接名称</span>
            <input aria-label="配置连接名称" placeholder="生产连接" />
          </label>
          {sourceType === 'hive' ? (
            <>
              <label>
                <span>HiveServer2 地址</span>
                <input aria-label="HiveServer2 地址" placeholder="10.40.3.31" />
              </label>
              <label>
                <span>HiveServer2 端口</span>
                <input aria-label="HiveServer2 端口" placeholder="10000" />
              </label>
            </>
          ) : (
            <>
              <label>
                <span>{sourceType === 'mysql' ? 'MySQL 主机' : 'Doris FE 主机'}</span>
                <input aria-label={sourceType === 'mysql' ? 'MySQL 主机' : 'Doris FE 主机'} placeholder="127.0.0.1" />
              </label>
              <label>
                <span>{sourceType === 'mysql' ? 'MySQL 端口' : 'Doris 查询端口'}</span>
                <input aria-label={sourceType === 'mysql' ? 'MySQL 端口' : 'Doris 查询端口'} placeholder={sourceType === 'mysql' ? '3306' : '9030'} />
              </label>
            </>
          )}
          <label>
            <span>用户名</span>
            <input aria-label="用户名" placeholder="readonly_user" />
          </label>
          <label>
            <span>密码</span>
            <input aria-label="密码" type="password" placeholder="加密保存" />
          </label>
          <div className="form-actions module-bottom-actions left-actions" aria-label="数据源配置操作">
            <Button>测试连接</Button>
            <Button type="primary">保存配置</Button>
          </div>
        </div>
      )}
    </section>
  );
}

function JobsPanel({ jobs, schedules, currentUser }: { jobs: Job[]; schedules: JobSchedule[]; currentUser: CurrentUser }) {
  const [activeTab, setActiveTab] = React.useState<'records' | 'schedules'>('records');
  const [nameFilter, setNameFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [startTime, setStartTime] = React.useState('');
  const [endTime, setEndTime] = React.useState('');
  const [actionMessage, setActionMessage] = React.useState('');

  const filteredJobs = React.useMemo(() => {
      const keyword = nameFilter.trim().toLowerCase();
      return jobs.filter(job => {
        const matchName = !keyword || job.name.toLowerCase().includes(keyword);
        const matchStatus = statusFilter === 'all' || job.status === statusFilter;
      const jobTime = job.startedAt === '-' ? job.finishedAt : job.startedAt;
      const matchStart = !startTime || jobTime >= startTime;
      const matchEnd = !endTime || jobTime <= endTime;
      return matchName && matchStatus && matchStart && matchEnd;
    });
  }, [endTime, nameFilter, startTime, statusFilter]);

  const scheduleColumnsWithActions = React.useMemo(
    () => buildScheduleColumns(async schedule => {
      try {
        const created = await postJson<{ job_id: number }>(`/job-schedules/${schedule.key}/run-now`, { created_by: currentUser.username });
        setActionMessage(`已投递任务 #${created.job_id}`);
      } catch (error) {
        setActionMessage(error instanceof Error ? error.message : '立即执行失败');
      }
    }),
    [currentUser.username]
  );

  return (
    <section className="panel workspace-panel">
      <h2>后台任务</h2>
      <div className="mode-switch compact-tabs" aria-label="后台任务页面">
        <button className={activeTab === 'records' ? 'mode-button active' : 'mode-button'} type="button" onClick={() => setActiveTab('records')}>
          任务记录
        </button>
        <button className={activeTab === 'schedules' ? 'mode-button active' : 'mode-button'} type="button" onClick={() => setActiveTab('schedules')}>
          定时任务配置
        </button>
      </div>
      {actionMessage && <div role="status" className="inline-status">{actionMessage}</div>}
      {activeTab === 'records' ? (
        <>
          <div className="toolbar job-toolbar">
            <Input className="search-control" placeholder="任务名" value={nameFilter} onChange={event => setNameFilter(event.target.value)} />
            <select className="compact-filter-control" aria-label="任务执行状态" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
              <option value="all">全部状态</option>
              <option value="pending">pending</option>
              <option value="running">running</option>
              <option value="succeeded">succeeded</option>
              <option value="failed">failed</option>
            </select>
            <div aria-label="任务执行时间范围" className="time-range-control">
              <input aria-label="开始时间" type="datetime-local" value={toDateTimeInputValue(startTime)} onChange={event => setStartTime(fromDateTimeInputValue(event.target.value))} />
              <span>至</span>
              <input aria-label="结束时间" type="datetime-local" value={toDateTimeInputValue(endTime)} onChange={event => setEndTime(fromDateTimeInputValue(event.target.value))} />
            </div>
          </div>
          <Table columns={jobColumns} dataSource={filteredJobs} pagination={false} />
        </>
      ) : (
        <div className="schedule-table-wrap">
          <Table columns={scheduleColumnsWithActions} dataSource={schedules} pagination={false} />
        </div>
      )}
    </section>
  );
}

function toDateTimeInputValue(value: string): string {
  return value.replace(' ', 'T');
}

function fromDateTimeInputValue(value: string): string {
  return value.replace('T', ' ');
}

function DataSourceDetail({ source, onBack }: { source: DataSource; onBack: () => void }) {
  const [draft, setDraft] = React.useState(source);

  const updateDraft = (patch: Partial<DataSource>) => {
    setDraft(current => ({ ...current, ...patch }));
  };

  return (
    <div className="stacked-sections">
      <PageBackBar label="返回数据源检索" onBack={onBack} />
      <section className="datasource-detail-view" aria-label="数据源详情内容">
        <h2>{draft.name}</h2>
        <div className="panel-title">连接详情</div>
        <div className="form-grid single-column-form datasource-config-form" aria-label="数据源详情表单">
          <label>
            <span>连接名称</span>
            <input aria-label="详情连接名称" value={draft.name} onChange={event => updateDraft({ name: event.target.value })} />
          </label>
          <label>
            <span>连接类型</span>
            <select aria-label="详情连接类型" value={draft.type} onChange={event => updateDraft({ type: event.target.value as SourceType })}>
              <option value="mysql">MySQL</option>
              <option value="doris">Doris</option>
              <option value="hive">Hive</option>
            </select>
          </label>
          <label>
            <span>{draft.type === 'hive' ? 'HiveServer2 地址' : draft.type === 'doris' ? 'Doris FE 主机' : 'MySQL 主机'}</span>
            <input aria-label="详情主机地址" value={draft.ip} onChange={event => updateDraft({ ip: event.target.value })} />
          </label>
          <label>
            <span>{draft.type === 'hive' ? 'HiveServer2 端口' : draft.type === 'doris' ? 'Doris 查询端口' : 'MySQL 端口'}</span>
            <input aria-label="详情端口" value={draft.port} onChange={event => updateDraft({ port: event.target.value })} />
          </label>
          <label>
            <span>默认库</span>
            <input aria-label="详情默认库" value={draft.database} onChange={event => updateDraft({ database: event.target.value })} />
          </label>
          <label>
            <span>用户名</span>
            <input aria-label="详情用户名" value={draft.username} onChange={event => updateDraft({ username: event.target.value })} />
          </label>
          <label>
            <span>密码</span>
            <input aria-label="详情密码" type="password" placeholder="留空表示不修改" />
          </label>
          <label>
            <span>配置人</span>
            <input aria-label="详情配置人" value={draft.owner} onChange={event => updateDraft({ owner: event.target.value })} />
          </label>
        </div>
        <div className="form-actions module-bottom-actions left-actions" aria-label="数据源详情操作">
          <Button>测试连接</Button>
          <Button type="primary">保存配置</Button>
        </div>
      </section>
    </div>
  );
}

function PageBackBar({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="page-back-bar" aria-label="返回层">
      <Button aria-label={label} icon={<ArrowLeftOutlined />} onClick={onBack}>
        {label}
      </Button>
    </div>
  );
}

function LineagePreview({ tableName, depth = 1, lineage }: { tableName: string; depth?: number; lineage: LineageGraph }) {
  const upstream = lineage.upstream[0] ? lineageNodeName(lineage.upstream[0]) : `上游暂无 L${depth}`;
  const downstream = lineage.downstream[0] ? lineageNodeName(lineage.downstream[0]) : `下游暂无 L${depth}`;

  return (
    <div className="lineage-map">
      <button className="node upstream" onContextMenu={event => event.preventDefault()}>{upstream}</button>
      <div className="edge" />
      <button className="node current" onContextMenu={event => event.preventDefault()}>{tableName}</button>
      <div className="edge" />
      <button className="node downstream" onContextMenu={event => event.preventDefault()}>{downstream}</button>
    </div>
  );
}

function lineageNodeName(node: LineageNode): string {
  return [node.database_name, node.table_name].filter(Boolean).join('.') || '未知表';
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await requestApi(path);
  if (!response.ok) {
    throw new Error(`请求失败: ${path}`);
  }
  return response.json() as Promise<T>;
}

async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await requestApi(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(await readApiError(response, `提交失败: ${path}`));
  }
  return response.json() as Promise<T>;
}

async function patchJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await requestApi(path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(await readApiError(response, `提交失败: ${path}`));
  }
  return response.json() as Promise<T>;
}

async function requestApi(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(path, withCurrentUserHeaders(init));
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('后端服务不可用，请确认 FastAPI 服务已启动，并通过前端开发服务访问页面');
    }
    throw error;
  }
}

function withCurrentUserHeaders(init?: RequestInit): RequestInit | undefined {
  const currentUser = readStoredCurrentUser();
  if (!currentUser) {
    return init;
  }
  return {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string> | undefined),
      'X-User-Id': String(currentUser.id)
    }
  };
}

async function readApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
    if (Array.isArray(body?.detail)) {
      return body.detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join('；') || fallback;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function readStoredCurrentUser(): CurrentUser | null {
  try {
    const raw = window.localStorage.getItem('data-map-current-user');
    return raw ? JSON.parse(raw) as CurrentUser : null;
  } catch {
    return null;
  }
}

function mapTable(table: ApiTable): DataTable {
  return {
    key: String(table.id),
    platform: table.platform.toLowerCase() === 'hive' ? 'Hive' : 'Doris',
    database: table.database_name,
    table: table.table_name,
    tableComment: table.table_comment,
    businessDefinition: table.business_definition,
    owner: table.owner_name || (table.owner_id ? `用户 ${table.owner_id}` : '-'),
    storageLifecycleDays: table.storage_lifecycle_days ?? 0,
    hotDays: table.hot_days ?? 0,
    coldDays: table.cold_days ?? 0,
    externalUpdatedAt: formatBackendDateTime(table.external_updated_at),
    syncedAt: formatBackendDateTime(table.synced_at),
    createdAt: formatBackendDateTime(table.created_at),
    updatedAt: formatBackendDateTime(table.updated_at)
  };
}

function mapField(tableId: number, field: ApiField): DataField {
  return {
    key: `${tableId}-${field.id}`,
    fieldName: field.field_name,
    fieldType: field.field_type,
    comment: field.comment,
    businessDefinition: field.business_definition
  };
}

function mapJob(job: ApiJob): Job {
  return {
    key: String(job.id),
    name: job.job_name || job.job_type,
    type: job.job_type,
    triggerSource: formatTriggerSource(job.trigger_source),
    status: job.status,
    startedAt: formatBackendDateTime(job.started_at ?? job.updated_at ?? job.created_at),
    finishedAt: formatBackendDateTime(job.finished_at),
    duration: formatDuration(job.duration_ms),
    configuredBy: job.created_by || '-'
  };
}

function mapJobSchedule(schedule: ApiJobSchedule): JobSchedule {
  return {
    key: String(schedule.id),
    name: schedule.name,
    type: schedule.job_type,
    cadence: schedule.trigger_type === 'interval' && schedule.interval_seconds
      ? `每 ${schedule.interval_seconds} 秒`
      : schedule.cron_expr || schedule.trigger_type,
    enabled: schedule.enabled,
    lastRunAt: formatBackendDateTime(schedule.last_run_at),
    nextRunAt: formatBackendDateTime(schedule.next_run_at),
    createdBy: schedule.created_by
  };
}

function formatTriggerSource(source?: string | null): string {
  if (source === 'system_schedule') {
    return '系统调度';
  }
  if (source === 'user_request') {
    return '用户申请';
  }
  if (source === 'manual') {
    return '手动触发';
  }
  return source || '-';
}

function formatDuration(durationMs?: number | null): string {
  if (durationMs === null || durationMs === undefined) {
    return '-';
  }
  if (durationMs < 1000) {
    return `${durationMs} ms`;
  }
  return `${(durationMs / 1000).toFixed(1)} s`;
}

function mapDataSource(source: ApiDataSource): DataSource {
  return {
    key: String(source.id),
    name: source.name,
    type: source.platform,
    ip: source.host,
    port: String(source.port),
    username: source.username,
    database: source.database_pattern,
    syncScope: source.database_pattern,
    owner: source.owner_name || '-'
  };
}

function formatBackendDateTime(value?: string | null): string {
  if (!value) {
    return '-';
  }
  return value.replace('T', ' ').slice(0, 16);
}

const rootElement = document.getElementById('root');

if (rootElement) {
  window.__DATA_MAP_ROOT__ ??= ReactDOM.createRoot(rootElement);
  window.__DATA_MAP_ROOT__.render(<App />);
}
