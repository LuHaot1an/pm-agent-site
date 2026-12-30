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

  function showFeature(id) {
    const meta = (window.PM_CONTEXT.features || []).find(f => f.id === id);
    const workspace = document.getElementById('workspace');
    if (!meta) return;

    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.feature === id));
    document.getElementById('page-title').textContent = meta.name;
    document.getElementById('page-desc').textContent = meta.description || '';
    workspace.innerHTML = '';

    const impl = features[id];
    if (!impl) {
      workspace.appendChild(el('div', { class: 'card result-empty' }, '该模块未加载。'));
      return;
    }
    try {
      impl.mount(workspace, { el, getModel });
    } catch (err) {
      console.error(err);
      workspace.appendChild(el('div', { class: 'card result-empty' }, '模块加载出错：' + err.message));
    }
  }

  function start() {
    document.querySelectorAll('.nav-item').forEach(n => {
      n.addEventListener('click', () => {
        location.hash = n.dataset.feature;
        showFeature(n.dataset.feature);
      });
    });

    const firstId = (window.PM_CONTEXT.features || [])[0]?.id;
    const hashId = location.hash.replace('#', '');
    showFeature(hashId && features[hashId] ? hashId : firstId);

    window.addEventListener('hashchange', () => {
      const id = location.hash.replace('#', '');
      if (features[id]) showFeature(id);
    });
  }

  window.PMApp = { start, registerFeature, showFeature, el, getModel };
})();
