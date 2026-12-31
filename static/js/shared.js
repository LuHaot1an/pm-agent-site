/**
 * 共享 UI 组件：通用弹窗（输入 / 确认 / 提示）。需在 app.js 之后、功能模块之前加载。
 */
(function () {
  const modalRoot = () => document.getElementById('modal-root') || document.body;

  function close() {
    modalRoot().innerHTML = '';
    document.removeEventListener('keydown', onEsc);
  }

  function onEsc(e) {
    if (e.key === 'Escape') {
      const cancel = document.querySelector('.modal-cancel');
      if (cancel) cancel.click(); else close();
    }
  }

  /**
   * 打开一个弹窗。
   * onConfirm(ctx) 可返回 Promise；返回字符串表示校验失败的错误信息（弹窗不关闭）。
   * resolve 值为 onConfirm 的结果；取消/Esc 为 undefined。
   */
  function open(options) {
    return new Promise(resolve => {
      const { title, body, confirmText = '确定', cancelText = '取消', danger = false, onConfirm, hideCancel = false } = options;
      const root = modalRoot();
      root.innerHTML = '';

      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      const dialog = document.createElement('div');
      dialog.className = 'modal';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');

      dialog.appendChild(Object.assign(document.createElement('div'), { className: 'modal-title', textContent: title }));

      const bodyEl = document.createElement('div');
      bodyEl.className = 'modal-body';
      if (typeof body === 'string') bodyEl.textContent = body;
      else if (body) bodyEl.appendChild(body);
      dialog.appendChild(bodyEl);

      const errEl = Object.assign(document.createElement('div'), { className: 'modal-error' });
      dialog.appendChild(errEl);

      const actions = document.createElement('div');
      actions.className = 'modal-actions';
      const cancelBtn = Object.assign(document.createElement('button'), {
        type: 'button', className: 'btn btn-ghost modal-cancel', textContent: cancelText,
      });
      cancelBtn.style.display = hideCancel ? 'none' : '';
      const okBtn = Object.assign(document.createElement('button'), {
        type: 'button', className: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), textContent: confirmText,
      });
      actions.append(cancelBtn, okBtn);
      dialog.appendChild(actions);

      backdrop.appendChild(dialog);
      root.appendChild(backdrop);
      document.addEventListener('keydown', onEsc);

      let busy = false;
      async function confirm() {
        if (busy) return;
        errEl.textContent = '';
        busy = true;
        okBtn.disabled = true;
        try {
          const result = await onConfirm({ dialog, body: bodyEl, setError: m => { errEl.textContent = m; } });
          if (typeof result === 'string') {
            errEl.textContent = result;
            return;
          }
          close();
          resolve(result === undefined ? true : result);
        } catch (err) {
          errEl.textContent = err && err.message ? err.message : '操作失败';
        } finally {
          busy = false;
          okBtn.disabled = false;
        }
      }

      okBtn.addEventListener('click', confirm);
      cancelBtn.addEventListener('click', () => { close(); resolve(undefined); });
      backdrop.addEventListener('mousedown', e => {
        if (e.target === backdrop) { close(); resolve(undefined); }
      });
      bodyEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); confirm(); }
      });
      // 自动聚焦第一个输入框，否则聚焦确定按钮
      const firstInput = bodyEl.querySelector('input, textarea, select');
      (firstInput || okBtn).focus();
    });
  }

  function alert(options) {
    return open({ ...options, hideCancel: true, onConfirm: () => true });
  }

  function confirm(options) {
    return open(options).then(v => v === true);
  }

  async function showNewProjectModal(onCreated) {
    const input = Object.assign(document.createElement('input'), {
      type: 'text', maxLength: 60, placeholder: '例如：华东区数据迁移项目',
    });
    input.className = 'modal-input';
    const wrap = document.createElement('div');
    wrap.appendChild(Object.assign(document.createElement('label'), { className: 'field-label', textContent: '项目名称' }));
    wrap.appendChild(input);

    const created = await open({
      title: '新建项目',
      body: wrap,
      confirmText: '创建项目',
      async onConfirm() {
        const name = input.value.trim();
        if (!name) return '请填写项目名称';
        const res = await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return data.error || `创建失败（${res.status}）`;
        return data.project;
      },
    });
    if (created && typeof onCreated === 'function') onCreated(created);
  }

  window.PMAppShared = window.PMAppShared || {};
  window.PMAppShared.modal = { open, alert, confirm, close, showNewProjectModal };
})();
