import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import { App } from './main';

afterEach(() => {
  cleanup();
});

describe('Data map workspace interactions', () => {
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

    await user.click(screen.getByRole('row', { name: /Hive dwd event_log 王岚 2026-06-13 08:12 187 天 埋点事件明细层/ }));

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
    expect(screen.getByLabelText('字段口径')).toBeInTheDocument();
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
    expect(screen.queryByLabelText('源 MySQL 表')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'MySQL 表生成' }));
    expect(screen.getByLabelText('源 MySQL 表')).toBeInTheDocument();
    expect(screen.queryByLabelText('字段模板')).not.toBeInTheDocument();
  });

  it('filters background jobs by name status and time range', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '后台任务' }));
    expect(screen.getByPlaceholderText('任务名').closest('.search-control')).toBeInTheDocument();
    expect(screen.getByLabelText('任务执行状态')).toHaveClass('compact-filter-control');
    await user.type(screen.getByPlaceholderText('任务名'), 'execute');
    await user.selectOptions(screen.getByLabelText('任务执行状态'), 'running');
    const timeRange = screen.getByLabelText('任务执行时间范围');
    expect(timeRange).toHaveClass('time-range-control');
    expect(screen.getByLabelText('开始时间')).toHaveAttribute('type', 'datetime-local');
    expect(screen.getByLabelText('结束时间')).toHaveAttribute('type', 'datetime-local');
    fireEvent.change(screen.getByLabelText('开始时间'), { target: { value: '2026-06-13T10:00' } });
    fireEvent.change(screen.getByLabelText('结束时间'), { target: { value: '2026-06-13T10:10' } });

    const headers = screen.getAllByRole('columnheader').map(header => header.textContent);
    expect(headers).toEqual(['任务名', '任务执行状态', '配置人', '任务执行时间']);

    expect(screen.getByRole('cell', { name: 'execute_create_table' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'sync_metadata' })).not.toBeInTheDocument();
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
