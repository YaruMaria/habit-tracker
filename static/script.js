document.addEventListener('DOMContentLoaded', function() {
    // Главная страница - обработка отметки дня
    if (document.querySelector('.mark-today-btn')) {
        // Отметка дня через кнопку
        document.querySelectorAll('.mark-today-btn').forEach(button => {
            button.addEventListener('click', function() {
                const habitId = this.dataset.habit;
                markToday(habitId);
            });
        });

        // Отметка дня через клик на день календаря
        document.querySelectorAll('.calendar-day.today:not(.marked)').forEach(day => {
            day.addEventListener('click', function() {
                const habitId = this.dataset.habit;
                markToday(habitId);
            });
        });
    }

    // Страница архива - загрузка данных
    if (document.querySelector('.habit-select-btn')) {
        document.querySelectorAll('.habit-select-btn').forEach(button => {
            button.addEventListener('click', function() {
                const habitId = this.dataset.habit;
                loadArchiveData(habitId);
            });
        });
    }
});

// Функция для отметки сегодняшнего дня
function markToday(habitId) {
    fetch('/mark_day', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ habit_id: habitId })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Обновляем интерфейс
            updateUIAfterMark(habitId, data);

            // Показываем уведомление
            showNotification('День успешно отмечен!', 'success');
        } else {
            showNotification(data.error || 'Произошла ошибка', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showNotification('Ошибка соединения с сервером', 'error');
    });
}

// Обновление UI после отметки дня
function updateUIAfterMark(habitId, data) {
    const card = document.querySelector(`[data-habit="${habitId}"]`).closest('.habit-card');

    // Обновляем прогресс в круге
    const progressText = card.querySelector('.progress-text');
    progressText.textContent = `${Math.round(data.progress)}%`;

    // Обновляем путь в SVG круге
    const circlePath = card.querySelector('.circle');
    circlePath.setAttribute('stroke-dasharray', `${data.progress}, 100`);

    // Обновляем текст с количеством отмеченных дней
    const daysText = card.querySelector('.progress-info strong');
    const totalDays = card.querySelector('.calendar-grid').children.length;
    daysText.textContent = `${data.marked_days.length}/${totalDays}`;

    // Обновляем кнопку
    const button = card.querySelector('.mark-today-btn');
    if (button) {
        button.innerHTML = '<i class="fas fa-check-double"></i> Сегодня отмечено';
        button.classList.remove('mark-today-btn');
        button.classList.add('marked-today-btn');
        button.disabled = true;
    }

    // Отмечаем день в календаре
    const todayElement = card.querySelector('.calendar-day.today');
    if (todayElement) {
        todayElement.classList.add('marked');
    }
}

// Загрузка данных архива
function loadArchiveData(habitId) {
    const archiveContent = document.getElementById('archive-content');
    archiveContent.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin fa-2x" style="color: #7d8c47;"></i>
            <p>Загрузка данных...</p>
        </div>
    `;

    fetch(`/get_archive_data?habit_id=${habitId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displayArchiveData(data);
            } else {
                archiveContent.innerHTML = `
                    <div class="error-message">
                        <i class="fas fa-exclamation-triangle fa-3x" style="color: #d32f2f;"></i>
                        <h3>Ошибка загрузки данных</h3>
                        <p>${data.error || 'Попробуйте еще раз'}</p>
                    </div>
                `;
            }
        })
        .catch(error => {
            console.error('Error:', error);
            archiveContent.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle fa-3x" style="color: #d32f2f;"></i>
                    <h3>Ошибка соединения</h3>
                    <p>Не удалось загрузить данные. Проверьте подключение к интернету.</p>
                </div>
            `;
        });
}

// Отображение данных архива
function displayArchiveData(data) {
    const archiveContent = document.getElementById('archive-content');

    if (data.months.length === 0) {
        archiveContent.innerHTML = `
            <div class="no-data-message">
                <i class="fas fa-inbox fa-3x" style="color: #9da989;"></i>
                <h3>Нет данных</h3>
                <p>Для привычки "${data.habit_name}" пока нет данных за прошлые месяцы.</p>
            </div>
        `;
        return;
    }

    let html = `
        <div class="habit-archive-header">
            <h2 style="color: #25391a;">
                <i class="fas fa-chart-bar"></i>
                ${data.habit_name} - История прогресса
            </h2>
            <p class="archive-subtitle">Всего месяцев: ${data.months.length}</p>
        </div>
        <div class="months-container">
    `;

    data.months.forEach(month => {
        html += `
            <div class="month-card">
                <div class="month-header">
                    <div class="month-title">
                        <i class="fas fa-calendar-alt"></i>
                        ${month.month_name}
                    </div>
                    <div class="month-progress">${month.progress}%</div>
                </div>

                <div class="month-stats">
                    <div><i class="fas fa-calendar-check"></i> Отмечено дней: <strong>${month.marked_count}/${month.days_in_month}</strong></div>
                    <div><i class="fas fa-percentage"></i> Прогресс: <strong>${month.progress}%</strong></div>
                </div>

                <div class="progress-bar-container">
                    <div class="progress-bar-bg">
                        <div class="progress-bar-fill" style="width: ${month.progress}%; background-color: #7d8c47;"></div>
                    </div>
                </div>

                <div class="archive-calendar">
                    <p><i class="fas fa-calendar-day"></i> Отмеченные дни в месяце:</p>
                    <div class="calendar-grid">
        `;

        // Отображаем все дни месяца
        for (let day = 1; day <= month.days_in_month; day++) {
            const isMarked = month.marked_days.includes(day);
            html += `
                <div class="calendar-day ${isMarked ? 'marked' : ''}">
                    ${day}
                </div>
            `;
        }

        html += `
                    </div>
                </div>
            </div>
        `;
    });

    html += `</div>`;

    archiveContent.innerHTML = html;

    // Добавляем стили для прогресс-бара
    const style = document.createElement('style');
    style.textContent = `
        .progress-bar-container {
            margin: 15px 0;
        }

        .progress-bar-bg {
            height: 20px;
            background-color: #e0e8d3;
            border-radius: 10px;
            overflow: hidden;
        }

        .progress-bar-fill {
            height: 100%;
            border-radius: 10px;
            transition: width 1s ease;
        }

        .habit-archive-header {
            background-color: #d2dec0;
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 25px;
        }

        .archive-subtitle {
            color: #5f7f3d;
            font-size: 1.1rem;
        }

        .loading, .error-message {
            text-align: center;
            padding: 60px 20px;
        }

        .loading p, .error-message p {
            margin-top: 15px;
            color: #768266;
        }

        .months-container {
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
    `;

    if (!document.querySelector('#archive-styles')) {
        style.id = 'archive-styles';
        document.head.appendChild(style);
    }
}

// Показать уведомление
function showNotification(message, type) {
    // Удаляем старое уведомление, если есть
    const oldNotification = document.querySelector('.notification');
    if (oldNotification) {
        oldNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;

    document.body.appendChild(notification);

    // Стили для уведомления
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
    `;

    if (type === 'success') {
        notification.style.backgroundColor = '#7d8c47';
    } else {
        notification.style.backgroundColor = '#d32f2f';
    }

    // Анимация
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // Автоматическое скрытие
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';

        const style2 = document.createElement('style');
        style2.textContent = `
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style2);

        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}