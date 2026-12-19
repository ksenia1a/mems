/**
 * Скрипт сайта "МемМастер" (конструктор мемов)
 * - мобильное меню
 * - валидация форм (focus/blur + submit)
 * - фильтр/поиск шаблонов (делегирование)
 * - конструктор мема: drag'n'drop стикеров мышью + выбор шаблона
 */

document.addEventListener('DOMContentLoaded', function () {
  initMobileNav();
  initFeedbackForms();
  initTemplateFilter();
  initMemeBuilder();
});

/* -------------------- Мобильное меню -------------------- */
function initMobileNav() {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });
  nav.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    if (window.matchMedia('(max-width: 760px)').matches) {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Открыть меню');
    }
  });
}

/* -------------------- Формы: focus/blur + submit -------------------- */
function initFeedbackForms() {
  var forms = document.querySelectorAll('form[data-validate="true"]');
  forms.forEach(function (form) { attachFormValidation(form); });
}

function attachFormValidation(form) {
  var fields = form.querySelectorAll('input, textarea, select');

  // Делегирование: focusin/focusout на форме
  form.addEventListener('focusin', function (event) {
    var field = event.target;
    if (!isFormField(field)) return;
    var wrapper = field.closest('.field');
    if (wrapper) wrapper.classList.add('is-focused');
    clearFieldError(field);
  });
  form.addEventListener('focusout', function (event) {
    var field = event.target;
    if (!isFormField(field)) return;
    var wrapper = field.closest('.field');
    if (wrapper) wrapper.classList.remove('is-focused');
    validateField(field);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var status = form.querySelector('.form-status');
    var isValid = true;
    var firstInvalid = null;

    fields.forEach(function (field) {
      if (!isFormField(field)) return;
      var fieldValid = validateField(field);
      if (!fieldValid) {
        isValid = false;
        if (!firstInvalid) firstInvalid = field;
      }
    });

    if (!isValid) {
      showStatus(status, 'error', 'Пожалуйста, проверьте выделенные поля и исправьте ошибки.');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    var formName = form.getAttribute('data-form-name') || 'Форма';
    var nameField = form.querySelector('[name="name"]');
    var personName = nameField && nameField.value.trim() ? nameField.value.trim() : 'Гость';

    showStatus(status, 'success', 'Спасибо, ' + personName + '! Сообщение подготовлено. Сейчас откроется почтовая программа для отправки.');
    var mailto = buildMailto(form, formName);
    form.reset();
    fields.forEach(function (field) { if (isFormField(field)) clearFieldError(field); });

    window.setTimeout(function () { window.location.href = mailto; }, 600);
  });
}

function isFormField(el) {
  if (!el || !el.tagName) return false;
  var tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') {
    var type = (el.getAttribute('type') || '').toLowerCase();
    return ['text', 'email', 'tel', 'date', 'checkbox', 'radio', 'number'].indexOf(type) !== -1;
  }
  return false;
}

function validateField(field) {
  var value = (field.value || '').trim();
  var type = (field.getAttribute('type') || '').toLowerCase();
  var name = field.getAttribute('name') || '';
  var required = field.hasAttribute('required');
  var minLength = field.getAttribute('minlength') ? parseInt(field.getAttribute('minlength'), 10) : null;

  if (type === 'checkbox') {
    if (required && !field.checked) return setFieldError(field, 'Нужно отметить это поле, чтобы продолжить.');
    clearFieldError(field); return true;
  }
  if (!value) {
    if (required) return setFieldError(field, 'Это поле обязательно для заполнения.');
    clearFieldError(field); return true;
  }
  if (minLength && value.length < minLength) return setFieldError(field, 'Минимальная длина: ' + minLength + ' символа(ов).');
  if (type === 'email') {
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(value)) return setFieldError(field, 'Введите корректный e-mail, например name@example.ru.');
  }
  if (type === 'tel' && value.length > 0) {
    var phonePattern = /^[0-9+\-\s()]{7,20}$/;
    if (!phonePattern.test(value)) return setFieldError(field, 'Введите корректный телефон.');
  }
  if (name === 'name' && value.length < 2) return setFieldError(field, 'Введите имя (минимум 2 символа).');

  clearFieldError(field);
  return true;
}

function setFieldError(field, message) {
  field.classList.add('input-error');
  field.setAttribute('aria-invalid', 'true');
  var errorEl = getErrorElement(field);
  if (errorEl) errorEl.textContent = message;
  return false;
}
function clearFieldError(field) {
  field.classList.remove('input-error');
  field.removeAttribute('aria-invalid');
  var errorEl = getErrorElement(field);
  if (errorEl) errorEl.textContent = '';
}
function getErrorElement(field) {
  var wrapper = field.closest('.field');
  if (!wrapper) return null;
  return wrapper.querySelector('.error-message');
}
function showStatus(statusEl, type, message) {
  if (!statusEl) return;
  statusEl.className = 'form-status ' + type;
  statusEl.textContent = message;
}

function buildMailto(form, formName) {
  var recipient = 'alekseeva.ksenia.study@mail.ru';
  var subject = formName + ' — сайт «МемМастер»';
  var lines = [];
  var elements = form.querySelectorAll('input, textarea, select');
  elements.forEach(function (el) {
    if (!el.name) return;
    var type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'submit' || type === 'button' || type === 'hidden') return;
    if (type === 'checkbox') { lines.push(getFieldLabel(form, el) + ': ' + (el.checked ? 'Да' : 'Нет')); return; }
    var value = (el.value || '').trim();
    if (value) lines.push(getFieldLabel(form, el) + ': ' + value);
  });
  lines.push('');
  lines.push('Отправлено со страницы: ' + document.title);
  return 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
}
function getFieldLabel(form, field) {
  var id = field.getAttribute('id');
  if (id) {
    var label = form.querySelector('label[for="' + id + '"]');
    if (label) return label.textContent.replace('*', '').trim();
  }
  return field.name || 'Поле';
}

/* -------------------- Фильтр шаблонов (делегирование) -------------------- */
function initTemplateFilter() {
  var catalog = document.getElementById('template-catalog');
  var searchInput = document.getElementById('template-search');
  var categorySelect = document.getElementById('template-category');
  var countEl = document.getElementById('template-count');
  var resetBtn = document.getElementById('template-reset');
  if (!catalog) return;

  function applyFilters() {
    var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var category = categorySelect ? categorySelect.value : 'all';
    var items = catalog.querySelectorAll('.catalog-card');
    var visible = 0;
    items.forEach(function (item) {
      var name = (item.getAttribute('data-name') || '').toLowerCase();
      var itemCategory = item.getAttribute('data-category') || '';
      var keywords = (item.getAttribute('data-keywords') || '').toLowerCase();
      var matchesQuery = !query || name.indexOf(query) !== -1 || keywords.indexOf(query) !== -1;
      var matchesCategory = category === 'all' || itemCategory === category;
      var show = matchesQuery && matchesCategory;
      item.classList.toggle('is-hidden', !show);
      if (show) visible++;
    });
    if (countEl) {
      countEl.textContent = 'Показано шаблонов: ' + visible;
      if (visible === 0) countEl.textContent += '. Попробуйте изменить запрос или категорию.';
    }
  }

  // Делегирование событий: клик по тегу внутри каталога
  catalog.addEventListener('click', function (event) {
    var tagBtn = event.target.closest('[data-filter-tag]');
    if (!tagBtn) return;
    var tag = tagBtn.getAttribute('data-filter-tag');
    if (searchInput) searchInput.value = tag;
    applyFilters();
    if (searchInput) searchInput.focus();
  });

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  if (categorySelect) categorySelect.addEventListener('change', applyFilters);
  if (resetBtn) resetBtn.addEventListener('click', function () {
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = 'all';
    applyFilters();
  });
  applyFilters();
}

/* -------------------- Конструктор мема: выбор шаблона + Drag'n'Drop -------------------- */
function initMemeBuilder() {
  var canvas = document.getElementById('meme-canvas');
  var palette = document.getElementById('sticker-palette');
  var dropzone = document.getElementById('sticker-dropzone');
  var topTextInput = document.getElementById('meme-top-text');
  var bottomTextInput = document.getElementById('meme-bottom-text');
  var topText = document.getElementById('meme-text-top');
  var bottomText = document.getElementById('meme-text-bottom');
  var stickersLayer = document.getElementById('meme-stickers-layer');
  var bgImage = document.getElementById('meme-bg');
  var templatePicker = document.getElementById('template-picker');
  var clearBtn = document.getElementById('clear-stickers');
  var resetBtn = document.getElementById('reset-meme');
  var planField = document.getElementById('meme-plan');
  if (!canvas || !palette || !dropzone) return;

  /* Обновление текста на меме */
  function syncText() {
    if (topText && topTextInput) topText.textContent = topTextInput.value;
    if (bottomText && bottomTextInput) bottomText.textContent = bottomTextInput.value;
    syncPlan();
  }
  if (topTextInput) topTextInput.addEventListener('input', syncText);
  if (bottomTextInput) bottomTextInput.addEventListener('input', syncText);

  /* Выбор шаблона (делегирование) */
  if (templatePicker) {
    templatePicker.addEventListener('click', function (event) {
      var btn = event.target.closest('.template-pick');
      if (!btn) return;
      var src = btn.getAttribute('data-src');
      var name = btn.getAttribute('data-name') || 'Шаблон';
      if (bgImage && src) {
        bgImage.src = src;
        bgImage.alt = 'Шаблон мема: ' + name;
      }
      var buttons = templatePicker.querySelectorAll('.template-pick');
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      syncPlan();
    });
  }

  /* Drag and Drop стикеров мышью (события мыши) */
  var draggedItem = null;
  var sourceList = null;
  var offsetX = 0;
  var offsetY = 0;
  var placeholder = null;

  // Делегирование: mousedown на документе
  document.addEventListener('mousedown', function (event) {
    if (event.button !== 0) return;
    var item = event.target.closest('.palette-item, .canvas-item');
    if (!item) return;
    if (!palette.contains(item) && !dropzone.contains(item)) return;
    if (event.target.closest('button, a, input, textarea, select')) return;
    event.preventDefault();
    startDrag(item, event);
  });

  function startDrag(item, event) {
    draggedItem = item;
    sourceList = item.parentElement;
    var rect = item.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;

    placeholder = document.createElement('li');
    placeholder.className = 'canvas-item placeholder';
    placeholder.style.height = rect.height + 'px';
    placeholder.style.minWidth = Math.max(80, rect.width) + 'px';
    placeholder.style.borderStyle = 'dashed';
    placeholder.style.background = '#eef0ff';
    placeholder.style.boxShadow = 'none';
    placeholder.style.cursor = 'default';
    placeholder.innerHTML = '<span class="item-label" style="color:#777;font-weight:400;">Сюда</span>';

    item.classList.add('dragging');
    item.style.position = 'fixed';
    item.style.left = rect.left + 'px';
    item.style.top = rect.top + 'px';
    item.style.width = rect.width + 'px';
    item.style.zIndex = '1000';
    item.style.pointerEvents = 'none';
    item.style.margin = '0';

    sourceList.insertBefore(placeholder, item.nextSibling);
    document.body.appendChild(item);

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  function onMouseMove(event) {
    if (!draggedItem) return;
    draggedItem.style.left = (event.clientX - offsetX) + 'px';
    draggedItem.style.top = (event.clientY - offsetY) + 'px';

    var targetList = getDropList(event.clientX, event.clientY);
    clearDropHighlights();

    if (targetList) {
      targetList.classList.add('drag-over');
      placePlaceholder(targetList, event.clientX, event.clientY);
    }

    // Подсветка холста, если тащим над ним
    var canvasRect = canvas.getBoundingClientRect();
    if (event.clientX >= canvasRect.left && event.clientX <= canvasRect.right &&
        event.clientY >= canvasRect.top && event.clientY <= canvasRect.bottom) {
      canvas.classList.add('drag-over');
    } else {
      canvas.classList.remove('drag-over');
    }
  }

  function onMouseUp(event) {
    if (!draggedItem) return;
    var canvasRect = canvas.getBoundingClientRect();
    var overCanvas = event.clientX >= canvasRect.left && event.clientX <= canvasRect.right &&
                     event.clientY >= canvasRect.top && event.clientY <= canvasRect.bottom;

    var targetList = (placeholder && placeholder.parentElement && (placeholder.parentElement === palette || placeholder.parentElement === dropzone))
      ? placeholder.parentElement : null;

    clearDropHighlights();
    canvas.classList.remove('drag-over');

    draggedItem.classList.remove('dragging');
    draggedItem.style.position = '';
    draggedItem.style.left = '';
    draggedItem.style.top = '';
    draggedItem.style.width = '';
    draggedItem.style.zIndex = '';
    draggedItem.style.pointerEvents = '';
    draggedItem.style.margin = '';

    // Если бросили над холстом — добавляем стикер на холст и возвращаем элемент в палитру
    if (overCanvas) {
      var emoji = draggedItem.getAttribute('data-sticker') || draggedItem.textContent.trim();
      addStickerToCanvas(emoji, event.clientX - canvasRect.left, event.clientY - canvasRect.top);
      // Возвращаем элемент в исходный список (палитра остаётся источником)
      if (sourceList) sourceList.appendChild(draggedItem);
    } else if (targetList) {
      targetList.insertBefore(draggedItem, placeholder);
    } else if (sourceList) {
      sourceList.appendChild(draggedItem);
    }

    if (placeholder && placeholder.parentElement) placeholder.parentElement.removeChild(placeholder);
    placeholder = null;
    draggedItem = null;
    sourceList = null;

    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);

    syncPlan();
  }

  function getDropList(x, y) {
    var lists = [palette, dropzone];
    for (var i = 0; i < lists.length; i++) {
      var rect = lists[i].getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return lists[i];
    }
    return null;
  }

  function placePlaceholder(targetList, mouseX, mouseY) {
    if (!placeholder) return;
    var items = Array.prototype.slice.call(targetList.querySelectorAll('.palette-item:not(.dragging):not(.placeholder), .canvas-item:not(.dragging):not(.placeholder)'));
    if (items.length === 0) { targetList.appendChild(placeholder); return; }
    var inserted = false;
    for (var i = 0; i < items.length; i++) {
      var rect = items[i].getBoundingClientRect();
      var midY = rect.top + rect.height / 2;
      var midX = rect.left + rect.width / 2;
      // для flex-wrap учитываем строку
      var sameRow = mouseY >= rect.top && mouseY <= rect.bottom;
      if ((sameRow && mouseX < midX) || (!sameRow && mouseY < midY)) {
        targetList.insertBefore(placeholder, items[i]);
        inserted = true;
        break;
      }
    }
    if (!inserted) targetList.appendChild(placeholder);
  }

  function clearDropHighlights() {
    palette.classList.remove('drag-over');
    dropzone.classList.remove('drag-over');
  }

  function addStickerToCanvas(emoji, x, y) {
    if (!stickersLayer) return;
    var span = document.createElement('span');
    span.className = 'meme-sticker';
    span.textContent = emoji;
    span.style.left = x + 'px';
    span.style.top = y + 'px';
    stickersLayer.appendChild(span);
  }

  function syncPlan() {
    if (!planField) return;
    var items = dropzone.querySelectorAll('.palette-item, .canvas-item');
    var names = [];
    items.forEach(function (item) {
      var name = item.getAttribute('data-sticker-name') || item.getAttribute('data-sticker') || item.textContent.trim();
      names.push(name);
    });
    var top = topTextInput ? topTextInput.value.trim() : '';
    var bottom = bottomTextInput ? bottomTextInput.value.trim() : '';
    var bg = bgImage ? (bgImage.getAttribute('alt') || 'Шаблон') : 'Шаблон';
    var stickerCount = stickersLayer ? stickersLayer.querySelectorAll('.meme-sticker').length : 0;
    var parts = [];
    parts.push('Шаблон: ' + bg);
    if (top) parts.push('Верхний текст: ' + top);
    if (bottom) parts.push('Нижний текст: ' + bottom);
    if (names.length) parts.push('Стикеры в наборе: ' + names.join(', '));
    parts.push('Стикеров на холсте: ' + stickerCount);
    planField.value = parts.join('. ') + '.';
  }

  /* Очистка стикеров с холста */
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (stickersLayer) stickersLayer.innerHTML = '';
      syncPlan();
    });
  }

  /* Полный сброс */
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (topTextInput) topTextInput.value = 'КОГДА СДАЛ ПРОЕКТ';
      if (bottomTextInput) bottomTextInput.value = 'И ВСЁ ЗАРАБОТАЛО С ПЕРВОГО РАЗА';
      if (stickersLayer) stickersLayer.innerHTML = '';
      // вернуть все элементы из dropzone в palette
      var items = Array.prototype.slice.call(dropzone.querySelectorAll('.palette-item, .canvas-item'));
      items.forEach(function (item) { palette.appendChild(item); });
      syncText();
    });
  }

  // Делегирование: двойной клик по стикеру переносит между палитрой и зоной
  document.addEventListener('dblclick', function (event) {
    var item = event.target.closest('.palette-item, .canvas-item');
    if (!item) return;
    if (palette.contains(item)) { dropzone.appendChild(item); syncPlan(); }
    else if (dropzone.contains(item)) { palette.appendChild(item); syncPlan(); }
  });

  // Клавиатура: Enter/Пробел переносит элемент (доступность)
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    var item = event.target.closest('.palette-item, .canvas-item');
    if (!item) return;
    if (!palette.contains(item) && !dropzone.contains(item)) return;
    event.preventDefault();
    if (palette.contains(item)) dropzone.appendChild(item);
    else palette.appendChild(item);
    syncPlan();
    item.focus();
  });

  syncText();
}
