let db = JSON.parse(localStorage.getItem('suzuki_db')) || [];

// وظيفة لتنسيق التاريخ للصيغة المطلوبة: DD-MM-YYYY
function formatDate(dateObj) {
    const d = dateObj.getDate();
    const m = dateObj.getMonth() + 1;
    const y = dateObj.getFullYear();
    return `${d}-${m}-${y}`;
}

function showPage(id) {
    document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById(id);
    if (target) target.classList.remove('hidden');
    window.scrollTo(0, 0);
    if (id === 'history-page') renderDays();
    if (id === 'profits-page') { populateMonths(); resetProfitsView(); }
}

function openRecord() {
    document.getElementById('edit-id').value = "";
    document.getElementById('amount').value = "";
    document.getElementById('reason').value = "";
    document.getElementById('type').value = "income";
    document.getElementById('record-title').innerText = "تسجيل جديد";
    checkType();
    showPage('record-page');
}

function checkType() {
    const type = document.getElementById('type').value;
    document.getElementById('expense-reason-box').classList.toggle('hidden', type !== 'expense');
}

function saveData() {
    const amountVal = document.getElementById('amount').value;
    const editId = document.getElementById('edit-id').value;
    
    if (!amountVal) return alert("ادخل المبلغ");

    if (editId) {
        // حالة التعديل
        const index = db.findIndex(i => i.id == editId);
        if (index !== -1) {
            db[index].amount = parseFloat(amountVal);
            db[index].type = document.getElementById('type').value;
            db[index].reason = db[index].type === 'expense' ? (document.getElementById('reason').value || 'صرف') : 'إيراد';
            // نحتفظ بالتاريخ القديم عند التعديل العادي
        }
    } else {
        // حالة إضافة جديد
        const data = {
            id: Date.now(),
            amount: parseFloat(amountVal),
            type: document.getElementById('type').value,
            reason: document.getElementById('type').value === 'expense' ? (document.getElementById('reason').value || 'صرف') : 'إيراد',
            date: formatDate(new Date()),
            rawDate: new Date().toISOString()
        };
        db.unshift(data);
    }

    localStorage.setItem('suzuki_db', JSON.stringify(db));
    alert("تم الحفظ ✅");
    showPage('main-menu');
}

function renderDays() {
    const container = document.getElementById('days-container');
    container.innerHTML = db.length === 0 ? '<p style="text-align:center; padding:20px;">لا يوجد سجلات</p>' : '';
    const uniqueDates = [...new Set(db.map(item => item.date))];
    uniqueDates.forEach(date => {
        const div = document.createElement('div');
        div.className = 'day-card';
        div.innerHTML = `<span>📅 ${date}</span> <button onclick="sendWAByDate('${date}')" style="background:#25D366; color:#fff; border:none; padding:10px; border-radius:8px;">واتساب</button>`;
        div.onclick = (e) => { if (e.target.tagName !== 'BUTTON') showDayDetails(date); };
        container.appendChild(div);
    });
}

function showDayDetails(date) {
    showPage('day-details-page');
    document.getElementById('current-day-title').innerText = "يوم " + date;
    const list = document.getElementById('details-list');
    list.innerHTML = '';
    db.filter(i => i.date === date).forEach(item => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.borderRight = `8px solid ${item.type === 'income' ? '#27ae60' : '#e74c3c'}`;
        div.innerHTML = `
            <strong>${item.type==='income'?'وارد':'مصروف'}: ${item.amount}</strong>
            <p>${item.reason}</p>
            <div style="margin-top:10px; display:flex; gap:20px;">
                <button onclick="editItem(${item.id})" style="color:blue; border:none; background:none; cursor:pointer;">تعديل 📝</button>
                <button onclick="deleteItem(${item.id}, '${item.date}')" style="color:red; border:none; background:none; cursor:pointer;">حذف 🗑️</button>
            </div>`;
        list.appendChild(div);
    });
}

function editItem(id) {
    const item = db.find(i => i.id == id);
    if (!item) return;
    
    showPage('record-page');
    document.getElementById('record-title').innerText = "تعديل المعاملة";
    document.getElementById('edit-id').value = item.id;
    document.getElementById('amount').value = item.amount;
    document.getElementById('type').value = item.type;
    checkType();
    if (item.type === 'expense') document.getElementById('reason').value = item.reason;
}

function deleteItem(id, date) {
    if (confirm("حذف هذه المعاملة؟")) {
        db = db.filter(i => i.id !== id);
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        const remaining = db.filter(i => i.date === date);
        if (remaining.length > 0) showDayDetails(date); else showPage('history-page');
    }
}

function sendWAByDate(date) {
    const items = db.filter(i => i.date === date);
    let txt = `*تقرير SUZUKI يوم ${date}*\n`;
    items.forEach(i => txt += `- ${i.type==='income'?'وارد':'مصروف'}: ${i.amount} (${i.reason})\n`);
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`);
}

function populateMonths() {
    const filter = document.getElementById('month-filter');
    // تعديل استخراج الشهر ليتناسب مع الصيغة الجديدة DD-MM-YYYY
    const months = [...new Set(db.map(i => {
        const parts = i.date.split('-');
        return parts[1] + '-' + parts[2];
    }))];
    filter.innerHTML = '<option value="">-- اختر الشهر --</option>' + months.map(m => `<option value="${m}">${m}</option>`).join('');
}

function resetProfitsView() {
    const inc = db.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0);
    const exp = db.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
    document.getElementById('profit-label').innerHTML = `إجمالي الربح العام: <strong>${inc - exp}</strong>`;
    document.getElementById('profit-table-el').style.display = 'none';
}

function renderProfits() {
    const val = document.getElementById('month-filter').value;
    if (!val) { resetProfitsView(); return; }
    const body = document.getElementById('profits-body');
    body.innerHTML = ''; let mTotal = 0;
    
    const dates = [...new Set(db.map(i => i.date))].filter(d => {
        const parts = d.split('-');
        return (parts[1] + '-' + parts[2]) === val;
    });

    dates.forEach(date => {
        const day = db.filter(i => i.date === date);
        const profit = day.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0) - day.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
        mTotal += profit;
        body.innerHTML += `<tr><td>${date}</td><td>${profit}</td><td><button onclick="deleteDayProfits('${date}')">❌</button></td></tr>`;
    });
    document.getElementById('profit-label').innerHTML = `أرباح شهر ${val}: <strong>${mTotal}</strong>`;
    document.getElementById('profit-table-el').style.display = 'table';
}

function deleteDayProfits(date) {
    if (confirm("حذف جميع سجلات يوم " + date + "؟")) {
        db = db.filter(i => i.date !== date);
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        renderProfits();
    }
}

function quickAdd() {
    const text = document.getElementById('external-text').value;
    // البحث عن التاريخ بصيغة DD-MM-YYYY أو أي أرقام مفصولة بشرط
    let dateMatch = text.match(/(\d{1,2}-\d{1,2}-\d{4})/);
    let finalDate = dateMatch ? dateMatch[1] : formatDate(new Date());
    
    const lines = text.split('\n');
    let added = 0;
    lines.forEach(line => {
        let type = line.includes("مصروف") ? "expense" : (line.includes("وارد") ? "income" : "");
        if (type) {
            const amountMatch = line.match(/\d+(\.\d+)?/);
            const reasonMatch = line.match(/\((.*?)\)/);
            if (amountMatch) {
                db.unshift({ 
                    id: Date.now() + Math.random(), 
                    amount: parseFloat(amountMatch[0]), 
                    type, 
                    reason: reasonMatch ? reasonMatch[1] : (type === 'expense' ? "صرف" : "إيراد"), 
                    date: finalDate, 
                    rawDate: new Date().toISOString() 
                });
                added++;
            }
        }
    });
    
    if (added) {
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        alert(`تم إضافة ${added} عمليات بنجاح ✅`);
        document.getElementById('external-text').value = "";
        showPage('main-menu');
    } else {
        alert("لم يتم العثور على بيانات صالحة");
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}
