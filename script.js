document.addEventListener('DOMContentLoaded', () => {
    // ЖЕСТКАЯ ПРИВЯЗКА: Находим все элементы
    const textArea = document.getElementById('text-area');
    const textDisplay = document.getElementById('text-display'); 
    const customCursor = document.getElementById('custom-cursor'); 
    const wordCountDisplay = document.getElementById('word-count'); 
    const copyButton = document.getElementById('copy-button'); 
    const clearButton = document.getElementById('clear-button'); 
    const settingsButton = document.getElementById('settings-button'); 
    const settingsModal = document.getElementById('settings-modal');   
    const closeModal = document.querySelector('.close-button');       
    
    // 🔥 WPM ЭЛЕМЕНТЫ
    const wpmDisplayBlock = document.getElementById('wpm-display');
    const wpmCountDisplay = document.getElementById('wpm-count');
    const wpmLabelDisplay = document.getElementById('wpm-label');
    
    // 🔥 Элементы для модалки подтверждения
    const confirmClearModal = document.getElementById('confirm-clear-modal');
    const confirmClearYes = document.getElementById('confirm-clear-yes');
    const confirmClearNo = document.getElementById('confirm-clear-no');
    
    // Элементы настроек
    const t9EnabledCheckbox = document.getElementById('t9-enabled');
    const t9DictionaryTextarea = document.getElementById('t9-dictionary');
    const soundEnabledCheckbox = document.getElementById('sound-enabled');
    const smoothTypingCheckbox = document.getElementById('smooth-typing-enabled'); 
    const smoothCursorCheckbox = document.getElementById('smooth-cursor-enabled'); 
    
    // 🔥 WPM НАСТРОЙКИ ЭЛЕМЕНТЫ
    const wpmEnabledCheckbox = document.getElementById('wpm-enabled');
    const wpmShowLabelCheckbox = document.getElementById('wpm-show-label');
    const wpmOpacitySlider = document.getElementById('wpm-opacity-slider'); 
    const wpmOpacityValue = document.getElementById('wpm-opacity-value'); 
    
    // Проверка наличия всех элементов
    if (!textArea || !customCursor || !wordCountDisplay || !textDisplay || !copyButton || !clearButton || !settingsButton || !settingsModal || !confirmClearModal || !confirmClearYes || !confirmClearNo || !wpmCountDisplay || !wpmLabelDisplay || !wpmDisplayBlock || !wpmOpacitySlider || !wpmOpacityValue) {
        console.error("Критическая ошибка: не удалось найти все необходимые элементы DOM.");
        return; 
    }

    let isSoundReady = false; 
    let typingTimeout; // Таймер для мигания каретки
    let previousText = textArea.value; 
    let T9_DICTIONARY = {}; 
    
    // 🔥 WPM ПЕРЕМЕННЫЕ (для реального времени)
    let typingStartTime = null; 
    let typedChars = 0; 
    let wpmIntervalId = null; // 🔥 ID для таймера WPM


    
    // --- НАСТРОЙКИ ПО УМОЛЧАНИЮ --- (Без изменений)
    const DEFAULT_SETTINGS = {
        t9Enabled: true,
        t9Dictionary: 'ч=я',
        soundEnabled: true,
        smoothTypingEnabled: true, 
        smoothCursorEnabled: true,
        wpmEnabled: true,
        wpmShowLabel: true,
        wpmOpacity: 40
    };
    
    // --- ФУНКЦИИ УПРАВЛЕНИЯ НАСТРОЙКАМИ --- (Без изменений в логике)
    function loadSettings() {
        const settings = JSON.parse(localStorage.getItem('wordCounterSettings')) || DEFAULT_SETTINGS;
        
        t9EnabledCheckbox.checked = settings.t9Enabled;
        t9DictionaryTextarea.value = settings.t9Dictionary;
        soundEnabledCheckbox.checked = settings.soundEnabled;
        smoothTypingCheckbox.checked = settings.smoothTypingEnabled;
        smoothCursorCheckbox.checked = settings.smoothCursorEnabled;
        
        wpmEnabledCheckbox.checked = settings.wpmEnabled;
        wpmShowLabelCheckbox.checked = settings.wpmShowLabel;
        wpmOpacitySlider.value = settings.wpmOpacity;

        applyCursorSmoothness(settings.smoothCursorEnabled); 
        applyWpmSettings(settings.wpmEnabled, settings.wpmShowLabel, settings.wpmOpacity);

        parseT9Dictionary(settings.t9Dictionary);
    }

    function saveSettings() {
        const settings = {
            t9Enabled: t9EnabledCheckbox.checked,
            t9Dictionary: t9DictionaryTextarea.value,
            soundEnabled: soundEnabledCheckbox.checked,
            smoothTypingEnabled: smoothTypingCheckbox.checked,
            smoothCursorEnabled: smoothCursorCheckbox.checked,
            wpmEnabled: wpmEnabledCheckbox.checked,
            wpmShowLabel: wpmShowLabelCheckbox.checked,
            wpmOpacity: parseInt(wpmOpacitySlider.value)
        };
        localStorage.setItem('wordCounterSettings', JSON.stringify(settings));
        
        parseT9Dictionary(settings.t9Dictionary);
        applyCursorSmoothness(settings.smoothCursorEnabled);
        applyWpmSettings(settings.wpmEnabled, settings.wpmShowLabel, settings.wpmOpacity);
        
        updateTextDisplay(textArea.value, previousText, true); 
    }
    
    function applyWpmSettings(enabled, showLabel, opacity) {
        // Прозрачность
        const opacityValue = (opacity / 100).toFixed(2);
        document.documentElement.style.setProperty('--wpm-opacity', opacityValue);
        wpmOpacityValue.textContent = opacity; 
        
        // Видимость
        wpmDisplayBlock.style.display = enabled ? 'block' : 'none';
        wpmLabelDisplay.style.display = showLabel ? 'inline' : 'none';
        
        if (enabled && textArea.value.length > 0) {
             startWpmCounter(); // Запуск таймера если включено и есть текст
        } else {
             stopWpmCounter(); // Остановка таймера если выключено или нет текста
        }
    }


    function parseT9Dictionary(text) {
        T9_DICTIONARY = {};
        const pairs = text.split(',');
        pairs.forEach(pair => {
            const [key, value] = pair.trim().split('=').map(s => s.trim().toLowerCase());
            if (key && value) {
                T9_DICTIONARY[key] = value;
            }
        });
        updateCounts(); 
    }
    
    function applyCursorSmoothness(enabled) {
        customCursor.style.transition = enabled 
            ? 'transform 0.3s ease-out, opacity 0.2s, background-color 0.2s' 
            : 'none';
    }


    function getCorrectedText(text) {
        if (!T9_DICTIONARY || !t9EnabledCheckbox.checked) {
             return text; 
        }
        // ... (Твой код T9 логики для копирования/счёта) ...
        return text.split(/(\s+)/).map(segment => {
            if (segment.match(/\s+/)) {
                return segment; 
            }
            const cleanWord = segment.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").toLowerCase();
            return T9_DICTIONARY[cleanWord] || segment;
        }).join('');
    }

    // 🚀 СУПЕР ОПТИМИЗАЦИЯ ТЕКСТА
    function updateTextDisplay(currentText, oldText, forceReset = false) {
        
        // 1. СЛУЧАЙ ОТКЛЮЧЕНИЯ ПЛАВНОСТИ / ВСТАВКИ / T9-СБРОСА
        if (!smoothTypingCheckbox.checked || forceReset || Math.abs(currentText.length - oldText.length) > 1) {
             // 💥 ОПТИМИЗАЦИЯ: Просто обновляем textContent
             if (textDisplay.textContent !== currentText) {
                 textDisplay.textContent = currentText; 
             }
             return;
        }

        const currentLength = currentText.length;
        const previousLength = oldText.length;
        
        // 2. Обработка удаления (Backspace/Delete) - ОДИН СИМВОЛ
        if (currentLength < previousLength) {
            // Удаляем только последний элемент (span)
            if (textDisplay.lastChild) {
                textDisplay.removeChild(textDisplay.lastChild);
            }
            return;
        }

        // 3. Обработка новой буквы - ОДИН СИМВОЛ
        if (currentLength > previousLength) {
            const newChar = currentText.substring(previousLength, currentLength); 
            
            const newSpan = document.createElement('span');
            newSpan.style.opacity = '0';
            newSpan.style.transition = 'opacity 0.4s ease-out'; 
            
            if (newChar === '\n') {
                newSpan.innerHTML = '<br>';
            } else {
                newSpan.textContent = newChar;
            }
            
            textDisplay.appendChild(newSpan);
            
            // Запускаем анимацию opacity
            requestAnimationFrame(() => {
                newSpan.style.opacity = '1';
            });
        }
    }

    // --- ГЛОБАЛЬНАЯ НАСТРОЙКА ЗВУКА --- (Без изменений)
    const universalKeySound = new Audio('key_press.wav');
    const AUDIO_CONTEXT = new (window.AudioContext || window.webkitAudioContext)();
    
    // --- 1. Загрузка, Сохранение и Прокрутка ---
    loadSettings(); 
    
    const savedText = localStorage.getItem('myWordCounterText');
    if (savedText) {
        textArea.value = savedText;
        previousText = savedText;
        updateTextDisplay(savedText, '', true); 
        scrollTextToBottom();
    } else {
        previousText = '';
        textDisplay.innerHTML = ''; 
    }
    updateCounts(); 

    // 🔥 WPM ЛОГИКА - СТАРТ/СТОП/ОБНОВЛЕНИЕ
    function startWpmCounter() {
        if (!wpmEnabledCheckbox.checked) return;
        if (wpmIntervalId) return; // Уже запущен

        typingStartTime = Date.now();
        // typedChars = 0; // Оставляем текущее значение, если печатали, чтобы не сбрасывать
        
        // Устанавливаем таймер на 500 мс (0.5 секунды)
        wpmIntervalId = setInterval(updateWpmCount, 500); 
    }
    
    function stopWpmCounter() {
        if (wpmIntervalId) {
            clearInterval(wpmIntervalId);
            wpmIntervalId = null;
        }
        typingStartTime = null;
        typedChars = 0;
        wpmCountDisplay.textContent = '0'; 
    }
    
    function updateWpmCount() {
        if (!wpmEnabledCheckbox.checked || !typingStartTime) {
            // Если WPM отключен или таймер не запущен - останавливаем
            stopWpmCounter(); 
            return;
        }
        
        const timeElapsedInMinutes = (Date.now() - typingStartTime) / 60000;
        
        if (timeElapsedInMinutes > 0) {
            // WPM = (Количество символов / 5) / Время в минутах
            const wpm = Math.round((typedChars / 5) / timeElapsedInMinutes); 
            wpmCountDisplay.textContent = wpm;
        } else {
            wpmCountDisplay.textContent = '0';
        }
        
        // 💥 Проверка на "молчание" (нет ввода 2 секунды)
        // Если прошло 2000 мс с последнего ввода, то сбрасываем счетчик и останавливаем его
        if (Date.now() - lastActivityTime > 2000) {
            stopWpmCounter();
        }
    }
    
    let lastActivityTime = Date.now(); // Для отслеживания активности


    // КЛЮЧЕВОЙ ОБРАБОТЧИК: INPUT
    textArea.addEventListener('input', () => {
        let currentText = textArea.value;
        const oldText = previousText;
        let cursorPosition = textArea.selectionStart;
        let t9Applied = false;
        
        // 1. ЛОГИКА АВТОЗАМЕНЫ T9 (Без изменений)
        if (t9EnabledCheckbox.checked && Object.keys(T9_DICTIONARY).length > 0 && 
            currentText.length > oldText.length && currentText[cursorPosition - 1] === ' ') {
            // ... (Твой код T9 логики) ...
            
            const textBeforeSpace = currentText.substring(0, cursorPosition - 1); 
            const match = textBeforeSpace.match(/([^\s]+)$/);
            
            if (match) {
                const wordToReplace = match[1];
                const wordStart = textBeforeSpace.lastIndexOf(wordToReplace);
                const cleanWord = wordToReplace.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").toLowerCase();
                
                if (T9_DICTIONARY[cleanWord]) {
                    const replacement = T9_DICTIONARY[cleanWord];
                    
                    const newText = currentText.substring(0, wordStart) + 
                                     replacement + 
                                     currentText.substring(wordStart + wordToReplace.length);

                    textArea.value = newText;
                    
                    const newCursorPosition = wordStart + replacement.length + 1; 
                    textArea.setSelectionRange(newCursorPosition, newCursorPosition);

                    currentText = newText; 
                    cursorPosition = newCursorPosition; 
                    t9Applied = true; 
                }
            }
        }
        
        // 2. WPM ЛОГИКА - СТАРТ и СЧЁТ СИМВОЛОВ
        if (wpmEnabledCheckbox.checked) {
            // Считаем только добавленные символы (не T9-замену, не Backspace)
            if (currentText.length > oldText.length && !t9Applied) {
                typedChars += (currentText.length - oldText.length);
            } 
            // При вводе (если WPM включен) - запускаем или перезапускаем таймер
            startWpmCounter();
            lastActivityTime = Date.now(); // Обновляем время активности
        } else {
             stopWpmCounter();
        }


        localStorage.setItem('myWordCounterText', currentText);
        
        // Обновляем текст с учетом T9 (если T9 сработал или вставка - forceReset=true)
        updateTextDisplay(currentText, oldText, t9Applied || Math.abs(currentText.length - oldText.length) > 1); 
        previousText = currentText; 
        
        updateCounts(); 
        scrollTextToBottom(); 
        
    });
    
    // --- ФУНКЦИОНАЛ НАСТРОЕК --- (Без изменений)
    settingsButton.addEventListener('click', () => {
        settingsModal.style.display = 'block';
    });
    
    closeModal.addEventListener('click', () => {
        settingsModal.style.display = 'none';
        saveSettings(); 
    });

    window.addEventListener('click', (event) => {
        if (event.target == settingsModal) {
            settingsModal.style.display = 'none';
            saveSettings(); 
        }
    });
    
    [t9EnabledCheckbox, t9DictionaryTextarea, soundEnabledCheckbox, smoothTypingCheckbox, smoothCursorCheckbox, wpmEnabledCheckbox, wpmShowLabelCheckbox].forEach(el => {
        el.addEventListener(el.tagName === 'TEXTAREA' ? 'input' : 'change', saveSettings);
    });
    
    wpmOpacitySlider.addEventListener('input', () => {
        const opacity = parseInt(wpmOpacitySlider.value);
        const opacityValue = (opacity / 100).toFixed(2);
        document.documentElement.style.setProperty('--wpm-opacity', opacityValue);
        wpmOpacityValue.textContent = opacity;
    });


    // --- НОВАЯ ФУНКЦИЯ ДЛЯ ОЧИСТКИ ТЕКСТА ---
    function clearText() {
        textArea.value = '';
        localStorage.setItem('myWordCounterText', '');
        textDisplay.innerHTML = ''; 
        previousText = '';
        updateCounts();
        updateCursorPosition();
        stopWpmCounter(); 
        lastActivityTime = Date.now(); // Сброс времени активности

        confirmClearModal.style.display = 'none';
        
        // Анимация кнопки
        clearButton.style.borderColor = 'var(--accent-color)';
        clearButton.style.color = 'var(--accent-color)';
        clearButton.style.background = 'rgba(208, 0, 0, 0.1)';
        setTimeout(() => {
            clearButton.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            clearButton.style.color = 'rgba(255, 255, 255, 0.4)';
            clearButton.style.background = 'transparent';
        }, 300);
    }
    
    // --- ФУНКЦИОНАЛ КНОПОК --- (Без изменений)
    clearButton.addEventListener('click', () => {
        if (textArea.value.length > 0) {
            confirmClearModal.style.display = 'block';
        }
    });
    
    confirmClearYes.addEventListener('click', () => {
        clearText();
    });
    
    confirmClearNo.addEventListener('click', () => {
        confirmClearModal.style.display = 'none';
    });
    
    window.addEventListener('click', (event) => {
        if (event.target == confirmClearModal) {
            confirmClearModal.style.display = 'none';
        }
    });
    
    copyButton.addEventListener('click', async () => {
        const textToCopy = getCorrectedText(textArea.value);
        const originalTooltip = copyButton.dataset.tooltip;
        
        // ... (Твой код копирования) ...
        try {
            await navigator.clipboard.writeText(textToCopy);
            copyButton.dataset.tooltip = 'Скопировано!';
            copyButton.style.borderColor = 'var(--accent-color)';
            copyButton.style.color = 'var(--accent-color)';
            copyButton.style.background = 'rgba(208, 0, 0, 0.1)';
            
        } catch (err) {
            copyButton.dataset.tooltip = 'Ошибка';
        }
        
        setTimeout(() => {
            copyButton.dataset.tooltip = originalTooltip;
            copyButton.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            copyButton.style.color = 'rgba(255, 255, 255, 0.4)';
            copyButton.style.background = 'transparent';
        }, 2000);
    });
    
    function scrollTextToBottom() {
        textArea.scrollTop = textArea.scrollHeight;
        syncScroll();
    }
    
    function syncScroll() {
        textDisplay.scrollTop = textArea.scrollTop;
        // Обновляем позицию каретки после синхронизации
        updateCursorPosition(); 
    }
    textArea.addEventListener('scroll', syncScroll); 
    
    function updateCounts() {
        const correctedText = getCorrectedText(textArea.value); 
        const words = correctedText.trim().split(/\s+/).filter(word => word.length > 0);
        const wordCount = words.length;
        wordCountDisplay.textContent = wordCount; 
    }
    
    // --- 2. Звук печати и УПРАВЛЕНИЕ КАРЕТКОЙ ---
    document.addEventListener('click', activateSound, { once: true });
    document.addEventListener('keydown', activateSound, { once: true });

    function activateSound() {
        isSoundReady = true;
        if (AUDIO_CONTEXT.state === 'suspended') {
            AUDIO_CONTEXT.resume().catch(e => console.error("Не удалось возобновить AudioContext:", e));
        }
        
        textArea.removeEventListener('keydown', handleKeyPress);
        textArea.addEventListener('keydown', handleKeyPress);
    }

    function handleKeyPress(e) {
        if (!isSoundReady) return; 
        
        customCursor.classList.add('is-typing');
        
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
            customCursor.classList.remove('is-typing');
        }, 300); // 300мс задержки

        if (!soundEnabledCheckbox.checked) return; 

        const key = e.key;
        if (key.length > 1 && key !== ' ') {
            return; 
        }
        
        universalKeySound.currentTime = 0; 
        universalKeySound.play().catch(error => {
             // Игнорируем частые ошибки Promise
        });
        
        lastActivityTime = Date.now(); // Обновляем время активности при нажатии клавиши
        if(wpmEnabledCheckbox.checked) startWpmCounter(); // Гарантированный старт
    }
    
    // --- 3. 💥 ИСПРАВЛЕННАЯ ЛОГИКА ПЛАВНОЙ КАРЕТКИ ---
    
    function updateCursorPosition() {
        if (document.activeElement !== textArea || textArea.selectionStart !== textArea.value.length) {
            // Каретка отображается только если фокус и курсор в конце текста
            customCursor.style.opacity = '0'; 
            return;
        }
        
        // 🚀 ОПТИМИЗАЦИЯ: Теперь ищем последний элемент в textDisplay
        const lastElement = textDisplay.lastChild;
        const mainContent = document.querySelector('.main-content');
        
        if (!mainContent || !lastElement) {
             // Если текста нет, ставим каретку в начало (0, 0)
             const padding = 15;
             customCursor.style.transform = `translate(${padding - 2}px, ${padding - 2}px)`;
             customCursor.style.opacity = '1'; 
             return;
        }

        let rect;
        
        // 1. Попытка получить позицию последнего символа
        if (lastElement.nodeType === Node.ELEMENT_NODE) {
             rect = lastElement.getBoundingClientRect();
        } else {
             // Если последний элемент - это текст (хотя у нас всегда span), берем rect родителя
             rect = lastElement.parentElement.getBoundingClientRect();
        }
        
        const mainRect = mainContent.getBoundingClientRect();

        // 2. Если позиции есть - рассчитываем
        if (rect && mainRect) {
            // Координаты относительно .main-content (родителя textDisplay)
            let x = rect.right - mainRect.left;
            let y = rect.top - mainRect.top;
            
            // Если последний элемент - это <br> (перенос строки)
            if (lastElement.tagName === 'BR') {
                 // Сбрасываем X в начало строки и сдвигаем Y на следующую строку
                 x = 15; // padding
                 y += parseFloat(getComputedStyle(lastElement).lineHeight || getComputedStyle(textDisplay).lineHeight);
            }
            
            // Если курсор не в конце строки (этот случай не должен возникать, но на всякий)
            if (textArea.selectionStart !== textArea.value.length) {
                customCursor.style.opacity = '0';
                return;
            }

            // Мгновенное обновление позиции, если плавность выключена
            if (!smoothCursorCheckbox.checked) {
                customCursor.style.transition = 'none';
            }
            
            // Коррекция: -13px по X для центрирования 2px каретки
            //           -11px по Y для выравнивания по тексту
            customCursor.style.transform = `translate(${x + 1}px, ${y + 3}px)`;
            
            // Восстанавливаем плавность после мгновенного перемещения
            if (!smoothCursorCheckbox.checked) {
                requestAnimationFrame(() => {
                    applyCursorSmoothness(true); 
                });
            }

            customCursor.style.opacity = '1';
        } else {
             // Если не получилось найти rect (ошибка или пусто)
             customCursor.style.opacity = '0';
        }
    }
    
    // Обработчики, которые теперь вызывают коррекцию позиции
    textArea.addEventListener('focus', updateCursorPosition);
    textArea.addEventListener('blur', () => {
        customCursor.style.opacity = '0';
        clearTimeout(typingTimeout);
        customCursor.classList.remove('is-typing'); 
    });
    // Keyup нужен чтобы каретка двигалась сразу после отпускания клавиши (включая стрелки)
    // Но мы показываем каретку только в конце, поэтому достаточно input и scroll.
    textArea.addEventListener('keyup', (e) => {
        if (e.key.startsWith('Arrow')) {
             updateCursorPosition();
             syncScroll();
        }
    });
    textArea.addEventListener('mouseup', updateCursorPosition);
    textArea.addEventListener('scroll', syncScroll); 
    textArea.addEventListener('input', updateCursorPosition); // Обновляем каретку при вводе
    
    updateCursorPosition();
});

