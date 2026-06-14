import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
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
  status: 'pending' | 'running' | 'succeeded' | 'failed';
  executedAt: string;
  configuredBy: string;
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

type WorkspaceKey = 'tables' | 'tableDetail' | 'requests' | 'approval' | 'jobs' | 'sources';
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

const tables: DataTable[] = [
  {
    key: '1',
    platform: 'Doris',
    database: 'ads',
    table: 'user_profile',
    tableComment: '用户画像宽表',
    businessDefinition: '面向增长和运营分析的用户画像宽表，按用户维度聚合基础属性、活跃、交易和偏好标签。',
    owner: '李青',
    storageLifecycleDays: 395,
    hotDays: 30,
    coldDays: 365,
    externalUpdatedAt: '2026-06-13 09:20',
    syncedAt: '2026-06-13 09:25',
    createdAt: '2026-06-12 16:30',
    updatedAt: '2026-06-13 17:20'
  },
  {
    key: '2',
    platform: 'Hive',
    database: 'dwd',
    table: 'event_log',
    tableComment: '埋点事件明细层',
    businessDefinition: '埋点事件明细层，保留原始事件上下文，供行为分析和下游宽表加工使用。',
    owner: '王岚',
    storageLifecycleDays: 187,
    hotDays: 7,
    coldDays: 180,
    externalUpdatedAt: '2026-06-13 08:10',
    syncedAt: '2026-06-13 08:12',
    createdAt: '2026-06-11 11:15',
    updatedAt: '2026-06-13 17:25'
  },
  {
    key: '3',
    platform: 'Doris',
    database: 'ads',
    table: 'order_stats',
    tableComment: '订单主题统计表',
    businessDefinition: '订单主题统计表，按日期、渠道和商品类目沉淀核心交易指标。',
    owner: '陈越',
    storageLifecycleDays: 790,
    hotDays: 60,
    coldDays: 730,
    externalUpdatedAt: '2026-06-12 23:40',
    syncedAt: '2026-06-12 23:50',
    createdAt: '2026-06-10 14:00',
    updatedAt: '2026-06-13 16:50'
  }
];

const tableFields: Record<string, DataField[]> = {
  '1': [
    { key: '1-1', fieldName: 'user_id', fieldType: 'BIGINT', comment: '用户ID', businessDefinition: '用户业务主键' },
    { key: '1-2', fieldName: 'active_days_30d', fieldType: 'INT', comment: '30日活跃天数', businessDefinition: '近30天发生有效行为的自然日数量' }
  ],
  '2': [
    { key: '2-1', fieldName: 'event_name', fieldType: 'STRING', comment: '事件名', businessDefinition: '埋点事件唯一标识' },
    { key: '2-2', fieldName: 'event_time', fieldType: 'TIMESTAMP', comment: '事件时间', businessDefinition: '客户端事件发生时间' }
  ],
  '3': [
    { key: '3-1', fieldName: 'dt', fieldType: 'DATE', comment: '统计日期', businessDefinition: '订单指标归属日期' },
    { key: '3-2', fieldName: 'pay_amount', fieldType: 'DECIMAL(18,2)', comment: '支付金额', businessDefinition: '成功支付订单的实付金额汇总' }
  ]
};

const navItems = [
  { key: 'tables' as const, icon: <FileSearchOutlined />, label: '表检索' },
  { key: 'requests' as const, icon: <UploadOutlined />, label: '建表申请' },
  { key: 'approval' as const, icon: <CheckCircleOutlined />, label: '审批中心' },
  { key: 'jobs' as const, icon: <ClockCircleOutlined />, label: '后台任务' },
  { key: 'sources' as const, icon: <CloudServerOutlined />, label: '数据源配置' }
];

const jobs: Job[] = [
  { key: 'j1', name: 'sync_metadata', status: 'succeeded', executedAt: '2026-06-13 10:00', configuredBy: '李青' },
  { key: 'j2', name: 'execute_create_table', status: 'running', executedAt: '2026-06-13 10:05', configuredBy: '王岚' },
  { key: 'j3', name: 'import_lineage', status: 'pending', executedAt: '2026-06-13 10:10', configuredBy: '陈越' }
];

const dataSources: DataSource[] = [
  { key: 's1', name: '用户生产 MySQL', type: 'mysql', ip: '10.20.1.15', port: '3306', username: 'readonly_user', database: 'user_prod', syncScope: 'user_*', owner: '李青' },
  { key: 's2', name: '画像 Doris 集群', type: 'doris', ip: '10.30.2.21', port: '9030', username: 'doris_reader', database: 'ads', syncScope: 'ads.*', owner: '陈越' },
  { key: 's3', name: '离线 Hive 集群', type: 'hive', ip: '10.40.3.31', port: '10000', username: 'hive_reader', database: 'dwd', syncScope: 'dwd.*,dim.*', owner: '王岚' }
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
  {
    title: '任务执行状态',
    dataIndex: 'status',
    render: (value: Job['status']) => {
      const status = value === 'succeeded' ? 'success' : value === 'failed' ? 'error' : value === 'running' ? 'processing' : 'default';
      return <Badge status={status} text={value} />;
    }
  },
  { title: '配置人', dataIndex: 'configuredBy' },
  { title: '任务执行时间', dataIndex: 'executedAt' }
];

const fieldColumns: ColumnsType<DataField> = [
  { title: '字段名', dataIndex: 'fieldName' },
  { title: '字段类型', dataIndex: 'fieldType' },
  { title: '字段 comment', dataIndex: 'comment' },
  { title: '字段口径', dataIndex: 'businessDefinition' }
];

export function App() {
  const [activeWorkspace, setActiveWorkspace] = React.useState<WorkspaceKey>('tables');
  const [selectedTableKey, setSelectedTableKey] = React.useState(tables[0].key);
  const [searchText, setSearchText] = React.useState('');
  const [platformFilter, setPlatformFilter] = React.useState('all');
  const [ownerFilter, setOwnerFilter] = React.useState('all');
  const [requestMode, setRequestMode] = React.useState<RequestMode>('manual');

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
  }, [ownerFilter, platformFilter, searchText]);

  const selectedTable =
    tables.find(table => table.key === selectedTableKey) ?? tables[0];
  const visibleSelectedTable = filteredTables.find(table => table.key === selectedTableKey) ?? filteredTables[0];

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
            <DatabaseOutlined />
            <span>数据地图</span>
          </div>
          <nav className="side-nav" aria-label="主导航">
            {navItems.map(item => (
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
              <h1>{activeWorkspace === 'tableDetail' ? `${selectedTable.database}.${selectedTable.table}` : workspaceTitle(activeWorkspace)}</h1>
              <p>{workspaceSubtitle(activeWorkspace)}</p>
            </div>
            <Button type="primary" onClick={() => setActiveWorkspace('requests')}>
              新建表申请
            </Button>
          </header>

          {activeWorkspace === 'tables' ? (
            <>
              <section className="metrics">
                <button className="metric metric-button" onClick={() => setActiveWorkspace('tables')}>
                  <span>收录表</span>
                  <strong>1,284</strong>
                </button>
                <button className="metric metric-button" onClick={() => setActiveWorkspace('tables')}>
                  <span>字段口径覆盖</span>
                  <strong>76%</strong>
                  <Progress percent={76} showInfo={false} />
                </button>
                <button className="metric metric-button" onClick={() => setActiveWorkspace('approval')}>
                  <span>待审批</span>
                  <strong>8</strong>
                </button>
                <button className="metric metric-button" onClick={() => setActiveWorkspace('jobs')}>
                  <span>今日任务</span>
                  <strong>31</strong>
                </button>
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
            <TableDetailPage table={selectedTable} onBack={() => setActiveWorkspace('tables')} />
          ) : (
            <WorkspacePanel workspace={activeWorkspace} requestMode={requestMode} onRequestModeChange={setRequestMode} />
          )}
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

function activeNavKey(workspace: WorkspaceKey): Exclude<WorkspaceKey, 'tableDetail'> {
  return workspace === 'tableDetail' ? 'tables' : workspace;
}

function workspaceTitle(workspace: WorkspaceKey): string {
  const titles: Record<WorkspaceKey, string> = {
    tables: '数据资产工作台',
    tableDetail: '表详情',
    requests: '建表申请',
    approval: '审批中心',
    jobs: '后台任务',
    sources: '数据源配置'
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
    sources: '管理 Doris、Hive、MySQL 连接和同步范围'
  };
  return subtitles[workspace];
}

function WorkspacePanel({
  workspace,
  requestMode,
  onRequestModeChange
}: {
  workspace: WorkspaceKey;
  requestMode: RequestMode;
  onRequestModeChange: (mode: RequestMode) => void;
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
        {requestMode === 'manual' && <ManualTableRequestForm />}
        {requestMode === 'excel' && <ExcelTableRequestForm />}
        {requestMode === 'mysql' && <MysqlTableRequestForm />}
      </section>
    );
  }

  if (workspace === 'jobs') {
    return <JobsPanel />;
  }

  if (workspace === 'sources') {
    return <DataSourcePanel />;
  }

  return (
    <section className="panel workspace-panel">
      <h2>{workspaceTitle(workspace)}</h2>
      <p className="placeholder-copy">{workspaceSubtitle(workspace)}</p>
      <Button type="primary">创建配置</Button>
    </section>
  );
}

function TableDetailPage({ table, onBack }: { table: DataTable; onBack: () => void }) {
  const fields = tableFields[table.key] ?? [];
  const [lineageDepth, setLineageDepth] = React.useState('1');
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
        <LineagePreview tableName={`${table.database}.${table.table}`} depth={Number(lineageDepth)} />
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

function ManualTableRequestForm() {
  const [fieldConfigMode, setFieldConfigMode] = React.useState<FieldConfigMode>('manual');
  const [sqlText, setSqlText] = React.useState('');
  const [fieldRows, setFieldRows] = React.useState<RequestField[]>([emptyRequestField(0)]);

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

  return (
    <div className="stacked-sections">
      <section className="sub-panel">
        <h3>表基础信息配置</h3>
        <div className="form-grid">
          <label>
            <span>目标平台</span>
            <select aria-label="目标平台">
              <option>Doris</option>
              <option>Hive</option>
            </select>
          </label>
          <label>
            <span>库名</span>
            <input aria-label="库名" placeholder="ads" />
          </label>
          <label>
            <span>表名</span>
            <input aria-label="表名" placeholder="user_profile" />
          </label>
          <label>
            <span>表口径</span>
            <textarea aria-label="表口径" placeholder="描述表的业务范围、统计口径和使用场景" />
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
                <input aria-label="字段类型" placeholder="BIGINT" value={row.fieldType} onChange={event => updateField(row.id, { fieldType: event.target.value })} />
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
    </div>
  );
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
  );
}

function MysqlTableRequestForm() {
  return (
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
  );
}

function DataSourcePanel() {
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

function JobsPanel() {
  const [nameFilter, setNameFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [startTime, setStartTime] = React.useState('');
  const [endTime, setEndTime] = React.useState('');

  const filteredJobs = React.useMemo(() => {
    const keyword = nameFilter.trim().toLowerCase();
    return jobs.filter(job => {
      const matchName = !keyword || job.name.toLowerCase().includes(keyword);
      const matchStatus = statusFilter === 'all' || job.status === statusFilter;
      const matchStart = !startTime || job.executedAt >= startTime;
      const matchEnd = !endTime || job.executedAt <= endTime;
      return matchName && matchStatus && matchStart && matchEnd;
    });
  }, [endTime, nameFilter, startTime, statusFilter]);

  return (
    <section className="panel workspace-panel">
      <h2>后台任务</h2>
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

function LineagePreview({ tableName, depth = 1 }: { tableName: string; depth?: number }) {
  return (
    <div className="lineage-map">
      <button className="node upstream" onContextMenu={event => event.preventDefault()}>ods.orders L{depth}</button>
      <div className="edge" />
      <button className="node current" onContextMenu={event => event.preventDefault()}>{tableName}</button>
      <div className="edge" />
      <button className="node downstream" onContextMenu={event => event.preventDefault()}>bi.sales_dashboard L{depth}</button>
    </div>
  );
}

const rootElement = document.getElementById('root');

if (rootElement) {
  window.__DATA_MAP_ROOT__ ??= ReactDOM.createRoot(rootElement);
  window.__DATA_MAP_ROOT__.render(<App />);
}
