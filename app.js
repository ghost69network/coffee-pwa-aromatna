console.log('PWA Aromatna: app.js loaded');

let pendingUpdateSW = null;

window.updateSW = updateSW;
window.placeOrder = placeOrder;

if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const reg = await navigator.serviceWorker.register('./sw.js');
            console.log('SW зареєстровано!', reg);

            // Якщо зʼявилась нова версія SW
            reg.addEventListener('updatefound', () => {
                const newSW = reg.installing;
                if (!newSW) return;

                newSW.addEventListener('statechange', () => {
                    if (newSW.state === 'installed' && navigator.serviceWorker.controller) {
                        pendingUpdateSW = newSW;
                        console.log('Є нова версія SW — натисни "Оновити сайт".');
                    }
                });
            });
        } catch (err) {
            console.log('Помилка реєстрації SW:', err);
            alert('SW НЕ зареєструвався. Відкрий Console — там причина.');
        }
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('SW controller changed -> reload');
        window.location.reload();
    });

    navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data) alert(event.data);
    });
} else {
    alert('Цей браузер не підтримує Service Worker.');
}

window.addEventListener('online', () => {
    const el = document.getElementById('offline');
    if (el) el.style.display = 'none';
});

window.addEventListener('offline', () => {
    const el = document.getElementById('offline');
    if (el) el.style.display = 'block';
});

async function updateSW() {
    try {
        if (!('serviceWorker' in navigator)) {
            return alert('Service Worker не підтримується у цьому браузері.');
        }

        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return alert('SW не знайдено. Онови сторінку (Cmd+R) і перевір Console.');

        await reg.update();

        if (pendingUpdateSW) {
            const ok = confirm('Нова версія! Оновити зараз?');
            if (ok) pendingUpdateSW.postMessage({ action: 'skipWaiting' });
            return;
        }

        alert('Перевірив оновлення. Якщо нова версія є — вона зʼявиться після перезавантаження.');
    } catch (e) {
        console.log(e);
        alert('Помилка updateSW. Подивись Console.');
    }
}

async function placeOrder() {
    try {
        if (!('serviceWorker' in navigator)) {
            return alert('Service Worker не підтримується у цьому браузері.');
        }
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
            return alert('SW не активний/не зареєстрований. Перезавантаж сторінку і перевір Console.');
        }

        if (!('sync' in reg)) {
            return alert('Background Sync не підтримується в цьому браузері (Safari часто не підтримує).');
        }

        await reg.sync.register('send-order');
        alert('Замовлення в черзі! Відправиться автоматично при появі інтернету.');
    } catch (e) {
        console.log(e);
        alert('Помилка placeOrder. Подивись Console.');
    }
}
