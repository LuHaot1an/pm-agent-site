/**
 * 前端微内核：只负责路由（切换功能模块）和全局模型选择。
 * 每个功能模块通过 window.PMApp.registerFeature(id, { mount(container) }) 注册自己。
 */
(function () {
  const features = {};

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v);
      }
    }
    for (const c of children) {
      if (c === null || c === undefined) continue;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }

  function getModel() {
    return document.getElementById('global-model').value;
  }

  function registerFeature(id, impl) {
    features[id] = impl;
  }

  function parseHash() {
    // 支持 #feature 或 #feature/param，例如 #projects/abc123
    const raw = location.hash.replace(/^#\/?/, '');
    const [id, ...rest] = raw.split('/');
    return { id: id || '', param: rest.join('/') || '' };
  }

  function showFeature(id, param) {
    const meta = (window.PM_CONTEXT.features || []).find(f => f.id === id);
    const workspace = document.getElementById('workspace');
    if (!meta) return;
    if (param === undefined) param = parseHash().param;

    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.feature === id && !param));
    document.querySelectorAll('.nav-project-item').forEach(n => n.classList.toggle('active', id === 'projects' && n.dataset.project === param));
    document.getElementById('page-title').textContent = meta.name;
    document.getElementById('page-desc').textContent = meta.description || '';
    workspace.innerHTML = '';

    const impl = features[id];
    if (!impl) {
      workspace.appendChild(el('div', { class: 'card result-empty' }, '该模块未加载。'));
      return;
    }
    try {
      impl.mount(workspace, { el, getModel, param, navigate });
    } catch (err) {
      console.error(err);
      workspace.appendChild(el('div', { class: 'card result-empty' }, '模块加载出错：' + err.message));
    }
  }

  /** 跳到某个模块：navigate('projects/abc123')，param 可省略 */
  function navigate(target) {
    location.hash = target;
  }

  function start() {
    // 只显示实际注册成功的模块入口（例如 projects 模块加载失败时隐藏「全部项目」）
    document.querySelectorAll('.nav-item[data-feature]').forEach(n => {
      n.hidden = !features[n.dataset.feature];
    });
    document.querySelectorAll('.nav-item').forEach(n => {
      n.addEventListener('click', () => {
        if (location.hash !== '#' + n.dataset.feature) location.hash = n.dataset.feature;
        showFeature(n.dataset.feature, '');
      });
    });

    const route = parseHash();
    const firstId = (window.PM_CONTEXT.features || [])[0]?.id;
    showFeature(route.id && features[route.id] ? route.id : firstId, route.param);

    window.addEventListener('hashchange', () => {
      const r = parseHash();
      if (features[r.id]) showFeature(r.id, r.param);
    });
  }

  window.PMApp = { start, registerFeature, showFeature, navigate, el, getModel };
})();
