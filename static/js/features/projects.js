/**
 * 模块：项目
 * 依赖：window.PMApp（app.js 先加载）
 * 路由：#projects          项目列表（二级菜单入口）
 *       #projects/<id>     项目详情（点击侧栏里的项目名进入）
 *
 * 侧栏「项目」区域直接列出已创建的项目名称，本模块负责在数据变化时刷新侧栏。
 */
(function () {
  const { el, navigate } = window.PMApp;
  const { showNewProjectModal } = window.PMAppShared.modal;

  let cache = null;
  let loadingPromise = null;

  async function fetchProjects(force) {
    if (cache && !force) return cache;
    if (loadingPromise) return loadingPromise;
    loadingPromise = fetch('/api/projects')
      .then(res => res.json().then(data => {
        if (!res.ok) throw new Error(data.error || `加载失败（${res.status}）`);
        cache = data.projects || [];
        return cache;
      }))
      .finally(() => { loadingPromise = null; });
    return loadingPromise;
  }

  /** 把项目列表画到侧栏「项目」区域 */
  async function refreshSidebar(projects) {
    const box = document.getElementById('nav-projects');
    if (!box) return;
    try {
      projects = projects || await fetchProjects();
    } catch (err) {
      box.innerHTML = '';
      box.appendChild(el('div', { class: 'nav-empty' }, '项目加载失败'));
      return;
    }
    box.innerHTML = '';
    if (!projects.length) {
      box.appendChild(el('div', { class: 'nav-empty' }, '暂无项目'));
      return;
    }
    projects.forEach(p => {
      const btn = el('button', {
        class: 'nav-item nav-project-item',
        type: 'button',
        'data-project': p.id,
        title: p.name,
      }, el('span', { class: 'nav-dot' }), el('span', { class: 'nav-text' }, p.name));
      btn.addEventListener('click', () => navigate('projects/' + p.id));
      box.appendChild(btn);
    });
    // 根据当前路由同步高亮
    const hash = location.hash.replace(/^#\/?/, '');
    const parts = hash.split('/');
    if (parts[0] === 'projects') {
      document.querySelectorAll('.nav-project-item').forEach(n => n.classList.toggle('active', n.dataset.project === (parts[1] || '')));
      document.querySelectorAll('.nav-item[data-feature="projects"]').forEach(n => n.classList.toggle('active', !parts[1]));
    }
  }

  function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /** 列表页（二级菜单入口「全部项目」） */
  function mountList(container) {
    const root = el('div', { class: 'projects-module' });
    container.appendChild(root);

    const head = el('div', { class: 'projects-head' });
    head.appendChild(el('div', { class: 'projects-head-text' },
      el('span', { class: 'muted' }, '所有已创建的项目，点击卡片进入项目。')));
    const newBtn = el('button', { class: 'btn btn-primary', type: 'button' }, '＋ 新建项目');
    head.appendChild(newBtn);
    root.appendChild(head);

    const grid = el('div', { class: 'project-grid' });
    root.appendChild(grid);

    function render(projects) {
      grid.innerHTML = '';
      if (!projects.length) {
        const empty = el('div', { class: 'card project-empty' });
        empty.appendChild(el('div', { class: 'project-empty-icon' }, '＋'));
        empty.appendChild(el('div', { class: 'project-empty-title' }, '还没有项目'));
        empty.appendChild(el('div', { class: 'project-empty-desc' }, '新建第一个项目，开始把项目相关的工作集中到这里。'));
        const btn = el('button', { class: 'btn btn-primary', type: 'button' }, '新建项目');
        btn.addEventListener('click', openCreate);
        empty.appendChild(btn);
        grid.appendChild(empty);
        return;
      }
      projects.forEach(p => {
        const card = el('div', { class: 'card project-card' });
        card.addEventListener('click', () => navigate('projects/' + p.id));
        card.appendChild(el('div', { class: 'project-card-name' }, p.name));
        card.appendChild(el('div', { class: 'project-card-meta' }, '创建于 ' + formatTime(p.created_at)));
        const del = el('button', { class: 'project-card-del', type: 'button', title: '删除项目' }, '删除');
        del.addEventListener('click', e => { e.stopPropagation(); confirmDelete(p); });
        card.appendChild(del);
        grid.appendChild(card);
      });
    }

    async function reload() {
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'result-empty' }, '加载中…'));
      try {
        const projects = await fetchProjects(true);
        render(projects);
        refreshSidebar(projects);
      } catch (err) {
        grid.innerHTML = '';
        grid.appendChild(el('div', { class: 'error-box' }, err.message));
      }
    }

    async function confirmDelete(project) {
      const ok = await window.PMAppShared.modal.confirm({
        title: '删除项目',
        message: `确定删除「${project.name}」吗？项目下的内容会一并删除，且无法恢复。`,
        confirmText: '删除',
        danger: true,
      });
      if (!ok) return;
      try {
        const res = await fetch('/api/projects/' + encodeURIComponent(project.id), { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || '删除失败');
        await reload();
      } catch (err) {
        window.PMAppShared.modal.alert({ title: '删除失败', message: err.message });
      }
    }

    function openCreate() {
      showNewProjectModal(() => reload());
    }

    newBtn.addEventListener('click', openCreate);
    reload();
  }

  function mountDetail(container, id) {
    const root = el('div', { class: 'projects-module' });
    container.appendChild(root);

    const back = el('button', { class: 'link-back', type: 'button' }, '← 返回全部项目');
    back.addEventListener('click', () => navigate('projects'));
    root.appendChild(back);

    const card = el('section', { class: 'card project-detail' });
    root.appendChild(card);
    card.appendChild(el('div', { class: 'result-empty' }, '加载中…'));

    fetch('/api/projects/' + encodeURIComponent(id))
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        card.innerHTML = '';
        if (!ok) {
          card.appendChild(el('div', { class: 'error-box' }, data.error || '项目不存在'));
          return;
        }
        const p = data.project;
        card.appendChild(el('h2', { class: 'project-detail-name' }, p.name));
        card.appendChild(el('div', { class: 'project-detail-meta' }, '创建于 ' + formatTime(p.created_at)));
        card.appendChild(el('div', { class: 'project-detail-placeholder' },
          '项目功能待扩展：后续的项目级功能会挂在这里。'));
      })
      .catch(err => {
        card.innerHTML = '';
        card.appendChild(el('div', { class: 'error-box' }, '加载失败：' + err.message));
      });
  }

  function mount(container, ctx) {
    const param = ctx && ctx.param ? ctx.param : '';
    if (param) mountDetail(container, param);
    else mountList(container);
  }

  window.PMApp.registerFeature('projects', { mount });

  // 每次启动时渲染侧栏项目列表
  refreshSidebar();

  // 侧栏「项目」旁的 ＋ 按钮
  const navPlus = document.getElementById('nav-new-project');
  if (navPlus) {
    navPlus.addEventListener('click', () => {
      showNewProjectModal((project) => {
        refreshSidebar();
        if (project && project.id) navigate('projects/' + project.id);
      });
    });
  }
})();
