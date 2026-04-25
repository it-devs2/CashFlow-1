function renderTable(transactionsData, plansData = []) {
    const tbody = document.getElementById('table-body');

    // 0. รีเซ็ตยอดรวม
    totalIncomeActual = 0;
    totalExpenseActual = 0;
    totalIncomePlan = 0;
    totalExpensePlan = 0;

    // 1. กรองข้อมูลและป้องกันการนับซ้ำ
    const seenKeys = new Set();
    const deduplicatedData = [];
    
    const processSource = (data, isPlanSource) => {
        data.forEach(row => {
            const rowType = getRowType(row);
            const amt = getRowAmount(row, rowType);
            const rowStatus = (row.status || row['Status'] || '').toString().trim().toLowerCase();
            
            const rawDate = (row['Date'] || row.date || '').toString();
            const desc = (row.description || row['Description'] || '').toString().trim();
            const key = `${rawDate}|${amt.toFixed(2)}|${rowType}|${desc}`;
            
            if (!seenKeys.has(key)) {
                seenKeys.add(key);
                deduplicatedData.push(row);
            }

            // --- คำนวณยอดสรุป ---
            if (isPlanSource) {
                if (rowStatus === 'plan') {
                    if (rowType === 'income') totalIncomePlan += amt;
                    if (rowType === 'expense') totalExpensePlan += amt;
                } else if (rowStatus === 'received' || rowStatus === 'actual') {
                    if (rowType === 'income') totalIncomeActual += amt;
                    if (rowType === 'expense') totalExpenseActual += amt;
                }
            }
        });
    };

    processSource(transactionsData, false); 
    processSource(plansData, true);

    // 2. เรียงลำดับข้อมูล
    deduplicatedData.sort(sortByDateAsc);

    let htmlFragments = [];
    let renderCount = 0;
    const limit = window.tableRenderLimit || 150;

    deduplicatedData.forEach(row => {
        const rowType = getRowType(row);
        if (renderCount < limit) {
            const cashInVal = row.cashIn || row['Cash In'];
            const cashOutVal = row.cashOut || row['Cash Out'];
            const amountVal = row.amount || row['Amount (THB)'] || row['Amount'] || row['# Amount'];

            const rawDate = row['Date'] || row.date || '';
            let displayDate = rawDate;
            try {
                const d = new Date(rawDate);
                if (!isNaN(d)) displayDate = d.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
            } catch (e) { }

            htmlFragments.push(`
                <tr>
                    <td>${displayDate}</td>
                    <td>${row.docNo || row['Doc No'] || ''}</td>
                    <td>${row.description || row['Description'] || ''}</td>
                    <td>${row.bank || row['Bank'] || ''}</td>
                    <td class="type-cell"><span class="type-${rowType}">${rowType || ''}</span></td>
                    <td>${row.category || row['Category'] || ''}</td>
                    <td>${row.group || row['Group'] || ''}</td>
                    <td>${row.name || row['Name'] || ''}</td>
                    <td>${row.party || row['Party'] || row.customer || row['Customer'] || ''}</td>
                    <td>${row.project || row['Project'] || ''}</td>
                    <td>${row.status || row['Status'] || ''}</td>
                    <td class="numeric">${checkValue(amountVal)}</td>
                    <td class="numeric">${checkValue(cashInVal)}</td>
                    <td class="numeric">${checkValue(cashOutVal)}</td>
                    <td>${row.transferTo || row['Transfer To'] || ''}</td>
                </tr>
            `);
            renderCount++;
        }
    });

    if (deduplicatedData.length > limit) {
        const remaining = deduplicatedData.length - limit;
        htmlFragments.push(`
            <tr><td colspan="15" style="text-align: center; padding: 25px;">
                <button onclick="loadMoreTransactions()" style="padding: 10px 24px; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.4); color: var(--primary); border-radius: 8px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: 600; transition: all 0.2s;">
                    👇 โหลดข้อมูลเพิ่มเติม (${remaining.toLocaleString()} รายการที่เหลือ)
                </button>
            </td></tr>
        `);
    }

    tbody.innerHTML = htmlFragments.join('');
}
