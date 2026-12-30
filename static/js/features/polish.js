/**
 * 功能模块：AI 消息润色
 * 依赖：window.PMApp（app.js 先加载）
 */
(function () {
  const { el, getModel } = window.PMApp;

  let targetsCache = null;
  let activeTarget = 'colleague';

  async function loadTargets() {
    if (targetsCache) return targetsCache;
    const res = await fetch('/api/polish/targets');
    if (!res.ok) throw new Error('无法加载对象配置');
    const data = await res.json();
    targetsCache = data.targets || [];
    return targetsCache;
  }

  function mount(container) {
    const state = { text: '', extra: '', result: '', loading: false, error: '', meta: null };

    const root = el('div', { class: 'polish-module' });
    container.appendChild(root);

    // 左侧：输入
    const inputCard = el('section', { class: 'card' });
    inputCard.appendChild(el('h2', { class: 'card-title' },
      el('span', { class: 'step' }, '1'), '选择对象'));
    const segmented = el('div', { class: 'segmented', id: 'target-seg' });
    inputCard.appendChild(segmented);

    const targetDesc = el('div', { class: 'target-desc' });
    inputCard.appendChild(targetDesc);

    const promptPeek = el('details', { class: 'prompt-peek' });
    promptPeek.appendChild(el('summary', null, '查看该对象的提示词'));
    const promptPre = el('pre', { style: 'white-space: pre-wrap; margin: 8px 0 0; font: inherit;' });
    promptPeek.appendChild(promptPre);
    inputCard.appendChild(promptPeek);

    // 输入
    inputCard.appendChild(el('h2', { class: 'card-title', style: 'margin-top: 18px;' },
      el('span', { class: 'step' }, '2'), '待润色消息'));
    const textArea = el('textarea', {
      placeholder: '把想发给对方的消息原样粘贴进来，例如：\n王经理，那个需求我们这边周二之前给不了，下周再说吧',
      maxlength: 5000,
    });
    inputCard.appendChild(textArea);
    const counter = el('div', { class: 'counter' }, '0 / 5000');
    inputCard.appendChild(counter);

    inputCard.appendChild(el('label', { class: 'field-label', style: 'margin-top: 12px;' }, '补充要求（可选）'));
    const extraInput = el('textarea', {
      class: 'short',
      placeholder: '例如：语气再正式一点；强调这是外部原因；控制在 150 字以内',
      maxlength: 500,
    });
    inputCard.appendChild(extraInput);

    const actions = el('div', { class: 'actions' });
    const runBtn = el('button', { class: 'btn btn-primary', type: 'button' }, '润色消息');
    const clearBtn = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, '清空');
    actions.append(runBtn, clearBtn);
    inputCard.appendChild(actions);
    // 右侧：结果
    const resultCard = el('section', { class: 'card' });
    resultCard.appendChild(el('h2', { class: 'card-title' },
      el('span', { class: 'step' }, '3'), '润色结果'));
    const resultBody = el('div', { class: 'result-empty' }, '润色后的消息会显示在这里。');
    resultCard.appendChild(resultBody);
    const resultMeta = el('div', { class: 'result-meta' });
    resultCard.appendChild(resultMeta);
    const copyTip = el('span', { class: 'copy-tip' }, '已复制到剪贴板');
    const resultActions = el('div', { class: 'actions', style: 'display:none' });
    const copyBtn = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, '复制结果');
    const redoBtn = el('button', { class: 'btn btn-ghost btn-sm', type: 'button' }, '再润色一次');
    resultActions.append(copyBtn, redoBtn, copyTip);
    resultCard.appendChild(resultActions);

    // 两列布局
    const leftCol = el('div', null, inputCard);
    const rightCol = el('div', null, resultCard);
    const grid = el('div', { class: 'two-col' });
    grid.append(leftCol, rightCol);
    root.appendChild(grid);

    // ---- 渲染对象选项 ----
    function renderTargets(targets) {
      segmented.innerHTML = '';
      targets.forEach(t => {
        const btn = el('button', {
          type: 'button',
          class: t.id === activeTarget ? 'active' : '',
        }, (t.id === 'client' ? '◆ ' : '● ') + t.label);
        btn.addEventListener('click', () => {
          activeTarget = t.id;
          renderTargets(targets);
        });
        segmented.appendChild(btn);
      });
      const cur = targets.find(t => t.id === activeTarget) || targets[0];
      if (cur) {
        targetDesc.textContent = cur.id === 'client'
          ? '对客户：偏正式、以客户为中心，避免内部口吻。'
          : '对同事：平级协作、高效清晰，少客套不越界。';
        promptPre.textContent = cur.prompt || '';
      }
    }

    // ---- 交互 ----
    textArea.addEventListener('input', () => {
      state.text = textArea.value;
      counter.textContent = `${textArea.value.length} / 5000`;
    });
    extraInput.addEventListener('input', () => { state.extra = extraInput.value; });

    function setLoading(loading) {
      state.loading = loading;
      runBtn.disabled = loading;
      runBtn.innerHTML = loading ? '<span class="spinner"></span>润色中…' : '润色消息';
    }

    function renderResult() {
      resultBody.innerHTML = '';
      resultMeta.innerHTML = '';
      copyTip.classList.remove('show');

      if (state.error) {
        resultBody.className = 'result-empty';
        resultBody.appendChild(el('div', { class: 'error-box' }, state.error));
        resultActions.style.display = 'none';
        return;
      }
      if (!state.result) {
        resultBody.className = 'result-empty';
        resultBody.textContent = '润色后的消息会显示在这里。';
        resultActions.style.display = 'none';
        return;
      }
      resultBody.className = 'result-text';
      const p = el('div', null, state.result);
      resultBody.appendChild(p);
      copyTip.classList.remove('show');
      resultMeta.append(
        el('span', { class: 'chip ok' }, '对象：' + (state.meta?.targetLabel || '')),
        el('span', { class: 'chip' }, '模型：' + (state.meta?.model || '')),
      );
      if (state.meta?.usage?.total_tokens) {
        resultMeta.appendChild(el('span', { class: 'chip' }, 'tokens：' + state.meta.usage.total_tokens));
      }
      resultActions.style.display = 'flex';
    }

    async function run() {
      if (!state.text.trim()) {
        state.error = '请先输入需要润色的消息内容。';
        state.result = '';
        renderResult();
        return;
      }
      state.error = '';
      setLoading(true);
      try {
        const res = await fetch('/api/polish/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target: activeTarget,
            text: state.text,
            extra: state.extra,
            model: getModel(),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `请求失败（${res.status}）`);
        state.result = data.result;
        state.meta = {
          model: data.model,
          usage: data.usage,
          targetLabel: (targetsCache || []).find(t => t.id === activeTarget)?.label || activeTarget,
        };
      } catch (err) {
        state.error = err.message || '调用失败';
        state.result = '';
      } finally {
        setLoading(false);
        renderResult();
      }
    }

    runBtn.addEventListener('click', run);
    clearBtn.addEventListener('click', () => {
      textArea.value = ''; extraInput.value = '';
      state.text = ''; state.extra = ''; state.result = ''; state.error = '';
      counter.textContent = '0 / 5000';
      renderResult();
      textArea.focus();
    });
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.result);
        copyTip.classList.add('show');
        setTimeout(() => copyTip.classList.remove('show'), 1500);
      } catch (err) {
        const ta = document.createElement('textarea');
        ta.value = state.result; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
        copyTip.classList.add('show');
        setTimeout(() => copyTip.classList.remove('show'), 1500);
      }
    });
    redoBtn.addEventListener('click', run);

    // 快捷键 Ctrl/Cmd + Enter 触发
    textArea.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run();
    });

    renderResult();
    loadTargets().then(renderTargets).catch(err => {
      targetDesc.textContent = '加载对象配置失败：' + err.message;
    });
  }

  window.PMApp.registerFeature('polish', { mount });
})();
