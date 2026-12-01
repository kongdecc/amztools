function feeField(id, label, {type = 'number', min = 0, step = 'any', value = '', options, optional = false} = {}) {
  const input = options
    ? `<select id="${id}">${options.map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select>`
    : `<input id="${id}" type="${type}" ${type === 'number' ? `min="${min}" step="${step}"` : ''} value="${value}" ${optional ? '' : 'required'}>`;
  return `<div class="field"><label for="${id}">${label}</label>${input}</div>`;
}

function feeForm(prefix, fields, label = '计算费用') {
  return `<form id="${prefix}-form"><div class="grid">${fields}</div>
    <div class="actions"><button class="primary" type="submit">${label}</button></div>
    <div class="error" id="${prefix}-error" role="alert"></div>
    <div class="results" id="${prefix}-results" aria-live="polite"></div></form>`;
}

function initFeeForm(prefix, calculate) {
  const form = document.getElementById(`${prefix}-form`);
  const error = document.getElementById(`${prefix}-error`);
  const result = document.getElementById(`${prefix}-results`);
  form.addEventListener('input', () => {
    error.textContent = '';
    result.classList.remove('visible');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries([...form.querySelectorAll('input,select')].filter(control => !control.disabled).map(control =>
      [control.id.slice(prefix.length + 1), control.type === 'number' ? control.valueAsNumber : control.value]));
    const estimate = calculate(values);
    if (estimate.error) {
      error.textContent = estimate.error;
      result.classList.remove('visible');
      return;
    }
    error.textContent = '';
    result.innerHTML = estimate;
    result.classList.add('visible');
  });
}

function feeTable(headers, rows) {
  return `<div class="table-wrap"><table class="rate-table">
    <thead><tr>${headers.map(header => `<th scope="col">${header}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function feeResult(label, amount, explanation = '', breakdown = []) {
  return `<div class="feature"><div><span class="label">${label}</span><strong>${amount}</strong><p>${explanation}</p></div></div>
    ${breakdown.length ? `<div class="metrics">${breakdown.map(([name, value]) => `<div class="metric"><span>${name}</span><b>${value}</b></div>`).join('')}</div>` : ''}`;
}

function feeSource(id, label) {
  return `<p class="hint"><a href="https://sellercentral.amazon.com/help/hub/reference/external/${id}" target="_blank" rel="noopener">${label}</a></p>`;
}

function roundFee(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
